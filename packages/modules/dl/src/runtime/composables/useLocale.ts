import { appHelpers, useAppConfig, useRoute, utilCastItem } from '#imports';
import { computed } from 'vue';

import type { InitialAppConfig } from '@vuehouse/dl/types';
import type { ComputedRef } from 'vue';

/**
 * `useLocale` composable
 *
 * Reads the locale from the first URL segment. SSR and the client both use that segment.
 * A segment counts only when it is a non-default code from `dl.locale`. The default locale stays unprefixed,
 * so `/en/docs` is not treated as English when `en` is the default.
 *
 * The landing path `/` has no prefix. Its locale is the `dl.locale` cookie when that code is allowlisted.
 *
 * @returns Active locale code and the content path with that prefix removed.
 * @example
 * ```ts
 * const { code, path } = useLocale();
 * // `/de/docs/guide` with `de` in `dl.locale` resolves to code `de` and path `/docs/guide`.
 * ```
 */
export default function useLocale(): {
  enabled: ComputedRef<boolean>;
  code: ComputedRef<string>;
  path: ComputedRef<string>;
  barePath: ComputedRef<string>;
} {
  const route = useRoute();
  const {
    dl: { locale },
  } = utilCastItem<InitialAppConfig>(useAppConfig());
  const resolvedLocale = computed(() => appHelpers.resolveLocalePath(route.path));
  const isLocaleEnabled = (locale?.locales?.length ?? 0) > 1;

  return {
    enabled: computed(() => isLocaleEnabled),
    code: computed(() => resolvedLocale.value.code),
    path: computed(() => resolvedLocale.value.path),
    barePath: computed(() => stripLeadingLocale(resolvedLocale.value.path, resolvedLocale.value.code)),
  };
}
/**
 * Removes a locale code only when it is the first path segment.
 *
 * `/de/deployment` becomes `/deployment`. A later segment such as `/docs/deployment` stays intact.
 *
 * @param path - Content path, with or without a leading locale prefix.
 * @param code - Active locale code.
 * @returns Path without that leading prefix.
 */
function stripLeadingLocale(path: string, code: string): string {
  const localePrefix = `/${code}`;
  if (path === localePrefix) return '/';
  if (path.startsWith(`${localePrefix}/`)) return path.slice(localePrefix.length) || '/';
  return path;
}
