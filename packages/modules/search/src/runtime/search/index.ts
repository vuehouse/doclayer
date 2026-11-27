/**
 * CAUTION: CLIENT SIDE ONLY
 * This file resolves client-side logic, it's not a part of the backend module generation.
 * It will be injected into the final statically generated app.
 * @preserve
 */
import { computed, ref, toValue, watch } from 'vue';
import { useOptions } from '../composables/useOptions';
import { CACHE_STORE, fileNames, loggerTag, paths } from '../static';
import { postProcessor, resolveError, resolveFetch, timestamp, useLogger } from '../utils';

import type { IFuseOptions as FuseOptions, FuseResult } from 'fuse.js';
import type { ComputedRef, Ref } from 'vue';

/**
 * Resolves content search with Fuse.js.
 *
 * @param options - Fuse.js options.
 * @param data - Data to search in/from.
 * @returns Closure that accepts a query and returns computed ref of search results.
 */
export async function resolveSearch(options?: FuseOptions<string>, data?: Ref<string[]>) {
  const logger = useLogger();
  const { debug } = toValue(useOptions());
  const Fuse = (await import('fuse.js')).default || (await import('fuse.js'));
  let content: Ref<string[]>;
  // Check if data was passed by the User
  if (data) {
    content = data;
  } else {
    // Try to fetch and prepare static content data (built by the module).
    try {
      const staticContentData = await resolveFetch(
        `${paths.data}/${fileNames[debug?.compression ? 'content' : 'contentCompressed']}${timestamp}`,
        CACHE_STORE['content'],
      );
      if (!staticContentData) throw new Error('Static content data is not valid');
      content = ref(
        Object.entries(await staticContentData.json()).flatMap(
          ([key, value]) => `${key}: ${postProcessor(value as string, { code: false })}`,
        ),
      );
    } catch (error) {
      logger.warn(`${loggerTag}Error while fetching search data |`, resolveError(error));
      content = ref([]);
    }
  }

  const resolvedOptions = { ...fuseOptions, ...options };
  let fuseInstance = new Fuse(content.value, resolvedOptions);
  // Watch for changes to the content and recreate Fuse instance when needed
  watch(content, (newContent) => {
    fuseInstance = new Fuse(newContent, resolvedOptions);
  });
  return function (query: string) {
    return computed(() => fuseInstance.search(query));
  } as (query: string) => ComputedRef<FuseResult<string>[]>;
}
/**
 * Fuse options for the search.
 */
const fuseOptions = {
  // Disable scoring
  includeScore: false,
  // Adjust fuzziness: lower threshold = stricter matching
  threshold: 0.3,
  // Where in the string to start looking
  location: 10,
  // Maximum distance from the location for a match to be found
  distance: 1_000_000,
  // Require at least 3 characters to match to reduce noise
  minMatchCharLength: 3,
  // Sort results by best match score
  shouldSort: true,
} satisfies FuseOptions<string>;
