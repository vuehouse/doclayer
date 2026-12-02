<script lang="ts">
const ui = defineDoclayerComponentUi({
  base: ['inline-block', 'relative'],
  cursor: [
    'u-background-color-secondary',
    'h-[1em]',
    'w-[0.1rem]',
    'ml-[0.2rem]',
    'align-middle',
    'hidden',
    'md:inline-block!',
  ],
  text: [],
});
</script>
<script setup lang="ts">
import {
  defineDoclayerComponentUi,
  useComponentUi,
  useModuleOptions,
  utilBooleanString,
  utilWindowWidth,
} from '#imports';
import { computed, onMounted, shallowRef } from 'vue';

import type { StringifiedBoolean, UiProps } from '@vuehouse/dl/types';

const props = withDefaults(
  defineProps<
    {
      /**
       * Component (internal) label, used for messages and debugging.
       *
       * @private
       */
      readonly _name?: 'DlHeroTypeman';
      /** Whether to enable lazy loading of the component. */
      lazy?: StringifiedBoolean;
      /** Words to animate in the he  ro section. */
      words?: string;
      /** Whether to disable on mobile. */
      disableOnMobile?: StringifiedBoolean;
    } & UiProps<typeof ui>
  >(),
  {
    _name: 'DlHeroTypeman',
    words: 'documentation',
    ui,
  },
);

const moduleOptions = useModuleOptions().value;
const { resolvePropsUi } = useComponentUi();

// Parse/get words to animation
const words = computed(() => props.words?.split(',').flatMap((word) => word.trim()) || []);
// Initialize content (words to animate) reactive variables
const currentWordIndex = shallowRef(0);
const displayedWord = shallowRef(props.words.split(',')[0] || props.words);
const isWordDeleting = shallowRef(false);
const wordTypingSpeed = moduleOptions.baseTimeout / 5;
const wordDeletingSpeed = moduleOptions.baseTimeout / 10;
/**
 * Handles the word typing animation.
 */
function handleTypingAnimation() {
  const activeWord = words.value[currentWordIndex.value] || '';
  const isWordFulfilled = displayedWord.value === activeWord;
  const wordDelta = isWordDeleting.value ? -1 : 1;
  const wordDeletingDelay = isWordDeleting.value ? wordDeletingSpeed : wordTypingSpeed;
  // Update the displayed word
  displayedWord.value = activeWord.substring(0, displayedWord.value.length + wordDelta);
  // Check if the word typing animation is complete
  if (!isWordDeleting.value && isWordFulfilled) {
    isWordDeleting.value = true;
    // Set the delay before the next word is deleted
    setTimeout(handleTypingAnimation, moduleOptions.baseTimeout * 4);
    // Check if the word is fully cleaned
  } else if (isWordDeleting.value && displayedWord.value === '') {
    isWordDeleting.value = false;
    // Set the next word to be typed
    currentWordIndex.value = (currentWordIndex.value + 1) % words.value.length;
    // Set the delay before the next word is typed
    setTimeout(handleTypingAnimation, wordTypingSpeed);
  } else {
    // Set the delay before the next character is typed
    setTimeout(handleTypingAnimation, wordDeletingDelay);
  }
}
onMounted(() => utilWindowWidth(768) && utilBooleanString(props.disableOnMobile || true) && handleTypingAnimation());
</script>

<template>
  <DlWrapper v-slot="{ ui: $ui }" :ui="resolvePropsUi(props)" :lazy="utilBooleanString(lazy) || false">
    <div :class="$ui.base" aria-label="DlHeroTypeman">
      <span :class="$ui.text.base">{{ displayedWord }}</span>
      <div :class="$ui.cursor.base"></div>
    </div>
  </DlWrapper>
</template>

<style lang="css" scoped>
@import '@vuehouse/dl/styles/utilities.css';

div {
  span + div {
    @apply animate-[blinking-cursor_1s_infinite];
  }
}
@keyframes blinking-cursor {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0;
  }
}
</style>
