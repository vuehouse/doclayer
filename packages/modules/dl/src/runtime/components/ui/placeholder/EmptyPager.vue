<script setup lang="ts">
import { useRoute } from '#imports';
import { computed } from 'vue';

const route = useRoute();
const props = defineProps<{ pagePath?: string }>();

const computedPageData = computed(() => {
  const path = props.pagePath || route.path;
  const [page] = path.split('/').splice(-1);
  const folder = path.split('/').slice(1, -1).join('/');

  return {
    page,
    folder,
  };
});
const computedPageIndex = computed(
  () => computedPageData.value.page === 'index' || computedPageData.value.page === '',
);
</script>

<template>
  <div class="u-text-color-doomed u-space-mt flex flex-col items-center text-center">
    <div class="u-border-color-secondary flex justify-center items-center border rounded-full w-24 h-24">
      <Icon name="lucide:pencil-off" class="u-text-color-secondary text-[2rem] animate-pulse" />
    </div>
    <h4 class="u-space-mt">Missing Page Content</h4>
    <p class="mt-0!">
      <template v-if="computedPageIndex">
        Please add <code>index.md</code> file into your <code>content/landing</code> folder.
      </template>
      <template v-else>
        Please add <code>{{ computedPageData.page }}.md</code> file into your
        <code>content/{{ computedPageData.folder }}</code> folder.
      </template>
    </p>
  </div>
</template>
