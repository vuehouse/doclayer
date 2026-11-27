import { defineNuxtPlugin, useRuntimeConfig, useModuleOptions } from '#imports';

/**
 * `setModuleOptions` server plugin
 *
 * Saves the module options to the state.
 */
export default defineNuxtPlugin({
  name: 'doclayer:set-module-options',
  setup() {
    const moduleOptions = useRuntimeConfig().dl;
    // Save module options data to the state
    // @ts-ignore :: TODO: fix type error
    useModuleOptions().value = moduleOptions!;
  },
});
