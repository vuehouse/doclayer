<script setup lang="ts">
import { utilCastItem } from '#imports';
import { useDlSearch } from '@vuehouse/dl-search/exports';
import { ref } from 'vue';

import type { AssistantSession } from '@vuehouse/dl-ai-kit';
import type { AssistantOutput, AssistantStatus } from '@vuehouse/dl-search/types';

defineProps<{
  /**  Assistant status. */
  assistantStatus: AssistantStatus;
}>();

const chatPrompt = ref<string>('');
const chatSession = ref<AssistantSession>();
const assistantResult = ref<AssistantOutput[number]>();

/**
 * Handles the assistant results.
 *
 * @param prompt - Chat prompt.
 */
async function handleAssistantResults(prompt: string): Promise<AssistantOutput[number] | undefined> {
  const [rawAssistantResult] = utilCastItem<AssistantOutput>(
    await useDlSearch().prompt(prompt || chatPrompt.value, chatSession.value),
  );
  assistantResult.value = rawAssistantResult;
  return rawAssistantResult;
}
/**
 * Handles the chat session update.
 *
 * @param session - Chat session object.
 */
function updateChatSession(session: typeof chatSession.value) {
  chatSession.value = session;
}
/**
 * Handles the chat prompt update.
 *
 * @async
 * @param prompt - Chat prompt.
 */
async function updateChatPrompt(prompt: string) {
  chatPrompt.value = prompt;
}
</script>

<template>
  <DlAiChat
    :assistant-status="assistantStatus"
    :assistant-results="handleAssistantResults"
    @update:session="updateChatSession"
    @update:prompt="updateChatPrompt"
  />
</template>
