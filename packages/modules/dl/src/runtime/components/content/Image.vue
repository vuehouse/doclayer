<script lang="ts">
const ui = defineDoclayerComponentUi({
  base: ['u-space-mt', 'flex', 'justify-center', 'items-center', 'flex-col', 'w-full'],
  image: ['u-space-p', 'u-border-color', 'u-border-radius', 'border', 'w-full', 'h-auto'],
  caption: ['u-space-mt/2', 'u-text-color-doomed', 'text-sm'],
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
  utilMDtoHTML,
  utilSafeHTML,
} from '#imports';
import { computed, ref, shallowRef, useSlots } from 'vue';

import type { SlotOutput, UiProps } from '@vuehouse/dl/types';
import type { ComputedRef } from 'vue';

const props = withDefaults(
  defineProps<
    Partial<{
      /**
       * Component (internal) label, used for messages and debugging.
       *
       * @private
       */
      readonly _name: 'DlImage';
      /** Whether to enable lazy loading of the component. */
      lazy: boolean | string;
      /** Image source URL. */
      src: string;
      /**
       * Image alt text.
       *
       * @default 'Image'
       */
      alt: string;
      /** Image caption. */
      caption: string;
      /** Image format. */
      format: 'avif' | 'webp' | 'png' | 'jpg' | 'jpeg' | 'gif';
      /**
       * Wether to display file name in caption.
       *
       * @default false
       */
      filename: boolean | string;
    }> &
      UiProps<typeof ui>
  >(),
  {
    _name: 'DlImage',
    ui,
    alt: 'Image',
    filename: false,
    format: 'webp',
  },
);

const { resolvePropsUi } = useComponentUi();

const slots = useSlots();
const parsedSlots = ref<SlotOutput<'default', undefined>>({ default: undefined });
useSlotsParser(slots, parsedSlots, true);

const cacheKey = shallowRef(Date.now().toString());
const resolvedFilename = computed(() => {
  if (typeof props.filename !== 'boolean' ? props.filename === 'true' : props.filename) {
    return resolvedSource.value!.split('/').pop();
  }
  return undefined;
});
const resolvedSource = utilCastItem<ComputedRef<string | undefined>>(
  computed(() => {
    if (parsedSlots.value.default) {
      return `${utilCastItem<string>(parsedSlots.value.default).replace(/\s+/g, '').replace(/\\?"/g, '')}`;
    }
    if (props.src) return `${props.src}`;
    return undefined;
  }),
);
useContentGuard(!resolvedSource.value, {
  message: 'No image source provided',
  source: props._name,
});
</script>

<template>
  <DlWrapper v-slot="{ ui: $ui }" :ui="resolvePropsUi(props)" :lazy="utilBooleanString(lazy) || false">
    <figure :class="['dl-image', $ui.base]" aria-label="DlImage">
      <div :class="$ui.image.base">
        <NuxtImg
          class="rounded-[inherit] w-[inherit]"
          :alt="alt || caption"
          :cache-key="cacheKey"
          :format="format"
          :src="resolvedSource"
        />
      </div>
      <figcaption
        v-if="caption"
        :class="$ui.caption.base"
        v-html="utilSafeHTML(utilMDtoHTML(caption + (resolvedFilename ? ` | ${resolvedFilename}` : '')))"
      ></figcaption>
    </figure>
  </DlWrapper>
</template>
