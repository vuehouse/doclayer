import { addPlugin, createResolver, defineNuxtModule } from '@nuxt/kit';
import pkg from '../package.json';
import { exclusions } from './runtime/static';
import { useLogger } from './runtime/utils/logger';
import { mergeConfigs } from './runtime/utils/tools';

import type { LocaleRuntimeConfig, ModuleDependencyGraph, ModuleOptions } from '@vuehouse/dl-search/types';

const initialDebug = (value: boolean = false): ModuleOptions['debug'] => ({
  mint: true,
  parser: value,
  assistant: value,
  compression: value,
});
/**
 * Default module options type.
 *
 * Extends {@link ModuleOptions} and ensures that the `assistant.model` and `assistant.embedding`
 * properties are non-nullable.
 */
// TODO: use `KeyPartial` to distinguish required items from optional ones (as an user interface).
// export type ModuleOptions = DefaultModuleOptions & {
//   assistant: {
//     model: NonNullable<DefaultModuleOptions['assistant']>['model'];
//     embedding: NonNullable<DefaultModuleOptions['assistant']>['embedding'];
//   };
// };
const defaultOptions = {
  _buildTimestamp: Date.now(),
  collections: ['docs'],
  assistant: {
    enabled: false,
    contentTopK: 3,
    contextTopK: 3,
    preciseContext: false,
    extractContextFrom: 'section',
    model: {
      type: 'local',
      config: {
        modelProcessedAnswer: true,
      },
    },
    embedding: {
      model: 'e5',
    },
  },
  exclusions,
  record: false,
  debug: initialDebug(),
  iterations: {
    current: 0,
    total: 0,
  },
} satisfies ModuleOptions;
/**
 * DocLayer Search Module
 *
 * Provides searching content in Nuxt apps, also with AI Assistant.
 *
 * @license MIT
 * @author vue.house
 * @copyright vue.house
 * @preserve
 */
export default defineNuxtModule<ModuleOptions<boolean>>({
  meta: {
    name: pkg.name,
    configKey: 'dlSearch',
    author: 'vue.house',
    version: pkg.version,
    compatibility: {
      nuxt: '>=3.16.0',
    },
  },
  async setup(moduleOptions, nuxt) {
    if (nuxt.options._prepare) return;

    const { resolve: resolvePath } = createResolver(import.meta.url);
    const isDev = import.meta.dev || nuxt.options.dev;
    const logger = useLogger();
    // Merge module options with defaults
    const config: typeof moduleOptions = mergeConfigs<'collections'>(
      {
        drop: [
          Array.isArray(moduleOptions.collections) && moduleOptions.collections.length >= 0 ? 'collections' : undefined,
        ],
      },
      defaultOptions,
      moduleOptions,
    );
    if (typeof moduleOptions.debug === 'boolean') config.debug = initialDebug(moduleOptions.debug);
    if (!isDev) config.debug = initialDebug(false);
    nuxt.options.runtimeConfig.dlSearch = config;
    nuxt.options.runtimeConfig.public.dlSearch = config;
    // Dynamically import dependencies, only server-side.
    const { jsonrepair } = await import('jsonrepair');
    const { parse, stringify } = (await import('json5')).default || (await import('json5'));
    const { Parser } = (await import('node-sql-parser')).default || (await import('node-sql-parser'));
    const { copyFile, readFile, writeFile, cp, rm, stat, mkdir, readdir, appendFile } =
      await import('node:fs/promises');
    const { gzip } = await import('node:zlib');
    // Build dependencies object (waterfall)
    const deps = {
      defu: mergeConfigs,
      jsonrepair,
      parse,
      stringify,
      Parser,
      copyFile,
      readFile,
      writeFile,
      appendFile,
      cp,
      rm,
      stat,
      mkdir,
      readdir,
      gzip,
      nuxt,
      logger,
      resolvePath,
    } satisfies ModuleDependencyGraph;
    // Add plugins and imports
    addPlugin({ src: resolvePath('runtime/plugins/setMeta.client'), mode: 'client' });
    addPlugin({ src: resolvePath('runtime/plugins/setOptions.un') });
    // Optimize dependencies
    nuxt.options.vite.optimizeDeps ||= {};
    nuxt.options.vite.optimizeDeps.exclude ||= [];
    nuxt.options.vite.optimizeDeps.exclude.push('@huggingface/transformers', 'fuse.js');

    nuxt.hook('app:templatesGenerated', async () => {
      const { iterations } = config;
      // Check if Module runs are greater than given number, if so, exit the module.
      if (!iterations || iterations.current > iterations.total) return;
      // Content writes database.compressed.mjs during nitro:config, after the first templates pass.
      // A clean build has no leftover file, so wait for a non-empty dump and keep this iteration available until then.
      const manifestAlias = nuxt.options.alias['#content/manifest'];
      const databaseDir = typeof manifestAlias === 'string' ? manifestAlias.split('/manifest.ts')[0] : '';
      if (!databaseDir) return;
      const databaseStats = await deps
        .stat(deps.resolvePath(databaseDir, 'database.compressed.mjs'))
        .catch((): null => null);
      if (!databaseStats?.isFile() || databaseStats.size === 0) return;

      iterations.current++;
      const server = await import('./runtime/server');
      await server.default(deps);
    });
  },
});

declare module '@nuxt/schema' {
  interface NuxtConfig {
    // @ts-ignore :: TS reports name conflicts
    dlSearch?: Omit<ModuleOptions, 'debug'> & {
      debug?: Omit<NonNullable<ModuleOptions['debug']>, 'mint'> | boolean;
    };
  }
  interface RuntimeConfig {
    dlSearch: ModuleOptions<boolean>;
  }
  interface PublicRuntimeConfig {
    dlSearch: ModuleOptions<boolean>;
    locale: LocaleRuntimeConfig;
  }
}

export type { ModuleOptions };
