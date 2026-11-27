<script setup lang="ts">
import { useAppConfig, useColorMode, utilCastItem } from '#imports';
import { onMounted, ref, shallowRef } from 'vue';

import type { ModuleOptions } from '@nuxtjs/color-mode';
import type { InitialAppConfig } from '@vuehouse/dl/types';

const {
  dl: {
    ui: { colorMode: _colorMode },
  },
} = utilCastItem<InitialAppConfig>(useAppConfig());

const isIconPlaceholderVisible = shallowRef(true);
const appColorMode: Pick<ModuleOptions, 'preference'> = useColorMode();
const systemColorMode =
  window && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)')?.matches ? 'dark' : 'light';
appColorMode.preference =
  (!appColorMode.preference || appColorMode.preference === 'system') && _colorMode === 'system'
    ? systemColorMode
    : appColorMode.preference !== 'system'
      ? appColorMode.preference
      : _colorMode || 'dark';
// Detect if it's dark mode
const isDarkMode = ref(appColorMode.preference === 'dark');

/**
 * Handles the toggle of the theme color mode.
 */
function handleColorModeToggle() {
  appColorMode.preference = isDarkMode.value ? (appColorMode.preference === 'system' ? 'light' : 'dark') : 'light';
}

onMounted(() => {
  isIconPlaceholderVisible.value = false;
});
</script>

<template>
  <form>
    <label for="color-mode-toggle" class="flex items-center cursor-pointer text-[0rem]">
      <Icon
        v-if="isIconPlaceholderVisible"
        aria-label="Color Mode Icon Placeholder"
        aria-describedby="tooltip-color-mode-toggle"
        name="lucide:sun"
        role="img"
        class="opacity-50 cursor-none"
      />
      <ClientOnly>
        <NuxtTooltip id="color-mode-toggle-tooltip" :delay-duration="0" text="Toggle Color Mode" role="tooltip">
          <Icon
            id="color-mode-toggle-tooltip"
            :name="isDarkMode ? 'lucide:sun' : 'lucide:moon'"
            aria-label="Toggle Color Mode"
            aria-describedby="tooltip-color-mode-toggle"
            role="button"
          />
        </NuxtTooltip>
      </ClientOnly>
      <input id="color-mode-toggle" v-model="isDarkMode" type="checkbox" @change="handleColorModeToggle" >
    </label>
  </form>
</template>

<style lang="css" scoped>
form {
  input {
    @apply hidden;
  }
}
</style>
