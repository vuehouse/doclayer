/**
 * DeepExclude utility type.
 *
 * Excludes certain properties from a type, and also excludes them from any nested types.
 *
 * @param T - Type to exclude properties from.
 * @param P - Properties to exclude.
 * @returns The type with the deeply excluded properties.
 */
export type DeepExclude<T, P> = T extends object
  ? {
      [K in keyof T]-?: T[K] extends object ? DeepExclude<T[K], P> : Exclude<T[K], P>;
    }
  : Exclude<T, P>;
/**
 * Represents an ES module with a default export and optional additional properties.
 *
 * @template T - Type of the default export.
 */
export type Module<T = unknown> = {
  default: T;
};
/**
 * Deeply makes all properties in a given object non-nullable (NN).
 *
 * @template T - Object to be deeply made non-nullable.
 * @returns Object with all properties made non-nullable.
 */
export type DeepNonNullable<T> = T extends Function
  ? T
  : T extends object
    ? { [K in keyof T]-?: DeepNonNullable<NonNullable<T[K]>> }
    : NonNullable<T>;
/**
 * Integers from `0` up to (but not including) `N`.
 *
 * @template N - Exclusive upper bound.
 * @template Acc - Functional accumulator array (should not be used manually).
 */
type Enumerate<N extends number, Acc extends number[] = []> = Acc['length'] extends N
  ? Acc[number]
  : Enumerate<N, [...Acc, Acc['length']]>;
/**
 * Inclusive integer union from `Min` to `Max`.
 *
 * @template Min - Minimum value of the range (inclusive).
 * @template Max - Maximum value of the range (inclusive). Defaults to `10`.
 * @returns Union of every integer in `[Min, Max]`, or `never` when `Min > Max`.
 * @example
 * ```ts
 * type Range = NumberRange<3, 10>; // 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10
 * ```
 * @example
 * ```ts
 * type Range = NumberRange<11, 10>; // never
 * ```
 */
export type NumberRange<Min extends number, Max extends number = 10> = [Min] extends [Max]
  ? Min
  : [Min] extends [Enumerate<Max>]
    ? Exclude<Enumerate<Max>, Enumerate<Min>> | Max
    : never;
