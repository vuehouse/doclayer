<script setup lang="ts">
import { utilSafeHTML } from '#imports';

// Define component props
withDefaults(
  defineProps<
    Partial<{
      /**
       * Component (internal) label, used for messages and debugging.
       *
       * @private
       */
      readonly _name: 'DlPrompter';
      /** Content to be displayed in the hidden component - Prompter. */
      content: string;
      /** Tag to be used for the hidden content. */
      tag: 'span' | 'p' | 'div' | 'section' | 'article';
    }>
  >(),
  {
    _name: 'DlPrompter',
    content: undefined,
    tag: 'span',
  },
);
</script>

<template>
  <component :is="tag" class="u-vanish" data-dl-type="prompter">
    <template v-if="content">
      <component :is="tag" aria-label="DlPrompter" v-html="utilSafeHTML(content)" />
    </template>
    <template v-else>
      <slot></slot>
    </template>
  </component>
</template>
