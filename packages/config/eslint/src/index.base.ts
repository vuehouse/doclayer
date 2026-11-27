import tsParser from '@typescript-eslint/parser';
import tsPlugin from '@typescript-eslint/eslint-plugin';

import eslintConfigPrettier from 'eslint-config-prettier';
import { ignores, typescriptRules } from './common.base';

export default {
  name: '@vuehouse/eslint-config/base',
  files: ['**/*.ts', '**/*.js', '**/*.mjs'],
  plugins: {
    '@typescript-eslint': tsPlugin,
  },
  ignores,
  languageOptions: {
    parser: tsParser,
    parserOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
    },
  },
  rules: {
    ...eslintConfigPrettier.rules,
    ...typescriptRules,
    'import-x/first': 'off',
    'import/no-named-default': 'off',
    'no-console': 'off',
    'no-useless-escape': 'off',
    'no-case-declarations': 'off',
    'no-useless-assignment': 'off',
    'prefer-const': 'off',
    'preserve-caught-error': 'off',
    '@typescript-eslint/ban-ts-comment': 'off',
    '@typescript-eslint/no-explicit-any': 'off',
    '@typescript-eslint/no-invalid-void-type': 'off',
    '@typescript-eslint/no-unused-expressions': 'off',
    '@typescript-eslint/no-non-null-asserted-optional-chain': 'off',
    '@typescript-eslint/no-unsafe-function-type': 'off',
    '@typescript-eslint/no-unused-vars': [
      'error',
      {
        args: 'all',
        argsIgnorePattern: '^_',
        varsIgnorePattern: '^_',
        caughtErrorsIgnorePattern: '^_',
        destructuredArrayIgnorePattern: '^_',
      },
    ],
  },
} as any;
