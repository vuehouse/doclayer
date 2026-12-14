// @ts-ignore :: Since this file is generated at runtime and may not be recognized by the TS compiler initially.
import localeRegistry from '#build/doclayer/locale.json';
import {
  appHelpers,
  defineNuxtRouteMiddleware,
  localeConfig,
  navigateTo,
  useCookie,
  useRequestHeader,
  useRuntimeConfig,
  utilCastItem,
} from '#imports';

import type { RuntimeConfig } from '@vuehouse/dl/types';

/**
 * Redirects an unprefixed document request when the locale cookie names another allowlisted language.
 */
export default defineNuxtRouteMiddleware((to) => {
  if (isPrerenderRequest()) return;

  const locale = utilCastItem<RuntimeConfig['public']>(useRuntimeConfig().public).locale;
  const localeCookie = useCookie<string | null>(locale?.cookie ?? '', localeConfig.cookieOptions);
  const search = to.fullPath.slice(to.path.length).split('#').at(0) ?? '';
  const target = appHelpers.resolveLocaleRedirect({
    search,
    path: to.path,
    cookie: localeCookie.value,
    registry: localeRegistry,
  });
  if (!target || target === to.path || target === `${to.path}${search}`) return;

  const resolved = appHelpers.resolveLocalePath(to.path);
  if (resolved.path === '/' && resolved.code !== localeRegistry.config.default) localeCookie.value = resolved.code;
  return navigateTo(target, { redirectCode: 302 });
});
/**
 * Detects the static crawl.
 *
 * The redirect stays off there. Following it would skip the unprefixed pages.
 *
 * @returns Whether this request is a prerender fetch.
 */
function isPrerenderRequest(): boolean {
  if ((import.meta as ImportMeta & { prerender?: boolean }).prerender) return true;
  return typeof useRequestHeader('x-nitro-prerender') === 'string';
}
