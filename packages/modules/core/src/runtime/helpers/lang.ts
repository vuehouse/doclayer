/**
 * Detects a plain object record.
 *
 * @param value - Candidate value.
 * @returns Whether `value` is a plain object.
 */
export function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}
