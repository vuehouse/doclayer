import { utilLogMessage, utilLogger, utilCastItem } from '#exports';

import type { Jiti, JitiOptions } from 'jiti';

/** Safe import configuration. */
type SafeImportConfig = Partial<{
  /** Whether to suppress user notification about the import error. */
  silent: boolean;
  /** Timeout in milliseconds before the import is considered failed.
   *
   * @default 100 (native) or 2000 (with `ts`). Time in milliseconds.
   */
  timeout: number;
  /** Tag for warning output (e.g. module name that calling this utility). */
  source: string;
  /** Use jiti to evaluate/compile TypeScript and honor package different exports conditions. */
  ts: boolean | JitiOptions;
}>;

/**
 * Asynchronously and safely imports a module with an optional timeout.
 *
 * Attempts to dynamically import the provided module specifier. If the import does not resolve
 * within the specified timeout (in milliseconds), the function returns `null`. This prevents
 * application hangs due to unresolved dynamic imports.
 *
 * To avoid issues with Vite's static analysis of dynamic imports,
 * the import statement is annotated with `@vite-ignore`.
 *
 * Set `jiti: true` (or pass jiti options) to evaluate TypeScript and resolve
 * package different exports conditions the same way Nuxt does, instead of using native `import()`.
 *
 * @param specifier - Module specifier or path to import.
 * @param config - Configuration object.
 * @param config.silent - Whether to suppress user notification about the import error.
 * @param config.timeout - Timeout in milliseconds before the import is considered failed. Defaults to `100` (native) or `2000` (`ts`).
 * @param config.ts - When set, use jiti to evaluate/compile TypeScript and honor package exports conditions.
 * @param config.source - Tag for warning output (e.g. module name that calling this utility).
 * @returns Resolves with the imported module object on success, or `null` if import fails or times out.
 * @example
 * ```ts
 * const module = await utilSafeImport('module-name', { silent: true, timeout: 100 });
 * if (module) { return module }
 * return null;
 * ```
 * @example
 * ```ts
 * const module = await utilSafeImport('module-name', { ts: true });
 * if (module) { return module }
 * return null;
 * ```
 */
// TODO [next]: log on top of debug option
export default async function utilSafeImport<Import = unknown | null>(
  specifier: string,
  config: SafeImportConfig = {},
) {
  try {
    return utilCastItem<Import>(
      await Promise.race([
        loadModule<Import>(specifier, config.ts),
        new Promise((_r, reject) =>
          setTimeout(() => reject(new Error('Import timeout')), config.timeout ?? (config.ts ? 2000 : 100)),
        ),
      ]),
    );
  } catch (error) {
    if (!config?.silent) {
      utilLogger.warn(
        utilLogMessage([
          `Dynamic import failed | ${error}`,
          `utilSafeImport${config?.source ? `/${config?.source}` : ''}`,
          'doclayer',
        ]),
      );
    }
    return null as Import;
  }
}
/**
 * Loads a module with native `import()` or jiti.
 *
 * @param specifier - Module specifier or path to import.
 * @param jiti - Whether to use jiti, or jiti options to merge.
 * @returns Imported module namespace (same shape as native `import()`).
 */
async function loadModule<Import>(specifier: string, jiti?: SafeImportConfig['ts']): Promise<Import> {
  if (!jiti) return import(/* @vite-ignore */ specifier);
  const runtime = await resolveJiti(typeof jiti === 'object' ? jiti : undefined);
  return runtime.import(specifier) as Promise<Import>;
}
// Set shared jiti instance for default (`jiti: true`) imports
let defaultJiti: Jiti | undefined;
/**
 * Returns a jiti runtime. Reuses one instance for `jiti: true`.
 *
 * `interopDefault` is off so the result matches native `import()` (`{ default, ... }`).
 *
 * @param options - Optional jiti options for a one-off instance.
 */
async function resolveJiti(options?: JitiOptions): Promise<Jiti> {
  const { createJiti } = await import(/* @vite-ignore */ 'jiti');
  if (options) return createJiti(import.meta.url, { interopDefault: false, ...options });
  return (defaultJiti ??= createJiti(import.meta.url, { interopDefault: false }));
}
