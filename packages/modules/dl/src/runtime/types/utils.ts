/** Generic Function */
export type Function<R = void> = (...args: any[]) => R;
/** Global ESM Module Body */
export type Module<M = unknown> = { default: M };
/**
 * Exact type match between two types A and B.
 *
 * @template A - First type to compare.
 * @template B - Second type to compare.
 * @example
 * ```ts
 * function getUser<T>(user: Exact<T, User>) {
 *    console.log(user);
 * }
 * ```
 */
export type Exact<A, B> = A extends B ? (B extends A ? A : never) : never;
/**
 * Deeply makes all properties in a given object possible undefined.
 *
 * @template T - Object to be deeply made possible undefined.
 */
export type DeepPartial<T> = {
  [K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : T[K];
};
/**
 * Makes specific keys in an object optional (partial) or required based on a condition.
 *
 * @template T - Original object to be resolved.
 * @template Keys - Keys of the object to be made optional or required.
 * @template IsOptional - Condition type to determine if the keys should be optional or required.
 * @template ConditionRef - Condition value that triggers the keys to be optional (default is `true`).
 */
export type KeyPartial<
  T extends object,
  Keys extends keyof T,
  IsOptional extends boolean,
  ConditionRef extends boolean = true,
> = Omit<T, Keys> &
  ([IsOptional] extends [ConditionRef]
    ? // optional key
      { [P in Keys]?: T[P] }
    : // required key
      { [P in Keys]-?: T[P] });
/**
 * Removes `undefined(s)` from a given object keys.
 *
 * @template T - Object from which `undefined(s)` should be removed (reversed).
 */
export type ReverseUndefined<T> = {
  [K in keyof T]-?: undefined extends T[K] ? Exclude<T[K], undefined> : T[K];
};
/**
 * Makes all properties in a given object mutable.
 *
 * @template T - Object to be made mutable.
 * @example
 * ```ts
 * type Foo = Mutable<{ readonly bar: string }>; // { bar: string }
 * ```
 */
export type Mutable<T> = { -readonly [P in keyof T]: T[P] };
/**
 * Flattens objects allowing them to be fully inferred and displayed.
 * Prettifies objects definition structure.
 *
 * WARNING: Use this type wisely as it can cause type inference issue, especially from the external resources.
 * It may flatten the imported object structure making it inference flawed. It's recommended to use this type
 * only for the internally defined objects.
 *
 * @template T - Object to prettify.
 */
export type Prettify<T> = T extends Primitive
  ? T
  : {
      [K in keyof T]: T[K];
    } & {};
/**
 * Concatenates an array of strings into a single string with a specified divider.
 *
 * @template T - Array of strings to be concatenated.
 * @template Divider - String used to separate the concatenated values, default is a space.
 * @returns Single string with all elements of the array joined by the specified divider.
 */
export type ArrayToString<T extends readonly string[], Divider extends string = ' '> = T extends []
  ? ''
  : T extends [infer First extends string]
    ? First
    : T extends [infer First extends string, ...infer R extends string[]]
      ? `${First}${Divider}${ArrayToString<R, Divider>}`
      : string;
/**
 * Checks if a given type is a tuple.
 *
 * @template T - Type to check if it is a tuple.
 * @returns `true` if T is a tuple, otherwise `false`.
 */
type IsTuple<T extends readonly any[]> = T['length'] extends number ? false : true;
/**
 * Requires a tuple type (creates `as const` equivalent).
 *
 * @template T - Type to check if it is a tuple.
 * @returns Tuple type if T is a tuple, otherwise `never`.
 * @example
 * ```ts
 * type Foo = RequireConst<[1, 2, 3]>; // [1, 2, 3]
 * type Bar = RequireConst<[1, 2, 3]>; // never
 * ```
 */
export type RequireConst<T extends readonly any[]> = IsTuple<T> extends true ? T : never;
/**
 * Makes a type nullable.
 *
 * @template T - Type to be made nullable.
 */
export type Nullable<T> = T extends null | undefined ? T : T | undefined;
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
 * Loose Autocomplete for string literals.
 *
 * @template T - String literal type to be used for autocomplete.
 * @returns Type that allows both the specified string literals and any other string.
 */
export type LooseAutocomplete<T extends string | null> = T extends null
  ? Exclude<T, null> | (string & {})
  : T | (string & {});
/**
 * Loosens the type constraints of an object with a fixed structure.
 *
 * Useful when you want to accept either a specific object type, a generic object, or null as values.
 *
 * @template T - The base object type, should extend Record<string, unknown> or null.
 * @returns The loose object type: `T | Record<string, unknown> | null`
 */
export type LooseObject<T extends object | null> = T extends null ? null : T & object;
/**
 * Extracts the substring before or after a specified delimiter from a string literal.
 *
 * @template T - String input.
 * @template Delimiter - Delimiter to split on (default: '-').
 * @template Side - 'before' to get the substring before the delimiter, 'after' to get the substring after. Defaults to 'before'.
 * @returns Substring on the specified side of the delimiter, or the original string if the delimiter is not present.
 *
 * @example
 * ```ts
 *   type Foo = ExtractDelimiterString<'hello-world', '-', 'before'>; // 'hello'
 *   type Bar = ExtractDelimiterString<'abc_def', '_', 'after'>; // 'def'
 *   type Baz = ExtractDelimiterString<'xyz', '_', 'after'>; // 'xyz'
 * ```
 */
export type ExtractDelimiterString<
  T extends string,
  Delimiter extends string = '-',
  Side extends 'before' | 'after' = 'before',
> = T extends `${infer Prefix}${Delimiter}${infer Suffix}` ? (Side extends 'before' ? Prefix : Suffix) : T;
/** Depth levels for deep type utilities. */
type Depth = [never, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
/** Truncates non-primitive types to stop deep instantiation. */
type DeepLimitedTruncated<T> = T extends Primitive ? T : unknown;
/**
 * Deeply resolves nested properties up to a specified depth.
 * Use to prevent "Type instantiation is excessively deep" (TS2589) errors.
 *
 * @template T - Type to resolve.
 * @template DepthLevel - Depth to stop at (default is 5).
 */
export type DeepLimited<T, DepthLevel extends number = 5> = DepthLevel extends 0
  ? DeepLimitedTruncated<T>
  : T extends object
    ? { [P in keyof T]: DeepLimited<T[P], Depth[DepthLevel]> }
    : T;
/**
 * Deeply makes all properties in a given object readonly up to a specified depth.
 *
 * @template T - Object to be deeply made readonly.
 * @template DepthLevel - Depth to stop at (default is 10).
 * @returns Object with all properties made readonly up to the specified depth.
 */
export type DeepLimitedReadonly<T, DepthLevel extends number = 10> = DepthLevel extends 0
  ? T // Base case: stop at depth 0
  : {
      readonly [P in keyof T]: T[P] extends object
        ? DeepLimitedReadonly<T[P], Depth[DepthLevel]> // Decrement depth
        : T[P];
    };
/** Primitive(s) */
export type Primitive = string | number | boolean | bigint | symbol;
export type PrimitiveArray = Primitive[];
export type PrimitiveRecord<Excluding extends Primitive = any, ExtendedKeys extends string = string> = Record<
  string & ExtendedKeys,
  Exclude<Excluding, Primitive>
>;
export type PrimitiveNestedRecord<Excluding extends Primitive = any, ExtendedKeys extends string = string> = Record<
  string & ExtendedKeys,
  Exclude<Excluding, Primitive> | PrimitiveRecord<Excluding>
>;
/** Lexical(s) */
export type Letter =
  | 'a'
  | 'b'
  | 'c'
  | 'd'
  | 'e'
  | 'f'
  | 'g'
  | 'h'
  | 'i'
  | 'j'
  | 'k'
  | 'l'
  | 'm'
  | 'n'
  | 'o'
  | 'p'
  | 'q'
  | 'r'
  | 's'
  | 't'
  | 'u'
  | 'v'
  | 'w'
  | 'x'
  | 'y'
  | 'z';
export type LetterUppercase = Uppercase<Letter>;
export type LetterCamelcase<T extends string> = T extends LetterUppercase ? T : never;
export type NumberString = `${number}`;
/**
 * Represents a boolean value, which can be the boolean primitive or its string equivalents.
 * Useful for handling booleans that may be passed as a strings (e.g., from markdown or APIs).
 */
export type StringifiedBoolean<T extends string = 'true' | 'false'> = boolean | T;
