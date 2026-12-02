<script setup lang="ts">
import { useState } from '#app';
import {
  createError,
  queryCollection,
  showError,
  useAsyncData,
  useContentTransformer,
  useDynamicHead,
  useInDocData,
  useRoute,
  utilCastItem,
  utilCollectionCheck,
  utilCollectionName,
  utilContentBody,
  utilContentSeo,
  utilSlugGen,
  utilUID,
} from '#imports';
import { computed, toValue } from 'vue';

import type { CollectionName, Collections, QueryCollection } from '@vuehouse/dl/types';
import type { Ref } from 'vue';

const route = useRoute();
const { data: inDocData } = useInDocData();

const collection = toValue(await utilCollectionName<CollectionName>(route));
const pageData = useState<Collections[CollectionName]>(`dl-collection-${utilSlugGen(route?.path || utilUID())}-data`);
if (utilCollectionCheck(collection) && !utilContentBody(pageData)) {
  const normalizedPath = route.path.replace(/\/$/, '');
  const { data: page } = utilCastItem<Awaited<{ data: Ref<Collections[CollectionName]> }>>(
    await useAsyncData(
      normalizedPath,
      () =>
        utilCastItem<QueryCollection<CollectionName>>(queryCollection)(collection!)
          .path(normalizedPath)
          .where('path', 'NOT LIKE', '%/.navigation')
          .first(),
      {
        watch: [computed(() => route.path)],
        dedupe: 'cancel',
        immediate: true,
      },
    ),
  );
  // Assign fetched data for the first time
  pageData.value = page.value!;
}
const pageBody = utilContentBody(pageData);
if (pageBody) {
  const [seo, schemaOrg] = utilContentSeo(pageData);
  // Build SEO metadata dynamically
  await useDynamicHead({
    title: pageData.value.title,
    description: pageData.value.description,
    schemaOrg,
    seo,
  });
}
const tocData = computed(() => pageBody?.toc);
const transformedPageData = useContentTransformer<typeof pageData.value>(pageData.value || {});

// Define paths that are allowed to be 404, not throwing an error.
// These are the ones thar are called outside the app's domain, and might be side effect of the browser's activity.
const routeWhitelist = ['/.well-known/appspecific/com.chrome.devtools.json', '/_nuxt/'];
if (!pageBody && !routeWhitelist.includes(route.path)) {
  const error = createError({
    statusCode: 404,
    statusMessage: `No page content found for path: ${route.path}`,
    fatal: true,
  });
  // Server: throw so SSR / `__fallback` renders `error.vue`.
  // if (import.meta.server) throw error;
  showError(error);
}
</script>

<template>
  <NuxtLayout v-if="pageBody">
    <div class="u-space-pb u-border-color border-b relative">
      <PageHeader :meta="{ title: pageData!.title, description: pageData!.description }" :collection="collection" />
    </div>
    <div class="grid grid-cols-12 md:gap-10">
      <article class="col-span-12 md:col-span-9" data-dl-type="content-container">
        <ContentRenderer :data="inDocData" :value="transformedPageData" class="u-space-pb" />
        <PageNavigation />
      </article>
      <div v-if="tocData" class="hidden md:block col-span-3">
        <PageTableOfContent :toc="tocData" />
      </div>
    </div>
  </NuxtLayout>
</template>
