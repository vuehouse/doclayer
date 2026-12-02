<script setup lang="ts">
import { utilSlugGen } from '#imports';
import { chatLabels } from '../../static/labels';
import { handleAssistantSourcePath } from '../../utils/assistant';
import { handleChatAutoScroll } from '../../utils/dom';

import type { ChatMessageEntity } from '@vuehouse/dl-ai-kit/types';
import type { MinimarkTreeNode } from '@vuehouse/dl-core/exports';

const props = withDefaults(
  defineProps<{
    message: ChatMessageEntity;
    baseTimeout?: number;
  }>(),
  {
    baseTimeout: 500,
  },
);
const emits = defineEmits<{
  (event: 'navigate'): void;
}>();

const labels = chatLabels.message;

/**
 * Handles the assistant message transition.
 *
 * @param messageRef - Message root element from the template ref callback.
 * @param messageId - Stable chat message id.
 */
function handleAssistantMessageTransition(messageRef: unknown, messageId: ChatMessageEntity['id']) {
  if (
    !(messageRef instanceof HTMLElement) ||
    !(messageRef.classList.contains('_fn-to') && messageRef.dataset.dlMessageId === messageId)
  ) {
    return;
  }

  messageRef.classList.remove('_fn-to');
  messageRef.classList.add('_fn-ti');
  // Initialize scroll synchronization
  const chatMessagesRef = document.querySelector('.uc-chat-messages');
  if (!(chatMessagesRef instanceof HTMLElement)) return;

  const syncScroll = () => {
    handleChatAutoScroll(
      {
        timeout: 0,
        direction: 'bottom',
        behavior: 'instant',
        distance: Math.min(
          Math.max(chatMessagesRef.scrollHeight - chatMessagesRef.clientHeight, 0),
          Math.max(
            messageRef.getBoundingClientRect().top -
              chatMessagesRef.getBoundingClientRect().top +
              chatMessagesRef.scrollTop,
            0,
          ),
        ),
      },
      props.baseTimeout,
    );
  };
  const observer = new ResizeObserver(syncScroll);
  observer.observe(messageRef);
  messageRef.addEventListener('animationend', () => observer.disconnect(), { once: true });
  syncScroll();
}
</script>

<template>
  <div
    v-for="(part, index) in message.parts"
    :key="`dl-chat-message-${message.id}-${index}`"
    :ref="(messageRef) => handleAssistantMessageTransition(messageRef, message.id)"
    class="text-sm!"
    :class="{
      'whitespace-break-spaces': message.role === 'user',
      '_fn-to': message.role === 'assistant' && message.streaming === true,
    }"
    :data-dl-message-id="message.id"
  >
    <template v-if="message.role === 'assistant' && part.type === 'hast'">
      <DlRenderer :body="part.hast as MinimarkTreeNode"></DlRenderer>
      <div
        v-if="handleAssistantSourcePath(message).paths && message.meta?.confidence !== 'low'"
        class="u-space-mt u-space-p u-border-radius u-border-color border border-dashed flex flex-col items-start justify-start gap-3 text-xs overflow-hidden"
      >
        <strong class="text-xs">{{ labels.sourcePathsTitle }}</strong>
        <div
          v-for="{ path, label } in handleAssistantSourcePath(message).paths"
          :key="`dl-assistant-source-path-${utilSlugGen(path, 'path')}`"
          class="flex items-center justify-start gap-2 max-w-full"
        >
          <Icon name="lucide:circle-arrow-right" class="opacity-80 w-4 h-4 shrink-0" />
          <NuxtLink
            :to="path"
            class="u-link-style u-heading-overflow max-w-[70%] sm:max-w-[90%] w-auto"
            @click="emits('navigate')"
          >
            {{ label }}
          </NuxtLink>
        </div>
      </div>
    </template>
    <template v-if="message.role === 'user' && part.type === 'text'">
      <span class="leading-6">{{ part.text }}</span>
    </template>
  </div>
</template>
