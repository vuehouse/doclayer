import { utilObjectParser } from '#exports';
import { toValue, type Ref } from 'vue';

import type { CollectionItemBase, MarkdownRoot } from '@nuxt/content';
import type { Nullable } from '@vuehouse/dl/types';

export type DataCollectionBody<Collection extends CollectionItemBase | Ref<CollectionItemBase> = CollectionItemBase> =
  Omit<Collection, 'meta'> & {
    meta: { body: MarkdownRoot };
  };

/**
 * `utilDataBody` utility function
 *
 * Extracts the body property from a Data Collection item.
 *
 * @param collectionData - Data Collection item.
 * @template Collection - Type of the Data Collection item.
 * @returns Body property of the Data Collection item.
 */
export default function utilDataBody<Collection extends CollectionItemBase | Ref<CollectionItemBase>>(
  collectionData: Nullable<DataCollectionBody<Collection>>,
): Nullable<MarkdownRoot> {
  return collectionData && utilObjectParser<DataCollectionBody<Collection>>(toValue(collectionData))['meta'].body;
}
