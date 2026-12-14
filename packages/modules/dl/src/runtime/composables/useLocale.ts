import { appHelpers, localeConfig, useAppConfig, useCookie, useRoute, utilCastItem } from '#imports';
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
  const resolvedLocaleCookie = useCookie<string | null>(locale?.cookie ?? '', localeConfig.cookieOptions);
  const resolvedLocale = computed(() => appHelpers.resolveLocalePath(route.path, resolvedLocaleCookie.value));
  const isLocaleEnabled = (locale?.locales?.length ?? 0) > 1;

  return {
    enabled: computed(() => isLocaleEnabled),
    code: computed(() => resolvedLocale.value.code),
    path: computed(() => resolvedLocale.value.path),
    barePath: computed(() => resolvedLocale.value.path.replace(`/${resolvedLocale.value.code}`, '')),
  };
}
