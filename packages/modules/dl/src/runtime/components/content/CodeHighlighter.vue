<script setup lang="ts">
// @ts-ignore :: Since this file is generated at runtime and may not be recognized by the TS compiler initially.
import pathMapRegistry from '#build/doclayer/path-map.json';
import {
  navigateTo,
  useAppConfig,
  useColorMode,
  utilCastItem,
  utilSafeHTML,
  utilShikiHighlighter,
  utilTransformers,
} from '#imports';
import { transformerNotationDiff, transformerNotationFocus, transformerNotationHighlight } from '@shikijs/transformers';
import { computed, onBeforeUnmount, onMounted, onServerPrefetch, shallowRef, useTemplateRef, watch } from 'vue';

import type { AppConfig, DeepNonNullable } from '@vuehouse/dl/types';
import type { BundledLanguage, BundledTheme, ShikiTransformer } from 'shiki/bundle/web';

const props = withDefaults(
  defineProps<{
    /**
     * Component (internal) label, used for messages and debugging.
     *
     * @private
     */
    readonly _name?: 'DlCodeHighlighter';
    /**
     * Custom syntax highlighter to use instead of the default/global one.
     *
     * @default undefined
     */
    customHighlighter?: Awaited<ReturnType<typeof utilShikiHighlighter>>;
    /**
     * Code to be highlighted.
     *
     * @default undefined
     */
    code: string;
    /**
     * Language of the code to be highlighted (Shiki).
     *
     * @default "ts"
     */
    lang?: BundledLanguage;
    /**
     * Number of code blocks to show as skeleton while loading.
     *
     * @default undefined
     */
    blockCount?: number;
    /**
     * Dynamic code to be transformed/replaced.
     *
     * @default undefined
     */
    dynamic?: string;
  }>(),
  {
    _name: 'DlCodeHighlighter',
    lang: 'ts',
  },
);
const emits = defineEmits<{
  (event: 'state:loaded', value: boolean): void;
}>();

const { dl } = utilCastItem<DeepNonNullable<AppConfig>>(useAppConfig());
const colorMode = useColorMode();

const highlightedCode = shallowRef<string>(props.code);
const codeTransformer = dl.transformers.code;
// Resolve dynamic import of the code processor from external source, use as it is if it's a function.
const codeProcessor = codeTransformer instanceof Promise ? await codeTransformer : codeTransformer;
/**
 * Resolves the code by applying the processor with global `dynamic` property.
 * Avoids repeating the dynamic property on each call.
 *
 * @param code - Code to be processed (optional).
 */
function resolveCodeProcessor(code?: string) {
  return utilSafeHTML(codeProcessor(code ?? highlightedCode.value).replace(/:dl-dynamic:/g, props.dynamic), true);
}

const preRef = useTemplateRef<HTMLPreElement>('preRef');
const highlighter = props.customHighlighter || (await utilShikiHighlighter());
const isHighlighterReady = shallowRef<boolean>(false);
const { themes, langs } = dl.components.DlCode.highlighter;
const fallbackLang = 'text';
const resolvedLang = computed(() =>
  !utilCastItem<string[]>(langs).includes(props.lang || '') ? fallbackLang : props.lang || fallbackLang,
);
const resolvedTheme = computed(() => resolveTheme(colorMode.value));
/**
 * Resolves the theme based on the current color mode.
 *
 * @param preference - Color mode preference.
 * @returns Theme name(s) for the Highlighter.
 */
function resolveTheme(preference?: string): BundledTheme {
  return preference === 'dark' ? themes.dark : themes.light;
}
/**
 * Resolves the configuration for the Highlighter.
 *
 * @param theme - Theme to be used by the Highlighter.
 * @returns Configuration object for the Highlighter.
 */
function resolveConfig(theme: BundledTheme = resolvedTheme.value): Parameters<typeof highlighter.codeToHtml>[1] {
  return {
    theme,
    lang: resolvedLang.value,
    transformers: [
      transformerNotationDiff() as ShikiTransformer,
      transformerNotationHighlight() as ShikiTransformer,
      transformerNotationFocus() as ShikiTransformer,
      utilTransformers.transformCodeRef(),
    ],
  };
}
/**
 * Normalizes the internal route to remove the origin.
 *
 * It's used to avoid full page reloads when handling internal reference links (with JSDoc `@link` annotations).
 *
 * @param route - Route to normalize.
 * @returns The normalized route.
 */
function normalizeInternalRoute(route: string): string {
  if (!route.startsWith('http')) return route;
  if (typeof window === 'undefined') return route;

  try {
    const parsed = new URL(route);
    if (parsed.origin !== window.location.origin) return route;
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return route;
  }
}
/**
 * Handles the click event on a DOM element.
 * Currently, it's used to handle internal reference links (with JSDoc `@link` annotations).
 *
 * @param event - Mouse event.
 */
function handleEventCapture(event: MouseEvent): ReturnType<typeof navigateTo> | void {
  // Only handle plain left clicks without any modifier keys
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
  const origin = event.target;
  if (!(origin instanceof Element)) return;
  // Resolves for dedicated data attribute (provided by the transformer), will fail if not found.
  const referenceLink = origin.closest('a[data-dl-type="internal-link"]');
  if (!(referenceLink instanceof HTMLAnchorElement) || !preRef.value?.contains(referenceLink)) return;
  // Resolve the location of the reference link
  const location = referenceLink.getAttribute('href');
  if (!location?.length || location.startsWith('#')) return;
  // Handover the event to the parent element to avoid full page reloads
  event.preventDefault();
  event.stopPropagation();
  return navigateTo(normalizeInternalRoute(location));
}

// Initialize the Highlighter with default theme to avoid SSR issues / layout shifts.
onServerPrefetch(() => {
  highlightedCode.value = highlighter.codeToHtml(
    resolveCodeProcessor(),
    resolveConfig(resolveTheme(dl.ui.colorMode || 'dark')),
  );
});
onMounted(() => {
  isHighlighterReady.value = true;
  preRef.value?.addEventListener('click', handleEventCapture, true);
  highlightedCode.value = highlighter.codeToHtml(resolveCodeProcessor(), resolveConfig());
  emits('state:loaded', true);
});
onBeforeUnmount(() => {
  preRef.value?.removeEventListener('click', handleEventCapture, true);
});
watch(
  () => colorMode.value,
  (value: string) => {
    highlightedCode.value = highlighter.codeToHtml(
      // Reuse initial state of the code, passed as a prop, as it's stored after computation.
      resolveCodeProcessor(props.code),
      resolveConfig(resolveTheme(value)),
    );
  },
);

// Make the final transforms before rendering
const resolvedCode = computed(() =>
  utilTransformers.transformOverwrappedPreformat(
    utilTransformers.transformJSDocLink(highlightedCode.value, pathMapRegistry),
  ),
);
</script>

<template>
  <pre v-show="isHighlighterReady" ref="preRef" :data-lang="resolvedLang" v-html="resolvedCode"/>
  <template v-if="!isHighlighterReady && blockCount === 0">
    <DlUiSkeletonCode />
  </template>
</template>
