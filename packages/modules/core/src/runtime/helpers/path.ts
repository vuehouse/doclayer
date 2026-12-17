/**
 * Detects a document path that can be prefixed without becoming a URL.
 *
 * @param path - Request path.
 * @returns Whether this path is a document path.
 */
export function isDocumentPath(path: string): boolean {
  if (!isAppPath(path)) return false;

  const segments = path.split('/');
  const leadingSegment = segments.at(1) ?? '';
  if (path !== '/' && (!leadingSegment || leadingSegment.startsWith('_') || leadingSegment.startsWith('.'))) {
    return false;
  }
  if (leadingSegment === 'api') return false;

  const trailingSegment = segments.at(-1) ?? '';
  // TODO [next]: revisit this as dotted files can be also documents like `0.1.md`
  return !trailingSegment.includes('.');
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
