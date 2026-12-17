import { utilCastItem, utilLogMessage } from '#exports';
import { dlConfig } from '#exports/server';
import { composeModuleMeta } from '../../meta';
import { defineDoclayerModule } from './../macros';

/** Sets `addComponentsDir` config for common config redefinition. */
type ComponentsDirConfig<AddComponentsDir extends (...args: any) => void> = Partial<Parameters<AddComponentsDir>[0]>;

const meta = composeModuleMeta({
  name: 'component-drop',
});
/**
 * Component Drop Module
 *
 * Injects components into the Doclayer-based app.
 *
 * @license MIT
 * @author vue.house
 * @copyright vue.house
 */
export default defineDoclayerModule({
  meta,
  async setup(kit, { resolvePath, logger, isModule }) {
    // Try to drop components into the app
    try {
      const commonConfig = {
        pathPrefix: false,
        isAsync: false,
        global: true,
      } satisfies ComponentsDirConfig<typeof kit.addComponentsDir>;
      // Internal components
      kit.addComponentsDir({
        path: resolvePath(dlConfig.dirs.components, 'page'),
        prefix: 'Page',
        ...commonConfig,
      });
      kit.addComponentsDir({
        path: resolvePath(dlConfig.dirs.components, 'layout'),
        prefix: 'Layout',
        ...commonConfig,
      });
      kit.addComponentsDir({
        path: resolvePath(dlConfig.dirs.components, 'content'),
        prefix: 'Dl',
        ...commonConfig,
      });
      kit.addComponent({
        name: 'DlCodeI',
        filePath: resolvePath(dlConfig.dirs.components, 'content/CodeInline.vue'),
        global: true,
      });
      kit.addComponent({
        name: 'DlT',
        filePath: resolvePath(dlConfig.dirs.components, 'content/Translate.vue'),
        global: true,
      });
      kit.addComponentsDir({
        path: resolvePath(dlConfig.dirs.components, 'ui/placeholder'),
        prefix: 'DlUi',
        ...commonConfig,
      });
      kit.addComponentsDir({
        path: resolvePath(dlConfig.dirs.components, 'ui/skeleton'),
        prefix: 'DlUiSkeleton',
        ...commonConfig,
      });
      // External components
      (await isModule) &&
        kit.addComponentsDir({
          path: resolvePath(process.cwd(), 'node_modules/@vuehouse/dl-ai-kit/dist/runtime/components'),
          prefix: 'DlAi',
          pattern: '*.vue',
        });
      return logger.success(utilLogMessage([`Components dropped`]));
    } catch (error) {
      logger.warn(
        utilLogMessage([
          `Can not drop components into the app | ${utilCastItem<Error>(error).message || 'Unknown error'}`,
          meta.name,
        ]),
      );
    }
  },
});
