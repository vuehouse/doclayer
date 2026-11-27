import { utilTWC } from '#exports';

import type { TailwindClassUnion } from '@vuehouse/dl/types';

/**
 * Result of `_utilTWC` function.
 */
type UtilTWCResult<Variant extends TailwindClassUnion> = ReturnType<typeof _utilTWC<Variant>>;

/**
 * Final output object with Tailwind classes list.
 */
type Output<UI extends Record<string, TailwindClassUnion>> = { [K in keyof UI]: UtilTWCResult<UI[K]> };

/**
 * `defineDoclayerComponentUi` macro function
 *
 * Builds a class list (`string`) from an array of Tailwind class names.
 *
 * @param variants - Record of Tailwind CSS class.
 * @returns Resolved (by utilTWC) Tailwind CSS classes list as a string.
 */
export default function defineDoclayerComponentUi<const UI extends Record<string, TailwindClassUnion>>(
  variants: UI,
): () => Readonly<Output<UI>> {
  const resolvedUI = {} as Output<UI>;
  (Object.keys(variants) as (keyof UI)[]).forEach((key) => {
    resolvedUI[key] = _utilTWC(variants[key]);
  });
  // Return final UI object as an function (to updatable)
  return () => resolvedUI;
}
/**
 * Sets inferrer for `utilTWC`.
 *
 * @param value - Tailwind class union.
 * @returns Resolved Tailwind class union by utilTWC.
 */
function _utilTWC<Value extends TailwindClassUnion>(value: Value) {
  return utilTWC((resolver) => resolver(value));
}
