import type { LooseAutocomplete, ArrayToString } from '@vuehouse/dl/types';

/**
 * Tailwind default classes Union.
 */
// @ts-ignore :: Since this file is generated at runtime and may not be recognized by the TS compiler initially.
type TailwindClass = (typeof import('#build/doclayer/twcl-compressed').default)[number];
export type TailwindClassUnion = LooseAutocomplete<TailwindClass>[];

/**
 * Generates an inferable tuple of given array of strings.
 *
 * @param array - Tuple of strings representing Tailwind classes.
 * @returns Tuple of strings, which can be used as a class list in Tailwind CSS.
 */
// Overloaded function signatures for `buildClassTuple`
function buildClassTuple<const T extends TailwindClassUnion>(...array: T | TailwindClassUnion): T;
// Overloaded function signature for `buildClassTuple` with a single array argument
function buildClassTuple<const T extends TailwindClassUnion>(array: T | TailwindClassUnion): T;
// Implementation of `buildClassTuple`
function buildClassTuple(...args: any[]): any {
  return args.length === 1 && Array.isArray(args[0]) ? args[0] : args;
}
/**
 * `utilTWC` utility function
 *
 * Creates a class list string from an array of Tailwind class names.
 *
 * @param resolver - Function/Array that returns a tuple/union of Tailwind classes.
 *                 - If a function is provided, it should accept a tuple builder function to create the class list.
 *                 - If a direct class list is provided, it should be an array of Tailwind classes or strings.
 * @template ClassList - Type of the class list, which is an union of Tailwind classes and/or strings.
 * @returns Concatenated string of class names, filtered to remove any falsy values.
 * @example
 * ```ts
 * const classes = utilTWC(['bg-red-500', 'text-white']);
 * console.log(classes); // bg-red-500 text-white
 * ```
 */
// Overloaded function signatures for `utilTWC` with resolver as a tuple builder, returning a full class list string.
export default function utilTWC<ClassList extends TailwindClassUnion>(
  resolver: (_tuple: typeof buildClassTuple) => ClassList,
): ArrayToString<ReturnType<typeof resolver>>;
// Overloaded function signature for `utilTWC` with an inferred class list directly, suggested as an argument.
export default function utilTWC<ClassList extends TailwindClassUnion>(resolver: ClassList | TailwindClassUnion): string;
// Overloaded function signature for `utilTWC` with a default Tailwind classes set, suggested as an argument.
export default function utilTWC(resolver: TailwindClassUnion): string;
// Implementation of `utilTWC`
export default function utilTWC(resolver: any): any {
  const list = typeof resolver === 'function' ? resolver(buildClassTuple) : resolver;
  return list.filter(Boolean).join(' ').trim() as any;
}
