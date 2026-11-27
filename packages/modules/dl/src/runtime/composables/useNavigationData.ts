// @ts-ignore :: TODO: get rid of dependency cycle
import { queryCollectionNavigation, useNuxtData, utilAsyncMap, utilCastItem, utilCollectionCheck } from '#imports';
import { ref } from 'vue';

import type { ContentNavigationItem } from '@nuxt/content';
import type { AccordionItem } from '@nuxt/ui';
import type { CollectionName, Nullable, QueryCollectionNavigation } from '@vuehouse/dl/types';
import type { Ref } from 'vue';

/**
 * Additional properties that can extend a navigation block item.
 */
type NavigationBlockExtends = { icon?: string; label?: string; title?: string; description?: string };
/**
 * Structure of the navigation data returned by the composable.
 */
type NavigationData = { data: Ref<Nullable<NavigationBlock['pages']>> };
/**
 * Navigation Block Interface.
 *
 * @property id - Navigation item id.
 * @property pages - Navigation items.
 */
export interface NavigationBlock extends AccordionItem {
  id?: string;
  pages: (ContentNavigationItem & NavigationBlockExtends)[];
}

/**
 * `useNavigationData` composable
 *
 * Provides Content navigation data.
 *
 * @param collection - Collection name.
 * @returns Navigation data.
 */
export default function useNavigationData<Collection extends CollectionName>(collection: Nullable<Collection>) {
  let $collection = String(collection) as CollectionName;
  /**
   * Fetches navigation data for the collection.
   * Uses `useAsyncData` so SSR results hydrate from the payload on the client
   * (raw `queryCollectionNavigation` in setup re-fetches and can mismatch).
   *
   * @returns Navigation data from the collection.
   */
  async function getNavigationData(updatedCollection: Nullable<Collection> = collection): Promise<NavigationData> {
    if (!updatedCollection) return useNuxtData<NavigationBlock['pages']>(`dl-navigation-${$collection}`);

    $collection = String(updatedCollection) as CollectionName;
    const cacheKey = `dl-navigation-${$collection}`;
    const cachedData = useNuxtData<NavigationBlock['pages']>(cacheKey);
    // Reuse SSR payload / in-memory cache — do not re-query during client hydration.
    if (cachedData.data.value && cachedData.data.value.length !== 0) return cachedData;
    if (!utilCollectionCheck($collection)) return { data: ref(undefined) };
    // Fetch navigation data
    const data = await utilCastItem<QueryCollectionNavigation>(queryCollectionNavigation)(
      $collection,
      // TODO: fix types
      utilCastItem<Array<keyof NavigationBlockExtends>>(['description']) as any,
    );
    cachedData.data.value = data;
    return { data: ref(data) };
  }
  /**
   * Fetches and flattens navigation data for the collection.
   *
   * @returns Flattened navigation data.
   */
  async function getFlatNavigationData(): Promise<NavigationData> {
    const flattenedNavigation: NavigationBlock['pages'] = [];
    if (!collection) return { data: ref([]) };

    const { data } = await getNavigationData();
    if (!data.value?.length) return { data: ref([]) };
    // Resolve iteration over all navigation items
    await utilAsyncMap(data.value, async (item: NavigationBlock['pages'][number]) => {
      if (item.children) await flattenNavigation(flattenedNavigation, item.children, item.title, item.icon);
      return item;
    });
    return { data: ref(flattenedNavigation) };
  }

  return {
    getNavigationData,
    getFlatNavigationData,
  };
}
/**
 * Flattens navigation items.
 * Recursively iterates over navigation children and flattens them into a single array.
 *
 * @param flattenedNavigation - Accumulator for flattened items.
 * @param child - Navigation items to flatten.
 * @param title - Section title to assign for the navigation item.
 * @param icon - Section icon to assign for the navigation item.
 */
async function flattenNavigation(
  flattenedNavigation: NavigationBlock['pages'],
  child: NavigationBlock['pages'],
  title: string,
  icon?: string,
) {
  await utilAsyncMap(child, async (item: NavigationBlock['pages'][number]) => {
    if (item.children) return await flattenNavigation(flattenedNavigation, item.children, item.title, item.icon);
    // Push flattened navigation item, with block icon.
    const $icon = icon ?? item.icon;
    flattenedNavigation.push({
      ...item,
      icon: $icon,
      title,
    });
  });
}
