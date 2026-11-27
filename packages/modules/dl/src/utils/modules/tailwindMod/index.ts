import { utilCastItem, utilLogMessage } from '#exports';
import { composeModuleMeta } from '../../meta';
import { addTemplates } from '../../nitro';
import { defineDoclayerModule } from '../macros';
import { default as twc } from './data/twcl-compressed';

const meta = composeModuleMeta({
  name: 'tailwind-mod',
});
/**
 * Tailwind Mod Module
 *
 * Handles Tailwind back-door operations.
 *
 * @license MIT
 * @author vue.house
 * @preserve
 */
export default defineDoclayerModule({
  meta,
  async setup(_, { nuxt, logger, isModule }) {
    nuxt.hook('nitro:init', async () => {
      // Try to transfer compressed Tailwind class list
      try {
        await addTemplates(
          [
            {
              write: true,
              filename: `doclayer/twcl-compressed.ts`,
              // filename: `doclayer/twcl-compressed.${context.nuxt.options._prepare ? 'ts' : 'js'}`,
              getContents: () => `export default ${JSON.stringify(twc)} as const`,
              options: {
                addToImports: false,
              },
            },
          ],
          await isModule,
        );
      } catch (error) {
        logger.warn(
          utilLogMessage([
            `Can not transfer the file | ${utilCastItem<Error>(error).message || 'Unknown error'}`,
            meta.name,
          ]),
        );
      }
    });
  },
});
