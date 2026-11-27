import type { Plugin } from 'vite';

/**
 * `wrapTablePlugin` Vite plugin
 *
 * Wraps each <table> in a scrollable container. Sticky first-column behavior for
 * comparison tables (empty first header cell) is handled in CSS via `:has()`.
 *
 * @returns Vite Plugin
 * @preserve
 */
export default function wrapTablePlugin(): Plugin {
  return {
    name: '@vuehouse/vite:wrap-table',
    enforce: 'pre',
    transform(code, id) {
      // Process only files that are likely to contain HTML
      if (!/\.(vue|md|html|js)$/.test(id)) return null;
      // Set regex to match <table ...>...</table> (non-greedy, supports attributes)
      const tableRegex = /<table([\s\S]*?)>([\s\S]*?)<\/table>/gi;
      const updatedCode = code.replace(tableRegex, (match, _attrs, _inner, offset: number) => {
        // Skip tables already wrapped by this plugin (e.g. HMR re-transform).
        const preceding = code.slice(Math.max(0, offset - 96), offset);
        if (preceding.includes('uc-table-wrap')) return match;
        return `<div class="uc-table-wrap u-border-color u-border-radius border w-full overflow-x-auto overflow-y-hidden">${match}</div>`;
      });
      // Return only if changes were made
      if (updatedCode !== code) return updatedCode;
      return null;
    },
  };
}
