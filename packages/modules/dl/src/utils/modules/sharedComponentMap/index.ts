import { utilCastItem, utilLogMessage, utilSlugGen } from '#exports';
import { dlConfig } from '#exports/server';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { composeModuleMeta } from '../../meta';
import { addTemplates } from '../../nitro';
import { collectFiles } from './../../app';
import { defineDoclayerModule } from './../macros';

import type { FileAfterParseHook } from '@nuxt/content';
import type { ModuleOptions } from '@vuehouse/dl/types';

const meta = composeModuleMeta({
  name: 'shared-component-map',
});
/**
 * Shared Component Map Module
 *
 * Generates a map of shared .md components to their names (of file).
 * Module works in conjunction with the `DlRenderer` component, where the generated data is used.
 *
 * @license MIT
 * @author vue.house
 * @preserve
 */
export default defineDoclayerModule({
  meta,
  async setup(_, { nuxt, logger, isModule }) {
    const isModuleContext = await isModule;
    // Initialize component map
    let componentMap: Record<string, string> = {};
    const componentList: Record<'list', Record<string, string>> = {
      list: {},
    };
    // Try to build component map
    try {
      componentMap = await buildComponentMap(componentList);
      utilCastItem<ModuleOptions>(nuxt.options.runtimeConfig.dl).sharedComponents = {
        list: componentMap,
      };
      // Watch for the content files changes
      nuxt.hook('content:file:afterParse', async ({ file }: FileAfterParseHook) => {
        if (file.id.includes('shared') && file.path.endsWith('.md') && file.path.includes('content/_shared/')) {
          const fileName = file.id.split('/').at(-1);
          if (fileName && !componentList.list[`${utilSlugGen(fileName, 'path')}`]) {
            componentMap = await buildComponentMap(componentList);
          }
        }
      });
      if (!Object.keys(componentMap).length) throw new Error('No shared components found');
      return logger.success(utilLogMessage([`Shared component registry generated`]));
    } catch (error) {
      logger.warn(
        utilLogMessage([
          `Can not generate shared components registry${isModuleContext ? ", looks like you're within the module context" : ''} | ${utilCastItem<Error>(error).message || 'Unknown error'}`,
          meta.name,
        ]),
      );
      // Initialize a simple dummy object to fake the real one, only for type inference.
      if (isModuleContext) componentMap = { base: '/' };
    } finally {
      await addTemplates(
        [
          {
            write: true,
            filename: 'doclayer/sc-map.json',
            getContents: () => JSON.stringify(componentMap),
            options: {
              addToImports: false,
            },
          },
        ],
        isModuleContext,
      );
    }
  },
});
/**
 * Collects shared components from the content/_shared directory and populates as a componentMap.
 *
 * @throws Error if no shared components are found.
 */
async function buildComponentMap(componentList: Record<'list', Record<string, string>>) {
  // Set fresh component map
  const componentMap: Record<string, string> = {};
  // Try to collect files of shared components
  try {
    const sharedComponentsDir = join(dlConfig.dirs.working, 'content', '_shared');
    if (!existsSync(sharedComponentsDir)) throw new Error();
    const files = (await collectFiles(sharedComponentsDir)).filter((file) => file.endsWith('.md'));
    if (files.length === 0) throw new Error();
    await Promise.all(
      files.map(async (file) => {
        const fileName = file.split('/').at(-1);
        fileName && (componentMap[utilSlugGen(fileName, 'path')] = fileName);
      }),
    );
    // Assign fresh list to the global one
    componentList.list = componentMap;
    return componentMap;
  } catch (_) {
    return componentMap;
  }
}
