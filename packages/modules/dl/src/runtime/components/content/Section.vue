<script lang="ts">
const ui = defineDoclayerComponentUi({
  base: [''],
});
</script>
<script setup lang="ts">
import { defineDoclayerComponentUi, useComponentUi } from '#imports';

import type { UiProps } from '@vuehouse/dl/types';

const props = withDefaults(
  defineProps<
    {
      /**
       * Component (internal) label, used for messages and debugging.
       *
       * @private
       */
      readonly _name?: 'DlSection';
      /** Optional section id (passed through to the root element). */
      id?: string;
    } & UiProps<typeof ui>
  >(),
  {
    _name: 'DlSection',
    ui,
  },
);

const { resolvePropsUi } = useComponentUi();
</script>

<template>
  <DlWrapper v-slot="{ ui: $ui }" :ui="resolvePropsUi(props)">
    <div :id="id" :class="['dl-section', $ui.base]" data-dl-section>
      <slot></slot>
    </div>
  </DlWrapper>
</template>
