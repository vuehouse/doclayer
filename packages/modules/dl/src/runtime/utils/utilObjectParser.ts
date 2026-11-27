import { utilCastItem } from '#exports';

/**
 * `utilObjectParser` utility function
 *
 * Converts an Object (Proxies and any other type of object) to a plain, parsed object.
 * Handles strings, arrays, Maps, Sets, and circular references.
 *
 * @param input - The value to convert (potentially Proxy Object).
 * @param bucket - Internal WeakMap to track circular references.
 * @template T - Type of the input value (unknown).
 * @template R - Type of the returned value (unknown).
 * @returns The plain object representation.
 * @example
 * ```ts
 * const obj = utilObjectParser({ name: 'John', age: 30 });
 * console.log(obj); // { name: 'John', age: 30 }
 * ```
 */
// TODO [next]: add try/catch - test with {"dynamic": {{$doc.utilityName}} }, without quotes inside
export default function utilObjectParser<T = unknown, R = unknown>(
  input: T,
  bucket: WeakMap<WeakKey, unknown> = new WeakMap(),
) {
  // Handle string objects
  if (typeof input === 'string' && (input as string).startsWith('{')) {
    let cleanedInput = utilCastItem<string>(input).trim().replace(/'/g, '"');
    // Remove double/single quotes before opening curly bracket, e.g. '"{ ... }"' => '{ ... }'
    if (cleanedInput.match(/^(['"])\{[\s\S]*\}\1$/)) cleanedInput = cleanedInput.slice(1, -1);
    return JSON.parse(cleanedInput) as R;
  }
  // Handle primitives and functions
  if (
    input === null ||
    typeof input !== 'object' ||
    typeof input === 'function' ||
    input instanceof Date ||
    input instanceof RegExp ||
    input instanceof String === false
  ) {
    return input as any;
  }
  // Handle circular references
  if (bucket.has(input)) {
    return bucket.get(input);
  }
  // Handle Array(s)
  if (Array.isArray(input)) {
    const arr: any[] = [];
    bucket.set(input, arr);
    // Array structure: `[10, 20]`
    input.forEach((item, iterator) => {
      arr[iterator] = utilObjectParser<any[]>(item, bucket);
    });
    return arr as T;
  }
  // Handle Map(s)
  if (input instanceof Map) {
    const obj: Record<any, any> = {};
    bucket.set(input, obj);
    // Map structure: `[['a', 1], ['b', 2]]`
    input.forEach((value, key) => {
      obj[key] = utilObjectParser(value, bucket);
    });
    return obj;
  }
  // Handle Set(s)
  if (input instanceof Set) {
    const array: any[] = [];
    bucket.set(input, array);
    // TODO [next][blog]: write about different handlings of forEach, for different data formats/types
    input.forEach((value) => array.push(utilObjectParser(value, bucket)));
    return array as T;
  }
  // Handle plain objects and Proxies
  const output: Record<any, any> = {};
  bucket.set(input, output);
  // Gather all keys, including non-enumerable and symbol keys
  const keys = [...Object.keys(input), ...(Object.getOwnPropertySymbols(input) as any[])];
  // Iterate over all item by keys collection
  for (const key of keys) {
    try {
      output[key] = utilObjectParser((input as any)[key], bucket);
      // eslint-disable-next-line no-empty
    } catch {} // skip property if it cannot be accessed
  }
  // Iterate over any enumerable properties not returned by keys parsing
  // Resolve any of the Proxy edge cases
  for (const key in input as any) {
    if (!(key in output)) {
      try {
        output[key] = utilObjectParser((input as any)[key], bucket);
        // eslint-disable-next-line no-empty
      } catch {}
    }
  }
  return output as R extends unknown ? T : R;
}
