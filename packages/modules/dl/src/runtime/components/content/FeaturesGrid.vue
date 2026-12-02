<script lang="ts">
const ui = defineDoclayerComponentUi({
  base: ['u-space-mb'],
  tile: [
    'uc-features-grid-tile-shadow',
    'u-space-p',
    'u-border-color',
    'u-border-radius',
    'border',
    'w-full',
    'h-full',
    'relative',
    'opacity-0',
    'z-1',
    'translate-y-[5rem]',
    'transition-all',
    'duration-1000',
    'ease-in-out',
  ],
  title: ['u-text-color-secondary', 'u-font-weight-black', 'm-0!', 'text-lg!'],
  icon: ['absolute', 'top-4', 'left-4', 'w-12', 'h-12', 'rotate-10', 'opacity-5', 'dark:opacity-8', 'grayscale-100'],
  iconvsc: ['w-16', 'h-16', 'top-2!', 'opacity-12', 'dark:opacity-10'],
  paragraph: ['break-normal', 'text-sm'],
});
</script>
<script setup lang="ts">
import {
  defineDoclayerComponentUi,
  navigateTo,
  useComponentUi,
  useContentGuard,
  useModuleOptions,
  usePathMarker,
  useSlotsParser,
  utilBooleanString,
  utilCastItem,
  utilSafeHTML,
} from '#imports';
import { ref, useSlots } from 'vue';

import type { Nullable, StringifiedBoolean, UiProps } from '@vuehouse/dl/types';
import type { Ref } from 'vue';

/** Features grid tile data. */
type Tile = {
  /** Tile name - read from Slot. */
  name: string;
  /** Tile icon - read from Slot. */
  icon: string;
  /** Tile description - read from Slot. */
  description: string;
  /** Tile link. A path, `$path-marker`, or `$path-marker|hash`. */
  link?: string;
  /** Tile title - read from Slot. */
  title: string;
};
const props = withDefaults(
  defineProps<
    Partial<{
      /**
       * Component (internal) label, used for messages and debugging.
       *
       * @private
       */
      readonly _name: 'DlFeaturesGrid';
      /** Whether to enable lazy loading of the component. */
      lazy: StringifiedBoolean;
      /** Grid columns. */
      gridCols: `${'lg' | 'md' | 'sm' | 'xs'}:grid-cols-${number}`;
      /** Grid rows. */
      gridRows: `${'lg' | 'md' | 'sm' | 'xs'}:grid-rows-${number}`;
      /** Whether to animate the border. */
      animatedBorder: boolean;
    }> &
      UiProps<typeof ui>
  >(),
  {
    _name: 'DlFeaturesGrid',
    lazy: true,
    gridCols: 'lg:grid-cols-8',
    gridRows: 'lg:grid-rows-1',
    animatedBorder: true,
    ui,
  },
);

const moduleOptions = useModuleOptions().value;
const { resolvePropsUi } = useComponentUi();
const { resolvePath } = usePathMarker();

const slots = useSlots();
const parsedSlots = ref<Record<string, string | undefined>>({});
useSlotsParser(slots, utilCastItem<Ref<Record<string, string | undefined>>>(parsedSlots));

/**
 * Extracts description.
 *
 * @param description - Description string to parse.
 * @returns Parsed description string.
 */
function extractSlotDescription(description: string): string {
  return description.replace(/\/(strong|i|code)\/([^\/]+)\/\1\//g, '<$1>$2</$1>').replace(/\/br\//g, '<br>');
}
/**
 * Reads one marked section from a tile slot.
 *
 * @param content - Slot content string to parse.
 * @param tag - Marker name, without braces.
 * @returns Section text, or `undefined` when the marker is absent.
 * @example
 * ```ts
 * extractTag('{link}/docs{/link}', 'link');
 * ```
 */
function extractTag(content: string, tag: string): string | undefined {
  const tagValue = content
    .match(new RegExp(`\\{${tag}\\}([\\s\\S]*?)\\{\\s*\\/${tag}\\}`))
    ?.at(1)
    ?.trim();
  return tagValue || undefined;
}
/**
 * Handles the parsing of the slot content.
 *
 * Position stays on the slot name and is resolved by `DlGrid`.
 *
 * @param content - Slot content string to parse.
 * @param key - Slot key, including the position suffix.
 * @returns Slot content ready-to-handle object.
 */
function handleSlotContent(content: string, key: string) {
  const title = extractTag(content, 'title');
  const description = extractTag(content, 'description');
  const icon = extractTag(content, 'icon');
  const link = extractTag(content, 'link');
  useContentGuard(!title || !description || !icon, {
    source: props._name,
    message: `Tile "${key}" needs {title}, {description}, and {icon}. {link} is optional.`,
  });
  return {
    title: title!,
    icon: icon!,
    link,
    description: extractSlotDescription(description!),
  };
}

const builtTiles: Ref<(Tile & { slot: string })[]> = ref([]);
Object.entries(parsedSlots.value).forEach(([key, content]) => {
  if (key === 'ui' || !content) return;
  let tile: ReturnType<typeof handleSlotContent> | undefined;
  try {
    tile = handleSlotContent(content, key);
  } catch (error) {
    useContentGuard(true, {
      source: props._name,
      message: `Failed to parse slot '${key}' | ${error}`,
    });
  }
  if (!tile) return;
  builtTiles.value.push({ ...tile, link: resolveTileLink(tile.link), name: key.split('|').at(0)!, slot: key });
});

const featureRefs = ref<HTMLElement[]>([]);
/**
 * Stores a tile element rendered through a named grid slot.
 *
 * The loop only creates slots. Each slot renders one element inside `DlGrid`, so a string template ref never becomes a list.
 *
 * @param element - Tile element, or null when the slot unmounts.
 * @param index - Tile index.
 */
function bindFeatureRef(element: Element | null, index: number) {
  element instanceof HTMLElement ? (featureRefs.value[index] = element) : delete featureRefs.value[index];
}
/**
 * Handles the animation for displaying Tiles.
 *
 * @returns Delays the initialization of the tile animation on the border.
 */
async function handleTileAnimation() {
  return setTimeout(() => {
    featureRefs.value.forEach((element, index) =>
      setTimeout(
        () => {
          element.classList.add('opacity-100', 'translate-y-0');
          element.classList.remove('opacity-0', 'translate-y-[5rem]');
        },
        moduleOptions.baseTimeout + (index * moduleOptions.baseTimeout) / 5,
      ),
    );
  }, moduleOptions.baseTimeout / 5);
}

/**
 * Resolves a tile link. Literals pass through.
 * `$path-marker` and `$path-marker|hash` use the path map.
 *
 * @param link - Raw `{link}` value.
 * @returns URL ready for navigation, or `undefined` when the tile has no link.
 * @example
 * ```ts
 * resolveTileLink('$docs-getting-started|features');
 * ```
 */
function resolveTileLink(link: string | undefined): string | undefined {
  if (!link) return;
  return resolvePath(link, { source: props._name, label: false, literal: true })?.href;
}
/**
 * Handles the tile click event.
 *
 * @param link - Resolved tile link.
 * @returns The result of the navigation action, or `undefined` when no link is provided.
 * @example
 * ```ts
 * handleTileClick('/docs/getting-started');
 * ```
 */
function handleTileClick(link: Nullable<string>): ReturnType<typeof navigateTo> | undefined {
  if (!link) return;
  console.log('link', link);
  return navigateTo(link, { external: link.startsWith('http') });
}
/**
 * Builds the `DlGrid` ui from this component's resolved base classes.
 *
 * @param base - Resolved FeaturesGrid base classes.
 * @returns JSON ui passed through `DlGrid`'s `ui` slot.
 */
function setGridUi(base: string) {
  return JSON.stringify({
    base: `${base} dl-features-grid`,
  });
}
</script>

<template>
  <DlWrapper
    v-slot="{ ui: $ui }"
    :ui="resolvePropsUi(props)"
    :lazy="utilBooleanString(lazy) || false"
    @state:visible="handleTileAnimation()"
  >
    <DlGrid :grid-cols="gridCols" :grid-rows="gridRows">
      <template v-for="(tile, index) in builtTiles" :key="`dl-features-grid-tile-${tile.slot}`" #[tile.slot]>
        <div
          :ref="(element) => bindFeatureRef(element as Element, index)"
          :class="[
            'dl-features-grid-tile',
            { '_fn-ab': animatedBorder },
            tile.link ? 'cursor-pointer' : '',
            $ui.tile.base,
          ]"
          aria-label="Feature"
          role="button"
          @click="handleTileClick(tile.link)"
        >
          <h3 :class="$ui.title.base">{{ tile.title }}</h3>
          <p :class="$ui.paragraph.base" v-html="utilSafeHTML(tile.description)" />
          <Icon :name="tile.icon" :class="[$ui.icon.base, tile.icon.includes('vscode') && $ui.iconvsc.base]" />
        </div>
      </template>
      <template #ui>
        {{ setGridUi($ui.base) }}
      </template>
    </DlGrid>
  </DlWrapper>
</template>

<style lang="css" scoped>
@import '@vuehouse/dl/styles/utilities.css';

.dl-features-grid-tile {
  &::before {
    @apply content-[''] uc-features-grid-tile-background!;
  }
  &._fn-ab {
    &::after {
      @apply content-[''] uc-features-grid-tile-overlay;
    }
  }
  &:hover {
    &::after {
      @apply uc-features-grid-tile-overlay uc-features-grid-tile-hover-overlay animate-[gradient-move_3s_linear_infinite] opacity-100 cursor-pointer;
    }
  }
}

@keyframes gradient-move {
  0% {
    background-position: 0% 0%;
  }
  50% {
    background-position: 100% 100%;
  }
  100% {
    background-position: 0% 0%;
  }
}
</style>
