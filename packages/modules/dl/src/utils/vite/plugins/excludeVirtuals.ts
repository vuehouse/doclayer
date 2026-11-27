import { dlConfig } from '#exports/server';

import type { Plugin } from 'vite';

/**
 * `excludeVirtuals` Vite plugin
 *
 * Excludes virtual paths from the build/dev process.
 *
 * To avoid duplicating certain file generations, and because the module cannot directly access files added by modules
 * (via the `addTemplate` utility) to the final application's resources, a mechanism using virtual paths (`:dl-virtual:/`)
 * is used. These virtual paths are replaced with the actual working directory paths relative to the final application,
 * and then treated as non-existent imports during the Nitro/Rollup build or dev process
 * (handled by the `rollupCustomOnWarn` function).
 *
 * @example import(':dl-virtual:/path/to/file')
 * @returns Vite Plugin
 * @preserve
 */
export default function excludeVirtualsPlugin(): Plugin {
  return {
    name: '@vuehouse/vite:exclude-doclayer-virtuals',
    enforce: 'pre',
    transform(code) {
      if (code.includes(':dl-virtual:')) {
        // Replace any dynamic :dl-virtual:/{name}.mjs import with working directory
        return code.replace(/:dl-virtual:/g, dlConfig.dirs.working);
      }
      return null;
    },
  };
}
