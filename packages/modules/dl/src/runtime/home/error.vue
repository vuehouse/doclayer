<script setup lang="ts">
import { useNuxtApp, useRoute, utilCastItem } from '#imports';
import { computed } from 'vue';

import type { CodeOutlet } from '@vuehouse/dl/types';
import type { H3Error } from 'h3';

/** Sets body for an internal error instance. */
type ErrorBody = H3Error & { status: number };

const props = withDefaults(
  defineProps<{
    /** Error object to display. */
    error: Function | Error | string | undefined;
    /**  Fields to disable from the error object. */
    disabledFields?: string[];
  }>(),
  {
    disabledFields: () => ['cause', 'stack', 'code', 'status', 'statusText', 'unhandled'],
  },
);

const route = useRoute();

const isDev = computed(() => process.env.NODE_ENV !== 'production' || import.meta.dev || useNuxtApp().isDev);
const resolvedStatusMessage = computed(() => {
  if (props.error && typeof props.error === 'object' && 'message' in props.error) return (props.error as Error).message;
  return typeof props.error === 'string' ? props.error : '';
});
const [metaSection, rawMessage] = resolvedStatusMessage.value?.split(']').map((part) => part.trim()) ?? [];
const [rawInitializer, rawSource] = metaSection?.split(': ').map((part) => part.trim()) ?? [];
const source = cleanMessage(rawSource || '');
const message = cleanMessage(rawMessage || '');
const initializer = cleanMessage(rawInitializer || '', { removeBrackets: true });
const code = computed(
  () =>
    [
      {
        lang: 'bash',
        code: JSON.stringify(
          {
            Error: {
              ...{
                statusCode: utilCastItem<ErrorBody>(props.error).status || void 0,
                statusMessage: resolvedStatusMessage.value,
              },
              ...(resolvedStatusMessage.value.includes('doclayer')
                ? { source, statusMessage: message, initializer, path: route?.path ?? undefined }
                : {}),
            },
          },
          null,
          2,
        ),
      },
    ] as CodeOutlet[],
);
/**
 * Cleans the message by removing any text between square brackets
 *
 * @param message - Message to clean
 * @param config - Strip configuration.
 */
function cleanMessage(message: string, config: { removeBrackets?: boolean } = { removeBrackets: false }) {
  if (!message) return undefined;
  let cleanedMessage = message;
  if (config.removeBrackets) cleanedMessage = cleanedMessage.replace(/[\[\]]/g, '');
  return (
    cleanedMessage
      // remove any text between square brackets
      .replace(/\[[^\]]*\]/g, '')
      .trim()
  );
}
</script>

<template>
  <NuxtApp class="@container">
    <DlHero cta-label="Go back to the Home Page" cta-link="/" cta-type="link">
      <template #title>Oops!</template>
      <template #lead>
        <div class="u-space-px/2 md:max-w-[50vw] m-auto">
          <strong>If you're seeing this page, something went wrong. 😢</strong>
          <div class="inline md:block u-space-mt/2 md:text-sm">
            Please <strong>refresh the page</strong>
            <template v-if="isDev"> and <strong>check the logs</strong> below.</template>
            <template v-else> or <strong>return to the Home Page</strong>.</template>
          </div>
          <div v-if="isDev" class="hidden md:block my-12">
            <DlCode :code="code">
              <template #ui>
                {{ { base: 'u-space-mb uc-landing-block-shadow hidden md:block' } }}
              </template>
            </DlCode>
          </div>
        </div>
      </template>
    </DlHero>
  </NuxtApp>
</template>
