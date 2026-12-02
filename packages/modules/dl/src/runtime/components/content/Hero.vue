<script lang="ts">
const ui = defineDoclayerComponentUi({
  base: [
    'uc-hero-height',
    'uc-hero-background',
    'grid',
    'grid-cols-12',
    'relative',
    'w-full',
    'justify-center',
    'items-center',
    'overflow-hidden',
    'text-center',
  ],
  logo: ['flex', 'items-center', 'mx-auto', 'w-20', 'mb-10'],
  title: ['uc-hero-title-size!', 'u-text-weight-black', 'u-heading-gradient!'],
  lead: ['uc-hero-lead-size', 'u-space-my', 'u-text-weight-default'],
  content: ['u-space-mb'],
  link: ['inline-block'],
  button: [
    'uc-hero-button-size!',
    'u-space-my',
    'u-space-px2',
    'u-text-weight-bold',
    'inline-block',
    'relative',
    'z-5',
    'uppercase',
    'align-baseline',
    'transition-all',
  ],
});
</script>
<script setup lang="ts">
import { computed, defineDoclayerComponentUi, useComponentUi, usePathMarker, utilBooleanString } from '#imports';

import type { StringifiedBoolean, UiProps } from '@vuehouse/dl/types';

const props = withDefaults(
  defineProps<
    {
      /**
       * Component (internal) label, used for messages and debugging.
       *
       * @private
       */
      readonly _name?: 'DlHero';
      /** Enables lazy loading of the component. */
      lazy?: boolean;
      /** Logo / Icon path from public images store. */
      logoPath?: `/${string}`;
      /** Call to action type. */
      ctaType?: 'link' | 'button' | StringifiedBoolean;
      /** Call to action link. */
      ctaLink?: string;
      /** Label for the CTA button. */
      ctaLabel?: string;
    } & UiProps<typeof ui>
  >(),
  {
    _name: 'DlHero',
    ctaType: 'link',
    ui,
  },
);

const { resolvePathData } = usePathMarker();
const { resolvePropsUi } = useComponentUi();

const isCtaAvailable = computed(() => props.ctaLink && props.ctaLabel && utilBooleanString(props.ctaType) !== false);
const isLogoAvailable = computed(() => props.logoPath && props.logoPath.length !== 0);
const resolvedCTALink = {
  url:
    isCtaAvailable.value && props.ctaLink?.startsWith('$')
      ? resolvePathData(props.ctaLink, { source: 'DlHero', label: props.ctaLabel || 'Call Action' })?.url
      : props.ctaLink,
};
// TODO [next]: use app-based link component for handling links
const resolvedCTALinkTarget = computed(() => (resolvedCTALink.url?.startsWith('http') ? '_blank' : undefined));
</script>

<template>
  <DlWrapper v-slot="{ ui: $ui }" :ui="resolvePropsUi(props)" :lazy="utilBooleanString(lazy) || false">
    <div :class="['dl-hero', $ui.base]" aria-label="DlHero">
      <div class="col-span-12">
        <NuxtImg
          v-if="isLogoAvailable"
          :src="logoPath"
          :class="$ui.logo.base"
          alt="DocLayer Logo"
          aria-label="Application Logo"
          role="img"
        />
        <h1 :class="$ui.title.base">
          <slot name="title" mdc-unwrap="p"></slot>
        </h1>
        <div :class="$ui.lead.base">
          <slot name="lead" mdc-unwrap="p"></slot>
        </div>
        <div :class="$ui.content.base">
          <slot name="content" mdc-unwrap="p"></slot>
        </div>
        <NuxtLink
          v-if="isCtaAvailable"
          :class="[$ui.link.base, ctaType === 'button' ? 'border-0 border-none!' : 'u-link-style']"
          :target="resolvedCTALinkTarget"
          :to="resolvedCTALink?.url"
        >
          <NuxtButton
            v-if="ctaType === 'button'"
            :aria-label="ctaLabel"
            :class="$ui.button.base"
            :label="ctaLabel"
            variant="subtle"
          />
          <template v-else>{{ ctaLabel }}</template>
        </NuxtLink>
      </div>
    </div>
  </DlWrapper>
</template>
