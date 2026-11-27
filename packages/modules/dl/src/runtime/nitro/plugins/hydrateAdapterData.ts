import { useAdapterData, utilCastItem } from '@vuehouse/dl/exports';
import { defineNitroPlugin, useRuntimeConfig } from 'nitropack/runtime';

import type { GlobalInstance } from '@vuehouse/dl/types';

/** Adapter data used for the current Nitro isolate. */
type AdapterData = GlobalInstance['__DL__']['adapterData'];

/**
 * Hydrates adapter data inside the current Nitro isolate.
 *
 * Vercel/serverless functions do not share `globalThis` with Nuxt SSR. This plugin exposes
 * `runtimeConfig.dl.adapterData` (serializable fields) to `useAdapterData`.
 */
export default defineNitroPlugin(() => {
  const instance = utilCastItem<GlobalInstance>(globalThis);
  instance.__DL__ ??= utilCastItem<GlobalInstance['__DL__']>({});
  utilCastItem<{ getRuntimeAdapterData?: () => AdapterData | undefined }>(instance.__DL__).getRuntimeAdapterData = () =>
    utilCastItem<{ adapterData?: AdapterData }>(useRuntimeConfig().dl).adapterData;
  const adapterData = utilCastItem<{ adapterData?: AdapterData }>(useRuntimeConfig().dl).adapterData;
  // Trigger data hydration
  if (adapterData) useAdapterData(adapterData)();
});
