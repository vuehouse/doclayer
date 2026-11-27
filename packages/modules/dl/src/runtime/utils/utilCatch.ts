/**
 * `utilCatch` utility function
 *
 * Catches errors and returns dedicated states.
 *
 * @param callback - Callback function to catch errors from.
 * @param config - Configuration object (optional).
 * @param config.toUndefined - Whether to return undefined if an error occurs.
 * @param config.toError - Whether to return an error object if an error occurs.
 * @param config.errorMessage - Error message to return if an error occurs.
 * @returns The result of the callback, `undefined` or an `Error` object.
 * @example
 * ```ts
 * const result = await utilCatch(() => {
 *   return 'Hello, world!';
 * }, { toUndefined: true });
 * console.log(result); // undefined if failed
 * console.log(result); // 'Hello, world!' if successful
 * ```
 *
 * TODO: use universal error handler / resolver
 */
export async function utilTryCatch<T extends void | undefined | Error>(
  callback: () => Promise<T>,
  config?: { toUndefined?: boolean; toError?: boolean; errorMessage?: string },
): Promise<T | undefined | Error> {
  try {
    return await callback();
  } catch (error) {
    if (config?.toUndefined) return undefined;
    if (config?.toError) {
      return new Error(config?.errorMessage || (error instanceof Error ? error.message : String(error)));
    }
    throw error;
  }
}
