/** Slug type definition. */
type SlugType = 'simple' | 'path';

/**
 * `utilSlugGen` utility function
 *
 * Generates a URL-friendly slug from a given string.
 *
 * @param value - Value to convert to a slug (string).
 * @param type - Type of slug to generate: 'simple' (default) or 'path'.
 * @returns Slugified string.
 * @example
 * ```ts
 * const slug = utilSlugGen('Hello World');
 * console.log(slug); // hello-world
 * ```
 * @example
 * ```ts
 * const slug = utilSlugGen('collection/content-page.md', 'path');
 * console.log(slug); // collection-content-page
 * ```
 */
export default function utilSlugGen(value: unknown, type?: SlugType): string {
  const cleanValue = String(value ?? '').trim();
  if (!cleanValue) return '';

  if (type && type === 'path') {
    return (
      cleanValue
        // filter out .md or .yaml extension
        .replace(/\.(md|yaml)$/, '')
        // convert camel case to dashes
        .replace(/([a-z])([A-Z])/g, '$1-$2')
        // normalize and strip diacritics (e.g., ä -> a, ñ -> n)
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '')
        // filter out numbers like 01., 02., 2., 1. at start of segments
        .replace(/(?<=\/)\d+\./g, '')
        // remove any double slashes that may result
        .replace(/\/{2,}/g, '/')
        // remove trailing 'index' or '/index'
        .replace(/\/?index$/, '')
        // replace spaces and whitespace with dashes
        .replace(/\s+/g, '-')
        // remove trailing '/'
        .replace(/\/$/, '')
        // lowercase
        .toLowerCase()
    );
  }
  return (
    cleanValue
      // normalize and strip diacritics (e.g., ä -> a, ñ -> n)
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      // replace any sequence of non-alphanumeric chars with a single dash
      .replace(/[^a-z0-9]+/g, '-')
      // collapse multiple dashes
      .replace(/-+/g, '-')
      // trim leading/trailing dashes
      .replace(/^-|-$/g, '')
      // lowercase
      .toLowerCase()
  );
}
