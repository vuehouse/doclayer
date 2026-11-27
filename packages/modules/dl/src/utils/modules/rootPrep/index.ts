import { utilCastItem, utilLogMessage } from '#exports';
import { composeModuleMeta } from '../../meta';
import { addTemplates, collectArtifacts as collectArtifactsInit } from '../../nitro';
import { defineDoclayerModule } from './../macros';

const meta = composeModuleMeta({
  name: 'root-prep',
});
/**
 * Initial App Root Prepare Module
 *
 * Injects components root components and pages.
 *
 * @license MIT
 * @author vue.house
 * @preserve
 */
export default defineDoclayerModule({
  meta,
  async setup(_, { resolvePath, runtimeLoc, logger, options, isModule }) {
    if (!(options.rootPrep === true || (typeof options.rootPrep === 'object' && options.rootPrep.components))) return;
    // Try to prepare application root for the very first run; conditionally checked within the module init.
    try {
      const collectArtifacts = collectArtifactsInit(resolvePath);
      await addTemplates(
        await collectArtifacts({ path: `${runtimeLoc}/home`, dst: '../app', addToImports: false }),
        await isModule,
      );
      return logger.success(utilLogMessage(['App root prepared']));
    } catch (error) {
      logger.warn(
        utilLogMessage([
          `Can not prepare the app root | ${utilCastItem<Error>(error).message || 'Unknown error'}`,
          meta.name,
        ]),
      );
    }
  },
});
