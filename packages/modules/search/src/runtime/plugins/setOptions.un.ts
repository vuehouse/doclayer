import { defineNuxtPlugin, useRuntimeConfig } from '#imports';
import { useOptions } from '../composables/useOptions';

import type { ModuleOptions } from '@vuehouse/dl-search/types';

export default defineNuxtPlugin(() => {
  // TODO [next]: use utilities for casting from core package
  const moduleOptions = useRuntimeConfig().public.dlSearch as unknown as ModuleOptions;
  // Seed the shared options ref on both server and client.
  useOptions().value = {
    ...moduleOptions,
  };
});
