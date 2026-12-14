/**
 * Detects a document path that can be prefixed without becoming a URL.
 *
 * @param path - Request path.
 * @returns Whether this path is a document path.
 */
export function isDocumentPath(path: string): boolean {
  if (!isAppPath(path)) return false;
  const segments = path.split('/');
  const head = segments.at(1) ?? '';
  if (path !== '/' && (!head || head.startsWith('_') || head.startsWith('.'))) return false;
  if (head === 'api') return false;
  const leaf = segments.at(-1) ?? '';
  return !leaf.includes('.');
}
/**
 * Detects a same-origin path that can be prefixed without becoming a URL.
 *
 * @param path - Candidate path.
 * @returns Whether the path stays on this site.
 */
export function isAppPath(path: string): boolean {
  if (!path.startsWith('/') || path.startsWith('//')) return false;
  if (path.includes('\\') || path.includes('\0') || path.includes('://')) return false;
  return !path.split('/').includes('..');
}
