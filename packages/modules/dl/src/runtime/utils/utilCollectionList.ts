/**
 * `utilCollectionList` utility function
 *
 * Returns a list of unique collection names from the path map registry.
 *
 * This function parses keys from the registry (e.g., "$docs-some-page")
 * and extracts the collection name (e.g., "blog") by removing the leading '$' and splitting by "-".
 *
 * @param pathMapRegistry - Path map registry.
 * @returns List of unique collection names.
 * @example
 * ```ts
 * const list = utilCollectionList({ '$docs-blog': 'blog', '$docs-news': 'news' });
 * console.log(list); // ['blog', 'news']
 * ```
 */
// TODO: fix types, should use AppConfig pathMap
export default function utilCollectionList(pathMapRegistry: Record<string, string>): string[] {
  return Object.keys(pathMapRegistry).reduce((acc: string[], key) => {
    // Remove the leading '$', then split on first '-'
    const resolvedKey = key.startsWith('$') ? key.slice(1) : key;
    const [collection] = resolvedKey.split('-') as [string];
    if (!acc.includes(collection)) acc.push(collection);
    return acc;
  }, []);
}
