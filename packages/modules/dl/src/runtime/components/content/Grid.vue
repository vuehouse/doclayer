<script lang="ts">
const ui = defineDoclayerComponentUi({
  base: ['u-space-mb', 'grid', 'grid-cols-1', 'gap-4', 'md:gap-6', 'w-full'],
  item: ['flex', 'flex-col', 'min-w-0', 'w-full', 'h-full'],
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
} from '#imports';
import { ref, useSlots } from 'vue';

import type { StringifiedBoolean, UiProps } from '@vuehouse/dl/types';
import type { Ref } from 'vue';

/** Placement of the content inside each grid item, on either axis. */
type Positioning = 'start' | 'center' | 'end';
/** One item slot and the placement classes read from its name. */
type GridItem = {
  /** Full slot name, including an optional position suffix. */
  name: string;
  /** Column and row placement classes. Empty when the slot has no position. */
  position: string;
};

/** Highest grid line the generated placement classes cover. A 12-column grid ends on line 13. */
const maxGridLine = 13;

const alignClass = {
  start: 'items-start',
  center: 'items-center',
  end: 'items-end',
} as const satisfies Record<Positioning, string>;
const justifyClass = {
  start: 'justify-start',
  center: 'justify-center',
  end: 'justify-end',
} as const satisfies Record<Positioning, string>;
const slotNamePattern = /^item-\d+(?:\|\d+-\d+(?:-\d+-\d+)?)?$/;

const props = withDefaults(
  defineProps<
    Partial<{
      /**
       * Component (internal) label, used for messages and debugging.
       *
       * @private
       */
      readonly _name: 'DlGrid';
      /**
       * Whether to isolate items from their wrappers.
       *
       * @private
       * @default false
       */
      isolate: StringifiedBoolean;
      /**
       * Whether to enable lazy loading of the component.
       *
       * @default false
       */
      lazy: StringifiedBoolean;
      /**
       * Grid columns at the large breakpoint.
       *
       * @default 'lg:grid-cols-2'
       */
      gridCols: `${'lg' | 'md' | 'sm' | 'xs'}:grid-cols-${number}`;
      /**
       * Grid rows at the large breakpoint. Omit to size rows from the items.
       *
       * @default 'lg:grid-rows-1'
       */
      gridRows: `${'lg' | 'md' | 'sm' | 'xs'}:grid-rows-${number}`;
      /**
       * Cross-axis alignment of the content inside each item.
       *
       * @default 'start'
       */
      align: Positioning;
      /**
       * Main-axis justification of the content inside each item.
       *
       * @default 'start'
       */
      justify: Positioning;
    }> &
      UiProps<typeof ui>
  >(),
  {
    _name: 'DlGrid',
    lazy: false,
    isolate: false,
    gridCols: 'lg:grid-cols-2',
    align: 'start',
    justify: 'start',
    ui,
  },
);

const { resolvePropsUi } = useComponentUi();

const slots = useSlots();
const parsedSlots = ref<Record<string, string | undefined>>({});
useSlotsParser(slots, utilCastItem<Ref<Record<string, string | undefined>>>(parsedSlots));
// Callers that pass a default slot render their own cells inside the grid.
const hasDefaultSlot = Boolean(parsedSlots.value.default);

useContentGuard(!(props.align in alignClass) || !(props.justify in justifyClass), {
  source: props._name,
  message: `Invalid align or justify value. Accepted values are: ${Object.keys(alignClass).join(', ')}.`,
});

/**
 * Reads the item index from a slot name.
 *
 * @param name - Slot name, with or without a position suffix.
 * @returns Numeric index from `#item-{n}`.
 * @example
 * ```ts
 * itemIndex('item-10|1-2');
 * ```
 */
function itemIndex(name: string): number {
  return Number(name.slice('item-'.length).split('|').at(0));
}
/**
 * Turns a slot position into Tailwind placement classes.
 *
 * Two numbers are columns range, start then end.
 * Four numbers add rows range after the columns range.
 *
 * @param position - Position suffix from the slot name, such as `1-2` or `1-2-1-2`.
 * @returns Placement classes for the large breakpoint.
 * @example
 * ```ts
 * resolveItemPosition('1-3-1-2');
 * ```
 */
function resolveItemPosition(position: string): string {
  const range = position.split('-').map(Number);
  const [colStart, colEnd, rowStart, rowEnd] = range;
  useContentGuard(
    range.some((line) => line < 1 || line > maxGridLine) ||
      colEnd! <= colStart! ||
      (range.length === 4 && rowEnd! <= rowStart!),
    {
      source: props._name,
      message: `Invalid position "${position}". Use column range "start-end".`,
    },
  );
  const columns = `lg:col-start-${colStart} lg:col-end-${colEnd}`;
  if (range.length === 2) return columns;
  // Return classes for columns and rows
  return `${columns} lg:row-start-${rowStart} lg:row-end-${rowEnd}`;
}
/**
 * Collects item slots and sorts them by their numeric index.
 *
 * @param slotNames - Slot names passed to the component.
 * @returns Item slots in numeric order, with placement classes when the name includes a position.
 */
function resolveItemSlots(slotNames: string[]): GridItem[] {
  return slotNames
    .filter((name) => slotNamePattern.test(name))
    .sort((left, right) => itemIndex(left) - itemIndex(right))
    .map((name) => {
      const position = name.split('|').at(1);
      return { name, position: position ? resolveItemPosition(position) : '' };
    });
}

const itemSlots = resolveItemSlots(Object.keys(parsedSlots.value));
useContentGuard(!hasDefaultSlot && itemSlots.length === 0, {
  source: props._name,
  message: 'No items defined. Define items using #item-1, #item-2, ...',
});
</script>

<template>
  <DlWrapper v-slot="{ ui: $ui }" :ui="resolvePropsUi(props)" :lazy="utilBooleanString(lazy) || false">
    <div :class="['dl-grid', $ui.base, gridCols, gridRows]" aria-label="DlGrid">
      <slot v-if="hasDefaultSlot && itemSlots.length === 0" />
      <template v-else>
        <template v-if="utilBooleanString(isolate)">
          <slot v-for="item in itemSlots" :key="`dl-grid-item-${item.name}`" :name="item.name" />
        </template>
        <template v-else>
          <div
            v-for="item in itemSlots"
            :key="`dl-grid-item-${item.name}`"
            :class="[$ui.item.base, alignClass[align], justifyClass[justify], item.position]"
          >
            <slot :name="item.name"></slot>
          </div>
        </template>
      </template>
    </div>
  </DlWrapper>
</template>

<style lang="css" scoped>
@import '@vuehouse/dl/styles/utilities.css';

.dl-grid {
  &:before {
    /* Keep author-supplied grid, spans, alignment, and justification classes in the build. */
    @apply u-vanish
      lg:grid-cols-1
      lg:grid-cols-2
      lg:grid-cols-3
      lg:grid-cols-4
      lg:grid-cols-5
      lg:grid-cols-6
      lg:grid-cols-7
      lg:grid-cols-8
      lg:grid-cols-9
      lg:grid-cols-10
      lg:grid-cols-11
      lg:grid-cols-12
      lg:grid-rows-1
      lg:grid-rows-2
      lg:grid-rows-3
      lg:grid-rows-4
      lg:grid-rows-5
      lg:grid-rows-6
      lg:grid-rows-7
      lg:grid-rows-8
      lg:grid-rows-9
      lg:grid-rows-10
      lg:grid-rows-11
      lg:grid-rows-12
      lg:col-span-1
      lg:col-span-2
      lg:col-span-3
      lg:col-span-4
      lg:col-span-5
      lg:col-span-6
      lg:col-span-7
      lg:col-span-8
      lg:col-span-9
      lg:col-span-10
      lg:col-span-11
      lg:col-span-12
      lg:col-start-1
      lg:col-start-2
      lg:col-start-3
      lg:col-start-4
      lg:col-start-5
      lg:col-start-6
      lg:col-start-7
      lg:col-start-8
      lg:col-start-9
      lg:col-start-10
      lg:col-start-11
      lg:col-start-12
      lg:col-start-13
      lg:col-end-1
      lg:col-end-2
      lg:col-end-3
      lg:col-end-4
      lg:col-end-5
      lg:col-end-6
      lg:col-end-7
      lg:col-end-8
      lg:col-end-9
      lg:col-end-10
      lg:col-end-11
      lg:col-end-12
      lg:col-end-13
      lg:row-span-1
      lg:row-span-2
      lg:row-span-3
      lg:row-span-4
      lg:row-start-1
      lg:row-start-2
      lg:row-start-3
      lg:row-start-4
      lg:row-start-5
      lg:row-start-6
      lg:row-start-7
      lg:row-start-8
      lg:row-start-9
      lg:row-start-10
      lg:row-start-11
      lg:row-start-12
      lg:row-start-13
      lg:row-end-1
      lg:row-end-2
      lg:row-end-3
      lg:row-end-4
      lg:row-end-5
      lg:row-end-6
      lg:row-end-7
      lg:row-end-8
      lg:row-end-9
      lg:row-end-10
      lg:row-end-11
      lg:row-end-12
      lg:row-end-13
      items-start
      items-center
      items-end
      justify-start
      justify-center
      justify-end;
  }
}
</style>
