<script lang="ts">
const ui = defineDoclayerComponentUi({
  base: ['max-w-none', 'whitespace-nowrap!'],
});
</script>
<script setup lang="ts">
import {
  defineDoclayerComponentUi,
  useComponentUi,
  useContentGuard,
  useSlotsParser,
  utilBooleanString,
} from '#imports';
import { computed, ref, useSlots } from 'vue';

import type { StringifiedBoolean, UiProps } from '@vuehouse/dl/types';

const props = withDefaults(
  defineProps<
    Partial<{
      /**
       * Component (internal) label, used for messages and debugging.
       *
       * @private
       */
      readonly _name: 'DlCodeInline';
      /** Whether to enable lazy loading of the component. */
      lazy: StringifiedBoolean;
      /**
       * Inline code snippet.
       * Use when MDC slot syntax is impractical (for example, pipe characters in table cells).
       */
      code: string;
    }> &
      UiProps<typeof ui>
  >(),
  {
    _name: 'DlCodeInline',
    lazy: false,
    ui,
  },
);

const { resolvePropsUi } = useComponentUi();

const slots = useSlots();
const parsedSlots = ref({ default: undefined });
useSlotsParser(slots, parsedSlots);

const resolvedCode = computed(() => (props.code || parsedSlots.value.default || '').trim());
useContentGuard(!resolvedCode.value, {
  source: props._name,
  message: 'Inline code snippet is missing or empty',
});
</script>

<template>
  <DlWrapper v-slot="{ ui: $ui }" :ui="resolvePropsUi(props)" :lazy="utilBooleanString(lazy) || false">
    <code :class="$ui.base" aria-label="DlCodeInline" aria-role="code">{{ resolvedCode }}</code>
  </DlWrapper>
</template>
