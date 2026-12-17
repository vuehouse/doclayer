import { utilCastItem } from '#imports';
import { ref } from 'vue';

import type { PageCollections } from '@nuxt/content';
import type { Ref } from 'vue';
import type { RouteLocationNormalizedLoaded } from 'vue-router';

/**
 * `utilCollectionName` utility function
 *
 * Reads the Collection name from the current route.
 * Saves the Collection name within the reactive state.
 *
 * @param route - Route object.
 * @param routesWildcard - Array of route names to ignore when checking for collection name.
 * @template Collection - Collection names.
 * @returns Collection name.
 */
export default async function utilCollectionName<Collection extends string = keyof PageCollections>(
  route: RouteLocationNormalizedLoaded | null,
  routesWildcard: Array<RouteLocationNormalizedLoaded['name']> = ['index'],
): Promise<Ref<Collection | undefined>> {
  if (!route) return ref(undefined);

  const { matched: routeMatchers, name: routeName, query: routeQuery, params: routeParams } = route;
  // Set/get default collection state
  const collection = ref<Collection>();
  !collection.value &&
    (await Promise.all(
      routeMatchers.map((match) => {
        if (match?.path.includes(':slug') && !collection.value) {
          const [routeExtractedName] = routeName!.toString().split('-slug');
          const [pathExtractedName] = match.path.split(':slug');
          const nameFromPath = pathExtractedName!.replace(/\//g, '');
          // If slug-based collection name is not defined, return the collection name from the route query.
          if (!nameFromPath || !routeExtractedName) return routeQuery.collection as string;
          if (routeExtractedName === nameFromPath) {
            // Assign the collection name to the collection ref (dynamic), and state.
            utilCastItem<Ref<string | undefined>>(collection).value = nameFromPath;
            // useState('dl-collection', () => collection.value);
          }
        }
        return;
      }),
    ));
  if (!collection.value) {
    const [nameFromParams] = (routeParams.collection || []) as [string | undefined];
    // Assign the collection name to the collection ref (dynamic). Check if collection name has valid name.
    utilCastItem<Ref<string | undefined>>(collection).value = !nameFromParams?.match(/[^a-zA-Z0-9_-]/g)
      ? nameFromParams
      : undefined;
  }
  if (!collection.value && !routesWildcard.includes(routeName!)) return ref(undefined);

  return collection;
}
