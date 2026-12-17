import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { findAppRootPath, parseTSLiteral } from './utils';

import type { Rule } from 'markdownlint';

/**
 * DL001 Markdownlint Rule
 *
 * Ensures DlLink (:dl-link) component markers are properly defined and registered.
 *
 * @license MIT
 * @author vue.house
 * @preserve
 */
export default {
  names: ['DL001', 'dl-link-check'],
  description: 'Ensure ":dl-link" component is properly defined',
  tags: ['doclayer', 'custom', 'content', 'component', 'dl-link', 'rule'],
  parser: 'micromark',
  function: (params, onError) => {
    params.lines.forEach((line, index) => {
      // Check `DlLink` component syntax
      const dlLinkPattern = /:{1,2}dl-link(?:\[[^\]]*\]|\{[^\}]*\})/g;
      if (dlLinkPattern.test(line)) {
        const contentFile = params.name;
        const appRootPath = findAppRootPath(contentFile);
        if (!appRootPath) return;
        // Get pathMap data
        const pathMapFile = readFileSync(join(appRootPath, '.nuxt/doclayer/path-map.json'), 'utf-8');
        const pathMap: Record<string, unknown> = JSON.parse(pathMapFile);
        // Get pathMap Registry data
        const appConfigFile = readFileSync(join(appRootPath, 'app/app.config.ts'), 'utf-8');
        const pathMapPattern = /\bpathMap\s*:\s*(\[\s*[\s\S]*?\s*\])/m;
        const pathMapMatch = appConfigFile.match(pathMapPattern);
        const pathMapString = pathMapMatch ? pathMapMatch[1] : '[]';
        // Try to parse the pathMapRegistry array
        let pathMapRegistry: (string | { marker: string })[];
        try {
          pathMapRegistry = parseTSLiteral(pathMapString);
        } catch (error) {
          pathMapRegistry = [];
        }
        // Extract all path marker matches in the line
        const pathMarkerPattern = /:dl-link\[(.*?)\]/g;
        let pathMarkerMatches;
        while ((pathMarkerMatches = pathMarkerPattern.exec(line)) !== null) {
          const pathMarker = pathMarkerMatches[1];
          const notationColumn = pathMarkerMatches.index + 1;
          const notationLength = pathMarkerMatches[0].length;
          if (
            pathMarker &&
            // Avoid `_local` page data
            !pathMarker.includes('$doc.') &&
            // Alow $local path marker
            pathMarker !== '$local' &&
            !pathMarkerWildcard.includes(pathMarker) &&
            !pathMap[pathMarker] &&
            !pathMapRegistry.includes(pathMarker) &&
            !(pathMapRegistry as { marker: string }[]).findLast((path) => path.marker === pathMarker)
          ) {
            onError({
              lineNumber: index + 1,
              range: [notationColumn, notationLength],
              detail: `"${pathMarker}" path marker is not defined or registered`,
            });
          }
        }
      }
      return;
    });
  },
} as Rule;
// Set wild-carded path markers list
const pathMarkerWildcard = ['...', '$marker', '$my-custom-path', '$my-custom-page'];
