import { consola } from 'consola';

import type { ConsolaOptions } from 'consola';

/**
 * Creates a logger instance with Consola.
 *
 * @param tag - Tag to use for the logger
 * @param options - Options to use for the logger
 * @example
 * ```ts
 * const logger = initLogger('search', {
 *   level: 'info',
 * });
 * logger.info('Hello, world!');
 * ```
 */
function initLogger(tag: string, options?: ConsolaOptions) {
  return tag ? consola.create(options ?? {}).withTag(tag) : consola.create(options ?? {});
}
// TODO [next]: replace with core one
export const useLogger = (options?: ConsolaOptions) => initLogger('dl-search', options);
