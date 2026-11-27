/**
 * `utilWindowWidth` utility function
 *
 * Checks if the current window's width is at least the given value.
 *
 * @param windowWidth - Minimum window width to check against.
 * @returns `true` if the window width is greater than or equal to the given value.
 * @example
 * ```ts
 * const isWindowWidth = utilWindowWidth(1024);
 * console.log(isWindowWidth); // true
 * ```
 */
export default function utilWindowWidth(windowWidth: number): boolean | undefined {
  return globalThis?.window && globalThis.window.innerWidth >= windowWidth;
}
