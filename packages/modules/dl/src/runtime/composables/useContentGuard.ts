import { callOnce, createError, onNuxtReady, showError, utilCastItem, utilLogMessage, utilLogger } from '#imports';

import type { Function } from '@vuehouse/dl/types';

/** Content Guard Options */
type Config = {
  /** Source of the guard: component, page or utility (name). */
  source: string;
  /** Message to log and/or display. */
  message: string;
  /**
   * Status code to return.
   *
   * @default 422
   */
  statusCode?: number;
  /**
   * Context of the report logging. Leave `undefined` for both.
   *
   * @default undefined
   */
  context?: 'client' | 'server';
  /**
   * Severity of the log.
   *
   * @default 'warn'
   */
  severity?: 'error' | 'warn' | 'info' | 'debug';
  /**
   * Whether to run fallback function if the condition is met.
   *
   * @default undefined
   */
  fallbackOnCondition?: boolean;
};
/**
 * Fallback condition checker.
 * Infers the return type of the provided Function generic.
 *
 * @template T - Return type of the fallback function.
 */
type FallbackCondition<T> = T extends Function<infer U> ? U : T;

/**
 * `useContentGuard` composable
 *
 * Guards content pages and components in both development and production,
 * preventing incorrectly parsed or resolved data. Its primary intent is to use it within components and pages,
 * not within utilities or composables, while remaining side-effect free.
 *
 * If the base condition met, the respectful error will be thrown on the server (SSR / prerender).
 * On the client, `showError()` is deferred until after hydration — throwing during setup
 * aborts the route and cancels hydration, so error.vue only appears after a full reload.
 *
 * If the base condition is not met, the fallback function will be executed and its return value will be returned.
 * Otherwise, the base condition will be returned. Returned condition never quits the caller.
 * The fallback can also be executed as a consequence of the condition and logging.
 *
 * @param condition - Condition to check.
 * @param config - Options for the guard.
 * @param fallback - Fallback function to execute if the condition is not met.
 *                   Makes the notation more flexible and readable.
 * @template FallbackReturn - Return type of the fallback function.
 * @returns Respectful resolution of the condition.
 *
 * @example
 * ```ts
 * const condition = true;
 * const result = useContentGuard(condition, { source: 'ComponentName', message: 'Content page is invalid' });
 * console.log(result); // dedicated Error
 * ```
 * @example
 * ```ts
 * const condition = false;
 * const result = useContentGuard(condition, { source: 'ComponentName', message: 'Content page is invalid' }, () => {
 *   return 'fallback value';
 * });
 * console.log(result); // 'fallback value' if condition not met, otherwise dedicated Error
 * ```
 * @example
 * ```ts
 * const condition = true;
 * const result = useContentGuard(condition, { source: 'ComponentName', message: 'Content page is invalid', fallbackOnCondition: true }, () => {
 *   return 'fallback value';
 * });
 * console.log(result); // dedicated Error (thrown after the fallback function execution)
 * ```
 */
export default function useContentGuard<FallbackReturn = void, FallbackArgs = any[]>(
  condition: boolean,
  config: Config,
  fallback?: (args?: FallbackArgs) => FallbackReturn,
):
  | (typeof fallback extends undefined
      ? typeof condition extends boolean
        ? void
        : boolean
      : FallbackCondition<FallbackReturn>)
  | undefined {
  if (typeof condition === 'boolean' && condition) {
    const { source, message } = config;
    const statusMessage = utilLogMessage([message, source, 'doclayer']);
    // 1) Dev & Prerender = loud friendly log with error.vue
    if ((import.meta.prerender || import.meta.dev) && config.severity !== 'info') {
      if (config.fallbackOnCondition && fallback && typeof fallback === 'function') callOnce(fallback);
      const error = createError({ statusCode: config.statusCode ?? 422, statusMessage, fatal: true });
      // Server: throw so SSR renders error.vue. Never throw on the client — that aborts
      //         Vue Router navigation and cancels hydration (`app:error` -> deferHydration).
      if (import.meta.server) {
        if (!import.meta.prerender) utilLogger[config.severity ?? 'error'](statusMessage);
        throw error;
      }
      onNuxtReady(() => showError(error));
      return;
    }
    // 2) Production Runtime = log & hide from user
    if (!shouldReportGuard(config)) return;
    utilLogger[config.severity ?? 'warn'](statusMessage);
  }
  if (fallback && typeof fallback === 'function' && !config.fallbackOnCondition && !condition) {
    return utilCastItem<FallbackCondition<FallbackReturn>>(fallback(condition as FallbackArgs));
  }

  return utilCastItem<FallbackCondition<FallbackReturn>>(condition as FallbackArgs);
}
/**
 * Whether production runtime should emit a guard log on the current environment.
 *
 * @param config - Config object.
 *
 * @example
 * ```ts
 * // `context: 'server'` logs during SSR only; default omits server to avoid duplicate client logs.
 * shouldReportGuard({ source: 'x', message: 'y', context: 'server' });
 * ```
 */
function shouldReportGuard(config: Config): boolean {
  if (import.meta.server) return config.context === 'server';
  return config.context !== 'server';
}
