<script setup lang="ts">
// TODO [next]: use DlLink in template as an universal, generic solution
import {
  useAppConfig,
  useContentGuard,
  useCookie,
  useLocale,
  useModuleOptions,
  useNavigationData,
  useRoute,
  useRouter,
  useRuntimeHook,
  useURLResolver,
  utilCastItem,
  utilCollectionName,
  utilTransformers,
} from '#imports';

import { computed, nextTick, ref, shallowRef, toValue, watch } from 'vue';

import type { ContentNavigationItem } from '@nuxt/content';
import type { TooltipProps } from '@nuxt/ui';
import type { InitialAppConfig, NavigationBlock } from '@vuehouse/dl/types';
import type { RouteLocationNormalizedLoaded } from 'vue-router';

const {
  dl: {
    ui: { navPreview },
  },
} = utilCastItem<InitialAppConfig>(useAppConfig());

const moduleOptions = useModuleOptions().value;
const router = useRouter();
const route = useRoute();
const locale = useLocale();

const contentRoute = router.resolve({ path: locale.barePath.value }) as RouteLocationNormalizedLoaded;
const collectionName = await utilCollectionName(contentRoute);
const { getNavigationData } = useNavigationData(collectionName.value);

const previewTooltipConfig: TooltipProps['content'] = {
  side: 'bottom',
  align: 'start',
  sideOffset: -2,
  collisionPadding: 10,
  avoidCollisions: true,
};

const contentPath = computed(() => locale.path.value);
const navigation = ref((await getNavigationData()).data.value || []);
const isNavigationAvailable = computed(() => navigation.value && navigation.value.length !== 0);
const isOneLevelNavigation = shallowRef(false);
const builtSections = ref<NavigationBlock[]>([]);
const activeSectionCookie = useCookie<string>('dl-nav-state');
const activeSection = shallowRef<string | undefined>(activeSectionCookie.value?.toString());

const resolvePageTitle = (page: NavigationBlock['pages'][number]): string => page.label || page.title;
const transformURL = (path: string) => utilTransformers.transformURL(path, { stripTrailingSlash: true });
const getCurrentPath = (path: string) => transformURL(contentPath.value) === transformURL(path);
const isNavigationLoading = (routePath: string) => transformURL(nextRoutePath.value || '') === transformURL(routePath);
/**
 * Builds navigation sections based on the current route.
 *
 * @param forceFetch - Forces to build navigation sections at start.
 */
async function buildSections(forceFetch: boolean = false) {
  const newCollectionName = toValue(await utilCollectionName(contentRoute));
  if (newCollectionName !== collectionName.value || forceFetch) {
    navigation.value = (await getNavigationData(newCollectionName)).data.value || [];
    collectionName.value = newCollectionName;
    builtSections.value = [];
  }
  const sections = await parseSections();
  if (isOneLevelNavigation.value) {
    const [section] = utilCastItem<[NavigationBlock] | []>(navigation.value || []);
    builtSections.value = section ? [resolveNavigationItem(section)] : [];
  } else {
    // @ts-ignore :: potential infinite loop
    builtSections.value = sections.flatMap((item) => resolveNavigationItem(item));
  }
}
/**
 * Parses navigation sections to build the navigation tree and distinguish between one/multi-level navigation.
 */
async function parseSections() {
  isOneLevelNavigation.value = false;
  return await Promise.all(
    navigation.value?.map((item) =>
      item.children
        ? [
            ...item.children.flatMap((item) => {
              if (!item.children || item.children?.length === 0) isOneLevelNavigation.value = true;
              return item;
            }),
          ]
        : [],
    ) || [],
  );
}
/**
 * Resolves/validates the built navigation items.
 *
 * @param item - Navigation item (section if defined).
 * @returns Calls {@link useContentGuard} when navigation item metadata is missing.
 */
function resolveNavigationItem(item: NavigationBlock[] | NavigationBlock[number]): typeof item {
  if (Array.isArray(item)) return item.map((subitem) => resolveNavigationItem(subitem));
  const { title, children, icon } = item;
  return useContentGuard(
    !icon || !title,
    {
      source: 'LayoutNavigation',
      message: `It looks like your '.navigation' file for the '${title || 'unknown'}' section is missing. If you have it, check if its title or icon is defined.`,
    },
    () =>
      ({
        label: title,
        icon: `lucide:${icon}`,
        pages: children.map((child: ContentNavigationItem) =>
          useContentGuard(
            (!child.title || !child.description) && child.children?.length !== 0,
            {
              source: 'LayoutNavigation',
              message: `It looks like your page '${child.title || 'unknown'}' (${child.path}) misses the title or description.`,
            },
            () => ({ ...child }),
          ),
        ),
      }) satisfies NavigationBlock,
  );
}
/**
 * Resolves preview data for a given array of pages.
 *
 * @param pages - Pages to resolve preview data for.
 * @returns Preview data.
 */
function handleDataPreview(pages: NavigationBlock['pages']) {
  const pagesCount = pages.length;
  return {
    pages: pagesCount > 10 ? pages.slice(0, 9) : pages,
    more: pagesCount > 10,
    count: pagesCount,
    countMore: pagesCount > 10 ? pagesCount - 10 : 0,
  };
}
/**
 * Finds navigation section containing the current page, updating it further.
 */
function handleActiveSection() {
  const sectionIndex = builtSections.value.findIndex((section) =>
    section.pages.some((page) => transformURL(page.path) === transformURL(contentPath.value)),
  );
  activeSection.value = sectionIndex !== -1 ? sectionIndex.toString() : '0';
  if (!activeSectionCookie.value || activeSectionCookie.value !== activeSection.value) handleActiveSectionUpdate();
}
/**
 * Updates active section cookie.
 */
function handleActiveSectionUpdate() {
  activeSectionCookie.value = activeSection.value!;
}
/**
 * Handles menu close event.
 */
function handleMenuClose() {
  document.body.classList.remove('_st-ma');
}

await buildSections();
handleActiveSection(); // Resolve during setup (SSR + client) so accordion state matches the payload HTML
watch(
  () => route.path,
  () => {
    nextTick(async () => {
      await buildSections(true);
      handleActiveSection();
      handleActiveSectionUpdate();
    });
  },
);

const nextRoutePath = shallowRef<string | null>(null);
// Assign loading path when navigating
router.beforeEach(async (to) => {
  nextRoutePath.value = to.path;
  return;
});
// Reset loading when navigation is complete
useRuntimeHook('page:loading:end', () => {
  setTimeout(() => {
    handleMenuClose();
    nextRoutePath.value = null;
  }, moduleOptions.baseTimeout);
});
</script>

<template>
  <nav
    aria-haspopup="true"
    aria-label="Application Navigation"
    class="overflow-y-scroll overflow-x-hidden lg:sticky lg:top-[7.2rem]"
  >
    <NuxtAccordion
      v-model="activeSection"
      :items="builtSections"
      type="single"
      @update:model-value="handleActiveSectionUpdate"
    >
      <template #default="{ item, open }">
        <NuxtTooltip
          :content="previewTooltipConfig"
          :delay-duration="500"
          :disabled="!navPreview || open"
          :ui="{
            content: 'uc-tooltip-appearance! u-background-blur! pr-[1.5rem] min-w-[5rem]! z-8',
          }"
        >
          <div class="w-[20rem] truncate py-[0.85rem]">{{ item.label }}</div>
          <template #content>
            <div class="uc-nav-section-preview u-space-p/2">
              <strong class="block u-space-my/2">Section Preview:</strong>
              <ul class="block list-none pl-0!">
                <li v-for="page in handleDataPreview(item.pages).pages" :key="`dl-preview-${page.stem}`">
                  <Icon name="lucide-file-text" size="15" class="u-text-color-doomed" />
                  <label class="u-space-pl/2">{{ resolvePageTitle(page) }}</label>
                </li>
                <li v-if="handleDataPreview(item.pages).more">
                  <Icon name="lucide-files" size="15" class="u-text-color-doomed" />
                  <label class="u-space-pl/2">{{ handleDataPreview(item.pages).countMore }} more pages</label>
                </li>
              </ul>
            </div>
          </template>
        </NuxtTooltip>
      </template>
      <template #content="{ item }">
        <div v-for="page in item.pages" :key="`dl-${page.stem}`" class="relative last-of-type:mb-4">
          <NuxtLink
            :to="useURLResolver(`${page.path}#top`)"
            :class="{ '_fn-n-al': getCurrentPath(page.path) }"
            class="relative flex items-center gap-2 text-sm pl-8"
          >
            {{ resolvePageTitle(page) }}
            <DlBadge
              v-if="page.badge"
              :label="page.badge.label || page.badge"
              :type="page.badge.type || 'info'"
              v-bind="page.badge"
            />
            <figure v-if="isNavigationLoading(page.path)"></figure>
          </NuxtLink>
        </div>
      </template>
    </NuxtAccordion>
    <template v-if="!isNavigationAvailable">
      <DlUiSkeletonNavigation />
    </template>
  </nav>
</template>

<style lang="css" scoped>
@import '@vuehouse/dl/styles/utilities.css';

nav {
  /* @tailwindcss-ignore */
  @apply max-h-[calc(100vh-(var(--app-layout-header-height)*1.5))] md:max-h-[calc(100vh-(var(--app-layout-header-height)*2))];
  @apply u-space-mb;
}
nav :deep(div[data-slot='item']):nth-of-type(1) button {
  @apply -mt-2;
}
nav :deep(button) {
  @apply bg-transparent shadow-none! p-0;
  span {
    &:nth-of-type(1),
    &:nth-of-type(0) {
      @apply mr-[0.4rem];
    }
  }
}
nav :deep(a) {
  /* TODO [next]: decide on how to position the navigation links - line height and height itself, loading indicator position as well */
  @apply transition-colors duration-200 hover:u-text-color-secondary flex items-center leading-8;
  &._fn-n-al {
    @apply u-text-color-secondary;
    &::before {
      @apply u-background-color-secondary;
    }
  }
  &::before {
    @apply content-[''] 
    uc-layout-nav-active-state-indicator-bg 
    block absolute left-2 top-0 h-full w-[0.05rem] 
    transition-all duration-500;
  }
}
/* Loading indicator (circle) while changing the root. */
:deep(figure) {
  @apply uc-layout-nav-loading-state-indicator-border 
  absolute top-[0.63rem] left-4 w-[0.7rem] h-[0.7rem] 
  border-[0.1rem] rounded-full 
  animate-spin;
}
</style>
<style lang="css">
@import '@vuehouse/dl/styles/utilities.css';

.uc-nav-section-preview {
  li {
    @apply flex justify-start items-center -ml-[0.2rem] pl-0!;
  }
}
</style>
