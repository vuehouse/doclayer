import { utilLogMessage } from '#exports';
import { dlConfig, utilSafeImport } from '#exports/server';
import { composeModuleMeta } from '../../meta';
import { addTemplates } from '../../nitro';
import { defineDoclayerModule } from '../macros';
import { resolveLocaleConfig } from './helpers';

import type { AppConfig, Module } from '@vuehouse/dl/types';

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
  async setup(_, { logger, resolvePath, isModule }) {
    const isModuleContext = await isModule;
    const imported = await utilSafeImport<Module<AppConfig>>(
      resolvePath(dlConfig.dirs.working, 'app', 'app.config.ts'),
      { source: meta.name, ts: true, silent: true },
    );
    if (!imported && !isModuleContext) {
      logger.warn(utilLogMessage([`Could not read app.config.ts. Writing the default locale registry.`]));
    }
    const resolved = resolveLocaleConfig(imported?.default?.dl?.locale);
    if (resolved.warnings.length !== 0) {
      resolved.warnings.forEach((warning) => logger.warn(utilLogMessage([warning])));
    }
    await addTemplates(
      [
        {
          write: true,
          filename: 'doclayer/locale.json',
          getContents: () => JSON.stringify(resolved.registry),
          options: {
            addToImports: false,
          },
        },
      ],
      isModuleContext,
    );
    logger.success(utilLogMessage([`Locale registry generated`]));
  },
});
