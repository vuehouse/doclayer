import { defineNuxtPlugin, initialAppConfig, useAppConfig, useState, utilCastItem } from '#imports';
import defu, { createDefu } from 'defu';

import type { AppConfig, DeepNonNullable, InitialAppConfig, Mutable } from '@vuehouse/dl/types';

/**
 * `configMerge` plugin
 *
 * Merges the base Nuxt-generated config with the app.config and the layered app.config.
 *
 * @param nuxtApp - Nuxt App Instance.
 */
export default defineNuxtPlugin({
  name: 'doclayer:merge-app-configs',
  setup: (nuxt) => {
    const appBaseConfig = utilCastItem<AppConfig>(useAppConfig());
    // Merge the configs
    nuxt._appConfig = handleArrayMerge(appBaseConfig, initialAppConfig);
    const mergedConfig = utilCastItem<DeepNonNullable<Mutable<InitialAppConfig['dl']>>>(nuxt._appConfig.dl);
    // Lock internal metadata to prevent modifications
    mergedConfig._meta = initialAppConfig.dl._meta;
    // Resolve `_flags` once on the server and hydrate from the payload on the client.
    const flags = useState('dl:flags', () => {
      const isInternal =
        import.meta.server &&
        typeof process.env.DL_INTERNAL === 'string' &&
        ['1', 'true'].includes(process.env.DL_INTERNAL.toLowerCase());
      return defu(isInternal ? appBaseConfig.dl?._flags : undefined, initialAppConfig.dl._flags);
    });
    mergedConfig._flags = flags.value;
  },
});
/**
 * Handles merging of arrays in configs using dedicated rules:
 * - If the array contains '_overwrite', replaces the array with the new one minus '_overwrite'.
 * - Otherwise, falls back to the original array (no merge).
 *
 * @returns Boolean indicating whether the array was handled by this rule.
 */
export const handleArrayMerge = createDefu((source, key, value) => {
  if (Array.isArray(value) && value.some((item: string) => item === '_overwrite')) {
    // Filter out the '_overwrite' item and return the array.
    source[key] = value.filter((item: string) => item !== '_overwrite');
    return true;
  }
  if (Array.isArray(value)) {
    source[key] = [...new Set([...(source[key] || []), ...value])] as (typeof source)[typeof key];
    return true;
  }
  return false;
});
