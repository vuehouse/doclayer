import { defineNuxtPlugin, toValue, useAppConfig, useAsyncData, useRuntimeConfig } from '#imports';
import { useOptions, useModuleRuntime } from '../composables/useOptions';
import { AI_BUILD_TS_COOKIE_NAME, AI_STATUS_COOKIE_NAME } from '../static';

import type { GenericFunction, ModuleOptions } from '@vuehouse/dl-search/types';

export default defineNuxtPlugin(async () => {
  if (typeof document === 'undefined') return;

  let moduleOptions = toValue(useOptions());
  if (!moduleOptions) {
    moduleOptions = useRuntimeConfig().public.dlSearch as unknown as ModuleOptions;
    useOptions().value = { ...moduleOptions };
  }
  if (!moduleOptions?.assistant?.enabled) {
    // Set cookie with initial status
    document.cookie = `${AI_STATUS_COOKIE_NAME}=rejected; path=/;`;
    return;
  }

  const isTsCookieAvailable = document.cookie
    .split('; ')
    .find((cookie: string) => cookie.includes(`${AI_BUILD_TS_COOKIE_NAME}=`));
  const tsCookie = isTsCookieAvailable && parseInt(isTsCookieAvailable.split('=').at(1)!, 10);
  if (isTsCookieAvailable && moduleOptions._buildTimestamp !== tsCookie) {
    // Clear the timestamp cookie
    document.cookie = `${AI_BUILD_TS_COOKIE_NAME}=; path=/;`;
  }
  if (!isTsCookieAvailable || moduleOptions._buildTimestamp !== tsCookie) {
    document.cookie = `${AI_BUILD_TS_COOKIE_NAME}=${moduleOptions._buildTimestamp}; path=/;`;
  }

  // Bridge Nuxt-only APIs into module-level refs (consumed by published runtime without `#imports`).
  useModuleRuntime().value = {
    useAsyncData,
    // TODO [next]: correct types
    assistant: (useAppConfig() as { dl?: { adapters?: { assistant?: GenericFunction } } }).dl?.adapters?.assistant,
  };
});
