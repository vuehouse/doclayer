<script lang="ts">
const ui = defineDoclayerComponentUi({
  base: ['u-background-blur!'],
  insert: [
    'uc-tooltip-border-color!',
    'u-border-radius',
    'border',
    'border-dashed',
    'mr-[0.1rem]',
    'px-[0.25rem]',
    'inline-block',
    'relative',
    'whitespace-nowrap',
    'cursor-pointer',
  ],
  icon: ['u-background-color-secondary', 'absolute', '-top-[0.5rem]', '-right-[0.4rem]', 'inline-block', 'text-sm'],
});
</script>
<script setup lang="ts">
import {
  defineDoclayerComponentUi,
  useComponentUi,
  useSlotsParser,
  utilBooleanString,
  utilMDtoHTML,
  utilSafeHTML,
} from '#imports';
import { computed, ref, useSlots } from 'vue';

import type { TooltipProps } from '@nuxt/ui';
import type { SlotOutput, UiProps } from '@vuehouse/dl/types';

const props = withDefaults(
  defineProps<
    {
      /**
       * Component (internal) label, used for messages and debugging.
       *
       * @private
       */
      readonly _name?: 'DlTooltip';
      /**
       * Insert content to the tooltip.
       * If not provided, the slot will be used.
       */
      label?: string;
      /** Tooltip text. */
      tooltip: string;
      /**
       * Tooltip configuration.
       *
       * @see https://nuxtui.com/docs/components/tooltip#content
       */
      side?: 'top' | 'right' | 'bottom' | 'left';
      /** Whether to lock tooltip width. */
      lockWidth?: boolean | string;
    } & UiProps<typeof ui>
  >(),
  {
    _name: 'DlTooltip',
    ui,
    side: 'top',
  },
);

const { resolvePropsUi } = useComponentUi();

const slots = useSlots();
const parsedSlots = ref<SlotOutput<'default', undefined>>({ default: undefined });
useSlotsParser(slots, parsedSlots, true);

const resolvedLabel = computed<string>(() => parsedSlots.value.default || props.label || 'tooltip label');
const config: TooltipProps['content'] = {
  side: props.side || 'top',
  align: 'start',
  sideOffset: 10,
  collisionPadding: 10,
  avoidCollisions: true,
};
</script>

<template>
  <DlWrapper v-slot="{ ui: $ui }" :ui="resolvePropsUi(props)">
    <NuxtTooltip
      :content="config"
      :delay-duration="0"
      :ui="{ content: `${$ui.base} ${utilBooleanString(lockWidth) ? 'uc-tooltip-appearance!' : ''}` }"
      :text="utilMDtoHTML(tooltip)"
      class="dl-tooltip"
      aria-label="DlTooltip"
    >
      <span :class="$ui.insert.base">
        <span v-html="utilSafeHTML(utilMDtoHTML(resolvedLabel))" />
        <Icon :class="$ui.icon.base" name="lucide:circle-help" />
      </span>
    </NuxtTooltip>
  </DlWrapper>
</template>
