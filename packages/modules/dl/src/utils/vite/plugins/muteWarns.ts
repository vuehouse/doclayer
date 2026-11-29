import { utilWarnPatternCheck } from '#exports';
import { createLogger } from 'vite';

import type { ModuleOptions } from '@vuehouse/dl/types';
import type { LoggingFunction, RollupLog, WarningHandlerWithDefault } from 'rollup';
import type { Logger, LogLevel, Plugin, ResolvedConfig, UserConfig } from 'vite';

/**
 * `mute-warns` Vite plugin
 *
 * Mutes selected warnings logged by the Rollup (buildtime) & Vite (startup).
 *
 * CAUTION: be careful using this plugin widely, it is slightly possible to hide important warnings.
 *
 * @see https://vite.dev/guide/api-plugin
 * @returns Vite Plugin
 * @preserve
 */
export default function muteWarnsPlugin(moduleOptions?: ModuleOptions): Plugin {
  return {
    name: 'dl-mute-warns',
    config: ({ logLevel }: UserConfig) => ({
      customLogger: viteCustomLogger(moduleOptions, logLevel),
    }),
    configResolved(config: ResolvedConfig) {
      // Override Rollup's onwarn handler to suppress specific warnings
      // @ts-ignore
      config.build.rollupOptions.onwarn = rollupCustomOnWarn(moduleOptions, config.build.rollupOptions.onwarn);
    },
  };
}
/**
 * Creates a custom Rollup warning handler to suppress specific warnings during the build process.
 *
 * @param nativeOnWarn - Original Rollup warning handler.
 * @returns Custom Rollup warning handler.
 */
export function rollupCustomOnWarn(moduleOptions?: ModuleOptions, nativeOnWarn?: WarningHandlerWithDefault) {
  // Return a custom Rollup warning handler
  return function (warning: RollupLog, warn: LoggingFunction) {
    // Get the debug mode
    const debug = moduleOptions?.debug ?? false;
    // Disable warnings only if the debug mode is enabled
    if (typeof debug === 'boolean' && !debug) {
      // Overlook predefined global warnings
      if (utilWarnPatternCheck(warning.message)) return;
      // Well-known check: suppress warnings about missing sourcemaps, e.g., for dependencies/external modules.
      // if (warning.code === 'MISSING_SOURCEMAP') return;
      // Suppress warnings about circular dependencies, caused by the module dependency injection across the monorepo.
      if (warning.code === 'CIRCULAR_DEPENDENCY') return;
      // Since the sourcemap (for Vite) is not available for the build, it's "needed" to suppress the warning.
      // It's reported as an well-known issue: https://github.com/tailwindlabs/tailwindcss/discussions/16119
      if (warning.code === 'SOURCEMAP_BROKEN' && warning.plugin === '@tailwindcss/vite:generate:build') return;
      // Suppress warnings for all @vuehouse/vite: (code transforming) plugins (e.g., dl-resolve-code-conflicts, dl-warn-edit-build, etc.)
      if (warning.code === 'SOURCEMAP_BROKEN' && /@vuehouse\/vite:[\w-]+/.test(warning.message)) return;
      // Suppress warnings for unresolved imports inside .cache/nuxt/node_modules (externalized dependencies at build time).
      if (warning.code === 'UNRESOLVED_IMPORT' && /.cache/.test(warning.message)) return;
      // Suppress warnings about unresolved imports (:dl-virtual:) from @vuehouse/dl-search
      if (warning.code === 'UNRESOLVED_IMPORT' && warning.message.includes(':dl-virtual:')) return;
      // @nuxtjs/mdc Shiki/hast imports in generated .nuxt files under pnpm (see utilWarnPatternCheck).
      if (
        warning.code === 'UNRESOLVED_IMPORT' &&
        /(?:mdc-highlighter\.mjs|mdc-remark\.js)/.test(warning.message) &&
        /(?:@shikijs\/engine-oniguruma|hast-util-to-html)/.test(warning.message)
      ) {
        return;
      }
      // Suppress warnings about resolve without options, caused by the module dependency injection across the monorepo.
      if (warning.code === 'THIS_RESOLVE_WITHOUT_OPTIONS') return;
      // Nuxt 4.5.x re-exports unused h3 symbols from @nuxt/nitro-server/dist/h3.mjs.
      // It's reported as an well-known issue: https://github.com/nuxt/nuxt/pull/35903
      if (warning.code === 'UNUSED_EXTERNAL_IMPORT' && /@nuxt\/nitro-server.*h3\.mjs/.test(warning.message)) return;
      // Search keeps Node FS helpers behind `cache.node`, but Vite/Rolldown still traces the
      // dynamic import in the client graph and externalizes `node:*` builtins.
      if (
        (warning.plugin === 'rolldown:vite-resolve' ||
          warning.plugin === 'vite:resolve' ||
          /\[plugin (?:rolldown:)?vite-resolve\]/.test(warning.message)) &&
        /Module "node:[^"]+" has been externalized for browser compatibility/.test(warning.message) &&
        /(?:cache\.node\.js|@vuehouse\/dl-search|modules\/search)/.test(warning.message)
      )
        return;
    }
    // Return native/original Rollup warning handler
    if (nativeOnWarn) return nativeOnWarn(warning, warn);
    return warn(warning);
  };
}
/**
 * Strips ANSI escape codes from a string.
 *
 * @param message - String to strip ANSI escape codes from.
 * @returns String with ANSI escape codes removed.
 */
function stripANSI(message: string): string {
  // eslint-disable-next-line no-control-regex
  return message.replace(/\x1b\[[0-9;]*m/g, '');
} /**
 * Filters a message based on the debug mode and the utilWarnPatternCheck.
 *
 * @param message - Message to filter.
 * @param debug - Debug mode.
 * @returns True if the message should be filtered, false otherwise.
 * @see {@link utilWarnPatternCheck}
 */
function filterMessage(message: string, debug?: boolean): boolean {
  return typeof debug === 'boolean' && !debug && utilWarnPatternCheck(stripANSI(message));
}
/**
 * Creates a custom logger to suppress warnings during startup.
 *
 * @param moduleOptions - Module options.
 * @param level - Log level to create the logger for.
 * @returns Custom logger.
 */
function viteCustomLogger(moduleOptions?: ModuleOptions, level?: LogLevel | undefined): Logger {
  const logger = createLogger(level || 'silent');
  const debug = moduleOptions?.debug;
  // Tak over the startup logger, filter out the warnings we don't want to see.
  return {
    ...logger,
    warn(message, options) {
      if (filterMessage(message, debug)) return;
      logger.warn(message, options);
    },
    warnOnce(message, options) {
      if (filterMessage(message, debug)) return;
      logger.warnOnce(message, options);
    },
  };
}
