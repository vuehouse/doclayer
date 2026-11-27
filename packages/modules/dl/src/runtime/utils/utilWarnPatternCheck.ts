/**
 * `utilWarnPatternCheck` utility function
 *
 * Checks if the warning/error message matches the pattern.
 *
 * @param message - Warning message.
 * @param patterns - Optional array of custom patterns to check against.
 * @returns True if the message matches the pattern, false otherwise.
 * @example
 * ```ts
 * const isWarning = utilWarnPatternCheck('Warning: Failed to resolve component');
 * console.log(isWarning); // true
 * ```
 * @example
 * ```ts
 * const isWarning = utilWarnPatternCheck('Warning: Failed to resolve component', [/^Failed to resolve component/]);
 * console.log(isWarning); // true
 */
// TODO [next]: should be able to enable warnings with debug (extended object) mode
export default function utilWarnPatternCheck(message: string, patterns?: RegExp[]): boolean {
  // Set warning message patterns
  const $patterns = [
    // Nuxt logs a warning if a custom Nuxt Content component is not found.
    // It is a well-known issue: tba
    /Failed to resolve component/,
    // Nuxt UI cannot recognize custom-generated slots passed to MDC components, so this warning is disabled.
    /Slot "(?:[^"]+|default)" invoked outside of the render function/,
    // Nuxt occasionally displays a warning when attempting to access `useAsyncData` before the context is available.
    // This sometimes occurs inside macros, not causing any real issues.
    // [in progress]
    /\[useAsyncData\] Component is already mounted/,
    // The Tailwind CSS sourcemap (for Vite) is not available during build, so this warning is ignored.
    // It is a well-known issue: https://github.com/tailwindlabs/tailwindcss/discussions/16119
    /\[plugin @tailwindcss\/vite:generate:build\]/,
    // If sitemaps are disabled, Nitro pointing the lack of sourcemaps for external dependencies.
    /Sourcemap is likely to be incorrect/,
    // Nuxt logs a warning if Chrome requires a devtools configuration file. Disabled for now.
    /\.well-known\/appspecific\/com\.chrome\.devtools\.json/,
    // Since section links (ToC) are handled manually, the router reports a manual history update.
    /history.state seems to have been manually/,
    // Nuxt UI has issues rendering dynamic slots in the `Stepper` component-`expose` is mistakenly called per slot.
    // [in progress]
    /expose\(\) should be called only once/,
    // The `manifest-route-rule` middleware is used natively for route rules, so this warning can be safely ignored.
    // It is a well-known issue: https://github.com/nuxt/nuxt/issues/30267
    /['"]manifest-route-rule['"] middleware already exists/,
    /middleware already exists/,
    // The scroll behavior is manipulated manually, which leads to router warnings.
    /Could(?: not|n't) find element using selector ["']#top["']/,
    // The Terser plugin adds this comment to the build, which is not needed and is correct in production builds.
    /NO_SIDE_EFFECT/g,
    // The app uses virtual paths replaced by Vite. Unrecognized paths may trigger this warning, which is ignored.
    /:dl-virtual:/,
    // LightningCSS does not recognize some pseudo-classes; this warning is ignored.
    // It is a well-known issue: https://github.com/nuxt/nuxt/issues/31041
    /\[lightningcss minify\] ['"]deep['"] is not recognized as a valid pseudo-class/,
    // Since Vite recognizes double imports (dynamic/virtual), and it's done on purpose,
    // to provide access to the config outside the context, the warning has been disabled.
    /app\.config\.ts is dynamically imported/,
    // Module-provided pages and layouts are not detected by the app, but exists. (TODO: track the issue)
    /Your project has pages/,
    /Your project has layouts/,
    // Vite makes import mismatch over the same component, but defined with runtime params.
    /(?:Wrapper|Hero)\.vue is dynamically imported/,
    // @nuxtjs/mdc (pulled in by @nuxt/content) registers Vite optimizeDeps.include entries
    // for its markdown pipeline dependencies, which triggers this warning.
    /Failed to resolve dependency:.*@nuxtjs\/mdc\b/,
    /Failed to resolve dependency:.*optimizeDeps\.include/,
    // @nuxtjs/mdc generates .nuxt/mdc-highlighter.mjs and imports packages that pnpm may not hoist
    // to the app root; Rollup externalizes them and Nitro still resolves them at runtime.
    /"(?:@shikijs\/engine-oniguruma|hast-util-to-html)" is imported/,
    // Nuxt 4.5.x re-exports unused h3 symbols from @nuxt/nitro-server/dist/h3.mjs.
    // It's reported as an well-known issue: https://github.com/nuxt/nuxt/pull/35903
    /imported from external module.*never used.*@nuxt\/nitro-server.*h3\.mjs/,
    // Nuxt 4.5 reports diagnostics through nostics' Vite dev reporter.
    // On the server, import.meta.hot.send is missing, so nostics warns while the diagnostic still prints.
    /\[nostics\]: import\.meta\.hot\.send\(\) is not available/,
    // @nuxt/fonts injects hashed `/_fonts/<hash>.woff2` URLs as public-path assets.
    // Vite cannot resolve them as CSS modules and defers them to runtime, which is expected.
    // https://fonts.nuxt.com/advanced
    /\/_fonts\/\S+ didn't resolve at build time, it will remain unchanged to be resolved at runtime/,
    // Search keeps Node FS helpers behind `cache.node`, but Vite/Rolldown still traces the
    // dynamic import in the client graph and externalizes `node:*` builtins.
    /\[plugin (?:rolldown:)?vite-resolve\] Module "node:[^"]+" has been externalized for browser compatibility, imported by ".*(?:cache\.node\.js|@vuehouse\/dl-search|modules\/search)/,
    // Defines Vite-specific hooks (configResolved) in a plugin returned from applyToEnvironment. These hooks are ignored.
    /nuxt:devtools:config-retriever/,
    // Nuxt DevTools v4 shims still accept addCustomTab from upstream modules (NDT_DEP_0005).
    // https://nuxt.com/modules/devtools/module-migration#ndt_dep_0005
    /\[NDT_DEP_0005\]/,
    // Disable warning for the `unset` hash value.
    /#unset/,
    // Custom patterns
    ...(patterns || []),
  ];
  return $patterns.some((pattern) => pattern.test(message));
}
