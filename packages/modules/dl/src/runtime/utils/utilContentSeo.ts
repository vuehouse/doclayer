import { utilObjectParser } from '#exports';
import { isRef, toRaw } from 'vue';

import type { CollectionName, Collections, Nullable } from '@vuehouse/dl/types';
import type { Ref } from 'vue';

/** Page(s) SEO metadata type. */
type SEO<T> = Exclude<Exclude<T, any[]>, undefined>;
/** Page(s) SEO metadata tuple. */
type SEOTuple<Seo, SchemaOrg> = [seo: SEO<Seo>, schemaOrg?: SEO<SchemaOrg>];

/**
 * `utilContentSeo` utility function
 *
 * Extracts the SEO and Schema.org metadata from a Page Collection item.
 *
 * @param pageData - Page Collection item.
 * @param schemaOrg - Whether to extract the schema.org metadata. Defaults to `true`.
 * @returns SEO and Schema.org metadata as an array of [seo, schemaOrg].
 * @example
 * ```ts
 * const seo = utilContentSeo(pageData);
 * console.log(seo); // [seo, schemaOrg]
 * ```
 * @example
 * ```ts
 * const seo = utilContentSeo(pageData, false);
 * console.log(seo); // [seo]
 * ```
 */
export default function utilContentSeo(
  pageData: Nullable<Collections[CollectionName] | Ref<Collections[CollectionName]>>,
  schemaOrg: boolean = true,
) {
  if (!pageData) return [];
  const { _seo, _schemaOrg } = (isRef(pageData) ? pageData.value : pageData) || {};
  if (!_seo && schemaOrg && !_schemaOrg) return [];
  return [
    Array.isArray(_seo) ? extractMetadata(_seo) : _seo,
    schemaOrg && (Array.isArray(_schemaOrg) ? extractMetadata(_schemaOrg) : _schemaOrg),
  ] as SEOTuple<typeof _seo, typeof _schemaOrg>;
}
/**
 * Extracts metadata from an array and returns an object with the extracted metadata.
 *
 * @param array - Array of metadata to extract from.
 * @returns Object with the extracted metadata.
 */
function extractMetadata<T extends Record<string, any>>(array: T[]) {
  let result = {};
  array.map((item) => {
    if (!item) return;
    if (Array.isArray(item)) return extractMetadata(item);
    result = { ...result, ...(typeof item === 'string' ? { [item]: item } : utilObjectParser(toRaw(item))) };
  });
  return result as Partial<T>;
}
