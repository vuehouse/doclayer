const PRODUCTION_SITE_URL = process.env.DL_META_DOMAIN || 'https://doclayer.dev';

/**
 * Normalizes a site URL to its origin.
 *
 * @param rawURL - Raw site URL.
 * @returns Resolved origin.
 */
function normalizeOrigin(rawURL: string): string {
  const normalized = /^https?:\/\//i.test(rawURL) ? rawURL : `https://${rawURL.trim()}`;
  return new URL(normalized).origin;
}
/**
 * Resolves the canonical public domain for SEO, schema.org, security, and LLMs metadata.
 *
 * @returns Resolved metadata domain origin.
 */
export function resolveMetaDomain(): string {
  const rawURL =
    (typeof process.env.NUXT_PUBLIC_BASE_URL === 'string' && process.env.NUXT_PUBLIC_BASE_URL) || PRODUCTION_SITE_URL;
  // Try to normalize the origin
  try {
    return normalizeOrigin(rawURL);
  } catch {
    return PRODUCTION_SITE_URL;
  }
}
