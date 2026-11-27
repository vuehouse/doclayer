import { defineConfig, OutputOptions } from 'rolldown';
import { dts } from 'rolldown-plugin-dts';

const sharedConfig = {
  platform: 'node',
  output: {
    minify: true,
    dir: 'lib',
    format: 'es',
    entryFileNames: '[name].js',
  },
  external: [
    '@typescript-eslint/eslint-plugin',
    '@typescript-eslint/parser',
    'eslint-config-prettier',
    'vue-eslint-parser',
    'vue-tsc',
    'eslint',
  ],
} as OutputOptions;
const sharedTSConfig = {
  plugins: [dts({ emitDtsOnly: true })],
} as OutputOptions;
// Define existing config names
const configs = ['index.base.ts', 'nuxt.base.ts'];

export default defineConfig([
  ...configs.map((input) => createConfig(input, {})),
  ...configs.map((input) => createConfig(input, sharedTSConfig)),
]);

/**
 * Creates a config object for the given input file name and config.
 *
 * @param input - Input file name.
 * @param config - Config to merge with the shared config.
 * @returns
 */
function createConfig(input: string, config: OutputOptions) {
  return {
    input: `./src/${input}`,
    ...sharedConfig,
    ...config,
  };
}
