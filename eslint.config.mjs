import { createConfigForNuxt } from '@nuxt/eslint-config/flat';

import eslintBaseConfig from '@vuehouse/eslint-config';
import eslintNuxtConfig from '@vuehouse/eslint-config/nuxt';

export default createConfigForNuxt({ features: { typescript: false } }, eslintBaseConfig, eslintNuxtConfig);
