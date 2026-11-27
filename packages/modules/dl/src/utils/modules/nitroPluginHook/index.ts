import { utilAsyncMap, utilCastItem, utilLogMessage } from '#exports';
import { stat } from 'node:fs/promises';
import { composeModuleMeta } from '../../meta';
import { addTemplates } from '../../templates';
import { defineDoclayerModule } from '../macros';

const meta = composeModuleMeta({
  name: 'nitro-plugin-hook',
});
/** Nitro plugins that need app virtuals (`#imports`, `#content/*`) and must live under `.nuxt/doclayer/nitro`. */
const plugins = ['extendLLMs', 'hydrateAdapterData'];
/**
 * Nitro Plugin Hook Module
 *
 * Copies Nitro plugins into `.nuxt/doclayer/nitro` and registers them with `addServerPlugin`.
 * Nuxt rewrites `.nuxt` during prepare, dev, and build, so the templates are registered in each of those.
 *
 * @license MIT
 * @author vue.house
 * @preserve
 */
export default defineDoclayerModule({
  meta,
  async setup(_, { options, logger, resolvePath, runtimeLoc }) {
    try {
      const extension = options.isDev ? 'ts' : 'js';
      await utilAsyncMap<(typeof plugins)[number]>(plugins, async (name) => {
        const src = resolvePath(`${runtimeLoc}/nitro/plugins/${name}`);
        let sourceFile: string | undefined;
        for (const candidateFile of [`${src}.ts`, `${src}.js`, src]) {
          if (
            await stat(candidateFile)
              .then((stats) => stats.isFile())
              .catch(() => false)
          ) {
            sourceFile = candidateFile;
            break;
          }
        }
        /**
         * Plugin internals aliases were registered along with the `nitroConfigInit` module.
         *
         * @see {@link ../nitroConfigInit/index.ts}
         */
        await addTemplates([
          {
            filename: `doclayer/nitro/${name}.${extension}`,
            src: sourceFile ?? `${src}.${extension}`,
            options: {
              addToImports: false,
              serverPlugin: true,
            },
          },
        ]);
      });
      return logger.success(utilLogMessage(['Nitro plugins hooked']));
    } catch (error) {
      logger.warn(
        utilLogMessage([
          `Unable to hook Nitro plugins | ${utilCastItem<Error>(error).message || 'Unknown error'}`,
          meta.name,
        ]),
      );
    }
  },
});
