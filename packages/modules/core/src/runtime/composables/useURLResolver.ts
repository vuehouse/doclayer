import { useRuntimeConfig } from '#app';
import utilCastItem from '../utils/utilCastItem';

/**
 * `useURLResolver` composable
 *
 * Resolves a given "URL" to an absolute URL.
 *
 * - If the URL starts with a `/`, it is considered absolute.
 * - If it does not, it is prefixed with the base URL from the environment.
 * - If the URL starts with `https://` or `http://`, it is returned as is.
 * - If a hash or path is provided, it is appended to the end of the URL.
 *
 * @param url - URL to convert.
 * @param path - Optional URL path fragment to append.
 * @param hash - Optional URL hash fragment to append.
 * @template T - Type of the path.
 * @returns Resolved absolute path.
 * @example
 * ```ts
 * const url = useURLResolver('https://example.com');
 * console.log(url); // https://example.com
 * ```
 * @example
 * ```ts
 * const url = useURLResolver('https://example.com', '/path');
 * console.log(url); // https://example.com/path
 * ```
 * @example
 * ```ts
 * const url = useURLResolver('https://example.com', '/path', '#section');
 * console.log(url); // https://example.com/path#section
 * ```
 */
// TODO [next]: resolve case when it's a hash only link
export default function useURLResolver<T extends string | undefined = string>(url: T, path?: string, hash?: string): T {
  const {
    public: { baseUrl },
  } = useRuntimeConfig();
  // Resolve initials
  if (!url || url.length === 0) return utilCastItem<T>(baseUrl || '/');
  if (/^https?:\/\//.test(utilCastItem<string>(url)) || utilCastItem<string>(url).startsWith('/')) {
    return resolvePathOrHash(url, path, hash) as T;
  }
  // Resolve base path
  const basePath = ((baseUrl as string).endsWith('/') ? baseUrl : `${baseUrl}/`) || '/';
  // Return final path with hash resolving if provided
  return `${basePath}${resolvePathOrHash(url, path, hash!)}` as T;
}
/**
 * Appends a path and/or hash fragment(s) to a given URL.
 *
 * @param url - Base URL/Path to append the hash to.
 * @param hash - Hash fragment to append (with or without leading '#').
 * @param path - Path fragment to append.
 * @returns Resulting path with hash appended, if provided.
 */
function resolvePathOrHash(url: string, path?: string, hash?: string): string {
  let result = url ?? '';
  if (path && typeof path === 'string') {
    if (result.endsWith('/') && path.startsWith('?')) result = result.slice(0, -1);
    result += path.startsWith('?') ? path : path.startsWith('/') || result.endsWith('/') ? path : '/' + path;
  }
  if (hash && typeof hash === 'string') {
    if (result.endsWith('/')) result = result.slice(0, -1);
    result += hash.startsWith('#') ? hash : `#${hash}`;
  }
  return result;
}
