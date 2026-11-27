<script setup lang="ts">
import { useContentGuard, useSlots, useSlotsParser, utilMDtoHTML, utilSafeHTML } from '#imports';
import { computed, ref } from 'vue';

const props = withDefaults(
  defineProps<{
    /**
     * Component (internal) label, used for messages and debugging.
     *
     * @private
     */
    readonly _name?: 'DlFormat';
    /** The content string to be formatted or rendered. */
    content?: string;
    /**
     * The format type.
     *
     * Supported formatting (conversion):
     * * `md-html`: Markdown to HTML
     *
     * @default 'md-html'
     * @see {@link https://doclayer.dev/docs/utils/utilities#utilMDtoHTML}
     */
    type?: 'md-html';
    /**
     * Whether to render the content as unsafe HTML.
     *
     * @default false
     */
    unsafe?: boolean;
  }>(),
  {
    _name: 'DlFormat',
    type: 'md-html',
    unsafe: false,
  },
);

const parsedSlots = ref({ default: undefined });
const slots = useSlots();
useSlotsParser(slots, parsedSlots);

const resolvedContent = computed(() => props.content || parsedSlots.value.default);
useContentGuard(!resolvedContent.value, {
  message: "Missing default slot or 'content' prop value to be formatted",
  source: props._name,
  severity: 'info',
  context: 'server',
});

const resolvedValue = computed(() => {
  switch (props.type) {
    case 'md-html':
      return utilMDtoHTML(resolvedContent.value!);
    default:
      // fallback: render as plain text
      return resolvedContent.value;
  }
});
</script>

<template>
  <span v-if="resolvedValue" v-html="utilSafeHTML(resolvedValue!, unsafe)" />
</template>
