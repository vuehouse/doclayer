import { utilObjectParser } from '#exports';
import { isRef } from 'vue';

import type { Ref, toValue } from 'vue';
import type { Nullable } from '@vuehouse/dl/types';
import type { PageCollectionItemBase } from '@nuxt/content';

/**
 * `utilContentBody` utility function
 *
 * Extracts the body property from a Page Collection item.
 *
 * @param collectionData - Page Collection item.
 * @returns Body property of the Page Collection Item.
 */
export default function utilContentBody(
  collectionData: Nullable<PageCollectionItemBase | Ref<PageCollectionItemBase>>,
): Nullable<PageCollectionItemBase['body'] | ReturnType<typeof toValue<PageCollectionItemBase>>['body']> {
  const resolvedData = isRef(collectionData) ? collectionData.value : collectionData;
  return resolvedData && utilObjectParser<PageCollectionItemBase>(resolvedData)['body'];
}
