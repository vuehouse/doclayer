<script lang="ts">
const ui = defineDoclayerComponentUi({
  base: ['u-space-mt', 'u-space-py', 'text-center'],
  title: ['uc-heading-size', 'u-text-weight-black', 'u-text-color'],
  description: ['u-text-weight-default', 'u-h5', 'u-space-my/2!'],
});
</script>
<script setup lang="ts">
import { defineDoclayerComponentUi, useComponentUi, utilBooleanString } from '#imports';
import { computed } from 'vue';

import type { StringifiedBoolean, UiProps } from '@vuehouse/dl/types';

const props = withDefaults(
  defineProps<
    Partial<{
      /**
       * Component (internal) label, used for messages and debugging.
       *
       * @private
       */
      readonly _name: 'DlHeading';
      /** Whether to enable lazy loading of the component. */
      lazy: StringifiedBoolean;
      /** Heading level. */
      headingLevel: 'h1' | 'h2' | 'h3';
      /** Whether to add spacing to the top of the component. */
      spaced: StringifiedBoolean;
    }> &
      UiProps<typeof ui>
  >(),
  {
    _name: 'DlHeading',
    lazy: true,
    headingLevel: 'h2',
    spaced: false,
    ui,
  },
);

const { resolvePropsUi } = useComponentUi();

const isSpaced = computed(() => (typeof props.spaced === 'string' ? props.spaced === 'true' : props.spaced));
</script>

<template>
  <DlWrapper v-slot="{ ui: $ui }" :ui="resolvePropsUi(props)" :lazy="utilBooleanString(lazy) || false">
    <div :class="['dl-heading', $ui.base, { 'mt-24!': isSpaced }]" aria-label="DlHeading">
      <component :is="headingLevel" :class="$ui.title.base">
        <slot name="title" mdc-unwrap="p"></slot>
      </component>
      <p :class="$ui.description.base">
        <slot name="description" mdc-unwrap="p"></slot>
      </p>
    </div>
  </DlWrapper>
</template>

<style lang="css" scoped>
@import '@vuehouse/dl/styles/utilities.css';
</style>
