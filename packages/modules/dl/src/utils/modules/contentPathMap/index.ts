import { dlConfig } from '#exports/server';
import { utilCastItem, utilLogMessage, utilSlugGen } from '#exports';
import { composeModuleMeta } from '../../meta';
import { addTemplates } from '../../nitro';
import { collectFiles } from './../../app';
import { defineDoclayerModule } from './../macros';

import type { PathMapRecord, PathMapUrl } from '@vuehouse/dl/types';

const meta = composeModuleMeta({
  name: 'content-path-map',
});
/**
 * Path Map Module
 *
 * Generates a map of content (.md files) paths to their URLs.
 *
 * @license MIT
 * @author vue.house
 * @preserve
 */
// TODO [next]: check if the URL in the path map is not duplicated, suggest using paths
export default defineDoclayerModule({
  meta,
  async setup(_, { resolvePath, isModule, logger }) {
    const isModuleContext = await isModule;
    // Initialize path map
    const pathMap: PathMapRecord = {};
    // Try to collect and write content (documents) paths to registry
    try {
      const contentDir = resolvePath(dlConfig.dirs.working, 'content');
      const files: string[] = await collectFiles(contentDir, /navigation|_/);
      if (files.length === 0) throw new Error('no content files found');
      await Promise.all(
        files.map(async (file) => {
          const fileName = file.replace(contentDir + '/', '');
          const parsedPath = utilSlugGen(fileName, 'path');
          // replace slashes with '-' for keys
          const parsedKey = parsedPath.replace(/\//g, '-');
          if (!bannedCollections.includes(parsedKey)) pathMap[`$${parsedKey}`] = `/${parsedPath}` as PathMapUrl;
        }),
      );
      return logger.success(utilLogMessage([`Content path registry generated`]));
    } catch (error) {
      logger.warn(
        utilLogMessage([
          `Can not generate content path map registry${isModuleContext && ", looks like you're within the module context"} | ${utilCastItem<Error>(error).message || 'Unknown error'}`,
          meta.name,
        ]),
      );
      // Initialize a simple dummy object to fake the real one, only for type inference.
      if (isModuleContext) pathMap['$'] = '/';
    } finally {
      // Add the content path map to the final destination (#build=.nuxt/)
      await addTemplates(
        [
          {
            write: true,
            filename: 'doclayer/path-map.json',
            getContents: () => JSON.stringify(pathMap),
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
// Set banned collections
export const bannedCollections = ['agents'];
