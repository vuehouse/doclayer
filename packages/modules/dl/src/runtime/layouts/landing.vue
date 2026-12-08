<script setup lang="ts">
import { utilCastItem, useAppConfig } from '#imports';

import type { InitialAppConfig } from '@vuehouse/dl/types';

// TODO [next]: layout needs recalculation if the header is disabled, footer is to high
const { dl } = utilCastItem<InitialAppConfig>(useAppConfig());
</script>

<template>
  <LayoutHeader v-if="dl.ui.header" />
  <div class="uc-layout-container-bottom-glow relative z-1">
    <NuxtContainer as="main" class="z-1">
      <div class="col-span-12" data-nosnippet>
        <slot></slot>
      </div>
    </NuxtContainer>
  </div>
  <LayoutFooter />
</template>
