<script setup lang="ts">
import {
  appHelpers,
  localeConfig as defaultLocaleConfig,
  useAppConfig,
  useCookie,
  useLocale,
  utilCastItem,
} from '#imports';
import { computed } from 'vue';

import type { DropdownMenuProps } from '@nuxt/ui/components/DropdownMenu.vue';
import type { InitialAppConfig } from '@vuehouse/dl/types';

const {
  dl: { locale: localeConfig, ui },
} = utilCastItem<InitialAppConfig>(useAppConfig());
const locale = useLocale();
const localeCookie = useCookie<string | null>(localeConfig?.cookie ?? '', defaultLocaleConfig.cookieOptions);

const dropdownUi = {
  content: '_fn-dd u-space-p/2',
  item: 'u-background-disabled! u-space-x/2 hover:u-text-color-secondary! before:hidden leading-5!',
} satisfies DropdownMenuProps['ui'];

const localeSwitcher = computed(() => appHelpers.listLocale(locale.path.value));
const localeItems = computed(() =>
  localeSwitcher.value.map((item) => ({
    label: item.label,
    to: item.href,
    hreflang: item.code,
    active: item.code === locale.code.value,
    class: item.code === locale.code.value ? 'u-text-color-secondary! pointer-events-none' : undefined,
    'aria-current': item.code === locale.code.value ? 'true' : undefined,
    onSelect: () => handleLocaleSelect(item.code),
  })),
);

/**
 * Stores the selected locale.
 *
 * The code has to be one of the links rendered from `dl.locale`. The cookie is not `HttpOnly`,
 * so the next unprefixed request can read it.
 *
 * @param code - Allowlisted locale code from the switcher.
 */
function handleLocaleSelect(code: string) {
  const item = localeSwitcher.value.find((entry) => entry.code === code);
  if (!item) return;
  localeCookie.value = item.code;
}
</script>

<template>
  <NuxtDropdownMenu
    v-if="localeSwitcher.length > 1"
    :content="{ align: 'end' }"
    :items="localeItems"
    :portal="false"
    :ui="dropdownUi"
  >
    <NuxtTooltip :delay-duration="0" text="Language" role="tooltip">
      <button
        aria-label="Change language"
        data-dl-type="button-ghost"
        class="flex cursor-pointer items-center"
        type="button"
      >
        <Icon aria-hidden="true" name="lucide:languages" />
      </button>
    </NuxtTooltip>
  </NuxtDropdownMenu>
</template>

<style lang="css" scoped>
@import '@vuehouse/dl/styles/utilities.css';

[data-dl-type='button-ghost'] {
  @apply u-text-color u-background-disabled;
}
.iconify {
  @apply w-[v-bind(ui.headerIconSize)] h-[v-bind(ui.headerIconSize)];
}
</style>
