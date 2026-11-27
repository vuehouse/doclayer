<script lang="ts">
const ui = defineDoclayerComponentUi({
  base: ['u-space-p', 'u-space-mt', 'u-border-radius', 'border-1'],
  title: ['u-text-weight-black', 'flex', 'items-center', 'gap-4', 'md:gap-2', 'mb-4', 'w-full'],
  icon: ['w-6', 'h-6'],
});
</script>
<script setup lang="ts">
import {
  defineDoclayerComponentUi,
  useComponentUi,
  useContentGuard,
  useSlotsParser,
  utilBooleanString,
  utilCastItem,
  utilCSSVariable,
  utilMDtoHTML,
  utilSafeHTML,
} from '#imports';
import { computed, reactive, ref, useSlots } from 'vue';

import type { CSSVariable, StringifiedBoolean, UiProps } from '@vuehouse/dl/types';

/** Callout types. */
type CalloutAllowedTypes = 'info' | 'note' | 'warning' | 'warn' | 'alert';
type CalloutType = Exclude<CalloutAllowedTypes, 'warn'>;

const props = withDefaults(
  defineProps<
    Partial<{
      /**
       * Component (internal) label, used for messages and debugging.
       *
       * @private
       */
      readonly _name: 'DlCallout';
      /** Whether to enable lazy loading of the component. */
      lazy: StringifiedBoolean;
      /** Callout type. */
      type: CalloutType;
      /** Callout title. */
      title: StringifiedBoolean | string;
    }> &
      UiProps<typeof ui>
  >(),
  {
    _name: 'DlCallout',
    type: 'info',
    title: '',
    ui,
  },
);

const { resolvePropsUi } = useComponentUi();

const slots = useSlots();
const parsedSlots = ref({ default: undefined });
useSlotsParser(slots, parsedSlots);

const isTitleAvailable = computed(() => (typeof props.title !== 'boolean' ? props.title !== 'false' : !props.title));
const resolvedTitle = computed(() => props.type.at(0)!.toUpperCase() + props.type.slice(1));

const allowedTypes: CalloutAllowedTypes[] = ['info', 'note', 'warning', 'warn', 'alert'];
const resolvedType = ref<CalloutType>(
  utilCastItem<CalloutAllowedTypes>(props.type) === 'warn' ? 'warning' : props.type,
);
useContentGuard(props.type && !allowedTypes.includes(props.type), {
  source: props._name,
  message: `Provided type is not valid. Accepted values are: ${allowedTypes.join(', ')}.`,
});
// Set icons and colors for each type of Callout
const typeIcons = reactive<Record<Exclude<CalloutType, 'warn'>, [string, CSSVariable, CSSVariable, CSSVariable]>>({
  note: [
    'pencil',
    utilCSSVariable('--app-callout-note-border'),
    utilCSSVariable('--app-callout-note-text'),
    utilCSSVariable('--app-callout-note-bg'),
  ],
  info: [
    'info',
    utilCSSVariable('--app-callout-info-border'),
    utilCSSVariable('--app-callout-info-text'),
    utilCSSVariable('--app-callout-info-bg'),
  ],
  warning: [
    'bolt',
    utilCSSVariable('--app-callout-warning-border'),
    utilCSSVariable('--app-callout-warning-text'),
    utilCSSVariable('--app-callout-warning-bg'),
  ],
  alert: [
    'triangle-alert',
    utilCSSVariable('--app-callout-alert-border'),
    utilCSSVariable('--app-callout-alert-text'),
    utilCSSVariable('--app-callout-alert-bg'),
  ],
});
</script>

<template>
  <DlWrapper v-slot="{ ui: $ui }" :ui="resolvePropsUi(props)" :lazy="utilBooleanString(lazy) || false">
    <div :class="['dl-callout', $ui.base]" aria-label="DlCallout">
      <div v-if="isTitleAvailable" :class="$ui.title.base">
        <Icon :name="`lucide:${typeIcons[resolvedType][0]}`" :class="$ui.icon.base" />
        <h4 class="m-0!" v-html="utilSafeHTML(utilMDtoHTML(utilCastItem<string>(title) || resolvedTitle))" />
      </div>
      <slot />
    </div>
  </DlWrapper>
</template>

<style lang="css" scoped>
@import '@vuehouse/dl/styles/utilities.css';

.dl-callout {
  @apply border-[v-bind(typeIcons[resolvedType][1])] bg-linear-[v-bind(typeIcons[resolvedType][3])];
  > div > span,
  > div > h4 {
    @apply text-[v-bind(typeIcons[resolvedType][2])] align-middle;
  }
  :deep(> p:first-of-type) {
    @apply mt-0;
  }
  :not(:has(h4)) > p {
    @apply p-0;
  }
  :deep(h4) {
    code {
      /* TODO: resolve alignment against the DlStepper inheritance */
      @apply align-baseline!;
    }
  }
}
.dl-callout:not(:has(h4)):deep(> p:first-of-type) {
  @apply mt-0;
}
.dl-callout:deep(> p:last-of-type),
.dl-callout:deep(> ul:last-of-type),
.dl-callout:deep(> ol:last-of-type) {
  @apply mb-0;
}
</style>
<style lang="css">
@import '@vuehouse/dl/styles/utilities.css';

.dl-callout:last-of-type + p:empty {
  @apply m-0 p-0;
}
</style>
