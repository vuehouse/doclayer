import { utilCastItem, utilLogMessage } from '#exports';
import { dlConfig, utilSafeImport } from '#exports/server';
import { composeModuleMeta } from '../../meta';
import { addTemplates } from '../../nitro';
import { defineDoclayerModule } from '../macros';
import { resolveLocaleConfig } from './helpers';

import type { AppConfig, Module, RuntimeConfig } from '@vuehouse/dl/types';

const meta = composeModuleMeta({
  name: 'locale-resolve',
});
/**
 * Locale Registry Resolve Module
 *
 * Checks `dl.locale` codes against ISO 639-1 and writes `.nuxt/doclayer/locale.json`.
 * Markdownlint reads that file instead of parsing `app.config.ts`.
 *
 * @license MIT
 * @author vue.house
 * @preserve
 */
export default defineDoclayerModule({
  meta,
  async setup(kit, { nuxt, logger, resolvePath, runtimeLoc, isModule, options }) {
    const isModuleContext = await isModule;
    const localeConfig = await utilSafeImport<Module<AppConfig>>(
      resolvePath(dlConfig.dirs.working, 'app', 'app.config.ts'),
      { source: meta.name, ts: true, silent: true },
    );
    if (!localeConfig && !isModuleContext) {
      logger.warn(utilLogMessage([`Could not read app.config.ts. Writing the default locale registry.`]));
    }
    // Try to generate the locale registry, further adding it to the build folder.
    try {
      const publicRuntimeConfig = utilCastItem<RuntimeConfig['public']>(nuxt.options.runtimeConfig.public);
      const resolvedLocaleConfig = resolveLocaleConfig(localeConfig?.default?.dl?.locale);
      publicRuntimeConfig.locale = resolvedLocaleConfig.config;
      resolvedLocaleConfig.warnings.forEach((warning) => logger.warn(utilLogMessage([warning])));

      kit.addRouteMiddleware(
        {
          name: 'dl-locale',
          path: resolvePath(`${runtimeLoc}/nitro/middleware/locale${options.isDev ? '.ts' : '.js'}`),
          global: true,
        },
        { prepend: true },
      );
      await addTemplates(
        [
          {
            write: true,
            filename: 'doclayer/locale.json',
            getContents: () =>
              JSON.stringify({ ...resolvedLocaleConfig.registry, config: resolvedLocaleConfig.config }),
            options: {
              addToImports: false,
            },
          },
        ],
        isModuleContext,
      );
      logger.success(utilLogMessage([`Locale registry generated`]));
    } catch (error) {
      logger.warn(
        utilLogMessage([
          `Failed to generate locale registry: ${utilCastItem<Error>(error).message || 'Unknown error'}`,
          meta.name,
        ]),
      );
    }
  },
});
