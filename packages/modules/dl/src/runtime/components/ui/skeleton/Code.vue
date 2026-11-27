<template>
  <section class="u-space-py/2 flex flex-col items-start justify-center gap-2">
    <NuxtSkeleton class="h-2 w-[50%] rounded-full" />
    <NuxtSkeleton class="u-space-mt/2 h-2 w-[70%] rounded-full" />
    <NuxtSkeleton class="u-space-mt/2 h-2 w-[90%] rounded-full" />
    <NuxtSkeleton class="u-space-mt/2 h-2 w-full rounded-full" />
    <NuxtSkeleton class="u-space-mt/2 h-2 w-[40%] rounded-full" />
  </section>
</template>

<style lang="css" scoped>
@import '@vuehouse/dl/styles/utilities.css';

section > div {
  @apply uc-layout-nav-skeleton-bg;
}
</style>
