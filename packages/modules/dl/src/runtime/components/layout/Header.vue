<script setup lang="ts">
import { navigateTo, useAppConfig, useColorMode, useImage, useLocale, useRuntimeConfig, utilCastItem } from '#imports';
import { useDlSearchPrepare } from '@vuehouse/dl-search/exports';
import { computed, onMounted, ref, shallowRef, watch } from 'vue';

import type { AssistantStatus } from '@vuehouse/dl-search/types';
import type { InitialAppConfig, NavLink, Nullable, ReverseUndefined } from '@vuehouse/dl/types';
import type { ComputedRef } from 'vue';

/** Color mode determined by the preference or the predefined value. */
type ColorMode = (typeof colorMode)['preference'] | (typeof colorMode)['value'];

const {
  dl: { headerNav, headerIcons, ui },
} = utilCastItem<InitialAppConfig>(useAppConfig());
const { dlAiKit, dlSearch } = useRuntimeConfig().public;
const colorMode = useColorMode();
const locale = useLocale();
const $img = useImage();

const assistantStatus = shallowRef<AssistantStatus | null>(null);
const isAssistantAvailable = computed(
  () =>
    dlSearch.assistant?.enabled && (assistantStatus.value === 'finished' || assistantStatus.value === 'initialized'),
);
const isChatKitEnabled = computed(() => dlAiKit && ['remote', 'dl'].includes(dlSearch.assistant?.model?.type || ''));
const isCollectionPage = computed(() => locale.path.value !== '/');

const resolvedLogoPath = ref<ColorMode | undefined>(
  typeof ui.headerLogoPath === 'string' ? normalizeLogoPath(ui.headerLogoPath) : undefined,
);
const resolvedLinks = utilCastItem<ComputedRef<NavLink[]>>(computed(() => headerNav?.links || []));
const resolvedIcons = utilCastItem<ComputedRef<ReverseUndefined<NavLink>[]>>(
  computed(
    () =>
      headerIcons?.links?.map((link: NavLink) => ({
        ...link,
        icon: link.icon?.includes(':') ? link.icon : `bi:${link.icon}`,
      })) || [],
  ),
);
// Set all configured theme logo paths (light/dark). Always present for object configs so Nuxt Image can discover
// both during static prerender — not just the active theme.
const logoThemePaths = computed(() => {
  const configured = ui.headerLogoPath;
  if (typeof configured !== 'object' || !configured) return undefined;
  return [...new Set([configured.light, configured.dark].map(normalizeLogoPath).filter(Boolean))] as string[];
});
// Set theme logos not currently shown — still rendered (hidden) so IPX prerender discovers them. */
const logoAlternatePaths = computed(() =>
  (logoThemePaths.value || []).filter((path) => path !== resolvedLogoPath.value),
);
// Nuxt Image only queues `/_ipx/...` when `useImage()`/`NuxtImg` runs on server + prerender.
if (import.meta.server && import.meta.prerender && logoThemePaths) {
  for (const path of logoThemePaths.value || []) $img(path);
}

/**
 * Ensures logo paths are root-absolute (`/logo.webp`) so Nuxt Image/IPX resolves
 * public assets and static generation can discover them.
 *
 * @param path - Logo path to normalize.
 */
function normalizeLogoPath(path: Nullable<string>): Nullable<string> {
  if (!path) return undefined;
  if (/^(?:[a-z]+:)?\/\//i.test(path) || path.startsWith('/')) return path;
  return `/${path}`;
}
/**
 * Handles the logo path.
 *
 * @param $colorMode - Color mode preference.
 * @return Logo path.
 */
function handleLogoPath($colorMode?: ColorMode): Nullable<string> {
  const configuredLogo = ui.headerLogoPath;
  if (typeof configuredLogo === 'string') return normalizeLogoPath(configuredLogo);
  const fallback = configuredLogo?.fallback;
  return normalizeLogoPath(
    !$colorMode || $colorMode === 'system'
      ? fallback
      : ($colorMode === 'dark' ? configuredLogo?.dark : configuredLogo?.light) || fallback,
  );
}
/**
 * Evaluates the header navigation active link.
 *
 * Compares the content path with the locale prefix removed, so `/de/docs` still matches `/docs`.
 *
 * @param link - Navigation link to check if it is active.
 * @return Active link state.
 */
function handleActiveLink(link: NavLink) {
  const [_, collectionName] = link?.url?.split('/') || [undefined, undefined];
  const contentPath = locale.path.value;
  return (
    link.url === contentPath ||
    (collectionName && collectionName.length !== 0 && contentPath.includes(collectionName) && contentPath !== '/')
  );
}
/**
 * Resolves the links reverse.
 *
 * @param links - Links to resolve.
 */
function handleLinksReverse(links: NavLink[], reverse: boolean | undefined): NavLink[] {
  return (reverse ?? false) ? links.reverse() : links;
}
/**
 * Indication event to close menu is connected with navigating action, defined within the `Navigation.vue` component.
 * Styles are defined within the `base.css` file.
 *
 * `_st-ma` - state menu active
 */
function handleMenuShow() {
  globalThis.document?.body.classList.toggle('_st-ma');
}
/**
 * Initializes the search prepare.
 */
async function handleAssistantPrepareInit(): Promise<void> {
  if (!isCollectionPage.value) return;
  await useDlSearchPrepare(assistantStatus);
}

onMounted(() => {
  handleAssistantPrepareInit();
  resolvedLogoPath.value = handleLogoPath(colorMode.value || colorMode.preference);
});
watch(
  () => colorMode.value || colorMode.preference,
  ($colorMode: ColorMode) => {
    resolvedLogoPath.value = handleLogoPath($colorMode);
  },
);
</script>

<template>
  <header class="u-background-blur sticky top-0 border-b">
    <NuxtContainer>
      <div class="col-span-4 md:col-span-3 flex items-center space-x-4">
        <NuxtTooltip
          v-if="resolvedLogoPath"
          :delay-duration="0"
          aria-label="Go to Home Page"
          aria-describedby="tooltip-home-page"
          text="Go to Home Page"
          role="tooltip"
        >
          <NuxtLink id="tooltip-home-page" aria-label="Home Page" to="/" role="link" class="text-0">
            <NuxtImg alt="Application Logo" aria-label="Application Logo" :src="resolvedLogoPath" role="img" />
          </NuxtLink>
        </NuxtTooltip>
        <LazyNuxtImg
          v-for="path of logoAlternatePaths"
          :key="path"
          :src="path"
          alt=""
          aria-hidden="true"
          class="hidden"
        />
      </div>
      <div v-if="headerNav" class="col-span-6 hidden md:flex! items-center justify-center gap-4">
        <NuxtLink
          v-for="(link, index) of handleLinksReverse(resolvedLinks, ui?.headerNavReverse)"
          :key="`dl-header-nav-link-${index}`"
          :class="{ 'u-text-color-secondary!': handleActiveLink(link) }"
          :to="link.url"
          class="transition-all hover:u-text-color-secondary!"
        >
          {{ link.label }}
        </NuxtLink>
      </div>
      <div :class="headerNav ? 'col-span-8 md:col-span-3' : 'col-span-8'" class="flex items-center justify-end gap-4">
        <NuxtTooltip
          v-for="({ url, icon, label }, index) of handleLinksReverse(resolvedIcons, ui?.headerIconsReverse)"
          :key="`dl-header-icon-link-${index}`"
          :aria-describedby="`tooltip-header-icon-link-${index}`"
          :aria-label="label"
          :delay-duration="0"
          :disabled="label?.length === 0"
          :text="label"
          role="tooltip"
        >
          <Icon
            v-if="icon"
            :id="`tooltip-header-icon-link-${index}`"
            :name="icon"
            class="hidden sm:block!"
            @click="
              navigateTo(url, {
                external: url.startsWith('http'),
              })
            "
          />
        </NuxtTooltip>
        <template v-if="isCollectionPage">
          <LazyLayoutChat
            v-if="isAssistantAvailable && isChatKitEnabled"
            :assistant-status="assistantStatus"
            hydrate-on-idle
          />
          <LazyLayoutSearch :dl-chat-kit="isChatKitEnabled" :assistant-status="assistantStatus" />
        </template>
        <LayoutLocale v-if="locale.enabled" />
        <LayoutThemeToggle />
        <Icon
          v-if="isCollectionPage"
          class="lg:hidden focus:color-red-500"
          name="lucide:menu"
          @click="handleMenuShow"
        />
      </div>
    </NuxtContainer>
  </header>
</template>

<style lang="css" scoped>
@import '@vuehouse/dl/styles/utilities.css';

header div .iconify {
  @apply w-[v-bind(ui.headerIconSize)]! h-[v-bind(ui.headerIconSize)]!;
}
header img {
  @apply w-[v-bind(ui.headerLogoWidth)] h-[v-bind(ui.headerLogoHeight)];
}
</style>
