<template>
  <LayoutHeader />
  <div class="uc-layout-container-top-glow relative z-1">
    <NuxtContainer>
      <aside
        class="u-space-p lg:px-0 u-background-color lg:bg-transparent lg:col-span-3 fixed lg:relative left-0 h-screen lg:h-auto w-full lg:w-auto z-9 -translate-x-full lg:translate-x-0 transition-transform duration-300"
      >
        <LayoutNavigation />
      </aside>
      <main id="top" class="u-space-py col-span-12 lg:col-span-9">
        <slot></slot>
      </main>
    </NuxtContainer>
  </div>
  <LayoutFooter />
</template>
