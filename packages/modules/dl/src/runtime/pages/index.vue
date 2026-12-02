<script setup lang="ts">
// TODO: create middleware for '/landing'
import {
  createError,
  definePageMeta,
  queryCollection,
  showError,
  useAsyncData,
  useContentTransformer,
  useDynamicHead,
  useInDocData,
  useState,
  utilCastItem,
  utilContentBody,
  utilContentSeo,
} from '#imports';

import type { CollectionName, Collections, QueryCollection } from '@vuehouse/dl/types';
import type { Ref } from 'vue';

type LandingCollectionItem = Collections['landing'];

definePageMeta({
  layout: 'landing',
  key: 'static',
});

const { data: inDocData } = useInDocData();

const pageData = useState<LandingCollectionItem>('dl-collection-landing-data');
if (!utilContentBody(pageData)) {
  const { data: page } = utilCastItem<Awaited<{ data: Ref<LandingCollectionItem> }>>(
    await useAsyncData(
      'landing',
      () =>
        utilCastItem<QueryCollection<CollectionName>>(queryCollection)('landing')
          .where('path', 'NOT LIKE', '%/.navigation')
          .first(),
      {
        dedupe: 'cancel',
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
const transformedPageData = useContentTransformer<typeof pageData.value>(pageData.value || {});

if (!pageBody) {
  const error = createError({
    statusCode: 404,
    statusMessage: `No page content found`,
    fatal: true,
  });
  showError(error);
}
</script>

<template>
  <NuxtLayout v-if="pageBody" name="landing">
    <ContentRenderer :data="inDocData" :value="transformedPageData" />
  </NuxtLayout>
</template>
