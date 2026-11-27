import {
  defineNuxtPlugin,
  useAppConfig,
  utilLogMessage,
  utilWarnPatternCheck,
  utilCastItem,
  utilLogger,
} from '#imports';

import type { GlobalInstance } from '../types';

/**
 * `globalInstance` plugin
 *
 * Initializes a global instance to hold the DocLayer configs and tooling.
 */
export default defineNuxtPlugin({
  name: 'doclayer:set-global-instance',
  enforce: 'post',
  async setup() {
    utilCastItem<GlobalInstance>(globalThis).__DL__ = {
      appConfig: useAppConfig(),
      adapterData: { newsletter: {}, analytics: {} },
      utils: {
        utilLogger,
        utilCastItem,
        utilLogMessage,
        utilWarnPatternCheck,
      } satisfies GlobalInstance['__DL__']['utils'],
      ...utilCastItem<any>(globalThis).__DL__,
    };
  },
});
