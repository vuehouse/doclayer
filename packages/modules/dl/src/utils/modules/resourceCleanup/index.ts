import { utilAsyncMap, utilCastItem, utilLogMessage } from '#exports';
import { dlConfig } from '#exports/server';
import { rm, stat } from 'node:fs/promises';
import { composeModuleMeta } from '../../meta';
import { defineDoclayerModule } from './../macros';

const meta = composeModuleMeta({
  name: 'resource-cleanup',
});
/**
 * Resource Cleanup Module
 *
 * Removes generated resources for the fresh startup.
 *
 * @license MIT
 * @author vue.house
 */
export default defineDoclayerModule({
  meta,
  async setup(_, { resolvePath, nuxt, logger, isModule, options }) {
    const isModuleContext = await isModule;
    // Try to clean resources
    try {
      logger.info(utilLogMessage(['Resource cleanup']));

      const prepare = nuxt.options._prepare;
      const resolvedRootPrep =
        (typeof options.rootPrep === 'object' && options.rootPrep.configs) ||
        (typeof options.rootPrep === 'boolean' && options.rootPrep);

      const resources: [
        /**
         * Sets the final resource destination.
         * Can be used as a single file or directory
         */
        Destination: string,
        /**
         * Whether to execute the cleanup.
         * It can rely on the initialization area (app or module).
         */
        Execution?: boolean,
      ][] = [
        ['content.config.ts', prepare && (resolvedRootPrep ?? true)],
        ['.nuxt/doclayer', prepare],
        ['.data/content', !prepare], // clean content data to force fresh parsing
        ['app', isModuleContext],
      ];
      await utilAsyncMap(resources, async ([dest, exec]) => {
        if (!exec) return;
        const fullPath = resolvePath(dlConfig.dirs.working, dest);
        try {
          const stats = await stat(fullPath);
          if (stats.isDirectory() || stats.isFile()) await rm(fullPath, { recursive: true, force: true });
        } catch (_error) {
          // console.log('File not found', fullPath);
        }
      });
    } catch (error) {
      logger.warn(
        utilLogMessage([
          `Unable to make resource cleanup | ${utilCastItem<Error>(error).message || 'Unknown error'}`,
          meta.name,
        ]),
      );
    }
  },
});
