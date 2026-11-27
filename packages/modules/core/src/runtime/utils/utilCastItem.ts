/**
 * `utilCastItem` utility function
 *
 * Casts a given item to a specified type `T`.
 *
 * It uses TypeScript's type assertion mechanism to perform the cast.
 * The function is generic and can be used to cast any item to any type.
 *
 * @param item - Item that needs to be cast.
 * @template T - Type to which the item should be cast.
 * @returns Casted item.
 * @example
 * ```ts
 * const result = utilCastItem<string>('Hello, world!');
 * console.log(result); // 'Hello, world!'
 * ```
 * @example
 * ```ts
 * const result = utilCastItem<number>(123);
 * console.log(result); // 123
 * ```
 * @example
 * ```ts
 * const result = utilCastItem<string>(123);
 * console.log(result); // 123 will be casted to a string, which stands as a wrong pattern but still possible
 * ```
 */
export default function utilCastItem<T>(item: any): T {
  return item as unknown as T;
}
