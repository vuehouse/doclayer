<template>
  <section>
    <div class="flex flex-row gap-2 my-3 u-background-disabled">
      <NuxtSkeleton class="h-2 w-[20%] align-middle" />
      <NuxtSkeleton class="h-2 w-[30%] align-middle" />
      <NuxtSkeleton class="h-2 w-[10%] align-middle" />
      <NuxtSkeleton class="h-2 w-[20%] align-middle" />
    </div>
    <div class="flex flex-row gap-2 my-4 u-background-disabled">
      <NuxtSkeleton class="h-2 w-[30%] align-middle" />
      <NuxtSkeleton class="h-2 w-[10%] align-middle" />
      <NuxtSkeleton class="h-2 w-[20%] align-middle" />
      <NuxtSkeleton class="h-2 w-[10%] align-middle" />
    </div>
  </section>
</template>

<style lang="css" scoped>
@import '@vuehouse/dl/styles/utilities.css';

section > div {
  @apply uc-layout-nav-skeleton-bg;
}
</style>
