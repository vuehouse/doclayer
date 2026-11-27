/**
 * Checks if an error is accessible and safe to use.
 *
 * @param error - Error to check.
 * @returns - True if error is accessible and has content.
 */
function isErrorAccessible(error: unknown) {
  if (error == null) return false;
  if (typeof error !== 'object') return true; // Handle non-objects (strings, numbers, etc.)
  try {
    return typeof error === 'object' && ('message' in error || 'cause' in error);
  } catch {
    return false;
  }
}
/**
 * Replaces Object.keys(error).length && error || fallback.
 *
 * @param error - Error to check.
 * @param fallback - Fallback value if error is not accessible.
 * @returns - Error if accessible, otherwise fallback.
 *
 * TODO: make it global imported from core package
 */
export function resolveError(error: unknown, fallback = 'Unknown error') {
  return isErrorAccessible(error)
    ? (error as Error).message || (error as Error).cause || (typeof error === 'string' && error) || fallback
    : fallback;
}
