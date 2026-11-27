<script lang="ts">
const ui = defineDoclayerComponentUi({
  base: ['w-full'],
  swatch: [
    'u-space-y',
    'block',
    'w-[3rem]',
    'h-[3rem]',
    'rounded-full',
    'cursor-pointer',
    'transition-all',
    'duration-300',
    'ease-out',
    'hover:scale-110',
    'active:scale-105',
    'focus-visible:u-block-ring',
  ],
  tableCell: ['w-[33%]!'],
  tableCellContent: ['flex', 'flex-col', 'items-center', 'justify-center', 'text-center', 'w-full'],
  swatchActive: ['u-block-ring'],
});
</script>
<script setup lang="ts">
import { defineDoclayerComponentUi, useComponentUi, useToast, utilLogger } from '#imports';
import { computed, ref } from 'vue';

import type { UiProps } from '@vuehouse/dl/types';

/** Theme RGB color code tuple. */
type ThemeRGB = readonly [string, string, string, string];
/** Theme preset. */
type ThemePreset = {
  id: string;
  label: string;
  rgb: ThemeRGB;
};

const props = withDefaults(
  defineProps<
    Partial<{
      /**
       * Component (internal) label, used for messages and debugging.
       *
       * @private
       */
      readonly _name: 'ThemePicker';
      /** Theme presets to display. */
      themePresets: ThemePreset[];
    }> &
      UiProps<typeof ui>
  >(),
  {
    _name: 'ThemePicker',
    ui,
    themePresets: () => [
      {
        id: 'default',
        label: 'DocLayer',
        rgb: ['136 46 69', '231 43 96', '255 179 193', '255 204 213'],
      },
      {
        id: 'amethyst',
        label: 'Amethyst',
        rgb: ['105 59 152', '180 141 205', '180 141 205', '107 40 134'],
      },
      {
        id: 'ocean',
        label: 'Ocean',
        rgb: ['14 116 144', '34 211 238', '165 243 252', '207 250 254'],
      },
      {
        id: 'forest',
        label: 'Forest',
        rgb: ['22 101 52', '74 222 128', '187 247 208', '220 252 231'],
      },
      {
        id: 'ember',
        label: 'Ember',
        rgb: ['153 27 27', '248 113 113', '254 202 202', '254 226 226'],
      },
      {
        id: 'ink',
        label: 'Ink',
        rgb: ['30 41 59', '100 116 139', '203 213 225', '148 163 184'],
      },
      {
        id: 'citrus',
        label: 'Citrus',
        rgb: ['180 83 9', '251 191 36', '254 215 170', '255 237 213'],
      },
      {
        id: 'glacier',
        label: 'Glacier',
        rgb: ['30 64 175', '96 165 250', '191 219 254', '219 234 254'],
      },
      {
        id: 'moss',
        label: 'Moss',
        rgb: ['63 98 18', '132 204 22', '217 249 157', '236 252 203'],
      },
      {
        id: 'lavender',
        label: 'Lavender',
        rgb: ['107 78 152', '167 139 250', '233 213 255', '245 238 255'],
      },
      {
        id: 'blush',
        label: 'Blush',
        rgb: ['157 78 115', '244 143 177', '252 207 232', '253 232 243'],
      },
      {
        id: 'buttercup',
        label: 'Buttercup',
        rgb: ['146 120 62', '253 224 171', '254 249 195', '255 251 235'],
      },
      {
        id: 'mint',
        label: 'Mint',
        rgb: ['52 120 95', '110 231 183', '209 250 229', '236 253 245'],
      },
      {
        id: 'sky',
        label: 'Sky',
        rgb: ['59 99 147', '125 211 252', '224 242 254', '240 249 255'],
      },
      {
        id: 'sage',
        label: 'Sage',
        rgb: ['87 117 95', '163 198 173', '220 237 224', '236 245 238'],
      },
    ],
  },
);

const { resolvePropsUi } = useComponentUi();

const activePaletteID = ref('default');
const columnsPerRow = shallowRef(3);
const rgbPalette = ['--app-color-rgb-01', '--app-color-rgb-02', '--app-color-rgb-03', '--app-color-rgb-04'] as const;
const themeRows = computed(() => {
  const rows: ThemePreset[][] = [];
  let rowIndex = 0;
  props.themePresets.forEach((preset, index) => {
    rows[rowIndex] ??= [];
    rows[rowIndex]!.push(preset);
    if (index % columnsPerRow.value === columnsPerRow.value - 1) rowIndex++;
  });
  return rows;
});

/**
 * Builds swatch surface styles with a soft palette-colored glow on every swatch.
 *
 * @param rgb - DocLayer palette RGB triplets.
 */
function applySwatchStyle(rgb: ThemeRGB): { background: string; boxShadow: string } {
  const background = `linear-gradient(-35deg, rgb(${rgb.at(0)}) 45%, rgb(${rgb.at(2)}) 48%)`;
  return {
    background,
    boxShadow: `0 0 16px 5px rgb(${rgb.at(1)} / 0.2)`,
  };
}
/**
 * Applies palette RGB codes on the document root for a live preview.
 *
 * @param rgb - DocLayer palette RGB triplets.
 */
function applyTheme(rgb: ThemeRGB): void {
  if (!import.meta.client) return;
  rgbPalette.forEach((name, index) => document.documentElement.style.setProperty(name, rgb[index]!));
}
/**
 * Formats a paste-ready `@theme` snippet for `styles.css`.
 *
 * @param rgb - DocLayer palette RGB triplets.
 */
function formatThemeSnippet(rgb: ThemeRGB): string {
  return [
    '@theme {',
    '  /* APP Color Palette - RGB Codes */',
    ...rgbPalette.map((name, index) => `  ${name}: ${rgb[index]};`),
    '}',
  ].join('\n');
}
/**
 * Applies the theme, copies the snippet, and updates the active swatch.
 *
 * @param preset - Selected theme preset.
 */
async function handleThemeSelect(preset: ThemePreset): Promise<void> {
  activePaletteID.value = preset.id;
  applyTheme(preset.rgb);
  const snippet = formatThemeSnippet(preset.rgb);
  const commonToastConfig = {
    duration: 3000,
    progress: false,
    close: false,
    max: 1,
  };
  try {
    await navigator.clipboard.writeText(snippet);
    useToast().add({
      title: `${preset.label} theme applied`,
      description: 'Palette copied to clipboard',
      icon: 'lucide:palette',
      ...commonToastConfig,
    });
  } catch (error) {
    useToast().add({
      title: 'Theme applied',
      description: 'Could not copy palette; copy from theming docs if needed',
      icon: 'lucide:copy',
      color: 'warning',
      ...commonToastConfig,
    });
    utilLogger.warn('Could not copy theme snippet', error);
  }
}
</script>

<template>
  <DlWrapper v-slot="{ ui: $ui }" :ui="resolvePropsUi(props)">
    <table :class="$ui.base" aria-label="Theme picker">
      <tbody>
        <tr v-for="(row, rowIndex) in themeRows" :key="`theme-row-${rowIndex}`">
          <td v-for="preset in row" :key="preset.id" :class="$ui.tableCell.base">
            <div :class="$ui.tableCellContent.base">
              <button
                type="button"
                data-dl-type="button-ghost"
                :class="[$ui.swatch.base, preset.id === activePaletteID && $ui.swatchActive.base]"
                :style="applySwatchStyle(preset.rgb)"
                :aria-label="`Apply and copy ${preset.label} theme`"
                :aria-pressed="preset.id === activePaletteID"
                @click="handleThemeSelect(preset)"
              ></button>
              <strong class="whitespace-nowrap w-full u-space-my/2">{{ preset.label }}</strong>
              <div class="hidden md:block">
                <div
                  v-for="(rgb, index) in preset.rgb"
                  :key="`dl-pallette-color-${index}`"
                  :class="[{ 'u-text-weight-bold': index < 2 }, index % 2 ? 'text-left' : 'text-right']"
                  class="inline-block p-1 w-[50%] text-xs text-gray-500"
                >
                  {{ rgb }}
                </div>
              </div>
            </div>
          </td>
        </tr>
      </tbody>
    </table>
  </DlWrapper>
</template>

<style lang="css" scoped>
@import '@vuehouse/dl/styles/utilities.css';

:deep(table) {
  :deep(thead) {
    @apply hidden;
  }
  tr:first-of-type {
    td {
      @apply border-t-0;
    }
  }
  td {
    @apply text-center;
  }
}
</style>
