import { utilBooleanString, utilCastItem } from '#exports';
import { dlConfig, modules, utilSafeImport } from '#exports/server';
import { addPlugin, addTypeTemplate, addVitePlugin, createResolver, defineNuxtModule, extendPages } from '@nuxt/kit';
import { composeModuleMeta } from './utils/meta';
import { registerDoclayerModules } from './utils/modules';
import { DL_DEV } from './utils/nitro';
import { plugins as vitePlugins } from './utils/vite';

import type { HookResult } from '@nuxt/schema';
import type { AppConfig, ModuleOptions, RuntimeConfig } from '@vuehouse/dl/types';

/**
 * DocLayer Module
 *
 * Initializes the DocLayer engine and all associates.
 * Injects components, composables, and utilities, and manages data loading as well as content resolution.
 *
 * @license AGPL
 * @author vue.house
 * @copyright vue.house
 * @preserve
 */
export default defineNuxtModule<Partial<ModuleOptions>>({
  meta: composeModuleMeta({ name: '@vuehouse/dl', configKey: 'dl' }),
  moduleDependencies: modules,
  defaults: {
    baseTimeout: 500,
    debug: utilBooleanString(process.env.DL_DEBUG) ?? false,
    isDev: utilBooleanString(DL_DEV),
    mdlConvert: true,
    rootPrep: true,
    sanitizeHTML: true,
    stripPrompts: true,
  } satisfies Partial<ModuleOptions>,
  async setup(moduleOptions, nuxt) {
    const { resolve: resolvePath } = createResolver(import.meta.url);

    /* CONFIGS */
    nuxt.options.runtimeConfig.dl = moduleOptions as RuntimeConfig['dl']; // server-only
    nuxt.hooks.hookOnce('module:before', async () => {
      nuxt.options.runtimeConfig.public.baseUrl ??=
        process.env.NUXT_PUBLIC_BASE_URL ??
        process.env.DL_META_DOMAIN ??
        `http://localhost:${process.env.PORT || 3000}`;
      const { config } = await utilSafeImport<{ config: AppConfig['dl'] }>(
        resolvePath(dlConfig.dirs.config, `app.client${moduleOptions.isDev ? '.ts' : '.js'}`),
        { ts: true },
      );
      nuxt.options.runtimeConfig.public.meta = { ...config.meta };
    });

    /* TYPES */
    addTypeTemplate({
      filename: 'doclayer/types.d.ts',
      getContents: () =>
        `export type AppConfig = (typeof import('../../app/app.config'))['default'] extends { dl?: infer Dl } ? Dl : never;`,
    });

    /* VITE */
    addVitePlugin(utilCastItem<Parameters<typeof addVitePlugin>[0]>(vitePlugins(moduleOptions as ModuleOptions)));

    /* INTERNAL MODULES :: HANDLES: CONFIGS, COMPONENTS, LAYOUT, TEMPLATES, INTERNALS, PLUGINS */
    await registerDoclayerModules(nuxt.options, moduleOptions.modules ?? []);

    /* PAGES */
    extendPages((pages) => {
      pages.unshift({
        name: 'index-page',
        path: '/',
        file: resolvePath('./runtime/pages/index.vue'),
      });
      pages.unshift({
        name: 'dynamic-page',
        path: '/:collection(.*)*',
        file: resolvePath('./runtime/pages/[...slug].vue'),
      });
    });

    /* PLUGINS */
    addPlugin({ src: resolvePath('./runtime/plugins/preventRedirect.client'), mode: 'client' });
    addPlugin({ src: resolvePath('./runtime/plugins/smoothScroll.client'), mode: 'client' });
    addPlugin({ src: resolvePath('./runtime/plugins/mergeAppConfigs.un') });
    addPlugin({ src: resolvePath('./runtime/plugins/muteRuntimeWarns.un') });
    addPlugin({ src: resolvePath('./runtime/plugins/setGlobalInstance.un') });
    addPlugin({ src: resolvePath('./runtime/plugins/setModuleOptions.server'), mode: 'server' });
  },
});

declare module '@nuxt/schema' {
  interface NuxtConfig {
    // @ts-ignore :: TS reports name conflicts
    dl?: Partial<Omit<ModuleOptions, 'sharedComponents'>>;
  }
  interface RuntimeConfig {
    // @ts-ignore :: TODO: TS makes wrong interpretation of the same type
    dl: ModuleOptions;
  }
  interface NuxtHooks {
    'render:html': (html: object) => HookResult;
  }
}

export type { DefineDoclayerModule, DefineDoclayerModuleInterface } from './utils/modules/macros';
