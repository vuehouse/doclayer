import { defineConfig } from 'rolldown';
import { dts } from 'rolldown-plugin-dts';

const shared = {
  input: {
    index: 'src/index.ts',
  },
  external: ['markdownlint', 'node:fs', 'node:path', 'node:vm'],
};

export default defineConfig([
  // ESM - editors / dynamic import
  {
    ...shared,
    output: {
      dir: 'lib',
      format: 'es',
      minify: true,
      sourcemap: true,
      entryFileNames: '[name].js',
    },
  },
  // CJS - markdownlint-cli loads custom rules via require()
  {
    ...shared,
    output: {
      dir: 'lib',
      format: 'cjs',
      minify: true,
      sourcemap: true,
      entryFileNames: '[name].cjs',
      exports: 'named', // Default export is the rules array; named `config` stays available.
    },
  },
  // DTS - Types for TypeScript
  {
    ...shared,
    output: { dir: 'lib', format: 'es' },
    plugins: [dts({ emitDtsOnly: true })],
  },
]);
