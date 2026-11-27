import { defineConfig } from 'rolldown';
import { dts } from 'rolldown-plugin-dts';

const sharedConfig = {
  input: {
    index: './src/index.ts',
  },
  external: ['terser', 'node:fs/promises'],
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
  },
  {
    ...sharedConfig,
    output: { dir: 'lib', format: 'es' },
    plugins: [dts({ emitDtsOnly: true })],
  },
]);
