<script lang="ts">
const ui = defineDoclayerComponentUi({
  base: [''],
});
</script>
<script setup lang="ts">
import {
  defineDoclayerComponentUi,
  useAppConfig,
  useComponentUi,
  useLocale,
  useSlotsParser,
  utilCastItem,
} from '#imports';

import { computed, ref, useSlots } from 'vue';

import type { InitialAppConfig, Locale, UiProps } from '@vuehouse/dl/types';
import type { Ref } from 'vue';

/** Slot rendered for the active locale, and the language of that slot. */
type TranslationSlot = {
  /** Slot name passed to the outlet. `default` when the locale slot is missing. */
  name: string;
  /** BCP 47 code of the content that is rendered. */
  lang: string;
};

const props = withDefaults(
  defineProps<
    {
      /**
       * Component (internal) label, used for messages and debugging.
       *
       * @private
       */
      readonly _name?: 'DlTranslation';
    } & UiProps<typeof ui>
  >(),
  {
    _name: 'DlTranslation',
    ui,
  },
);

const { code } = useLocale();
const { dl } = utilCastItem<InitialAppConfig>(useAppConfig());
const { resolvePropsUi } = useComponentUi();

const slots = useSlots();
const parsedSlots = ref<Record<string, string | undefined>>({});
useSlotsParser(slots, utilCastItem<Ref<Record<string, string | undefined>>>(parsedSlots));

const renderedSlot = computed(() => resolveTranslationSlot(code.value, dl.locale, Object.keys(parsedSlots.value)));

/**
 * Picks the single slot that renders for the active locale.
 *
 * @param code - Active locale from the URL.
 * @param locale - `dl.locale` from the app config.
 * @param slotNames - Slot names.
 * @returns The slot name to render and the language of that slot.
 * @example
 * ```ts
 * resolveTranslationSlot(
 *   'de',
 *   { default: 'en', locales: [{ code: 'en', label: 'English' }, { code: 'de', label: 'Deutsch' }] },
 *   ['default', 'de'],
 * );
 * ```
 */
function resolveTranslationSlot(code: string, locale: Locale | undefined, slotNames: string[]): TranslationSlot {
  const locales = locale?.locales;
  const defaultLocaleCode = typeof locale?.default === 'string' && locale.default ? locale.default : 'en';
  const isLocaleConfigured = Array.isArray(locales) && locales.some((entry) => entry?.code === code);
  const resolvedSlotNames = slotNames.map((slot) => (slot.includes('|') ? slot.split('|').at(0) : slot));
  // If the locale is configured and the slot name is included, return the slot name and the locale code.
  if (
    isLocaleConfigured &&
    (resolvedSlotNames.includes(code) || (dl.locale?.untranslated === 'strict' && code !== defaultLocaleCode))
  ) {
    return { name: slotNames.find((slot) => slot.startsWith(code)) ?? code, lang: code };
  }
  return { name: 'default', lang: defaultLocaleCode };
}
</script>

<template>
  <DlWrapper v-slot="{ ui: $ui }" :ui="resolvePropsUi(props)">
    <div :key="code" :class="['dl-translation', $ui.base]" :lang="renderedSlot.lang" aria-label="DlTranslation">
      <slot :name="renderedSlot.name"></slot>
    </div>
  </DlWrapper>
</template>
