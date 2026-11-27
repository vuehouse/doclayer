/** Cookie serialization options passed to `document.cookie`. */
type CookieOptions = Record<string, string | number | boolean | undefined>;

/**
 * Checks (simply) if the item is an object.
 *
 * @param item - The item to check.
 * @returns Whether the item is an object.
 */
export function isObject(item: any): item is Record<string, any> {
  return item && typeof item === 'object' && !Array.isArray(item);
}
/**
 * Deep merge two objects.
 *
 * @param target - Target object to merge into.
 * @param sources - Sources objects to merge from.
 * @returns The merged object.
 */
export function mergeConfigs<Drop extends string = string>(
  config: { drop: (Drop | undefined)[] } = { drop: [] },
  target: object | undefined,
  ...sources: any[]
): Record<string, any> {
  if (!sources.length) return target || {};

  const source = sources.shift();
  if (isObject(target) && isObject(source)) {
    for (const key in source) {
      // Use key from sources if it's in the drop list
      if (config.drop.includes(key as Drop)) {
        target[key] = source[key];
        continue;
      }
      if (Array.isArray(source[key]) && Array.isArray(target[key])) {
        target[key] = [...new Set([...target[key], ...source[key]])];
      } else if (isObject(source[key])) {
        if (!target[key]) Object.assign(target, { [key]: {} });
        mergeConfigs(config, target[key], source[key]);
      } else {
        Object.assign(target, { [key]: source[key] });
      }
    }
  }
  return mergeConfigs(config, target, ...sources);
}
/** Gzip function type. */
type Gzip = typeof import('node:zlib').gzip;
/**
 * Async GZIP function
 *
 * @param input - Input to compress.
 * @returns Compressed buffer.
 */
// TODO: make it global, universal
export async function asyncGZIP(input: Buffer | string, gzip: Gzip) {
  return new Promise<Buffer>((resolve) => {
    gzip(input, (err, result) => {
      if (err) throw new Error(err.message);
      resolve(result!);
    });
  });
}
/**
 * Reads a cookie from the document.
 *
 * @param name - Name of the cookie to read.
 */
export function readCookie(name: string): string | undefined {
  return document.cookie
    .split('; ')
    .find((cookie) => cookie.startsWith(`${name}=`))
    ?.split('=')
    ?.at(1);
}
/**
 * Writes a cookie to the document.
 *
 * @param name - Name of the cookie to write.
 * @param value - Value of the cookie to write.
 * @param options - Options for the cookie.
 */
export function writeCookie(name: string, value: string, options: CookieOptions = {}) {
  document.cookie = `${name}=${value}; ${Object.entries(options)
    .map(([key, value]) => `${key}=${value}`)
    .join('; ')}`;
}
/**
 * Deletes a cookie from the document.
 *
 * @param name - Name of the cookie to delete.
 */
export function deleteCookie(name: string) {
  document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;`;
}
