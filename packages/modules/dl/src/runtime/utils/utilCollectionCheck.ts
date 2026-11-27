// @ts-ignore :: Since this file is generated at runtime and may not be recognized by the TS compiler initially.
import pathMapRegistry from '#build/doclayer/path-map.json';
import { utilCollectionList } from '#imports';
import { ref, toValue, type Ref } from 'vue';

import type { CollectionName, Nullable } from '@vuehouse/dl/types';

/**
 * `utilCollectionMonitor` utility function
 *
 * Validates whether the given collection exists in the list of allowed collections,
 * and sets/(optionally updates the provided) validator ref accordingly.
 *
 * @param collection - Name of the collection to validate.
 * @param validator - Optional Vue `ref` to update with validation result.
 *                    Will be updated regardless of the SSR context and the final result; reactively.
 * @returns Validation result; checked on server or/and client & server.
 * @example
 * ```ts
 * const result = utilCollectionCheck('users', true);
 * console.log(result); // true if the collection exists and is checked on server only
 * ```
 */
export default function utilCollectionCheck(
  collection: Nullable<CollectionName>,
  validator: Ref<boolean | undefined> = ref(false),
): Nullable<boolean> {
  if (!collection) return undefined;
  validator.value = utilCollectionList(pathMapRegistry).includes(collection);
  return toValue(validator);
}
