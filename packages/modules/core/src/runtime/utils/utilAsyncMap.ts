import { utilLogMessage, utilLogger } from './';

/**
 * `utilAsyncMap` utility function
 *
 * Maps over an array asynchronously using a callback function.
 * Catches and logs an error if the callback function throws an error (as of the `Promise.all` method).
 *
 * @param array - Array to map over.
 * @param callback - Callback function to apply to each item. Can be async, can use index.
 * @returns Promise that resolves to an array of results.
 * @template T - Type of the items in the array.
 * @template Result - Result type.
 * @example
 * const result = await utilAsyncMap([1, 2, 3], async (item, index) => {
 *   return item * index + 1;
 * });
 * console.log(result); // [1, 3, 7]
 */
export default async function utilAsyncMap<T, Result = void>(
  array: T[],
  callback: (item: T, index: number) => Result | Promise<Result>,
): Promise<Awaited<Result>[]> {
  return Promise.all(array.map(callback)).catch((error) => {
    utilLogger.warn(utilLogMessage([`Failed to map over array: ${error}`, 'utilAsyncMap', 'doclayer']));
    return [];
  });
}
