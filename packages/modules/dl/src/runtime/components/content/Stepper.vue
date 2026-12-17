<script lang="ts">
const ui = defineDoclayerComponentUi({
  base: ['u-space-mt'],
  container: ['w-full', 'flex-col', 'gap-0'],
  separator: ['w-px', 'min-w-px', 'shrink-0', 'ml-[0.1rem]'],
  trigger: [
    'u-box-shadow-none!',
    'u-background-color!',
    'border-[0.1rem]',
    'border-(--app-stepper-trigger-border-color)!',
  ],
});
</script>
<script setup lang="ts">
import {
  defineDoclayerComponentUi,
  useComponentUi,
  useContentGuard,
  utilBooleanString,
  utilMDtoHTML,
  utilSafeHTML,
} from '#imports';
import { computed } from 'vue';
import NuxtStepper from './nuxt/Stepper_v4d3.vue';

import type { StepperItem } from '@nuxt/ui';
import type { UiProps } from '@vuehouse/dl/types';

/**
 * The transformed Slot item.
 */
type SlotTransform = {
  /** Name of the slot extracted from the slot definition (#step-1|Title). */
  name: string;
  /** Title of the slot extracted from the slot definition (#step-1|Title). */
  title?: string;
  /** Raw slot definition (full slot definition, name & title). */
  raw: string;
};

const props = withDefaults(
  defineProps<
    {
      /**
       * Component (internal) label, used for messages and debugging.
       *
       * @private
       */
      readonly _name?: 'DlStepper';
      /** Enables lazy loading of the component. */
      lazy?: boolean | string;
    } & UiProps<typeof ui>
  >(),
  {
    _name: 'DlStepper',
    ui,
  },
);

const stepperUi = computed(() => ({
  separator: ui().separator,
  trigger: ui().trigger,
}));

const { resolvePropsUi } = useComponentUi();
const slots = defineSlots();

// Rebuild slots with Nuxt Stepper needed format.
const rebuiltSlots = Object.keys(slots).map((key) => {
  const { name, title, raw } = handleStepTitle(key);
  // Return rebuilt slot(s)
  return {
    title: title || 'Missing step (slot) title',
    slot: name,
    _rawSlot: raw,
  };
}) satisfies (StepperItem & { _rawSlot: string })[];
// Filter out only step slots, by name.
const filteredSlots = computed(() => rebuiltSlots.filter(({ slot }) => slot!.includes('step')));
const isSlotsAvailable = computed(() => filteredSlots.value.length !== 0);
useContentGuard(!isSlotsAvailable.value, {
  message: 'No steps defined. Define steps using #step-1, #step-2, etc. format.',
  source: props._name,
});

/**
 * Gets the title from the slot definition.
 *
 * @param slotDefinition - Full slot definition.
 * @returns The name, title and raw slot definition.
 */
function handleStepTitle(slotDefinition: string): SlotTransform {
  const [name, title] = slotDefinition.split('|');
  useContentGuard(!name || !title, {
    message: 'Wrong slot definition. Use #step-1|Title format',
    source: props._name,
  });
  return {
    title,
    name: name!,
    raw: slotDefinition,
  };
}
</script>

<template>
  <DlWrapper v-slot="{ ui: $ui }" :ui="resolvePropsUi(props)" :lazy="utilBooleanString(lazy) || false">
    <div v-if="isSlotsAvailable" :class="['dl-stepper', $ui.base]" aria-label="DlStepper">
      <NuxtStepper
        :class="`${$ui.container.base} _fn-s-c`"
        :items="filteredSlots"
        :ui="stepperUi"
        orientation="vertical"
      >
        <template #title="{ item }">
          <h4 v-if="item.title" v-html="utilSafeHTML(utilMDtoHTML(item.title))" />
        </template>
        <template #description="{ item }">
          <slot :name="item._rawSlot"></slot>
        </template>
      </NuxtStepper>
    </div>
  </DlWrapper>
</template>

<style lang="css" scoped>
@import '@vuehouse/dl/styles/utilities.css';

.dl-stepper {
  :deep(p) {
    @apply u-text-color u-text-line-height-default;
  }
  ._fn-s-c:deep(div) {
    > .group {
      @apply gap-4;
    }
    > div {
      @apply shrink min-w-0;
    }
    div + div {
      @apply md:w-full!;
      width: calc(100vw - 5.5rem);
      p:last-of-type {
        @apply mb-0;
      }
    }
    div:not(.dl-callout):has(h4) {
      @apply mt-0;
      h4 {
        @apply my-0;
        code {
          @apply align-baseline;
        }
      }
    }
  }
}
</style>
