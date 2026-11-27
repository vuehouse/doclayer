<script lang="ts">
// TODO [next]: fix showing check icon while using copy button, should be cached
// TODO [next]: make icons size consistent and set from the UI (use rems)
const ui = defineDoclayerComponentUi({
  base: [
    'uc-code-block-border',
    'uc-code-block-bg',
    'u-space-mt',
    'u-border-radius',
    'border',
    'pb-0',
    'max-h-[50rem]',
    'min-w-[20rem]',
    'relative',
    'overflow-hidden',
    'z-1',
    'uc-code-block-bottom-shade',
  ],
  tab: [
    'u-text-color',
    'u-space-p/2',
    'pr-0',
    'max-w-fit',
    'items-center',
    'relative',
    'opacity-50',
    'cursor-pointer',
    'transition-all',
  ],
  tabInsert: [
    'invisible',
    'pl-2',
    'h-10',
    'flex',
    'items-center',
    'justify-self-start',
    'rounded-sm',
    'text-sm',
    'whitespace-nowrap',
  ],
  tabs: [
    'uc-code-block-tabs-bg',
    'uc-code-block-border',
    'flex',
    'flex-row',
    'border-b',
    'rounded-t-lg',
    'pr-14',
    'overflow-hidden',
  ],
  overlappedTab: ['visible!'],
  overlappedTabsDropdown: [],
  tabsSkeleton: ['absolute', 'top-[1.2rem]', 'left-4', 'h-6', 'w-[90%]', 'bg-gray-300', 'dark:bg-gray-700'],
  code: ['uc-code-block-pre-bg', 'u-space-px', 'py-4', 'rounded-b-lg', 'text-left'],
  actions: ['flex', 'items-end', 'justify-end', 'space-x-2', 'absolute', 'top-[0.9rem]', 'right-[0.9rem]', 'max-w-fit'],
  actionButton: ['u-border-radius', 'flex', 'items-center', 'justify-center', 'w-8', 'h-8', 'transition-all'],
  heightAdjustmentButton: ['absolute', 'bottom-[0.8rem]', 'right-[0.8rem]', 'z-5'],
});
</script>
<script setup lang="ts">
import {
  callOnce,
  defineDoclayerComponentUi,
  useAppConfig,
  useComponentUi,
  useContentGuard,
  useModuleOptions,
  useRouter,
  useSlotsParser,
  useToast,
  utilAsyncMap,
  utilBooleanString,
  utilCastItem,
  utilLogger,
  utilSafeHTML,
  utilThrottle,
} from '#imports';
import { computed, nextTick, ref, shallowRef, useSlots, useTemplateRef, watch, type ComputedRef } from 'vue';

import type {
  AppConfig,
  CodeOutlet,
  CodeOutletRecord,
  DeepNonNullable,
  StringifiedBoolean,
  UiProps,
} from '@vuehouse/dl/types';

/**
 * Tab button.
 */
interface TabButton {
  /** Filename displayed within the tab. */
  filename: string;
  /** Extension of the tab. */
  extension: string | undefined;
}
/**
 * Overlapped tab.
 */
interface OverlappedTab {
  /** Defines dropdown menu tag. */
  as: string;
  /** Defines slot name for the overlapped tabs. */
  slot: string;
  /** Collects overlapped tabs. */
  tabs: {
    /** Fallowed tab index (the hidden ones). */
    index: number;
    /** HTML content of the overlapped tab. */
    html: string;
  }[];
}
/** Overlapped tabs array. */
type OverlappedTabs = [OverlappedTab];
/** Overlapped tabs collection. */
type OverlappedTabsCollection = { html: HTMLElement; index: number }[];

const props = withDefaults(
  defineProps<
    Partial<{
      /**
       * Component (internal) label, used for messages and debugging.
       *
       * @private
       */
      readonly _name: 'DlCode';
      /**
       * Code to be displayed in the component.
       *
       * @private
       */
      readonly code: CodeOutlet[];
      /** Whether to enable lazy loading of the component. */
      lazy: StringifiedBoolean;
      /**
       * Tabs to be displayed in the component.
       * Comma-separated list of tab names.
       *
       * @example "index.js, app.vue, main.ts"
       */
      tabs: string;
      /** Code block max height. */
      maxHeight: `${string}rem`;
      /**
       * Dynamic code to be transformed/replaced.
       *
       * @default `undefined`.
       */
      dynamic: string;
      /**
       * Timeout for the render operation.
       *
       * @default `0`.
       */
      renderTimeout: string;
    }> &
      UiProps<() => ReturnType<typeof ui>>
  >(),
  {
    _name: 'DlCode',
    renderTimeout: '0',
    tabs: '',
    ui,
  },
);

const {
  dl: { components },
} = utilCastItem<AppConfig>(useAppConfig());
const { resolvePropsUi } = useComponentUi();
const moduleOptions = useModuleOptions();
const router = useRouter();

const slots = useSlots();
const parsedSlots = ref<CodeOutletRecord<'default', true>>({
  default: props.code || undefined,
});
!props.code && useSlotsParser(slots, parsedSlots, true);

const isLazyLoaded = computed(
  () => utilBooleanString(props.lazy) || utilCastItem<DeepNonNullable<typeof components>>(components).DlCode.lazy,
);
// Template refs
const containerRef = useTemplateRef<HTMLDivElement>('containerRef');
const rendererRef = useTemplateRef<HTMLDivElement>('rendererRef');
const actionsRef = useTemplateRef<HTMLDivElement>('actionsRef');
const tabsRef = useTemplateRef<HTMLDivElement>('tabsRef');

const activeTab = shallowRef<number>(0);
const isTabsAvailable = computed<boolean>(() => props.tabs.length !== 0);
const tabsCount = computed<number>(() => props.tabs.split(',').length);
const tabsCountThreshold = 2;
const isTabsVisible = shallowRef(tabsCount.value <= tabsCountThreshold);
// Build an array of tab objects from the comma-separated string of tab names.
const builtTabs: ComputedRef<TabButton[]> | undefined = isTabsAvailable.value
  ? computed(() => {
      return tabsCount.value > 0
        ? props.tabs.split(',').flatMap((tab) => ({
            filename: tab,
            extension: resolveFileExtension(tab),
          }))
        : [{ filename: props.tabs, extension: resolveFileExtension(props.tabs) }];
    })
  : undefined;

const isOverlappedTabsAvailable = shallowRef(false);
const overlappedTabs = ref<[Partial<OverlappedTab>]>([{}]);
/**
 * Collects the overlapped tabs.
 *
 * @returns The overlapped tabs collection.
 */
// TODO [next]: create caching for resolved tabs
async function collectOverlappedTabs(): Promise<OverlappedTabsCollection> {
  const tabs: OverlappedTabsCollection = [];
  const actionsWidth = actionsRef.value?.getBoundingClientRect().width || 0;
  // Call selector iteration only one per component
  isTabsAvailable.value &&
    document &&
    document.querySelectorAll(`[data-dl-type="tabs"]`).forEach(async ($tabs) => {
      const tabsWidth = $tabs.getBoundingClientRect().width;
      const tabsCalculatedWidth = shallowRef(0);
      // Iterate over each tab children
      $tabs.children &&
        (await utilAsyncMap<HTMLElement>(utilCastItem<HTMLElement[]>(Array.from($tabs.children)), (tab, index) => {
          const tabWidth = tab.getBoundingClientRect().width;
          tabsCalculatedWidth.value += tabWidth;
          // Check if the total width of tabs exceeds the available width (code block width).
          if (tabsCalculatedWidth.value + (actionsWidth || 0) * 4 > tabsWidth) {
            // Hide the tab
            tab.style.display = 'none';
            tabs.push({ html: tab, index });
          }
        }));
    });
  // Return final overlapped tabs collection
  return tabs;
}
/**
 * Builds the overlapped tabs Slot data.
 *
 * `DlCode` tabs may overlap the width of the main component container,
 * these tabs are collected and added to dedicated dropdown menu,
 * accessing the rest of the tabs.
 */
async function buildOverlappedTabsSlot(): Promise<void> {
  const tabs = tabsCount.value > tabsCountThreshold ? await collectOverlappedTabs() : [];
  if (tabsRef.value && tabs.length !== 0) {
    // Build overlapped tabs slot content for dropdown menu.
    overlappedTabs.value = [
      {
        as: 'menu',
        slot: 'overlapped-tabs' as const,
        tabs: await utilAsyncMap<OverlappedTabsCollection[number], OverlappedTab['tabs'][number]>(tabs, (tab) => {
          return {
            index: tab.index,
            html: tab.html.innerHTML.replace(/<!--v-if-->/, ''),
          };
        }),
      },
    ] satisfies OverlappedTabs;
    isOverlappedTabsAvailable.value = true;
  }
  // Finally, show tabs after the calculations are done, to avoid flickering.
  isTabsVisible.value = true;
}
/**
 * Handles the switching of tabs by updating the active tab index
 * and toggling the visibility of the corresponding code node.
 *
 * @param tabIndex - Index of the tab to switch to.
 */
function handleTabSwitch(tabIndex: number) {
  activeTab.value = tabIndex;
  // Get all code blocks (<pre> elements, automatically generated by the MDCSlot component).
  const codeNodes = getCodeNodes();
  // Add first class to the first tab, it will differentiate it to provide dedicated styles.
  codeNodes[0] && codeNodes[0].classList.add('first');
  codeNodes.forEach((node, nodeIndex) => nodeIndex !== tabIndex && node.classList.remove('_fn-cb-v'));
  // Toggle visibility of the active tab, with special functional class
  codeNodes[tabIndex]?.classList.toggle('_fn-cb-v');
  displayHeightChangeButton();
}

/**
 * Gets the extension of a filename.
 *
 * @param filename - Filename to get the extension of.
 * @returns Extension of the filename.
 */
function resolveFileExtension(filename: string): string | undefined {
  // Get the extension of the filename (not using Node API to avoid SSR issues).
  const extension = utilCastItem<keyof DeepNonNullable<typeof components>['DlCode']['extensionIcons']>(
    filename.split('.').pop()?.trim(),
  );
  // Check if extension is defined, use extension replacement if provided, eventually use user-provided one.
  const extensionIcons = utilCastItem<DeepNonNullable<typeof components>>(components).DlCode.extensionIcons;
  return (
    extension &&
    (extensionIcons[extension] ?? (extension.length > 0 ? extension : (extensionIcons['default'] ?? undefined)))
  );
}
/**
 * Checks if code nodes are defined.
 * Checks if the number of tabs matches the number of code nodes.
 *
 * @returns Returns code nodes or an error if code nodes are not defined or there is a mismatch.
 */
function getCodeNodes(): NodeListOf<HTMLPreElement> {
  // Get all code blocks (<pre /> elements, automatically generated by the MDCSlot component).
  const codeNodes = rendererRef.value?.querySelectorAll('pre');
  // Check if there are any code blocks
  useContentGuard(codeNodes?.length === 0, {
    source: props._name,
    message: 'No code blocks found. Define code blocks using code notation.',
  });
  // Check if the number of tabs matches the number of code blocks
  useContentGuard(tabsCount.value >= 1 && codeNodes?.length !== tabsCount.value, {
    source: props._name,
    message: `Mismatch between number of tabs (${tabsCount.value}) and code blocks (${codeNodes?.length || 0})`,
  });
  // Return code (<pre />) nodes
  return codeNodes as NodeListOf<HTMLPreElement>;
}

const codeCopyPending = shallowRef<boolean>(false);
/**
 * Resolves the plain text of a code node, with the line breaks restored.
 *
 * @param codeNode - Code node (`<pre>`) to resolve the text from.
 * @returns Plain code text, exactly as authored.
 */
function resolveCodeText(codeNode: HTMLPreElement): string {
  const lines = codeNode.querySelectorAll<HTMLElement>('code > .line');
  if (lines.length === 0) return codeNode.textContent || '';
  return Array.from(lines, (line) => line.textContent || '').join('\n');
}
/**
 * Copies the code from the currently visible code node to the clipboard.
 */
const { callback: handleCodeCopy } = utilThrottle(async () => {
  // Get all code blocks (<pre> elements, automatically generated by the MDCSlot component).
  const codeNodes = getCodeNodes();
  const activeTabCodeNode = tabsCount.value > 1 ? codeNodes[activeTab.value] : codeNodes[0];
  if (activeTabCodeNode) {
    // Try copy code to clipboard
    try {
      await navigator.clipboard.writeText(resolveCodeText(activeTabCodeNode).trim());
    } catch (error) {
      const toast = useToast();
      toast.add({
        title: 'Could not copy text',
        description: 'Please copy the text manually',
        icon: 'lucide:copy',
        color: 'error',
      });
      return utilLogger.warn('Could not copy code to clipboard', error);
    }
  }
}, codeCopyPending);

const hightChangeAvailable = shallowRef<boolean>(false);
const resolvedContainerMaxHeight = ref(
  props.maxHeight || utilCastItem<DeepNonNullable<typeof components>>(components).DlCode.maxHeight || '50rem',
);
/**
 * Resolves visibility of the height adjustment button.
 */
function displayHeightChangeButton() {
  const container = utilCastItem<HTMLDivElement>(rendererRef.value);
  const containerHeight = container?.getBoundingClientRect().height || 0;
  const [containerMaxHeight] = resolvedContainerMaxHeight.value.split('rem');
  // Check container height against the given max height value (converted from rem to px, 1rem = 16px).
  // Add 60px to the container height to account for the height of the actions and tabs.
  if (containerHeight + 32 >= Number(containerMaxHeight) * 16) hightChangeAvailable.value = true;
}
/**
 * Handles the height change of the code block.
 */
function handleHeightChange() {
  resolvedContainerMaxHeight.value = '10000rem';
  hightChangeAvailable.value = false;
}

/**
 * Applies max-height to the container via DOM to avoid reactive style/CSS bindings that can trigger parentNode errors.
 */
function applyContainerMaxHeight() {
  const container = utilCastItem<HTMLDivElement>(containerRef.value);
  if (container) container.style.maxHeight = resolvedContainerMaxHeight.value;
  // Revalidate the page position after a layout shift caused by height recalculation.
  callOnce(() => {
    // Set a behavioral hack to avoid smooth scrolling while reloading the page with hash navigation.
    document.documentElement.style.scrollBehavior = 'unset';
    router.push({ path: router.currentRoute.value.path, hash: router.currentRoute.value.hash });
    // Queue a task to restore smooth scroll behavior after the DOM has been updated.
    setTimeout(() => (document.documentElement.style.scrollBehavior = 'smooth'), moduleOptions.value.baseTimeout / 5);
  });
}
/**
 * Handles DOM calculations after the `DlCodeHighlighter` is fully rendered and ready.
 */
function handleDOMCalculations() {
  getCodeNodes();
  buildOverlappedTabsSlot();
  utilBooleanString(props.lazy)
    ? setTimeout(
        // Timeout is used to avoid race condition with the DOM calculations, while component is lazy loaded.
        () => {
          applyContainerMaxHeight();
          displayHeightChangeButton();
        },
        Number(props.renderTimeout) || moduleOptions.value.baseTimeout,
      )
    : nextTick(() => (applyContainerMaxHeight(), displayHeightChangeButton()));
}

// Track changes in the container max height, include props updates through the `usePropsExtender` composable.
watch(
  () => props.maxHeight,
  (value) => {
    resolvedContainerMaxHeight.value =
      value ?? utilCastItem<DeepNonNullable<typeof components>>(components).DlCode.maxHeight ?? '50rem';
  },
);
watch(resolvedContainerMaxHeight, applyContainerMaxHeight);
</script>

<template>
  <DlWrapper v-slot="{ ui: $ui }" :ui="resolvePropsUi(props)" :lazy="isLazyLoaded">
    <div ref="containerRef" :class="['dl-code', $ui.base, { '_fn-cl': hightChangeAvailable }]" aria-label="DlCode">
      <div
        v-if="isTabsAvailable"
        ref="tabsRef"
        :class="$ui.tabs.base"
        aria-label="Code block tabs"
        data-dl-type="tabs"
        role="tablist"
      >
        <div
          v-for="(tab, index) in builtTabs"
          :key="`dl-code-block-tab-${index}`"
          ref="tabRef"
          :class="[
            { 'cursor-pointer': tabsCount > 1 },
            activeTab === index ? 'opacity-100 pointer-events-none' : 'hover:opacity-80',
            $ui.tab.base,
          ]"
          role="tab"
          @click="handleTabSwitch(index)"
        >
          <div :class="[$ui.tabInsert.base, { visible: isTabsVisible }]">
            <Icon
              v-if="tab.extension"
              :name="`vscode-icons:file-type-${tab.extension}`"
              aria-label="Open code block"
              class="lg:mr-2"
              size="20"
            />
            <span class="hidden lg:inline-block!">{{ tab.filename }}</span>
          </div>
          <NuxtSkeleton v-if="!isTabsVisible" :class="`_fn-cb-ots ${$ui.tabsSkeleton.base}`" />
        </div>
      </div>
      <div ref="rendererRef" :aria-labelledby="`code-block-tab-${activeTab}`" :class="$ui.code.base" role="tabpanel">
        <DlCodeHighlighter
          v-for="({ lang, code }, index) in parsedSlots.default"
          :key="`dl-code-block-${index}`"
          :block-count="index"
          :code="code"
          :dynamic="dynamic"
          :lang="lang"
          @state:loaded="handleDOMCalculations"
        />
        <div ref="actionsRef" :class="$ui.actions.base">
          <NuxtDropdownMenu
            v-if="isOverlappedTabsAvailable"
            :content="{ side: 'bottom', align: 'end' }"
            :items="overlappedTabs"
            :portal="false"
            :ui="{ content: `${$ui.overlappedTabsDropdown.base} _fn-cb-otd` }"
          >
            <NuxtTooltip
              :content="{ hideWhenDetached: true }"
              :delay-duration="0"
              text="Show rest of the code tabs"
              role="tooltip"
            >
              <NuxtButton
                :class="$ui.actionButton.base"
                aria-label="Copy code to clipboard"
                data-dl-type="button-ghost"
                tabindex="0"
                title="Show rest of the code tabs"
                role="button"
              >
                <Icon name="lucide:ellipsis" size="15" />
              </NuxtButton>
            </NuxtTooltip>
            <template #overlapped-tabs="{ item }">
              <div
                v-for="tab in (item as OverlappedTab).tabs"
                :key="`dl-overlapped-tab-${tab.index}`"
                :class="[
                  activeTab === tab.index ? 'opacity-100 pointer-events-none' : 'hover:opacity-80',
                  $ui.tab.base,
                  $ui.overlappedTab.base,
                ]"
                @click="handleTabSwitch(tab.index)"
                v-html="utilSafeHTML(tab.html)"
              ></div>
            </template>
          </NuxtDropdownMenu>
          <NuxtTooltip :delay-duration="0" text="Copy Source Code" role="tooltip">
            <NuxtButton
              :class="[{ 'pointer-events-none': codeCopyPending }, $ui.actionButton.base]"
              aria-label="Copy code to clipboard"
              data-dl-type="button-ghost"
              tabindex="0"
              role="button"
              @click="handleCodeCopy"
            >
              <Icon :name="codeCopyPending ? 'lucide:check' : 'lucide:copy'" size="15" />
            </NuxtButton>
          </NuxtTooltip>
        </div>
      </div>
      <template v-if="hightChangeAvailable">
        <NuxtTooltip :delay-duration="0" text="Expand" role="tooltip">
          <NuxtButton
            :class="[$ui.actionButton.base, $ui.heightAdjustmentButton.base]"
            aria-label="Adjust code block height"
            data-dl-type="button-ghost"
            tabindex="0"
            role="button"
            @click="handleHeightChange"
          >
            <Icon name="lucide:circle-arrow-down" size="15" />
          </NuxtButton>
        </NuxtTooltip>
      </template>
    </div>
  </DlWrapper>
</template>

<style lang="css" scoped>
@import '@vuehouse/dl/styles/utilities.css';

.dl-code {
  @apply u-border-color;
  /* max-height set imperatively in script (applyContainerMaxHeight) to avoid reactive binding issues */
  max-height: 30rem;
}
.dl-code:deep(pre) {
  @apply uc-code-block-pre-bg w-full hidden overflow-y-hidden m-0 leading-0;
  &:first-of-type:not(.first),
  &._fn-cb-v {
    @apply inline-block;
  }
  > span {
    &:last-of-type {
      @apply hidden;
    }
  }
  &:has(.diff),
  &:has(.highlighted) {
    @apply -ml-2;
    width: calc(100% + 1rem);
  }
  code {
    @apply min-w-full inline-block leading-[0.03rem];
    /* &:has(span) {
        @apply text-[0rem];
      } */
    &:has(> span.diff) {
      .line {
        @apply u-space-pl;
      }
    }
    &:has(> span.diff),
    &:has(> span.highlighted) {
      .line {
        @apply pr-3;
      }
    }
    &:has(> span.highlighted) {
      .line {
        @apply u-space-pl/2;
      }
    }
    &:has(.focused) {
      &:hover {
        span {
          @apply blur-none!;
        }
      }
      > span {
        @apply blur-(--app-code-block-blur-factor);
        &.focused {
          @apply blur-none!;
        }
      }
    }
    .line {
      @apply block relative 
      m-0 py-[0.3rem] mb-[0.1rem] min-h-[1.8rem] 
      leading-(--app-code-block-text-line-height) text-(length:--app-code-block-text-size);
      span {
        @apply no-underline!;
      }
    }
    .line:last-child:not(:has(span)) {
      @apply hidden;
    }
    .line.diff,
    .line.highlighted {
      @apply mb-[0.15rem];
    }
    .line:nth-last-of-type(2),
    .line:nth-last-of-type(1) {
      @apply -mb-[0.4rem];
    }
    .highlighted,
    .diff {
      @apply u-border-radius;
    }
    .highlighted {
      @apply bg-(--app-code-block-highlight-bg);
    }
    .add {
      @apply bg-linear-(--app-code-block-diff-add-bg) text-(--app-code-block-diff-add-text-color);
    }
    .add::before {
      content: '+';
    }
    .remove {
      @apply bg-linear-(--app-code-block-diff-remove-bg) text-(--app-code-block-diff-remove-text-color);
    }
    .remove::before {
      content: '-';
    }
    .remove::before,
    .add::before {
      @apply absolute left-[0.4rem] top-[0.3rem];
    }
  }
}
.dl-code:deep(button) {
  @apply u-space-p/2;
}
.dl-code:deep(menu) {
  @apply flex-col justify-start items-start;
  &::before {
    @apply hidden;
  }
  > div {
    @apply p-0;
    > div {
      @apply u-space-pr/2 visible;
    }
  }
}

.dl-code:deep(div:has(._fn-cb-otd)) {
  ._fn-cb-ots {
    @apply hidden;
  }
}
</style>
