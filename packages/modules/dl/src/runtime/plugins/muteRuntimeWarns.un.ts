import { defineNuxtPlugin, useCurrentInstance, utilLogger, utilObjectParser, utilWarnPatternCheck } from '#imports';

/**
 * `muteRuntimeWarns` plugin
 *
 * Mutes selected warnings in the runtime (from Vue & Nuxt).
 *
 * @param nuxtApp - Nuxt app instance.
 * @returns Muted runtime warnings.
 */
export default defineNuxtPlugin({
  name: 'doclayer:mute-runtime-warns',
  setup(nuxtApp) {
    // Set the overridden Vue warn handler
    nuxtApp.vueApp.config.warnHandler = setCustomWarnHandler;
    const originalWarn = console.warn;
    console.warn = async (...args) => {
      const messages = args;
      // Suppress only Chrome DevTools warnings
      await Promise.allSettled(
        messages.map(async (message) => {
          if (utilWarnPatternCheck(message.toString())) return Promise.reject();
        }),
      ).then((results) => {
        // Check if any of the results were rejected
        if (results.some((result) => result.status === 'rejected')) return;
        // Log all the rest of the warnings, return original handler
        originalWarn(...args);
      });
    };
  },
});
/**
 * Handles the warning messages (from Vue & Nuxt).
 *
 * @param message - Warning message.
 * @param instance - Vue instance.
 * @param trace - Stack trace.
 * @returns Updated warn handler.
 */
function setCustomWarnHandler(message: string, instance: unknown, trace: string) {
  if (utilWarnPatternCheck(message)) return;

  const { $instance } = useCurrentInstance();
  const _instance =
    ($instance?.type?.__name === 'UiWrapper' ? 'UiWrapper' : $instance?.parent?.type?.__name) ?? 'Unknown Instance';
  // const tag = appConfig?.meta.tag.toLowerCase() || 'doclayer';
  return utilLogger.warn(message, '\n', (instance && utilObjectParser(instance)) || _instance || '', '\n', trace || '');
}
