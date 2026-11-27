<script setup lang="ts">
// @ts-ignore :: Since this file is generated at runtime and may not be recognized by the TS compiler initially.
import _sharedComponentMap from '#build/doclayer/sc-map.json';
import {
  queryCollection,
  useAsyncData,
  useContentGuard,
  useInDocData,
  useNuxtApp,
  useSlotsParser,
  useState,
  utilBooleanString,
  utilCastItem,
  utilDataBody,
  utilMDtoHAST,
} from '#imports';
import { computed, nextTick, onBeforeMount, ref, shallowRef, toValue, useSlots, type Ref } from 'vue';

import type { MarkdownRoot } from '@nuxt/content';
import type { MinimarkNode, MinimarkNodes } from '@vuehouse/dl-core/exports';
import type {
  CollectionName,
  DataCollectionBody,
  MinimarkTreeNode,
  ModuleOptions,
  Primitive,
  QueryCollection,
  StringifiedBoolean,
} from '@vuehouse/dl/types';

/** Inferred shared component names. */
type SharedComponentName = keyof typeof _sharedComponentMap | undefined;
/** Inferred shared component map. */
type SharedComponentMap = ModuleOptions['sharedComponents']['list'];

const props = withDefaults(
  defineProps<
    Partial<{
      /**
       * Component (internal) label, used for messages and debugging.
       *
       * @private
       */
      readonly _name: 'DlRenderer';
      /**
       * AST-like object to render.
       *
       * Mainly for internal use. `body` property has no effect when using within Markdown,
       * it's dedicated only for component-based usage.
       *
       * @private
       */
      readonly body: MinimarkTreeNode;
      /** Whether to make the component inline. */
      inline: StringifiedBoolean;
      /**
       * Shared item to render. It can be used as an replacement for the default slot.
       *
       * @deprecated Use default slot instead.
       * @example
       * ```md
       * :dl-renderer[my-component-name]
       * ```
       */
      route: SharedComponentName;
      /** Props to be passed to the rendered component. */
      data: Record<string, Primitive>;
      /** Whether to parse (from binded Markdown string to AST) data before rendering. */
      parse: StringifiedBoolean;
    }>
  >(),
  {
    _name: 'DlRenderer',
  },
);

const { data: inDocData } = useInDocData(props.data || {});

const slots = useSlots();
const parsedSlots = ref<{ default: SharedComponentName | undefined }>({ default: undefined });
useSlotsParser(slots, parsedSlots);

const isInlineComponent = shallowRef(utilBooleanString(props.inline));
const isComponentHydrated = computed(() => !useNuxtApp().isHydrating);
const isComponentRenderingFailed = shallowRef<boolean>(false);
const isDataParsingEnabled = computed(() => props.parse && props.data && Object.keys(props.data).length !== 0);
const parsedBidingRegistry = ref<Record<string, { parsed: boolean; value: MinimarkNode[] }>>({});

/**
 * Builds a reference registry with parsed Markdown strings in bound data (`$doc.key`) to AST nodes.
 *
 * @param data - The data object containing key-value pairs to format.
 * @param output - The `Ref` object to store the formatted result.
 * @abstract Can be used only for basic Markdown notations (strong, backslash code, italic).
 */
async function buildParsedBindingRegistry(
  data: Exclude<typeof props.data, undefined>,
  output: NonNullable<typeof parsedBidingRegistry>,
): ReturnType<(typeof Promise)['all']> {
  return await Promise.all(
    Object.entries(data).map(async ([key, value]) => {
      if (typeof value === 'string' && /\*|`|_/g.test(value)) {
        output.value![key] = {
          parsed: true,
          value: utilCastItem<MinimarkNodes>(await utilMDtoHAST(value, { toMinimark: true })).value,
        };
        // Get AST node type, by default is set to <p>.
        // Change to <span> to avoid default <p> styling, which could cause unwanted formatting or layout issues.
        const [nodeType] = output.value![key]['value'];
        // @ts-ignore :: force as it might be an readonly value
        if (nodeType) nodeType[0] = 'span';
      }
    }),
  );
}
/**
 * Modifies the body AST by replacing any `binding` nodes with their corresponding parsed values
 * from the `parsedBidingRegistry` (`Ref`).
 *
 * Since binded data is always of string type this is used to dynamically inject parsed
 * Markdown ASTs (from bound `$doc.key` fields) into the loaded Markdown AST, effectively
 * resolving bindings to their pre-parsed content. If Markdown persists.
 *
 * @param ast - AST object whose `value` array will be traversed and mutated in place.
 *              Each item in `value` may be an array of `MinimarkNode` elements, some of which may represent a `binding`.
 * @returns The modified input AST, with all supported bindings replaced by their resolved AST nodes.
 */
async function modifyBodyAST(ast: MarkdownRoot): Promise<MarkdownRoot> {
  const updatedValue = await Promise.all(
    ast['value'].flatMap(async (nodes) => {
      if (!Array.isArray(nodes)) return nodes;
      return await Promise.all(
        nodes.map((node) => {
          if (Array.isArray(node)) {
            const [type, { value }] = utilCastItem<MinimarkNode & [Record<'value', string>]>(node);
            if (type === 'binding' && typeof value === 'string') {
              const bindingKey = utilCastItem<string>(value.split('$doc.').at(-1));
              const bindingValue = parsedBidingRegistry.value[bindingKey]?.value;
              if (bindingValue) return bindingValue.at(0);
            }
          }
          return node;
        }),
      );
    }),
  );
  // Assign modified AST to the original AST
  ast['value'] = utilCastItem<MarkdownRoot['value']>(updatedValue);
  return ast;
}
/**
 * Marks the component as failed to render.
 *
 * @returns void
 */
function markFailedRendering() {
  isComponentRenderingFailed.value = true;
}

const componentName = shallowRef<SharedComponentName>(parsedSlots.value.default || props.route);
// Remove rref: prefix from the component name (@see mdTransform internal module)
componentName.value = utilCastItem<SharedComponentName>(componentName.value?.replace(/rref:/g, ''));
if ((useNuxtApp()?.ssrContext || import.meta.server) && isDataParsingEnabled.value) {
  // Build parsed binding registry, only in the server context.
  await buildParsedBindingRegistry(props.data!, parsedBidingRegistry);
}
// Get shared component map from/to the state.
const sharedComponentMap = useState<Record<string, string>>(
  'dl-shared-component-map',
  () => useState<SharedComponentMap>('dl-shared-component-map').value || _sharedComponentMap,
);
// Run validators
useContentGuard(
  !props.body && (!componentName.value || !sharedComponentMap.value[componentName.value]),
  {
    message: `Looks like the component '${componentName.value}' does not exist or the name is incorrect`,
    source: props._name,
    fallbackOnCondition: true,
  },
  markFailedRendering,
);
useContentGuard(
  !!componentName.value?.includes(':'),
  {
    message: `Looks like the component '${componentName.value}' is not a valid component name`,
    source: props._name,
    fallbackOnCondition: true,
  },
  markFailedRendering,
);

const componentsData = useState<DataCollectionBody[]>(`dl-shared-components-data`);
if (!isComponentRenderingFailed.value && !componentsData.value && !props.body) {
  const { data: routeData } = utilCastItem<Awaited<{ data: Ref<DataCollectionBody[]> }>>(
    // TODO [next]: consider using .skip() and .limit() for large collections
    await useAsyncData('shared', () => utilCastItem<QueryCollection<CollectionName>>(queryCollection)('shared').all(), {
      dedupe: 'cancel',
      immediate: true,
    }),
  );
  // Assign fetched component data
  componentsData.value = routeData.value;
}
// Using custom search since Nuxt Content `.where` method does not recognize ids properly,
// even with exact values defined. The data is cached, so finding item server-side seems to be even faster.
// Under the hood NC fetches full collection either way.
const resolvedComponentData = (toValue(componentsData) ?? []).findLast((item: DataCollectionBody) => {
  const fileName = item.id.split('/').pop();
  return (
    componentName.value &&
    item.id.includes(componentName.value) &&
    fileName === useState<SharedComponentMap>('dl-shared-component-map').value[componentName.value]
  );
});
// Resolve component AST
// @ts-ignore :: TODO [next]: fix this type error
const componentData = ref(
  isComponentRenderingFailed.value
    ? undefined
    : // Allow to inject internal code to be rendered within the app
      (!props.parse && props.body) ||
        (isDataParsingEnabled.value
          ? await modifyBodyAST(utilDataBody(resolvedComponentData)!)
          : utilDataBody(resolvedComponentData)),
);

onBeforeMount(async () => {
  // Resolve component AST after the hydration (client-side)
  if (!isComponentRenderingFailed.value && isComponentHydrated.value && isDataParsingEnabled.value) {
    nextTick(async () => {
      if (isComponentRenderingFailed.value) return;
      await buildParsedBindingRegistry(props.data!, parsedBidingRegistry);
      componentData.value = await modifyBodyAST(utilDataBody(resolvedComponentData)!);
    });
  }
});
</script>

<template>
  <ContentRenderer
    v-if="!isComponentRenderingFailed && componentData"
    :data="inDocData"
    :value="componentData"
    :tag="isInlineComponent ? 'span' : 'div'"
    :unwrap="isInlineComponent ? 'p' : undefined"
    class="dl-renderer relative"
  />
</template>
