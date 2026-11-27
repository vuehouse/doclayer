import { ref, type Ref } from 'vue';

import type { ModuleOptions, ModuleRuntimeConfig } from '@vuehouse/dl-search/types';

const options = ref<ModuleOptions | null>(null);
const runtime = ref<ModuleRuntimeConfig | null>(null);

/**
 * Shared module options. Module-level Vue ref so callers keep `.value` / `toValue`
 * without Nuxt `#imports` or `nuxt/app`.
 */
type Options = Ref<ModuleOptions>;
export const useOptions = (): Options => options as Options;
/**
 * App-bridged runtime hooks (useAsyncData, assistant adapter) seeded by Nuxt plugins.
 * Kept separate from options so published runtime code never imports `nuxt/app`.
 */
type ModuleRuntime = Ref<ModuleRuntimeConfig | null>;
export const useModuleRuntime = (): ModuleRuntime => runtime as ModuleRuntime;
