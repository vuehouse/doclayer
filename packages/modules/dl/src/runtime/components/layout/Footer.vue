<script setup lang="ts">
import { useAppConfig, utilCastItem, useURLResolver } from '#imports';
import { computed } from 'vue';

import type { InitialAppConfig, NavLink } from '@vuehouse/dl/types';
import type { ComputedRef } from 'vue';

const {
  dl: {
    footerNav,
    ui: { footerNavReverse },
    meta,
    _meta,
    _flags,
  },
} = utilCastItem<InitialAppConfig>(useAppConfig());

const resolvedTag = meta?.tag || _meta.tag || 'DocLayer';
const resolvedDomain = `https://${_meta.domain.includes('//') ? _meta.domain.split('//').at(1) : _meta.domain}`;
// Gather right-side panel links
const computedLinks = utilCastItem<ComputedRef<NavLink[]>>(computed(() => footerNav?.links || []));

/**
 * Resolves the links reverse.
 *
 * @param links - Links to resolve.
 */
function resolveLinksReverse(links: NavLink[]): NavLink[] {
  return footerNavReverse ? links.reverse() : links;
}
</script>

<template>
  <footer class="u-background-color border-t">
    <NuxtContainer>
      <div class="col-span-12 md:col-span-5 flex items-baseline justify-center md:justify-start! gap-2">
        <template v-if="_flags?.footerClaim">
          <span>Built with <NuxtLink :href="useURLResolver(resolvedDomain)" target="_blank">DocLayer</NuxtLink></span>
          <NuxtLink href="https://en.wikipedia.org/wiki/MIT_License">MIT</NuxtLink>
        </template>
        <template v-else>
          <span>{{ resolvedTag }}</span>
        </template>
      </div>
      <div class="col-span-7 hidden md:flex! items-center justify-end gap-4">
        <NuxtLink
          v-for="(link, index) in resolveLinksReverse(computedLinks)"
          :key="`dl-footer-link-${index}`"
          :to="link.url"
        >
          {{ link.label }}
        </NuxtLink>
      </div>
    </NuxtContainer>
  </footer>
</template>
