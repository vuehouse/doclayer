import { dlConfig } from '#exports/server';
import { utilCastItem, utilLogMessage, utilPrimitiveWatch } from '#exports';
import { readFile, stat, writeFile } from 'node:fs/promises';
import { composeModuleMeta } from '../../meta';
import { defineDoclayerModule } from '../macros';

import type { RuntimeConfig } from '@vuehouse/dl/types';
import type { Nitro } from 'nitropack';

const meta = composeModuleMeta({
  name: 'public-resolve',
});
/**
 * Public Assets Resolution Module
 *
 * Resolves module public assets, after injecting them into the app.
 *
 * @license MIT
 * @author vue.house
 * @preserve
 */
export default defineDoclayerModule({
  meta,
  async setup(_, { nuxt, logger, resolvePath }) {
    const isResolved = utilPrimitiveWatch(false);
    // Try to resolve public assets
    try {
      // @ts-ignore :: follow the same issue from nitroConfigInit
      nuxt.hook('nitro:init', async (nitro: Nitro) => {
        const runtimeConfig = utilCastItem<RuntimeConfig>(nuxt.options.runtimeConfig);
        /**
         * Fix llms.txt file formatting.
         *
         * Drops the `$section-extended` marker and every collection section Nuxt Content appends after it,
         * then collapses duplicated blank lines.
         *
         * @see {@link extendLLMs}
         */
        nitro.hooks.hook('prerender:done', async () => {
          const outputPath =
            runtimeConfig.$meta?.nitro?.publicDir || resolvePath(dlConfig.dirs.working, dlConfig.dirs.output, 'static');
          const finalLLMsFile = resolvePath(outputPath, 'llms.txt');
          if (
            await stat(finalLLMsFile)
              .then((stats) => stats.isFile())
              .catch(() => false)
          ) {
            await writeFile(
              finalLLMsFile,
              (await readFile(finalLLMsFile, 'utf-8'))
                // drop the marker and every line after it
                .replace(/(?:^|\r?\n)## \$section-extended[\s\S]*$/, '')
                // fix empty lines duplication
                .replace(/(\r?\n){2,}/g, '\n\n')
                .trimEnd()
                .concat('\n'),
              'utf-8',
            );
            isResolved.set(true);
          }
        });
      });
    } catch (error) {
      logger.warn(
        utilLogMessage([
          `Unable to resolve public assets | ${utilCastItem<Error>(error).message || 'Unknown error'}`,
          meta.name,
        ]),
      );
    } finally {
      isResolved.watch((resolved) => {
        if (resolved) {
          logger.success(utilLogMessage(['Public assets resolved']));
        }
      });
    }
  },
});
