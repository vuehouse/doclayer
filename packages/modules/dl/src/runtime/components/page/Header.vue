<script setup lang="ts">
import {
  onMounted,
  shallowRef,
  useLocale,
  useModuleOptions,
  useNavigationData,
  useTemplateRef,
  utilMDtoHTML,
  utilSafeHTML,
} from '#imports';

import type { CollectionName } from '@vuehouse/dl/types';

const props = withDefaults(
  defineProps<{
    /**
     * Page metadata.
     *
     * @default undefined
     */
    meta: {
      /**
       * Page title.
       */
      title: string;
      /**
       * Page description.
       */
      description: string;
    };
    /**
     * Collection name to use for the page.
     *
     * @default "docs"
     */
    collection?: CollectionName;
  }>(),
  {
    collection: 'docs',
  },
);

const moduleOptions = useModuleOptions().value;
const locale = useLocale();

const { getFlatNavigationData } = useNavigationData(props.collection);
const { data: navigation } = await getFlatNavigationData();
const figureRef = useTemplateRef<HTMLDivElement>('figureRef');
const sectionIcon = shallowRef<string | null>(null);
/**
 * Sets section header icon.
 */
(async function (): Promise<void> {
  if (navigation.value?.length === 0) return;
  const section = navigation.value?.find((item) => item?.path === locale.barePath.value);
  sectionIcon.value = section?.icon as string;
})();
onMounted(() => setTimeout(() => figureRef.value?.classList.add('u-slide-in'), moduleOptions.baseTimeout / 5));
</script>

<template>
  <section aria-label="Page Header" class="pr-0 text-[0rem] md:pr-24">
    <h1 aria-label="Page Title" class="u-page-heading-gradient! min-h-10 m-0! md:u-space-mt!">{{ meta.title }}</h1>
    <p
      aria-label="Page Description"
      class="u-page-heading-lead! u-h2 u-text-weight-bold"
      v-html="utilSafeHTML(utilMDtoHTML(meta.description))"
    />
    <figure
      v-if="sectionIcon"
      ref="figureRef"
      class="u-border-color border flex items-center justify-center hidden md:flex! absolute rounded-full -top-[0.2rem] right-0 w-20 h-20 transition-all duration-500"
    >
      <Icon :name="`lucide:${sectionIcon}`" class="inline-block opacity-50 w-10 h-10" />
    </figure>
  </section>
</template>

<style lang="css" scoped>
@import '@vuehouse/dl/styles/utilities.css';

figure {
  &.u-slide-in {
    @apply opacity-100;
  }
}
</style>
