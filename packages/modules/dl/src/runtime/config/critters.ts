import type { NuxtCrittersOptions } from './modules';

/**
 * DocLayer preset for `@nuxtjs/critters` / Beasties.
 *
 * Targets prerendered static HTML and the monolithic `entry.*.css` bundle produced by Tailwind v4 + Nuxt UI.
 * Inlines above-the-fold CSS. Preload is locked to `body` in the module dependency override.
 *
 * @see {@link https://github.com/danielroe/beasties}
 */
export function defineDoclayerCrittersPreset(): Partial<NuxtCrittersOptions> {
  return {
    config: {
      // Off while `nuxt-security` SRI is enabled: mutating `entry.*.css` invalidates integrity hashes.
      pruneSource: false,
      // @nuxt/fonts owns Montserrat loading; avoid duplicate font-face/preload work.
      fonts: false,
      // Minify inlined critical CSS
      compress: true,
      // Merge multiple `<style>` tags from inlining
      mergeStylesheets: true,
      // Only inline keyframes referenced by critical rules (e.g. hero gradients)
      keyframes: 'critical',
      // `<noscript>` fallback when JS preload strategies are used
      noscriptFallback: true,
      // Prerender HTML is usually light-mode; keep dark-mode + color-mode rules in critical CSS.
      allowRules: [
        /^\.dark(?:[\s,.:[\]>]|$)/,
        /^html\.dark(?:[\s,.:[\]>]|$)/,
        /^:is\(\.dark/,
        /^\.dark:/,
        /^html\.dark:/,
        /^:root\.dark/,
        /--lightningcss-(?:light|dark)/,
      ],
      logLevel: 'warn',
    },
  };
}
