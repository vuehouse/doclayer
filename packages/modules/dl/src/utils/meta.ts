import pkg from '../../package.json';

import type { ModuleMeta } from 'nuxt/schema';

/** Configuration for the metaComposer function. */
export type MetaComposerConfig = Omit<ModuleMeta, 'name'> & { name: string };

/**
 * Generates meta information for a DocLayer Nuxt module(s).
 *
 * @param config - Configuration object containing the name and configKey of the module.
 * @param config.name - Name of the module.
 * @param config.configKey - Configuration key for the module.
 * @param config.version - Optional version of the module.
 * @param config.author - Optional author of the module.
 * @returns Meta information for the module.
 */
export function composeModuleMeta({ name, configKey, version }: MetaComposerConfig): MetaComposerConfig {
  return {
    name: name || pkg.name,
    configKey,
    author: 'vue.house',
    version: version || pkg.version,
    compatibility: {
      nuxt: '>=4.0.0',
    },
  };
}
