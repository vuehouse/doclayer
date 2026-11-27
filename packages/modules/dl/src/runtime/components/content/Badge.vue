<script lang="ts">
const ui = defineDoclayerComponentUi({
  base: [
    'u-border-radius',
    'border',
    'font-medium',
    'inline-flex',
    'items-center',
    'align-middle',
    'py-[0.5rem]',
    'px-1',
    '-mt-[0.2%]',
  ],
  leadingIcon: [],
  label: [],
});
</script>
<script setup lang="ts">
import {
  defineDoclayerComponentUi,
  useComponentUi,
  useContentGuard,
  useSlotsParser,
  utilBooleanString,
  utilMDtoHTML,
  utilSafeHTML,
} from '#imports';
import { computed, ref, useSlots } from 'vue';

import type { StringifiedBoolean, UiProps } from '@vuehouse/dl/types';

/** Badge types — aligned with DlCallout. */
type BadgeType = 'info' | 'note' | 'warning' | 'alert';

const props = withDefaults(
  defineProps<
    Partial<{
      /**
       * Component (internal) label, used for messages and debugging.
       *
       * @private
       */
      readonly _name: 'DlBadge';
      /** Whether to enable lazy loading of the component. */
      lazy: StringifiedBoolean;
      /** Badge type. */
      type: BadgeType;
      /** Badge label. Falls back to the default slot when omitted. */
      label: string;
      /**
       * Leading icon.
       * Pass `true` to use the type default, a Lucide/Iconify name for a custom icon, or `false` to hide.
       *
       * @default false
       */
      icon: StringifiedBoolean | string;
      /** Whether to enable glow effect. */
      glow: StringifiedBoolean;
      /**
       * Badge size.
       *
       * @default 'sm'
       */
      size: 'sm' | 'md' | 'lg';
      /**
       * Render the badge with rounded corners.
       */
      rounded: StringifiedBoolean;
    }> &
      UiProps<typeof ui>
  >(),
  {
    _name: 'DlBadge',
    type: 'info',
    icon: false,
    glow: false,
    size: 'sm',
    rounded: true,
    ui,
  },
);

const { resolvePropsUi } = useComponentUi();

const slots = useSlots();
const parsedSlots = ref({ default: undefined });
useSlotsParser(slots, parsedSlots);

useContentGuard(props.type && !['info', 'note', 'warning', 'alert'].includes(props.type), {
  source: props._name,
  message: 'Provided type is not valid. Accepted values are: info, note, warning, alert.',
});

// Set icons and colors for each type of Badge (same tokens as DlCallout)
const typeIcons: Record<BadgeType, string> = {
  note: 'pencil',
  info: 'info',
  warning: 'bolt',
  alert: 'triangle-alert',
};
const resolvedSize = {
  sm: 'text-[0.7rem]! leading-3 max-h-5 py-[0.2rem]',
  md: 'text-[0.8rem]! leading-4 max-h-5.5 py-[0.2rem]',
  lg: 'text-[0.9rem]! leading-5 max-h-6 py-[0.3rem]',
} as const;
const resolvedIconSize = {
  sm: 'w-3 h-3',
  md: 'w-3.5 h-3.5',
  lg: 'w-4 h-4',
} as const;
const resolvedIcon = computed(() => {
  if (!utilBooleanString(props.icon)) return undefined;
  if (typeof props.icon === 'string' && props.icon !== 'true') {
    return props.icon.includes(':') ? props.icon : `lucide:${props.icon}`;
  }
  return `lucide:${typeIcons[props.type!]}`;
});
const resolvedLabel = computed(() => (props.label || parsedSlots.value.default || '').trim());
useContentGuard(!resolvedLabel.value || resolvedLabel.value.length === 0, {
  source: props._name,
  message: 'Looks like the badge label is missing or empty',
});
</script>

<template>
  <DlWrapper v-slot="{ ui: $ui }" :ui="resolvePropsUi(props)" :lazy="utilBooleanString(lazy) || false">
    <NuxtBadge
      :class="[
        'dl-badge',
        `dl-badge-${type}`,
        $ui.base,
        resolvedSize[size || 'sm'],
        { 'rounded-full! px-2': utilBooleanString(rounded) },
        { '_f-g': utilBooleanString(glow) },
      ]"
      :icon="resolvedIcon"
      :ui="{ label: $ui.label.base, leadingIcon: `${$ui.leadingIcon.base} ${resolvedIconSize[size || 'sm']}` }"
      :size="size"
      color="neutral"
      variant="outline"
      aria-label="DlBadge"
    >
      <span :class="$ui.label.base" v-html="utilSafeHTML(utilMDtoHTML(resolvedLabel))" />
    </NuxtBadge>
  </DlWrapper>
</template>

<style lang="css" scoped>
@import '@vuehouse/dl/styles/utilities.css';

.dl-badge {
  @apply ring-0!;
}
.dl-badge-info {
  @apply border-(--dl-badge-info-border) 
    text-(--dl-badge-info-text) 
    bg-linear-(--dl-badge-info-bg);
  &._f-g {
    @apply drop-shadow-(--app-callout-info-shadow);
  }
}
.dl-badge-note {
  @apply border-(--dl-badge-note-border) 
    text-(--dl-badge-note-text) 
    bg-linear-(--dl-badge-note-bg);
  &._f-g {
    @apply drop-shadow-(--app-callout-note-shadow);
  }
}
.dl-badge-warning {
  @apply border-(--dl-badge-warning-border) 
    text-(--dl-badge-warning-text) 
    bg-linear-(--dl-badge-warning-bg);
  &._f-g {
    @apply drop-shadow-(--app-callout-warning-shadow);
  }
}
.dl-badge-alert {
  @apply border-(--dl-badge-alert-border) 
    text-(--dl-badge-alert-text) 
    bg-linear-(--dl-badge-alert-bg);
  &._f-g {
    @apply drop-shadow-(--app-callout-alert-shadow);
  }
}
</style>
