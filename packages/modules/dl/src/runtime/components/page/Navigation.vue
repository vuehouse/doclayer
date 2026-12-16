<script setup lang="ts">
import {
  queryCollectionItemSurroundings,
  useAppConfig,
  useAsyncData,
  useLocale,
  useNavigationData,
  useRouter,
  useState,
  utilCastItem,
  utilCollectionCheck,
  utilCollectionName,
  utilSlugGen,
} from '#imports';
import { computed, toValue } from 'vue';

import type { ContentNavigationItem } from '@nuxt/content';
import type { CollectionName, InitialAppConfig, Nullable, QueryCollectionItemSurroundings } from '@vuehouse/dl/types';
import type { RouteLocationNormalizedLoaded } from 'vue-router';

const {
  dl: {
    ui: { truncatePageNavigationDescription: truncateDescription, truncatePageNavigationTitle: truncateTitle },
  },
} = utilCastItem<InitialAppConfig>(useAppConfig());
const router = useRouter();
const locale = useLocale();

const contentPath = computed(() => locale.barePath.value.replace(/\/$/, ''));
const contentRoute = router.resolve({ path: contentPath.value }) as RouteLocationNormalizedLoaded;
// Collection is the first segment of the content path. A locale prefix is not a collection.
const collection = toValue(await utilCollectionName<CollectionName>(contentRoute));
const { getFlatNavigationData } = useNavigationData(collection);
const { data: navigation } = await getFlatNavigationData();
// Fetch surroundings (previous and next pages) for current path
const surroundingsData = useState<Nullable<ContentNavigationItem[]>>(
  `dl-surroundings-${utilSlugGen(contentPath.value, 'path')}`,
);
if (utilCollectionCheck(collection) && !surroundingsData.value) {
  const { data: surroundings } = await useAsyncData<ContentNavigationItem[]>(
    `surroundings-${contentPath.value}`,
    async () =>
      utilCastItem<QueryCollectionItemSurroundings<CollectionName>>(queryCollectionItemSurroundings)(
        collection!,
        contentPath.value,
        {
          before: 2,
          after: 2,
          fields: ['title', 'path', 'description'],
        },
      ),
  );
  surroundingsData.value = surroundings.value;
}
// Get/set navigation page links
const pages = toValue(surroundingsData.value);
const previousPage = computed(() =>
  pages?.findLast((page, index) => index < 2 && page?.path && !page.path.includes('.navigation')),
);
const previousPageSection = computed(() => navigation.value?.find((item) => item?.path === previousPage.value?.path));
const nextPage = computed(() =>
  pages?.find((item, index) => index > 1 && item?.path && !item.path.includes('.navigation')),
);
const nextPageSection = computed(() => navigation.value?.find((item) => item?.path === nextPage.value?.path));
</script>

<template>
  <nav
    aria-label="Page Navigation"
    class="u-space-my u-background-color u-border-color! u-border-radius border grid grid-cols-12 relative overflow-hidden"
  >
    <div :class="!previousPage && 'pointer-events-none'" class="uc-page-nav-previous col-span-2">
      <NuxtLink v-if="previousPage" :to="previousPage.path" aria-label="Previous page" role="button">
        <figure class="u-space-py items-end">
          <figcaption class="-left-[0.6rem]">
            <Icon name="lucide:arrow-left" class="w-[1.2rem] h-[1.2rem]" />
          </figcaption>
        </figure>
      </NuxtLink>
    </div>
    <div :class="!nextPage && 'pointer-events-none'" class="uc-page-nav-next col-span-10 relative">
      <div
        v-if="previousPage"
        class="md:items-start! absolute top-(--app-spacing) left-(--app-spacing) w-[90%]! translate-y-[200%]"
      >
        <h5 :class="{ truncate: truncateTitle }">
          <template v-if="previousPageSection">
            <span class="u-text-color-secondary!">{{ previousPageSection.title }}</span>
            <span class="u-text-color-doomed! u-text-weight-default"> / </span>
          </template>
          <template v-if="previousPage">{{ previousPage.title }}</template>
          <template v-else>No previous pages</template>
        </h5>
        <p :class="{ truncate: truncateDescription }" class="self-start">
          {{ previousPage.description }}
        </p>
      </div>
      <NuxtLink v-if="nextPage" :to="nextPage.path || '/'" aria-label="Next page" role="button">
        <figure class="border-l">
          <figcaption class="-right-[0.6rem]">
            <Icon name="lucide:arrow-right" class="w-[1.2rem] h-[1.2rem]" />
          </figcaption>
          <div :class="!nextPage && 'opacity-50'" class="md:items-start! translate-y-[0%]">
            <h5 :class="{ truncate: truncateTitle }">
              <template v-if="nextPageSection">
                <span class="u-text-color-secondary!">{{ nextPageSection.title }}</span>
                <span class="u-text-color-doomed! u-text-weight-default"> / </span>
              </template>
              {{ nextPage.title }}
            </h5>
            <p :class="{ truncate: truncateDescription }">
              {{ nextPage?.description || 'You have reached the end of the content' }}
            </p>
          </div>
        </figure>
      </NuxtLink>
      <figure v-else class="border-l">
        <div class="md:items-start! translate-y-[0%] opacity-50">
          <h5 :class="{ truncate: truncateTitle }">No further pages</h5>
          <p :class="{ truncate: truncateDescription }">You have reached the end of the content</p>
        </div>
      </figure>
    </div>
  </nav>
</template>

<style lang="css" scoped>
@import '@vuehouse/dl/styles/utilities.css';

nav > div:hover + div {
  > div {
    @apply translate-y-[0%];
  }
  figure {
    > div {
      @apply -translate-y-[200%];
    }
  }
}
/* Classes were moved to the styles section since they're repeated across the elements.  */
.uc-page-nav-previous,
.uc-page-nav-next {
  figure,
  figure *,
  > div {
    @apply transition-all duration-300 cursor-pointer;
  }
  figure {
    @apply u-border-color! flex flex-col justify-start h-full u-space-p pr-[3.7rem]! items-start relative min-h-24;
    &:hover {
      @apply u-background-color-doomed;
      span {
        @apply animate-pulse;
      }
      h5 span {
        @apply animate-none;
      }
      figcaption {
        @apply u-background-color;
      }
    }
    figcaption {
      @apply u-border-color border absolute -top-[0.4rem] w-12 h-12 rounded-full flex items-center justify-center;
    }
  }
  div {
    @apply overflow-hidden w-full flex flex-col items-center gap-0;
    h5,
    p {
      @apply u-text-color w-full self-start;
    }
    h5 {
      @apply my-0! leading-[1.9rem];
    }
    p {
      @apply m-0 text-sm/[1.5rem] self-center;
      &.truncate {
        @apply truncate;
      }
    }
  }
}
</style>
