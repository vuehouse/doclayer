import { defineBuildConfig } from 'unbuild';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { minify, config as terserConfig } from '@vuehouse/build-config';

// Placeholder for BTS (Build Timestamp)
// Remember to change the string along with the `runtime/utils/prepare.ts` file.
export const bts = '_BTS_';

export default defineBuildConfig({
  declaration: true,
  failOnWarn: false,
  hooks: {
    'mkdist:entry:build'(_, __, output) {
      /**
       * Minifies the generated Module .js files in the dist directory.
       * This is done to reduce the size of the files and improve performance.
       */
      output.writtenFiles.map(async (file) => {
        if (/\.(mjs|js)$/.test(file)) {
          let contents = await readFile(file, 'utf-8');
          if (contents?.includes(bts)) {
            // Replaces the BTS placeholder with the current build timestamp.
            // This way cache will be busted ensuring the latest version is served.
            // Generated only within the fresh build. It's used to cache the content and models models.
            contents = contents.replaceAll(bts, Date.now().toString());
          }
          const { code } = await minify(contents, terserConfig.build);
          // Return minified code or original contents if minification fails.
          await writeFile(file, code || contents, 'utf-8');
        }
      });
    },
    async 'build:done'(context) {
      // Stub links `dist/runtime` → `src/runtime`. Write the public entry at dist root
      // and re-export `./runtime/exports.ts` through that link (cross package pattern, to be replaced).
      const outDir = context.options.outDir;
      if (context.options.stub) {
        await writeFile(join(outDir, 'exports.js'), `export * from './runtime/exports.ts';\n`);
        return;
      }
      await writeFile(join(outDir, 'exports.js'), `export * from './runtime/exports.js';\n`);
    },
  },
});
