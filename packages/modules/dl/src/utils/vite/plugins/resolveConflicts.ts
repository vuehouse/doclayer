import type { Plugin } from 'vite';

/**
 * `resolveConflictsPlugin` Vite plugin
 *
 * This plugin resolves specific code conflicts that may arise during the build process.
 *
 * Key handles:
 * - It targets the auto-generated `middleware.mjs` file to remove duplicated imports.
 * - ...
 *
 * @returns Vite Plugin
 * @preserve
 */
export default function resolveConflictsPlugin(): Plugin {
  return {
    name: '@vuehouse/vite:resolve-code-conflicts',
    enforce: 'post',
    transform(code, id) {
      // Target the auto-generated middleware file
      if (id.endsWith('middleware.mjs')) {
        // Remove the second import and the extra array entry
        return code
          .replace(/import validate from .*;\s*import validate from .*;\s*/g, (match) => {
            // Collapse two imports into one
            return match.split('\n')[0] + '\n';
          })
          .replace(
            /\[([\s\S]*?)\]/m,
            (_, inner) =>
              '[' +
              inner
                .split('\n')
                .filter((l: string) => !/^\s*validate,?$/.test(l))
                .join('\n') +
              ']',
          );
      }
      return code;
    },
  };
}
