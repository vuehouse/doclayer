import { defineConfig } from 'rolldown';
import { dts } from 'rolldown-plugin-dts';

const sharedConfig = {
  input: {
    index: './src/cli/commands.ts',
  },
};
export default defineConfig([
  {
    ...sharedConfig,
    platform: 'node',
    output: {
      minify: true,
      dir: 'lib',
      format: 'es',
      entryFileNames: '[name].js',
    },
    external: ['node:fs/promises', 'node:path', 'node:url', 'node:child_process'],
  },
  {
    ...sharedConfig,
    output: { dir: 'lib', format: 'es' },
    plugins: [dts({ emitDtsOnly: true })],
  },
]);
