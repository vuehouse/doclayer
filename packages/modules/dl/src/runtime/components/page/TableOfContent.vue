<script setup lang="ts" generic="ToC extends PageCollectionItemBase['body']['toc']">
import { utilSafeHTML } from '#imports';
import { computed, onMounted, onUnmounted, ref, shallowRef } from 'vue';

import type { PageCollectionItemBase } from '@nuxt/content';

const props = defineProps<{ toc: ToC }>();

const isTopLevelHeadingAvailable = shallowRef<boolean>(true);
const activeHeaders = ref<Set<string>>(new Set(['top']));
const intersectingTargets = new Set<Element>();
const isTocAvailable = computed(() => props.toc?.links && props.toc.links.length !== 0);
const codeLikeChars = ['@', '#', '/', '.']; // use to disable link line wrapping (define from options?)
const tocRebuilt = computed(
  () =>
    props.toc?.links.flatMap((link, index) => {
      // Check if the first link is a top level heading (h1 is reserved for main header).
      if (index === 0 && link.depth !== 2) {
        isTopLevelHeadingAvailable.value = false;
      }
      // Return array with parent link and its children, as flat (if any)
      return [link, ...(link.children || [])];
    }) || [],
);
/**
 * Creates a ToC link manually to handle proper links structure for the page navigation.
 *
 * @param depth - Depth of the heading in the ToC.
 * @param label - Link label.
 * @param id - ID of the heading (section) to link to.
 * @returns Resolved HTML string for the ToC link.
 */
function resolveLinkTag(depth: number, label: string, id: string): string {
  const depthTag = depth === 2 ? 'strong' : 'span';
  const activeTag = computed(() => (activeHeaders.value.has(id) ? '_fn-a u-text-color-secondary!' : ''));
  return `
    <${depthTag}>
      <a href="#${id}" class="${activeTag.value}" aria-label="Jump to section: ${label}">
        ${label}
      </a>
    </${depthTag}>
  `;
}
/**
 * Resolves the heading `id` used by ToC links from an observed element.
 * Sections expose the `id` via an inner `h2`/`h3`; bare headings use their own id.
 *
 * @param target - The element to resolve the `id` from.
 */
function resolveObservedID(target: Element): string | undefined {
  if (target instanceof HTMLElement && target.hasAttribute('data-dl-section')) {
    return target.querySelector<HTMLElement>('h2[id], h3[id]')?.id;
  }
  return (target as HTMLElement).id || undefined;
}
/**
 * Syncs the active headers based on the intersecting targets.
 */
function syncActiveHeaders() {
  if (intersectingTargets.size === 0) {
    activeHeaders.value = new Set(['top']);
    return;
  }
  const nextHeader = new Set<string>();
  for (const target of intersectingTargets) {
    const id = resolveObservedID(target);
    id && nextHeader.add(id);
  }
  activeHeaders.value = nextHeader.size > 0 ? nextHeader : new Set(['top']);
}

let viewportObserver: IntersectionObserver | null = null;
onMounted(() => {
  viewportObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        entry.isIntersecting ? intersectingTargets.add(entry.target) : intersectingTargets.delete(entry.target);
      }
      syncActiveHeaders();
    },
    {
      rootMargin: '1px',
      threshold: 0,
    },
  );
  // TODO [next]: consider to move this functionality to separate item (composable?), since it's used in multiple places.
  // TODO [next]: try to use `scroll-target-group` when stable :: https://chrome.dev/css-wrapped-2025/#scroll-target-group
  const sections = document.querySelectorAll('[data-dl-section]');
  if (sections.length > 0) {
    sections.forEach((section) => viewportObserver?.observe(section));
  } else {
    document.querySelectorAll('h2, h3').forEach((header) => {
      if (header.id) viewportObserver?.observe(header);
    });
  }
});
onUnmounted(() => {
  if (viewportObserver) {
    viewportObserver.disconnect();
    viewportObserver = null;
  }
  intersectingTargets.clear();
});
</script>

<template>
  <div aria-label="Table of Contents" class="u-space-mb sticky top-28">
    <h4 class="u-border-color u-space-pb mb-0!">On this page:</h4>
    <ul v-if="isTocAvailable" class="pl-0! mt-0! overflow-y-scroll overflow-x-hidden text-sm">
      <li v-if="!isTopLevelHeadingAvailable">
        <strong>Page Sections</strong>
      </li>
      <li
        v-for="({ text, depth, id }, index) in tocRebuilt"
        :key="`dl-toc-link-${index}`"
        :class="[{ 'pl-8!': depth === 3 }, { '_fn-p': codeLikeChars.some((char) => text.includes(char)) }]"
        v-html="utilSafeHTML(resolveLinkTag(depth, text, id))"
      />
    </ul>
    <div v-else class="text-sm">No headlines yet.</div>
  </div>
</template>

<style lang="css" scoped>
@import '@vuehouse/dl/styles/utilities.css';

strong + span {
  @apply u-space-pl/2;
}
ul {
  @apply list-none;
  max-height: calc(100vh - (var(--app-layout-header-height) * 3));
}
:deep(li) {
  &._fn-p {
    a {
      @apply whitespace-nowrap;
    }
  }
  &:has(._fn-a) {
    @apply u-border-color-secondary transition-all;
  }
  @apply pl-4 py-[0.3rem] mt-0 border-l border-(--app-border-color);
  span,
  strong {
    @apply u-heading-overflow block;
    a {
      @apply leading-4;
    }
  }
  span {
    @apply align-top overflow-hidden text-ellipsis max-w-full inline-block;
    a {
      @apply whitespace-normal;
    }
  }
  strong {
    @apply whitespace-normal;
  }
}
</style>
