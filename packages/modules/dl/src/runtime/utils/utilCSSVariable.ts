/** Defines a CSS variable name string. */
export type CSSVariableName = `--${string}`;
/** Defines a CSS variable string. */
export type CSSVariable = `var(${CSSVariableName})`;

/**
 * `utilCSSVariable` utility function
 *
 * Defines a CSS variable string.
 *
 * @param variable - CSS variable name.
 * @returns CSS variable string.
 * @example
 * ```ts
 * const variable = utilCSSVariable('--primary');
 * console.log(variable); // var(--primary)
 * ```
 */
export default function utilCSSVariable(variable: CSSVariableName): CSSVariable {
  return `var(${variable})`;
}
