<script setup lang="ts" generic="UI extends UiRecord<string, string>">
import { useContentGuard, usePropsExtender, useUiExtender } from '#imports';
import { onMounted, onUnmounted, ref } from 'vue';

import type { UiRecord } from '@vuehouse/dl/types';

const props = defineProps<{
  /**
   * Component (internal) label, used for messages and debugging.
   *
   * @private
   */
  readonly _name?: 'DlWrapper';
  /**  UI object from the child component. */
  ui: UI;
  /** Slots from the child component. *
  slots?: typeof defineSlots;
  */
  /**  Whether the component is lazy loaded. */
  lazy?: boolean;
  /**
   * Whether the component should be alive.
   *
   * @deprecated  
   */
  alive?: boolean;
}>();
const emits = defineEmits<{
  (event: 'state:visible', value: boolean): void;
}>();

usePropsExtender();

// Get the custom UI extensions
const ui = await useUiExtender<UI>(props.ui);
useContentGuard<void>(!ui, {
  message: 'Cannot extend UI for the component',
  source: 'Wrapper',
});
const dlWrapperRef = ref<HTMLElement | null>(null);
// Set reactive visibility state for lazy loading
const isVisible = ref(!props.lazy);
let viewportObserver: IntersectionObserver | null = null;

onMounted(() => {
  if (props.lazy && dlWrapperRef.value) {
    viewportObserver = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        if (entry && entry.isIntersecting) {
          // Change visibility state
          isVisible.value = true;
          emits('state:visible', true);
          viewportObserver && viewportObserver.disconnect();
        }
      },
      {
        rootMargin: '100px',
      },
    );
    viewportObserver.observe(dlWrapperRef.value);
  }
});
onUnmounted(() => {
  if (viewportObserver) {
    viewportObserver.disconnect();
    viewportObserver = null;
  }
});

// There is no way to properly rerender the slots with KeepAlive,
// it must/should be handled with a dynamic components loader.
// Props and slots must be binded with v-props and v-slots.
// Alternative way is to cache somehow the vnode instance.
//
// const { $instance } = useCurrentInstance();
// const [_, componentName] = $instance?.parent?.type.__name?.split('Content')!;
// const loader = computed(() => defineAsyncComponent(() => import(`../content/${componentName}.vue`)));
</script>

<template>
  <div v-if="lazy" ref="dlWrapperRef" class="dl-wrapper dl-lazy-wrapper w-full">
    <template v-if="isVisible">
      <slot :ui="ui"></slot>
    </template>
  </div>
  <template v-else>
    <slot :ui="ui"></slot>
  </template>
</template>
