import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { findAppRootPath } from './utils';

import type { Rule } from 'markdownlint';

/**
 * DL002 Markdownlint Rule
 *
 * Ensures DlRenderer (:dl-renderer) component markers are properly defined and registered.
 *
 * @license MIT
 * @author vue.house
 * @preserve
 */
export default {
  names: ['DL002', 'dl-renderer-check'],
  description: 'Ensure ":dl-renderer" component is properly defined',
  tags: ['doclayer', 'custom', 'content', 'component', 'dl-renderer', 'rule'],
  parser: 'micromark',
  function: (params, onError) => {
    params.lines.forEach((line, index) => {
      // Check `DlRenderer` component syntax
      const dlRendererPattern = /:{1,2}dl-renderer(?:\[[^\]]*\]|\{[^\}]*\})/g;
      if (dlRendererPattern.test(line)) {
        const contentFile = params.name;
        const appRootPath = findAppRootPath(contentFile);
        if (!appRootPath) return;
        // Get shared components map data
        const sharedComponentMapFile = readFileSync(join(appRootPath, '.nuxt/doclayer/sc-map.json'), 'utf-8');
        const sharedComponentMap: Record<string, unknown> = JSON.parse(sharedComponentMapFile);
        // Extract filename
        const fileNamePattern = /:dl-renderer\[(.*?)\]/g;
        let fileNameMatches;
        while ((fileNameMatches = fileNamePattern.exec(line)) !== null) {
          const fileName = fileNameMatches[1];
          const notationColumn = fileNameMatches.index + 1;
          const notationLength = fileNameMatches[0].length;
          if (fileName && !sharedComponentMap[fileName] && !componentWildCard.includes(fileName)) {
            onError({
              lineNumber: index + 1,
              range: [notationColumn, notationLength],
              detail: `"${fileName}" component does not exist or its name is incorrectly defined`,
            });
          }
        }
      }
      return;
    });
  },
} as Rule;
// Set wild-cared components list
const componentWildCard = ['...', 'shared-component', 'code-component'];
