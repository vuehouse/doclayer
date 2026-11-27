import { utilCastItem } from '#exports';
import { defu } from 'defu';
import { isEvent } from 'h3';

import type { GlobalInstance, Prettify } from '@vuehouse/dl/types';
import type { H3Event } from 'h3';

/** Adapter data. */
type AdapterData = Prettify<GlobalInstance['__DL__']['adapterData']>;
/** Runtime adapter snapshot reader, installed by the Nitro hydrate plugin. */
type RuntimeAdapterReader = () => AdapterData | undefined;
/** Snapshot context, Nitro or/and runtimeConfig. */
type SnapshotContext = {
  nitro?: { runtimeConfig?: { dl?: { adapterData?: AdapterData } } };
  runtimeConfig?: { dl?: { adapterData?: AdapterData } };
};

// Overloading definition
export default function useAdapterData(): AdapterData;
// Overloading definition
 
export default function useAdapterData(event: H3Event): AdapterData;
// Overloading definition
export default function useAdapterData(data: AdapterData): ReturnType<typeof setData>;
/**
 * `useAdapterData` composable
 *
 * Retrieves or updates adapter data.
 *
 * Pass an H3 `event` in server handlers to read the serialized runtimeConfig snapshot for that isolate env.
 * Pass a data object to merge into the store.
 *
 * Call with no arguments to read whatever is already in the isolate.
 *
 * @param arg - H3 event, adapter data to merge, or omit to read.
 * @returns Adapter data, or a setter when called with a data object.
 */
export default function useAdapterData(arg?: H3Event | AdapterData): AdapterData | ReturnType<typeof setData> {
  const instance = utilCastItem<GlobalInstance>(globalThis);
  if (isAdapterEvent(arg)) {
    const snapshot = getDataFromEvent(arg);
    if (snapshot) setData(instance, snapshot)();
    return getData(instance);
  }
  if (arg) return setData(instance, arg);
  return getData(instance);
}
/**
 * Sets adapter data in the provided global instance.
 *
 * Updates the `adapterData` property of the internal `__DL__` namespace on the global instance.
 * It deeply merges any existing `adapterData` with the new provided data, so serializable runtimeConfig
 * data snapshots cannot wipe callbacks (functions) such as `body`.
 *
 * @param instance - Global instance where the data should be set.
 * @param data - Adapter data to set and merge.
 * @returns Function that applies the data merge when invoked.
 */
function setData(instance: GlobalInstance, data: AdapterData): () => void {
  return () =>
    (instance.__DL__ = {
      ...instance.__DL__,
      adapterData: defu(data, instance.__DL__?.adapterData || {}),
    });
}
/**
 * Resolves adapter data for the current isolate.
 *
 * Prefer live `globalThis` values (includes `body` after app.config evaluation), layered on top of the
 * serialized Nitro runtimeConfig snapshot (if available).
 *
 * Some environments might not propagate data across isolates (envs), so it's important to fall back to other sources.
 *
 * @param instance - Global instance to read from.
 * @returns Merged adapter data.
 */
function getData(instance: GlobalInstance): AdapterData {
  return defu(instance.__DL__?.adapterData || {}, getRuntimeAdapterData(instance) || {});
}
/**
 * Reads the runtime adapter data from the global instance.
 *
 * @param instance - Global instance that may hold the runtime reader.
 * @returns Serialized adapter data, if the server isolate has been hydrated.
 */
function getRuntimeAdapterData(instance: GlobalInstance): AdapterData | undefined {
  const reader = utilCastItem<{ getRuntimeAdapterData?: RuntimeAdapterReader } | undefined>(
    instance.__DL__,
  )?.getRuntimeAdapterData;
  try {
    return reader?.();
  } catch {
    return undefined;
  }
}
/**
 * Whether the argument is an H3 event rather than adapter data.
 *
 * @param value - Unknown argument passed to `useAdapterData`.
 * @returns `true` when `value` is an H3 event.
 */
function isAdapterEvent(value: unknown): value is H3Event {
  if (isEvent(value)) return true;
  return !!value && typeof value === 'object' && 'context' in value && typeof (value as H3Event).context === 'object';
}
/**
 * Reads the serialized adapter data from the current request.
 *
 * @param event - H3 event from the server handler.
 * @returns Adapter data for this isolate, if present.
 */
function getDataFromEvent(event: H3Event): AdapterData | undefined {
  const context = utilCastItem<SnapshotContext>(event.context);
  return context.nitro?.runtimeConfig?.dl?.adapterData || context.runtimeConfig?.dl?.adapterData;
}
