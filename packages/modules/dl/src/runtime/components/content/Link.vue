<script lang="ts">
// TODO [next]: add property to add #top anchor to the link
const ui = defineDoclayerComponentUi({
  base: ['cursor-pointer'],
  externalLinkIcon: ['u-text-color-doomed', 'w-[0.8rem]', 'ml-[0.2rem]', 'align-text-top'],
});
</script>

<script setup lang="ts">
import {
  defineDoclayerComponentUi,
  useComponentUi,
  useContentGuard,
  usePathMarker,
  useSlotsParser,
  useState,
  utilBooleanString,
  utilCastItem,
  utilEmailParser,
  utilMDtoHTML,
  utilSafeHTML,
  utilSlugGen,
} from '#imports';
import { computed, ref, useSlots } from 'vue';

import type { Nullable, PathMapKey, PathMapUrl, SlotDefault, StringifiedBoolean, UiProps } from '@vuehouse/dl/types';

/**
 * Path marker key from the generated registry, or the local-link sentinel.
 */
// @ts-ignore :: Since this file is generated at runtime and may not be recognized by the TS compiler initially.
type PathMarkerName = keyof typeof import('#build/doclayer/path-map.json') | '$local';

const props = withDefaults(
  defineProps<
    Partial<{
      /**
       * Component (internal) label, used for messages and debugging.
       *
       * @private
       */
      readonly _name: 'DlLink';
      /** Whether to enable lazy loading of the component. */
      lazy: StringifiedBoolean;
      /** Label for the link. */
      label: string;
      /**
       * Path marker to resolve the link.
       * If not provided, it will be resolved from the slot.
       */
      marker: PathMarkerName;
      /** Path used along with the URL. */
      path: string;
      /** Hash to be appended to the link. */
      hash: string | '$current' | '$unset';
      /**
       * Target attribute for the link.
       *
       * @default "_self"
       */
      target: 'blank' | 'self' | undefined;
      /**
       * Additional character(s) to display together with the link label.
       * Works as a suffix.
       */
      suffix: string;
      /** Wether to use locally defined string. */
      local: boolean | string;
      /**
       * Local URL used outside of the global pathMap.
       * Valid only if `local` set to `true`.
       */
      url: PathMapUrl;
      /** Wether to treat the link as external. */
      external: StringifiedBoolean;
    }> &
      UiProps<typeof ui>
  >(),
  {
    _name: 'DlLink',
    target: 'self',
    lazy: false,
    ui,
  },
);

const { resolvePropsUi } = useComponentUi();
const { parseMarker, resolvePathData, resolveURL } = usePathMarker();

const slots = useSlots();
const parsedSlots = ref<SlotDefault<PathMapKey>>({ default: '$' });
useSlotsParser<'default'>(slots, utilCastItem<Exclude<typeof parsedSlots, undefined>>(parsedSlots));

const parsedMarker = parseMarker(parsedSlots.value?.default || props.marker, props.hash);
const pathHash = ref<Nullable<typeof props.hash>>(parsedMarker.hash);
const pathMarker = ref<PathMapKey>(parsedMarker.marker as PathMapKey);
const linkData = useState(`dl-${pathMarker.value}-${props.label ? utilSlugGen(props.label) : 'dl-ul'}`, () =>
  resolvePathData(pathMarker.value, {
    label: props.label,
    path: props.path,
    hash: props.hash,
    local: props.local,
    source: props._name,
  }),
);

const isLinkExternal = computed(() => linkData.value?.url.startsWith('https://'));
const isEmail = computed(() => linkData.value?.url.startsWith('mailto:'));
useContentGuard(!!(isEmail.value && !utilEmailParser(linkData.value?.url!).valid), {
  message: 'Looks like the email address is invalid',
  source: props._name,
});

const resolvedTarget = computed(() =>
  isEmail.value || props.target === 'blank' || isLinkExternal.value
    ? '_blank'
    : props.target === 'self'
      ? '_self'
      : undefined,
);
const resolvedRel = computed(() => (props.target === 'blank' || isEmail.value ? 'noopener noreferrer' : undefined));
const resolvedURL = computed(() =>
  resolveURL(linkData.value?.url, { path: props.path, hash: pathHash.value, local: props.local }),
);
</script>

<template>
  <DlWrapper v-slot="{ ui: $ui }" :ui="resolvePropsUi(props)" :lazy="utilBooleanString(lazy)">
    <template v-if="isEmail">
      <a
        :href="resolvedURL"
        :class="['dl-link', $ui.base]"
        :target="resolvedTarget"
        :rel="resolvedRel"
        aria-label="DlLink"
      >
        <span>{{ linkData?.label! }}</span>
      </a>
    </template>
    <template v-else>
      <template v-if="suffix">
        <span :class="{ 'whitespace-nowrap': suffix }">
          <NuxtLink
            :class="['dl-link', $ui.base /* { '_fn-le': isLinkExternal } */]"
            :to="resolvedURL"
            :external="utilBooleanString(external)"
            :target="resolvedTarget"
            :rel="resolvedRel"
            aria-label="DlLink"
          >
            <span v-html="utilSafeHTML(utilMDtoHTML(linkData?.label!))" />
          </NuxtLink>
          <span>{{ suffix }}</span>
        </span>
      </template>
      <template v-else>
        <NuxtLink
          :class="['dl-link', $ui.base /* { '_fn-le': isLinkExternal } */]"
          :to="resolvedURL"
          :external="utilBooleanString(external)"
          :target="resolvedTarget"
          :rel="resolvedRel"
          aria-label="DlLink"
        >
          <span v-html="utilSafeHTML(utilMDtoHTML(linkData?.label!))" />
        </NuxtLink>
      </template>
    </template>
  </DlWrapper>
</template>
