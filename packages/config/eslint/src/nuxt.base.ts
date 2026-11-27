import vueParser from 'vue-eslint-parser';
import tsParser from '@typescript-eslint/parser';
import tsPlugin from '@typescript-eslint/eslint-plugin';

import indexBaseConfig from './index.base';
import { ignores } from './common.base';

export default {
  name: '@vuehouse/eslint-config/nuxt',
  files: ['**/*.vue'],
  plugins: {
    '@typescript-eslint': tsPlugin,
  },
  languageOptions: {
    parser: vueParser,
    parserOptions: {
      parser: tsParser,
      extraFileExtensions: ['.vue'],
      ecmaVersion: 'latest',
      sourceType: 'module',
    },
  },
  ignores,
  rules: {
    ...indexBaseConfig.rules,
    'import/first': 'off',
    'vue/no-v-html': 'off',
    'vue/no-multiple-template-root': 'off',
    'vue/multi-word-component-names': 'off',
    'vue/no-v-text-v-html-on-component': 'off',
    'vue/require-default-prop': 'off',
    'vue/prop-name-casing': [
      'error',
      'camelCase',
      {
        ignoreProps: ['/^_/'],
      },
    ],
  },
} as any;
