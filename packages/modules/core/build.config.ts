import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { defineBuildConfig } from 'unbuild';

export default defineBuildConfig({
  declaration: true,
  failOnWarn: false,
  hooks: {
    async 'build:done'(context) {
      // Stub links `dist/runtime` to `src/runtime`. The public entry stays at dist root.
      const target = context.options.stub ? './runtime/exports.ts' : './runtime/exports.js';
      await writeFile(join(context.options.outDir, 'exports.js'), `export * from '${target}';\n`);
    },
  },
});
