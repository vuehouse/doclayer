<script setup lang="ts">
const { dl } = useAppConfig();

const [ga, posthog] = dl.adapters.analytics;
ga?.();
posthog?.();
</script>

<template>
  <NuxtApp class="@container">
    <NuxtPage />
  </NuxtApp>
</template>
