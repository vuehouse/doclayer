import { defu } from 'defu';
// @ts-ignore :: TS not recognizes the import between locally imported packages
import { ref, useAppConfig, utilCastItem } from '#imports';

import type { Ref } from 'vue';
import type { AppConfig, InitialAppConfig, Primitive } from '@vuehouse/dl/types';

/**
 * Local data passed to for the resolution.
 */
type LocalData = Record<string, Primitive | Record<string, Primitive>>;
/**
 * Final data object returned by `useInDocData`.
 */
export type InDocData = {
  data: Ref<AppConfig['dl']['inDocData'] & AppConfig['dl']['_meta'] & LocalData>;
};

/**
 * `useInDocData` composable
 *
 * Creates an injectable data object for the content document.
 *
 * This object is used to provide static metadata to the content document.
 * Data can be retrieved by using `$doc['key']` in the Markdown (`.md`) file(s).
 *
 * @returns Content document injectable data.
 * @param localData - Local data to merge with static data and metadata, will be prioritized over globals.
 * @example
 * ```ts
 * const { data: inDocData } = useInDocData();
 * ```
 * @example With custom local data.
 * ```ts
 * const { data: inDocData } = useInDocData({ key: 'value' });
 * ```
 */
export default function useInDocData(localData?: LocalData): InDocData {
  const { dl } = utilCastItem<InitialAppConfig>(useAppConfig());
  return {
    data: ref(defu({ ...(dl.inDocData || {}), ...(dl._meta || {}), ...(localData || {}) })),
  };
}
