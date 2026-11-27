import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { defineBuildConfig } from 'unbuild';
import { minify, minifySFC, config as terserConfig } from '@vuehouse/build-config';

export default defineBuildConfig({
  declaration: true,
  failOnWarn: false,
  hooks: {
    async 'mkdist:entry:build'(_, __, output) {
      await Promise.all(
        output.writtenFiles.map(async (file) => {
          if (/\.vue$/i.test(file)) {
            await minifySFC(file);
            return;
          }
          if (!/\.(mjs|js)$/.test(file)) return;
          const contents = await readFile(file, 'utf-8');
          // TODO: replace with rolldown minify
          const { code } = await minify(contents, terserConfig.build);
          await writeFile(file, code || contents, 'utf-8');
        }),
      );
    },
    async 'build:done'(context) {
      // Stub links `dist/runtime` → `src/runtime`. Write the public entry at dist root
      // and re-export `./runtime/exports.ts` through that link (cross package pattern, to be replaced).
      return await writeFile(
        join(context.options.outDir, 'exports.js'),
        `export * from './runtime/exports.${context.options.stub ? 'ts' : 'js'}';\n`,
      );
    },
  },
});
