import { utilCastItem, utilLogMessage } from '#exports';
import { dlConfig } from '#exports/server';
import { defu } from 'defu';
import { join } from 'path';
import { composeModuleMeta } from '../../meta';
import { alignStylesheetCredentials } from '../../nitro/critters';
import { hooks, routeRules } from '../../nitro/index';
import { sharedExternals } from '../../vite/plugins/initializeConfig';
import { rollupCustomOnWarn } from '../../vite/plugins/muteWarns';
import { defineDoclayerModule } from '../macros';

import type { RuntimeConfig } from '@vuehouse/dl/types';
import type { NitroConfig } from 'nitropack';

let isBuild = false;
const meta = composeModuleMeta({
  name: 'nitro-config-init',
});
/**
 * Nitro Config Init Module
 *
 * Initializes module-necessary server (Nitro) configuration.
 *
 * @license MIT
 * @author vue.house
 * @preserve
 */
export default defineDoclayerModule({
  meta,
  async setup(_, { nuxt, logger, options: { isDev, debug } }) {
    // @ts-ignore :: TODO: TS makes wrong interpretation of the same type, hooks can get the interface overwrite
    nuxt.hook('nitro:config', (nitroConfig: NitroConfig) => {
      // Try to set initial application Nitro configuration
      try {
        // Initialize Nitro configuration
        nitroConfig ??= {};
        // Inject custom meta to the Nitro config
        nitroConfig.$meta ??= {};
        nitroConfig.$meta.dl ??= { isDev };
        nitroConfig.alias ??= {};
        // Point Nitro at the generated Content virtuals so server code can import them.
        nitroConfig.alias['#content/manifest'] = join(nuxt.options.buildDir, 'content/manifest.ts');
        nitroConfig.alias['#content/components'] = join(nuxt.options.buildDir, 'content/components.ts');
        // Plugins are registered via addServerPlugin in nitroPluginHook, so the Nuxt context can be injected.
        nitroConfig.plugins ??= [];
        nitroConfig.errorHandler ??= join(dlConfig.dirs.nitro, 'handlers', `error.${isDev ? 'ts' : 'js'}`);
        nitroConfig.future ??= {};
        nitroConfig.future.nativeSWR ??= true;
        nitroConfig.esbuild ??= {};
        nitroConfig.esbuild.options ??= {};
        nitroConfig.esbuild.options.target ??= 'esnext';
        nitroConfig.externals ??= {};
        nitroConfig.externals.external ??= [];
        nitroConfig.externals.external.push(...sharedExternals);
        nitroConfig.externals.inline ??= [];
        // Include buildtime Nitro plugins
        nitroConfig.externals.inline.push('@nuxt/content', '@vuehouse/dl/dist/runtime/nitro/plugins');
        nitroConfig.prerender ??= {};
        nitroConfig.prerender.crawlLinks ??= true;
        nitroConfig.prerender.routes ??= [];
        nitroConfig.prerender.routes.push('/');
        nitroConfig.prerender.ignore ??= [];
        nitroConfig.prerender.ignore.push('/api/_doclayer/*');
        nitroConfig.prerender.autoSubfolderIndex ??= false;
        nitroConfig.prerender.failOnError = true;
        nitroConfig.output ??= {};
        // nitroConfig.output.publicDir ??= join(dlConfig.dirs.working, '.output/public');
        nitroConfig.rollupConfig ??= {};
        nitroConfig.rollupConfig.onwarn ??= rollupCustomOnWarn();
        nitroConfig.routeRules = defu(nitroConfig.routeRules ?? {}, routeRules);
        nitroConfig.hooks ??= {};
        nitroConfig.hooks = {
          ...hooks({ publicDir: nitroConfig.output?.publicDir, debug }),
          'prerender:done': () => {
            isBuild = true;
          },
          close: () => {
            if (isBuild) {
              isBuild = false;
              logger.success('🚀 All assets built successfully, app is ready for preview');
              logger.info('🚪 In a moment process will be terminated to avoid hanging');
              // Since Nitro build tends to hang from time to time, there is a process termination timeout.
              // Additionally, because Turborepo pipeline may failing Nuxt build script is set with `|| true' flag.
              return setTimeout(() => process.exit(0), Number(process.env.NITRO_BUILD_TIMEOUT) || 5_000);
            }
          },
        };
        return logger.success(utilLogMessage([`Nitro config initialized`]));
      } catch (error) {
        logger.warn(
          utilLogMessage([
            `Unable to initialize Nitro config | ${utilCastItem<Error>(error).message || 'Unknown error'}`,
            meta.name,
          ]),
        );
      }
    });
    nuxt.hook('nitro:init', (nitro) => {
      if (!nitro) return;
      // Inject Nitro runtime meta data; used by the internal modules.
      const runtimeConfig = utilCastItem<RuntimeConfig>(nuxt.options.runtimeConfig);
      runtimeConfig.$meta ??= {};
      runtimeConfig.$meta.nitro = {
        publicDir: nitro.options.output.publicDir,
        outputDir: nitro.options.output.dir,
      };
      nuxt.hook(
        'nitro:build:public-assets',
        async () => await alignStylesheetCredentials(nitro.options.output.publicDir),
      );
    });
  },
});
