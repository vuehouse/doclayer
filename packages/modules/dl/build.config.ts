import { readFile, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { defineBuildConfig } from 'unbuild';
import { minify, minifySFC, config as terserConfig } from '@vuehouse/build-config';

export default defineBuildConfig({
  declaration: true,
  failOnWarn: false,
  externals: ['terser'],
  hooks: {
    'rollup:dts:options'(context) {
      context.warnings.forEach((warning) => {
        if (warning.includes('The inferred type of') && /adapter|app/.test(warning)) {
          context.warnings.delete(warning);
        }
      });
    },
    async 'mkdist:entry:build'(_, __, output) {
      /**
       * Minifies the generated Module .js files in the dist directory.
       * Vue SFCs are handled by `minifyVueScript` (script minify + `@apply` spacing).
       */
      await Promise.all(
        output.writtenFiles.map(async (file) => {
          await minifyScript(file);
          await minifySFC(file);
        }),
      );
    },
    async 'build:done'(context) {
      // Stub links `dist/runtime` → `src/runtime`. Write the public entry at dist root
      // and re-export `./runtime/exports.ts` through that link (cross package pattern, to be replaced).
      const outDir = context.options.outDir;
      const files = ['exports.client', 'exports.server'];
      if (context.options.stub) {
        await Promise.all(
          files.map(async (file) =>
            writeFile(join(outDir, `${file}.js`), `export * from './runtime/exports/${file}.ts';\n`),
          ),
        );
        return;
      }
      await Promise.all(
        files.map(async (file) =>
          writeFile(join(outDir, `${file}.js`), `export * from './runtime/exports/${file}.js';\n`),
        ),
      );
    },
    async 'rollup:done'(context) {
      // Check if the process is not a stub
      if (!context.options.stub) {
        const ep = ['mjs', 'cjs', 'd.mts', 'd.cts', 'd.ts'];
        const builtEntries = [
          'module' /* 'utils/client', 'utils/server', 'utils/modules', 'utils/vite', 'utils/nitro' */,
          'exports.client',
        ];
        // Format & compress all of the module entry point(s); refer to the `entries` object.
        await Promise.all(
          builtEntries.map(
            async (entry) =>
              await Promise.all(
                ep.map(async (format) => {
                  const resolvedPath = join(context.options.outDir, `${entry}.${format}`);
                  try {
                    const stats = await stat(resolvedPath);
                    if (stats.isFile()) return await minifyScript(resolvedPath);
                  } catch (_error) {
                    // TODO: somehow use debug option to log
                    // console.warn(`Could not minify ${resolvedPath}, as it does not exist`);
                  }
                }),
              ),
          ),
        );
      }
    },
  },
});
/**
 * Minifies a module files at the given path using Terser.
 *
 * @async
 * @param entryPath - The full file path to the JavaScript/module file to be minified.
 * @returns Resolves when the file has been minified and written back.
 */
async function minifyScript(entryPath: string): Promise<void> {
  const isExportsEntry = /[/\\]exports\.(mjs|cjs|d\.mts|d\.cts|d\.ts)$/.test(entryPath);
  // JS: minify + rewrite
  // Declarations: only rewrite paths (no terser)
  if (!/\.(js|mjs|cjs)$/.test(entryPath) && !isExportsEntry) return;
  if (wildcard.find((filePattern) => filePattern.test(entryPath))) return;

  let code = await readFile(entryPath, 'utf-8');
  if (/\.(js|mjs|cjs)$/.test(entryPath)) {
    code = (await minify(code, terserConfig.build)).code || code;
    code = code.replace(/#(exports|exports\/server)/g, (_, group) => `@vuehouse/dl/${group}`) || code;
  }
  // unbuild rewrites externals relative to `src/`, producing `../dist/runtime/...` from `dist/exports.*`.
  // Normalize to in-package `./runtime/...`.
  if (isExportsEntry) code = code.replace(/(?:(?:\.\.\/)+|\.\/)dist\/runtime\//g, './runtime/');
  await writeFile(entryPath, code, 'utf-8');
}
// Files wildcard to omit formatting / minification
const wildcard = [/utilWarnPatternCheck/];
