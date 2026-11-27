import { consola, type ConsolaOptions, type LogType, type InputLogObject } from 'consola';

// Define default application tag
let tag = (process.env.DL_TAG || 'doclayer')
  .replace(/[^a-z0-9]/g, '')
  .toLowerCase()
  .trim();
/**
 * Creates a logger instance using/with `consola`.
 *
 * CAUTION: Don't use this utility on server, as console writes to stderr, which can be cut by the server runtime.
 *
 * @param options - Optional Consola options to customize the logger.
 * @returns A logger instance.
 */
function loggerInstance(
  options: ConsolaOptions = {
    ...consola.options,
    types: Object.fromEntries(
      Object.entries(consola.options.types).map(([key, value]) => [key, { ...value, tag }]),
    ) as Record<LogType, InputLogObject>,
  },
) {
  const loggerInstance = consola.create(options || {});
  return () => loggerInstance;
}
// Initialize logger instance (globally)
export const logger = ($tag?: string) => {
  tag = $tag || tag;
  return loggerInstance();
};
export default logger(tag)();
