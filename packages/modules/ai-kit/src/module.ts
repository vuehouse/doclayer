import { addComponentsDir, addImportsSources, createResolver, defineNuxtModule } from '@nuxt/kit';
import { logger } from '@vuehouse/dl-core/exports';
import { readFile } from 'node:fs/promises';
import pkg from '../package.json';
import { injectHost } from './utils/injectHost';

import type { Nuxt } from '@nuxt/schema';

export type ModuleOptions = {
  /**
   * Whether the module is enabled.
   *
   * @private
   */
  readonly enabled: boolean;
};

/**
 * DocLayer AI Kit Module
 *
 * Provides AI Kit for DocLayer applications.
 *
 * @license VUEHOUSE-DLESPL
 * @author vue.house
 * @copyright vue.house
 * @preserve
 */
export default defineNuxtModule<Partial<ModuleOptions>>({
  meta: {
    name: pkg.name,
    configKey: 'dlAiKit',
    version: pkg.version,
    compatibility: {
      nuxt: '>=4.0.0',
    },
  },
  async setup(_, nuxt: Nuxt) {
    const loggerInstance = logger('dl-ai-kit');
    const utilLogger = loggerInstance();
    // @ts-ignore :: compiler may scream for a different preset
    const { resolve: resolvePath } = createResolver(import.meta.url);
    // Inject host dependencies
    injectHost(nuxt, pkg.name, resolvePath('..'));
    // Enable module for further UI resolving
    const config = true;
    nuxt.options.runtimeConfig.dlAiKit = config;
    nuxt.options.runtimeConfig.public.dlAiKit = config;
    try {
      addComponentsDir({
        path: resolvePath(`./runtime/components`),
        prefix: 'DlAi',
        pattern: '*.vue',
      });

      // Check the module context to deliver rest of the dependencies
      // TODO: use common resolver provided by the core package
      (await readFile(resolvePath(process.cwd(), './nuxt.config.ts'), 'utf8').then(
        () => false,
        () => true,
      )) &&
        addImportsSources([
          {
            from: '@vuehouse/dl-core/utils',
            imports: [
              'utilLogger',
              'utilAsyncMap',
              'utilCastItem',
              'utilLogMessage',
              'utilMDtoHAST',
              'utilSlugGen',
              'utilUID',
              'utilShortcut',
            ],
          },
          {
            from: '@vuehouse/dl-core/composables',
            imports: ['useLocalDB', 'useURLResolver'],
          },
        ]);
      utilLogger.success('Module initialized successfully');
    } catch (error) {
      utilLogger.warn('Failed to add components', error);
    }
  },
});

declare module '@nuxt/schema' {
  interface NuxtConfig {
    // @ts-ignore :: TS reports name conflicts
    dlAiKit?: ModuleOptions;
  }
  interface RuntimeConfig {
    dlAiKit: boolean | ModuleOptions;
  }
}

export type { AssistantSession } from './runtime/composables/assistant/useAssistantSession';
