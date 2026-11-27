import { defineNuxtPlugin } from '#imports';

/**
 * `preventRedirect` plugin
 *
 * Aligns `payload.path` with the real URL (including hash) so that a deferred route swap is skipped.
 *
 * Route (URL) hashes are client-only, so after a prerendered build Nuxt sees:
 * - server: `payload.path` (`/docs/foo`),
 * - client: `window.location` (`/docs/foo#top`).
 * These are not equal, causing a deferred route swap (`router.resolve(payload.path)` / `router.replace`)
 * that leaves `useRoute()` empty for a tick (rerender) — `.path` throws.
 *
 * CAUTION: do not delete `payload.path`; `router.resolve(undefined)` throws the same error.
 */
export default defineNuxtPlugin({
  name: 'doclayer:prevent-redirects',
  order: -100,
  setup(nuxtApp) {
    if (!import.meta.client || !nuxtApp.payload?.path) return;
    const { pathname, search, hash } = globalThis.location;
    if (!hash) return;

    const payloadPath = String(nuxtApp.payload.path).split(/[?#]/)?.at(0)?.replace(/\/$/, '') || '/';
    const locationPath = pathname.replace(/\/$/, '') || '/';
    if (payloadPath === locationPath) nuxtApp.payload.path = `${pathname}${search}${hash}`;
  },
});
