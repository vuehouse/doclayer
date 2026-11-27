import { utilLogger, utilWarnPatternCheck } from '#exports';
import { defineNitroErrorHandler, useRuntimeConfig } from 'nitropack/runtime';

/**
 * Creates a custom Nitro error/warn handler.
 */
export default defineNitroErrorHandler(async (error, event) => {
  if (utilWarnPatternCheck(error.message)) return;
  if (useRuntimeConfig().dl.debug) {
    if (error) utilLogger.error('Nitro Error:', error);
    if (event && process.env.NITRO_EVENTS === 'true') utilLogger.info('Nitro Event:', event);
  }
});
