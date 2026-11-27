// @ts-ignore
import { utilCastItem, utilLogger, utilLogMessage, utilAsyncMap } from '#imports';
import { createDefu } from 'defu';

/**
 * Defines a callback function for UI extending classes.
 */
type UiCallback = (classes?: string) => string;
/**
 * Defines a base record of UI variants.
 */
type UiBaseRecord<Variant extends string | UiCallback | Record<string, string> | null> = { base: Variant };
/**
 * Defines a record of UI variants.
 *
 * @template Key - UI keys.
 * @template Variant - UI variant classes.
 */
export type UiRecord<
  Key extends string = string,
  Variant extends string | UiCallback | UiBaseRecord<string> | null = UiCallback,
> = {
  [key in Key]-?: Variant;
};
type UiRecordFunction = () => UiRecord<string, string>;
/**
 * Defines a final record of UI variants.
 *
 * @template Variant - UI variants.
 */
export type UiResolvedRecord<Variant extends UiRecord<string, string>> = {
  [key in keyof Variant]: key extends 'base' ? Variant[key] : { base: Variant[key] };
};
/**
 * Defines a props object for a component, extends the props with the UI.
 *
 * @template UI - Component UI record (as component prop).
 */
export type UiProps<UI extends UiRecordFunction> = Partial<{
  /**
   * Special UI props that might be used as a string to be resolved for inline components.
   */
  iui: ReturnType<UI>;
  /**
   * UI Variants for the component.
   */
  ui: UI;
}>;

/**
 * `useComponentUi` composable
 *
 * Resolves component UI (variants).
 */
export default function useComponentUi() {
  return {
    /**
     * Resolves/defines component TW/UI classes, as variants, accessible with `.md` files.
     *
     * @param ui - UI object to process (passed from slots).
     * @param defaults - Default UI object (passed from props or static local object).
     * @returns Processed UI object.
     */
    // TODO [next]: fix resolving for the classes with custom values i.e. mt-[6rem]
    // TODO [next]: create key validation (on top of types) while creating the final UI object
    resolveUi: async <UI extends UiRecord<string, string>, Defaults extends UiRecord<string, string> = UI>(
      ui: UI,
      defaults: Defaults,
    ) => {
      let $ui = {} as UiRecord<string, string | UiBaseRecord<string> | null>;
      // Try to parse UI data
      try {
        $ui = typeof ui === 'string' ? JSON.parse(ui) : ui;
        // Handle resolvers
        await utilAsyncMap(Object.entries(defaults), async ([key, value]) => {
          // Check if the key from the custom UI exists in the default UI object.
          if (!(key in $ui)) {
            // If the value is a function, evaluate it
            if (typeof value === 'function' && value !== null) {
              $ui[key] = (value as UiCallback)(defaults[key]);
            } else {
              // If key is not base, add the base class to the final classes string.
              $ui[key] = key !== 'base' && $ui[key] ? { base: value } : value;
            }
          }
          if (typeof $ui[key] === 'string') {
            const cleanLiteral = ($ui[key] as string).trim();
            let finalClasses: string;
            // Resolve (safely) stringified functions (callbacks)
            if (cleanLiteral.includes('=>')) {
              try {
                finalClasses = resolveCallback(cleanLiteral);
                if (key !== 'base') {
                  $ui[key] = null;
                  $ui[key] = {
                    base: finalClasses,
                  };
                } else {
                  $ui[key] = finalClasses;
                }
              } catch (_error) {
                utilLogger.warn(
                  utilLogMessage(['Looks like your custom #ui callback is invalid', 'useComponentUi', 'doclayer']),
                );
                return undefined;
              }
            } else {
              finalClasses = defaults[key]?.trim() !== $ui[key].trim() ? `${defaults[key]} ${$ui[key]}` : defaults[key];
              $ui[key] = key !== 'base' ? { base: finalClasses } : finalClasses;
            }
          }
        });
      } catch (error) {
        utilLogger.warn(
          utilLogMessage([
            `Looks like your custom UI value is invalid or missing | ${utilCastItem<Error>(error).message}`,
            'useComponentUi',
            'doclayer',
          ]),
        );
        return undefined;
      }
      // Return the final ui object
      return $ui as UiResolvedRecord<Defaults>;
    },
    /**
     * Merges inline UI (`iui`) with the UI from props (`ui`).
     *
     * @param props - Component props with UI props.
     * @returns Merged UI object (with TW classes as variants).
     */
    resolvePropsUi: <Props extends UiProps<any>>(props: Props): ReturnType<Props['ui']> => {
      // TODO [next]: check if there's an option to split the final classes string inferred intersection
      return merger(
        typeof props.ui === 'function' ? props.ui!() : props.ui!,
        typeof props.iui === 'string' ? JSON.parse(props.iui) : props.iui || {},
      );
    },
  };
}
// Set Zero-arg arrow forms that return a class-string literal.
// No `eval` / `Function` — Markdown `#ui` callbacks must stay data, not code.
const CALLBACK_LITERAL_PATTERNS = [
  /^\(\s*\)\s*=>\s*'([^']*)'\s*$/,
  /^\(\s*\)\s*=>\s*"([^"]*)"\s*$/,
  /^\(\s*\)\s*=>\s*`([^`$]*)`\s*$/,
  /^\(\s*\)\s*=>\s*\{\s*return\s*'([^']*)'\s*;?\s*\}\s*$/,
  /^\(\s*\)\s*=>\s*\{\s*return\s*"([^"]*)"\s*;?\s*\}\s*$/,
  /^\(\s*\)\s*=>\s*\{\s*return\s*`([^`$]*)`\s*;?\s*\}\s*$/,
] as const;
/**
 * Parses a `#ui` callback literal into its returned class string.
 *
 * Supports `() => '...'` / `"..."` / `` `...` `` and the equivalent `{ return ... }` bodies.
 * Template literals with `${...}` are rejected.
 *
 * @param rawString - Raw string to parse.
 * @returns The parsed class string, or `undefined` when the shape is unsupported.
 */
function parseCallbackLiteral(rawString: unknown): string | undefined {
  if (typeof rawString !== 'string') return undefined;

  const cleanString = rawString.trim();
  for (const pattern of CALLBACK_LITERAL_PATTERNS) {
    const match = cleanString.match(pattern);
    if (match) return match.at(1);
  }
  return undefined;
}
/**
 * Resolves a stringified `#ui` callback to a class string.
 *
 * @param stringifiedFunction - Stringified function (callback) to resolve.
 * @returns The resolved class string.
 * @throws When the callback is not a supported literal-returning arrow.
 */
function resolveCallback(stringifiedFunction: string): string {
  const literal = parseCallbackLiteral(stringifiedFunction);
  if (literal === undefined) {
    throw new Error(`Unsupported #ui callback (literal-returning arrows only): ${stringifiedFunction}`);
  }
  return literal.trim();
}
// Set custom UI (Tailwind) class merger for inline components
const merger = createDefu((obj, key, value) => {
  utilCastItem<any>(obj)[key] = `${value || ''} ${obj[key] || ''}`;
  return true;
});
