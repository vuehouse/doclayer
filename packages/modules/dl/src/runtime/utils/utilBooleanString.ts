import type { Nullable, StringifiedBoolean } from '@vuehouse/dl/types';

/**
 * `utilBooleanString` utility function
 *
 * Converts a string representing a boolean ("true" or "false") to an actual boolean value.
 *
 * @param value - String to convert.
 * @returns Boolean value if "true" or "false" (case-insensitive), otherwise the original value.
 * @example
 * ```ts
 * const result = utilBooleanString('true');
 * console.log(result); // true
 * ```
 */
export default function utilBooleanString<T extends string>(value: Nullable<StringifiedBoolean<T>>): Nullable<boolean> {
  if (typeof value !== 'string' && typeof value === 'boolean') return value as Nullable<boolean>;
  if (typeof value !== 'string') return undefined;
  // Prepare value for comparison
  const $value = value.trim().toLowerCase();
  if ($value === 'true') return true as boolean;
  if ($value === 'false') return false as boolean;
  return undefined;
}
