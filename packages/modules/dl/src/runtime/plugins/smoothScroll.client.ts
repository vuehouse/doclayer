import { defineNuxtPlugin, nextTick, useRoute, useRouter, useRuntimeHook } from '#imports';

/**
 * `scrollSmooth` plugin
 *
 * Handles smooth scrolling to page sections.
 */
export default defineNuxtPlugin({
  name: 'doclayer:smooth-scroll',
  setup() {
    if (document) document.documentElement.style.scrollBehavior = 'smooth';
    const timeout = 10;
    useRuntimeHook('page:loading:end', () => {
      const route = useRoute();
      if (route?.hash === '#top') {
        const domElement = resolveHashTarget(route.hash);
        // Instant jump on first load so long pages do not animate from the top.
        if (domElement)
          setTimeout(() => {
            document.documentElement.style.scrollBehavior = 'smooth';
            domElement.scrollIntoView({ behavior: 'instant' });
          }, timeout);
      }
    });
    // Vue Router reports manual manipulation over the history and scroll behavior.
    // The warning has been disabled within the `utilWarnPatternCheck.ts`.
    const router = useRouter();
    router.afterEach(async (to) => {
      if (to?.hash && to.hash !== '#top') {
        await nextTick(() => {
          const domElement = resolveHashTarget(to.hash);
          if (domElement) setTimeout(() => domElement.scrollIntoView({ behavior: 'smooth' }), timeout);
        });
      }
    });
  },
});
/**
 * Resolves the target element for a given hash.
 *
 * @param hash - Hash to resolve the target element for.
 */
function resolveHashTarget(hash: string | undefined): HTMLElement | null {
  if (!hash) return null;
  const id = hash.startsWith('#') ? hash.slice(1) : hash;
  return document.getElementById(id);
}
