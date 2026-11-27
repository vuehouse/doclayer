import { dlConfig } from '#exports/server';
import { utilCastItem, utilLogMessage } from '#exports';
import { join } from 'node:path';
import { composeModuleMeta } from '../../meta';
import { defineDoclayerModule } from './../macros';

const meta = composeModuleMeta({
  name: 'layout-inject',
});
/**
 * Layout Drop Module
 *
 * Injects layouts into the Doclayer-based app.
 *
 * @license MIT
 * @author vue.house
 * @preserve
 */
export default defineDoclayerModule({
  meta,
  async setup(kit, { resolvePath, logger, nuxt }) {
    // Try to inject layouts to the app
    try {
      const layouts = ['default', 'landing'] as const;
      layouts.forEach((layout) => {
        const { filename } = kit.addTemplate({ src: resolvePath(dlConfig.dirs.layouts, `${layout}.vue`) });
        // Nuxt 4.5 re-runs `app:templates` in dev; `addLayout` is not idempotent and throws NUXT_B4014.
        nuxt.hook('app:templates', (app) => {
          if (layout in app.layouts) return;
          app.layouts[layout] = {
            file: join('#build', filename),
            name: layout,
          };
        });
      });
      return logger.success(utilLogMessage([`Layouts injected`]));
    } catch (error) {
      logger.warn(
        utilLogMessage([
          `Can not inject layouts in the app | ${utilCastItem<Error>(error).message || 'Unknown error'}`,
          meta.name,
        ]),
      );
    }
  },
});
