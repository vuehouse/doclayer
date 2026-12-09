import { useAppConfig, useRoute, utilCastItem } from '#imports';
import { localeCodePattern } from '../../utils/app';
import { computed } from 'vue';

import type { ComputedRef } from 'vue';
import type { InitialAppConfig, Locale } from '@vuehouse/dl/types';

/** Locale taken from the URL, plus the path used to load the content document. */
export type LocaleRoute = {
  /** Active locale code. The default locale when the URL has no locale prefix. */
  code: string;
  /**
   * Route path with a recognized locale prefix removed.
   * Passed to the content query. The prefix is not turned into a filesystem path.
   */
  path: string;
};

/**
 * `useLocale` composable
 *
 * Reads the locale from the first URL segment. SSR and the client both use that segment.
 * A segment counts only when it is a non-default code from `dl.locale`. The default locale stays unprefixed,
 * so `/en/docs` is not treated as English when `en` is the default.
 *
 * @returns Active locale code and the content path with that prefix removed.
 * @example
 * ```ts
 * const { code, path } = useLocale();
 * // `/de/docs/guide` with `de` in `dl.locale` resolves to code `de` and path `/docs/guide`.
 * ```
 */
export default function useLocale(): {
  code: ComputedRef<string>;
  path: ComputedRef<string>;
  barePath: ComputedRef<string>;
} {
  const route = useRoute();
  const { dl } = utilCastItem<InitialAppConfig>(useAppConfig());
  const resolvedLocale = computed(() => resolveLocalePath(route.path, dl.locale));
  return {
    code: computed(() => resolvedLocale.value.code),
    path: computed(() => resolvedLocale.value.path),
    barePath: computed(() => resolvedLocale.value.path.replace(`/${resolvedLocale.value.code}`, '')),
  };
}
/**
 * Resolves the active locale and the content path for a URL path.
 *
 * The first segment is a prefix only when it is a non-default code from `dl.locale`
 * and matches the locale code pattern. Any other path is unchanged, and the default
 * locale code is never removed. The cookie is not consulted.
 *
 * @param path - Route path, without a query or hash.
 * @param locale - `dl.locale` from the app config.
 * @returns Active code and the path used to query content.
 * @example
 * ```ts
 * resolveLocalePath('/de/docs/guide', {
 *   default: 'en',
 *   locales: [
 *     { code: 'en', label: 'English' },
 *     { code: 'de', label: 'Deutsch' },
 *   ],
 * });
 * ```
 */
export function resolveLocalePath(path: string, locale?: Locale): LocaleRoute {
  const defaultLocaleCode = typeof locale?.default === 'string' && locale.default ? locale.default : 'en';
  const routePath = path.startsWith('/') ? path : `/${path}`;
  const routePrefix = routePath.split('/').at(1) ?? '';
  if (
    !routePrefix ||
    routePrefix === defaultLocaleCode ||
    !localeCodePattern.test(routePrefix) ||
    !hasLocaleCode(locale, routePrefix)
  ) {
    return { code: defaultLocaleCode, path: routePath };
  }
  return { code: routePrefix, path: routePath.slice(routePrefix.length + 1) || '/' };
}
/**
 * Whether `code` is one of the configured locale entries.
 *
 * @param locale - `dl.locale` from the app config.
 * @param code - Path segment already checked against the locale code pattern.
 * @returns `true` when the segment is in `dl.locale.locales`.
 */
function hasLocaleCode(locale: Locale | undefined, code: string): boolean {
  const locales = locale?.locales;
  if (!Array.isArray(locales)) return false;
  return locales.some((entry) => entry?.code === code);
}
