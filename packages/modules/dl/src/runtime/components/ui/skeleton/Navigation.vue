<template>
  <section class="u-space-pb">
    <div class="mt-[0.2rem] not-last:flex items-center justify-start gap-2">
      <NuxtSkeleton class="h-4 w-[1.1rem] rounded-full" />
      <NuxtSkeleton class="h-2 w-[70%] rounded-full" />
    </div>
    <div class="pl-6 flex flex-col items-start justify-center gap-2">
      <NuxtSkeleton class="u-space-mt h-2] rounded-full" />
      <NuxtSkeleton class="u-space-mt/2 h-2] rounded-full" />
      <NuxtSkeleton class="u-space-mt/2 h-2 w-[90%] rounded-full" />
      <NuxtSkeleton class="u-space-mt/2 h-2 w-full rounded-full" />
      <NuxtSkeleton class="u-space-mt/2 h-2 w-[40%] rounded-full" />
    </div>
    <div class="u-space-mt flex items-center justify-start gap-2">
      <NuxtSkeleton class="h-4 w-[1.1rem] rounded-full" />
      <NuxtSkeleton class="h-2 w-[80%] rounded-full" />
    </div>
    <div class="u-space-mt flex items-center justify-start gap-2">
      <NuxtSkeleton class="h-4 w-[1.1rem] rounded-full" />
      <NuxtSkeleton class="h-2 w-[90%] rounded-full" />
    </div>
    <div class="u-space-mt flex items-center justify-start gap-2">
      <NuxtSkeleton class="h-4 w-[1.1rem] rounded-full" />
      <NuxtSkeleton class="h-2 w-[60%] rounded-full" />
    </div>
    <div class="u-space-mt flex items-center justify-start gap-2 u-space-mt">
      <NuxtSkeleton class="h-4 w-[1.1rem] rounded-full" />
      <NuxtSkeleton class="h-2 w-[40%] rounded-full" />
    </div>
  </section>
</template>

<style lang="css" scoped>
@import '@vuehouse/dl/styles/utilities.css';

section > div > div {
  @apply uc-layout-nav-skeleton-bg;
}
</style>
