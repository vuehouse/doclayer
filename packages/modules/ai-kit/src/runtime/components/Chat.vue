<script setup lang="ts">
// TODO: add guards for JSON parsing (JSON.parse)
import { utilCastItem, utilLogger, utilLogMessage, utilUID } from '#imports';
import { shortcutsMeta } from '@vuehouse/dl-core/utils';
import { computed, onBeforeMount, onBeforeUnmount, provide, ref, shallowRef, watch } from 'vue';
import useChatHistory, { chatHistoryKey } from '../composables/chat/useChatHistory';
import useChatPanel from '../composables/chat/useChatPanel';
import useChatThread from '../composables/chat/useChatThread';
import { chatLabels } from '../static/labels';
import {
  clean,
  findSimilarChat,
  focusChatPromptInput,
  handleAssistantAnswer,
  handleChatAutoScroll,
  hideChatViewport,
} from '../utils';
import ChatCalloutPanel from './chat/Callout.vue';
import ChatHistory from './chat/History.vue';
import ChatMessage from './chat/Message.vue';
import ChatPrompt from './chat/Prompt.vue';

import type {
  ChatCallout,
  ChatHistoryRow,
  ChatMessageEntity,
  ChatMessageText,
  ChatResetConfig,
} from '@vuehouse/dl-ai-kit/types';
import type { ChatMessagesProps } from '@nuxt/ui/components/ChatMessages.vue';
import type { SlideoverProps } from '@nuxt/ui/components/Slideover.vue';
import type { AssistantOutput, AssistantStatus } from '@vuehouse/dl/types';
import type { AssistantSession } from '../composables/assistant/useAssistantSession';

const props = withDefaults(
  defineProps<
    Partial<{
      /**
       * Component (internal) label, used for messages and debugging.
       *
       * @private
       */
      readonly _name: 'Chat';
      /**
       * Base timeout delaying certain component actions.
       *
       * @default 500
       */
      baseTimeout: number;
      /**
       * Assistant status.
       */
      assistantStatus: AssistantStatus;
    }> & {
      /**
       * Assistant result callback.
       */
      assistantResults: (prompt: string) => Promise<AssistantOutput[number] | undefined>;
    }
  >(),
  {
    _name: 'Chat',
    baseTimeout: 500,
    assistantStatus: 'rejected',
  },
);
const emits = defineEmits<{
  (event: 'update:session', session: AssistantSession | undefined): void;
  (event: 'update:prompt', prompt: string): void;
}>();

const history = await useChatHistory({ name: props._name });
provide(chatHistoryKey, history);
const {
  currentChat,
  currentChatId,
  chatHistory,
  chatHistoryLimit,
  isChatHistoryOpen,
  isChatHistoryLimitIgnored,
  isChatHistoryEmpty,
  isChatHistoryFull,
  loadChatHistory,
  loadChatEntity,
  handleChatHistoryUpdate,
  deleteChatFromHistory,
} = history;
const {
  chatMessages,
  chatMessagesCount,
  chatSession,
  chatStatus,
  chatLoadingLabel,
  chatTopicShift,
  chatContextUsage,
  isChatEmpty,
  isChatLoading,
  isChatContextFull,
  handleChatCurrentStatus,
  handleChatSessionUpdate,
  handleConfidenceTracking,
  resetConfidenceStreak,
  skipConfidence,
  handleUserPromptDrop,
} = useChatThread({
  emitSession: (session) => emits('update:session', session),
});

const chatUi = {
  body: 'p-0!',
  header: 'u-background-blur p-0! flex-col! w-full',
  content: 'min-w-full md:min-w-(--container-lg)! overflow-visible! shadow-xl light:shadow-gray-300 dark:shadow-black',
  title: 'm-0! u-h4!',
  description: 'm-0! text-sm u-text-color-doomed!',
} satisfies SlideoverProps['ui'];
const messagesUi = {
  root: 'p-0! relative!',
  viewport: 'uc-chat-viewport sticky! bottom-[10%]!',
} satisfies ChatMessagesProps['ui'];
// Template refs
const chatModal = true;
const chatPromptBarRef = ref<{ contextUsageEl: HTMLDivElement | null } | null>(null);
// Chat state
const labels = chatLabels.shell;
const chatPromptInput = shallowRef<string>('');
const chatStoredPrompt = shallowRef<string>('');
const chatInputFocus = shallowRef<boolean>(true);
const similarChat = ref<ChatHistoryRow>();
// Assistant State
const assistantPendingMessages = chatLabels.loading.waiting;
const assistantPendingMessage = shallowRef<string>(assistantPendingMessages[0]);
// Flags
const isAssistantReady = computed<boolean>(() => props.assistantStatus === 'finished');
const isAssistantLoading = computed<boolean>(() => props.assistantStatus === 'initialized');
const isChatSimilarityIgnored = shallowRef<boolean>(false);
const isChatDisabled = computed<boolean>(
  () => chatStatus.value === 'submitted' || chatPromptInput.value.length < 3 || isChatContextFull.value,
);

const chatCallout = ref<(typeof chatCalloutSet)[keyof typeof chatCalloutSet] | undefined>();
const chatCalloutSet = {
  apiError: {
    type: 'error',
    title: 'Something went wrong...',
    get message(): string {
      return `Question cannot be processed at the moment. ${chatMessagesCount.value === 0 ? 'This chat will be not updated within the history.' : ''}`;
    },
    get actions(): ChatCallout['actions'] {
      return [
        createCalloutAction('Send it again', () => handleUserPrompt()),
        !isChatHistoryEmpty.value
          ? createCalloutAction('Load chat from the history', () => (isChatHistoryOpen.value = true))
          : undefined,
      ];
    },
  },
  similarPrompt: {
    type: 'info',
    title: 'Similar prompt found',
    message: 'Looks like you are asking about the same thing as in one of your previous chats. Do you want to load it?',
    actions: [
      createCalloutAction('Continue', () => {
        isChatSimilarityIgnored.value = true;
        handleUserPrompt(chatPromptInput.value);
      }),
      createCalloutAction('Edit prompt', () => handleLastPromptEdit()),
    ],
  },
  topicShift: {
    type: 'warning',
    title: `${chatLabels.callout.topicShiftTitle}?`,
    message:
      'Looks like you are asking about something that is not related to the current chat. Do you want to start a new one?',
    actions: [
      createCalloutAction('Start a new chat', () => (chatTopicShift.value = 'shift')),
      createCalloutAction('Continue', () => (chatTopicShift.value = 'continue')),
    ],
  },
  lowConfidenceGuidance: {
    type: 'info',
    title: chatLabels.callout.lowConfidenceTitle,
    message:
      'The assistant could not find a confident answer twice in this chat. Try rewriting your question with clearer product terms.',
    actions: [
      createCalloutAction('Edit prompt', () => handleLastPromptEdit()),
      createCalloutAction('Start a new chat', () => handleNewChatStart()),
    ],
  },
  historyLoadingError: {
    type: 'error',
    title: 'Something went wrong...',
    message: 'Chat not found. Please try load it again, load different chat or start a new chat.',
    actions: [createCalloutAction('Start a new chat', () => handleNewChatStart())],
  },
  historyMatch: {
    type: 'info',
    title: 'Similar chat found',
    message: 'Looks like you are asking about the same thing as one of the previous chats. Do you want to load it?',
    get actions(): ChatCallout['actions'] {
      return [
        !isChatHistoryEmpty.value
          ? createCalloutAction('Load chat from the history', () => handleChatLoadingFromHistory(similarChat.value?.id))
          : undefined,
        createCalloutAction('Continue', () => {
          isChatSimilarityIgnored.value = true;
          handleUserPrompt(chatPromptInput.value);
        }),
      ];
    },
  },
  historyLimit: {
    type: 'warning',
    title: 'Chat history limit reached',
    get message(): string {
      return `You can only save up to ${chatHistoryLimit.value} chats. Please delete some chats to save more. You can continue, but the new chat will not be saved to the history.`;
    },
    actions: [
      createCalloutAction('Continue', () => {
        isChatHistoryLimitIgnored.value = true;
        handleUserPrompt(chatPromptInput.value);
      }),
      createCalloutAction('Load chat from the history', () => (isChatHistoryOpen.value = true)),
      createCalloutAction('Remove oldest chat', () => handleChatDeleteFromHistory(chatHistory.value?.at(-1)?.id ?? '')),
    ],
  },
} satisfies Record<ChatCallout['scope'], Omit<ChatCallout, 'scope'>>;
/**
 * Creates a chat callout action.
 *
 * Internally runs the callout reset function to clear the callout.
 *
 * @param label - Action label.
 * @param action - Action function.
 */
function createCalloutAction(label: string, action: () => void): ChatCallout['actions'][number] {
  return {
    label,
    action: () => {
      handleChatCallout('reset');
      return action();
    },
  };
}
/**
 * Throws the chat callout.
 *
 * @param type - Callout scope or 'reset' to reset the callout.
 */
function handleChatCallout(type: ChatCallout['scope'] | 'reset'): void {
  chatCallout.value = type === 'reset' ? undefined : chatCalloutSet[type];
  chatCallout.value && handleChatAutoScroll({ direction: 'bottom', behavior: 'smooth' }, props.baseTimeout);
}
/**
 * Starts a new chat.
 *
 * @async
 */
async function handleNewChatStart(): Promise<void> {
  handleChatReset();
  focusChatPromptInput();
  await loadChatHistory();
}
/**
 * Resets the chat session used for follow-up retrieval.
 *
 * @param config - Chat reset configuration.
 * @param session - Prior session to replace the chat session with. Used to avoid session update duplication.
 * @default {
 *   status: 'ready',
 *   resetStoredPrompt: true,
 *   resetCurrentChat: true,
 *   closeChatHistory: true,
 * }
 */
function handleChatReset(config?: ChatResetConfig, session?: AssistantSession): void {
  const $config = {
    status: 'ready',
    resetStoredPrompt: true,
    resetCurrentChat: true,
    closeChatHistory: true,
    ...config,
  } satisfies ChatResetConfig;
  chatMessages.value = [];
  chatPromptInput.value = '';
  chatCallout.value = undefined;
  resetConfidenceStreak();
  handleChatSessionUpdate(undefined, session);
  handleChatCurrentStatus({ status: $config.status });
  $config.closeChatHistory && (isChatHistoryOpen.value = false);
  $config.resetStoredPrompt && (chatStoredPrompt.value = '');
  $config.resetCurrentChat && ((currentChat.value = undefined), (currentChatId.value = undefined));
}
/**
 * Handles the chat topic shift.
 *
 * @async
 * @param operation - Operation type to perform.
 *                    'shift' - Shift the chat messages to the new topic.
 *                    'continue' - Continue the conversation from the last message.
 * @param assistantMessage - Assistant message to shift (add to an existing chat) or continue from.
 *
 * TODO:
 * - Divide responsibilities.
 */
async function handleChatTopicShift(operation: 'shift' | 'continue', assistantMessage: ChatMessageEntity) {
  const lastUserMessage = chatMessages.value.findLast((message) => message.role === 'user');
  handleChatSessionUpdate(chatStoredPrompt.value, {
    digest: operation === 'shift' ? '' : assistantMessage.meta?.digest || chatSession.value?.digest || '',
    priorContext: assistantMessage.meta?.contextDump ?? '',
    priorPrompts: [
      ...(chatSession.value?.priorPrompts ?? []),
      utilCastItem<ChatMessageText>(lastUserMessage?.parts.at(0))?.text ?? '',
    ],
    priorPaths: assistantMessage.meta?.paths ?? [],
    priorConfidence: assistantMessage.meta?.confidence || 'low',
  });
  // Select the operation
  switch (operation) {
    case 'shift':
      handleChatCurrentStatus({ status: 'loading', label: chatLabels.loading.startingNew });
      // Delay chat loading doe the better UI experience
      setTimeout(async () => {
        if (!lastUserMessage) throw new Error('Unable to find last user message');
        const messagesToMove = [lastUserMessage, assistantMessage];
        handleChatReset({ resetCurrentChat: true, resetStoredPrompt: false });
        chatMessages.value.push(...messagesToMove);
        // Update history after moving the new topic's messages
        await handleChatHistoryUpdate(
          utilCastItem<ChatMessageText>(lastUserMessage?.parts.at(0))?.text ?? '',
          chatMessages.value,
          chatSession.value,
        );
        // Empty the messages array to avoid memory leaks and further stacking.
        messagesToMove.length = 0;
      }, props.baseTimeout * 5);
      break;
    case 'continue':
      chatMessages.value.push(assistantMessage);
      await handleChatHistoryUpdate(chatStoredPrompt.value, chatMessages.value, chatSession.value);
      break;
  }
}
/**
 * Detects if the user prompt is similar to any stored chat.
 *
 * @async
 * @param prompt - User prompt.
 * @returns Matching history chat or undefined.
 */
async function checkChatSimilarity(prompt: string): Promise<ChatHistoryRow | undefined> {
  const matchedChat = findSimilarChat(prompt, chatHistory.value, currentChatId.value);
  similarChat.value = matchedChat;
  return matchedChat;
}
/**
 * Loads a chat from the history.
 *
 * TODO:
 * - Add history search.
 * - Add sync with external/remote storage.
 *
 * @async
 * @param chatId - Chat ID.
 */
async function handleChatLoadingFromHistory(chatId: string | undefined) {
  if (!chatId || isChatLoading.value || currentChatId.value === chatId) return;
  handleChatCurrentStatus({ status: 'loading' });
  currentChatId.value = chatId;
  setTimeout(async () => {
    // Try to load chat messages after a short delay to avoid flickering, and artifact the loading state.
    try {
      currentChat.value = await loadChatEntity(currentChatId.value);
      if (!currentChat.value) {
        handleChatCallout('historyLoadingError');
        handleChatCurrentStatus();
        throw new Error('Chat not found');
      }
      // Reset chat before loading the new one
      const parsedSession = JSON.parse(currentChat.value?.session || '{}');
      const resolvedSession = Object.keys(parsedSession).length !== 0 ? parsedSession : undefined;
      handleChatReset({ resetCurrentChat: false }, resolvedSession);
      // Prepare new chat to be displayed
      chatMessages.value = JSON.parse(currentChat.value?.messages || '[]');
      handleChatAutoScroll(undefined, props.baseTimeout);
      hideChatViewport();
      handleChatCurrentStatus();
      focusChatPromptInput();
    } catch (error: any) {
      chatMessages.value = [];
      return utilLogger.warn(
        utilLogMessage([
          `Unable to load chat from the history | ${error.message || 'Unknown error'}`,
          props._name,
          'doclayer',
        ]),
      );
    }
  }, props.baseTimeout * 5);
}
/**
 * Deletes a chat from the history.
 *
 * @async
 * @param chatId - Chat ID.
 */
async function handleChatDeleteFromHistory(chatId: string): Promise<void> {
  try {
    await deleteChatFromHistory(chatId);
    handleChatCallout('reset');
    focusChatPromptInput();
    if (chatId === currentChatId.value) handleChatReset({ resetCurrentChat: true, closeChatHistory: false });
  } catch (error: any) {
    return utilLogger.warn(
      utilLogMessage([
        `Unable to delete chat from the history | ${error.message || 'Unknown error'}`,
        props._name,
        'doclayer',
      ]),
    );
  }
}

/**
 * Handles the user prompt submission.
 *
 * @async
 * @param prompt - User prompt or template-emitted event.
 *                 Set as optional to allow for re-sending the same prompt.
 */
async function handleUserPrompt(prompt?: typeof chatPromptInput.value | Event) {
  const isResend = typeof prompt !== 'string';

  emits('update:prompt', chatPromptInput.value);
  handleChatCallout('reset');
  isChatHistoryOpen.value = false;

  const resolvedPrompt = (isResend ? chatPromptInput.value : prompt) || chatStoredPrompt.value;
  if (!isResend) {
    if (isChatContextFull.value) {
      // Shake the chat context usage badge for a short duration to indicate that the input is invalid.
      chatPromptBarRef.value?.contextUsageEl?.classList.add('_fn-s');
      setTimeout(() => chatPromptBarRef.value?.contextUsageEl?.classList.remove('_fn-s'), props.baseTimeout / 2);
      return;
    }
    if ((await checkChatSimilarity(resolvedPrompt)) && !isChatSimilarityIgnored.value) {
      handleChatCallout('historyMatch');
      return;
    }
    if (!currentChat.value && isChatHistoryFull.value && !isChatHistoryLimitIgnored.value) {
      handleChatCallout('historyLimit');
      return;
    }
    if (
      (isChatDisabled.value ||
        clean(chatStoredPrompt.value) === clean(chatPromptInput.value) ||
        chatSession.value?.priorPrompts?.some(
          (priorPrompt: string) => clean(priorPrompt) === clean(chatPromptInput.value),
        )) &&
      !isChatSimilarityIgnored.value
    ) {
      handleChatCallout('similarPrompt');
      return;
    }
    if (clean(chatStoredPrompt.value) !== clean(chatPromptInput.value)) {
      chatMessages.value.push({
        id: utilUID(),
        role: 'user',
        parts: [{ type: 'text', text: resolvedPrompt }],
      });
    }
  }
  chatStoredPrompt.value = resolvedPrompt;
  // Skip message storage since the prompt matches the stored one (same prompt)
  handleChatCurrentStatus({ status: 'submitted' });
  await handleAssistantResults();
}
/**
 * Puts the last submitted prompt back into the input and focuses it for editing.
 */
function handleLastPromptEdit(): void {
  chatPromptInput.value = chatStoredPrompt.value;
  emits('update:prompt', chatStoredPrompt.value);
  focusChatPromptInput();
}

/**
 * Handles the assistant results.
 *
 * @async
 */
async function handleAssistantResults() {
  if (isChatEmpty.value) return;
  try {
    chatPromptInput.value = '';
    const rawAssistantResult = await props.assistantResults(chatStoredPrompt.value);
    const confidence = rawAssistantResult?.meta?.confidence;
    const showPromptGuidance = handleConfidenceTracking(confidence, 'low');
    // Do not stack another low-confidence assistant reply (or history row) on top of one.
    const skipRepeatedLowConfidence = skipConfidence(confidence);
    if (!rawAssistantResult?.answer) {
      // Prefer prompt guidance over a generic API error when low confidence repeats.
      if (showPromptGuidance || skipRepeatedLowConfidence) {
        skipLowConfidence();
        return;
      }
      throw new Error();
    }
    let assistantMessage: ChatMessageEntity | undefined = {
      id: utilUID(),
      role: 'assistant',
      streaming: true,
      parts: [{ type: 'hast', hast: await handleAssistantAnswer(rawAssistantResult.answer) }],
      meta: rawAssistantResult.meta,
    };
    if (rawAssistantResult.meta?.topicShift) {
      handleChatCallout('topicShift');
      watch(
        chatTopicShift,
        async (value) => {
          if (value && typeof value === 'string' && assistantMessage) {
            await handleChatTopicShift(value, assistantMessage);
            // Clean state before the next callout
            assistantMessage = undefined;
            chatTopicShift.value = undefined;
            if (value === 'shift') resetConfidenceStreak();
          }
        },
        { once: true },
      );
      return;
    }
    if (skipRepeatedLowConfidence) {
      skipLowConfidence();
      return;
    }
    if (showPromptGuidance) handleChatCallout('lowConfidenceGuidance');
    // Drop the pending indicator before the reply is inserted.
    handleChatCurrentStatus();
    await handleChatTopicShift('continue', assistantMessage! as ChatMessageEntity);
  } catch (error: any) {
    handleChatCallout('apiError');
    // Restore prompt so the sequential call gets the last User's prompt
    // chatPromptInput.value = chatStoredPrompt.value;
    emits('update:prompt', chatStoredPrompt.value);
    // TODO: handle error with UI, add potential error handling with Toast
    return utilLogger.warn(
      utilLogMessage([
        `Unable to get assistant results | ${error.message || 'Unknown error'}`,
        props._name,
        'doclayer',
      ]),
    );
  } finally {
    handleChatCurrentStatus();
  }
}
/**
 * Cycles the pending copy while the assistant request is in flight.
 *
 * @param active - Whether the assistant is waiting for an answer.
 */
function handleAssistantPending(active: boolean): void {
  let assistantPendingInterval: ReturnType<typeof setInterval> | undefined;
  if (assistantPendingInterval) {
    clearInterval(assistantPendingInterval);
    assistantPendingInterval = undefined;
  }
  if (!active) return;
  let index = 0;
  assistantPendingMessage.value = assistantPendingMessages[index] ?? assistantPendingMessages[0];
  assistantPendingInterval = setInterval(() => {
    index = (index + 1) % assistantPendingMessages.length;
    assistantPendingMessage.value = assistantPendingMessages[index] ?? assistantPendingMessages[0];
  }, props.baseTimeout * 10);
}
watch(chatStatus, (status) => handleAssistantPending(status === 'submitted'));
onBeforeUnmount(() => handleAssistantPending(false));
onBeforeMount(async () => await loadChatHistory());

const { isChatOpen, handleChatOpen } = useChatPanel({
  controlled: isAssistantReady,
  onClose: async () => {
    handleChatReset();
    await loadChatHistory();
  },
});

/**
 * Skips stacking another low-confidence reply.
 */
function skipLowConfidence(): void {
  handleUserPromptDrop(chatStoredPrompt.value);
  handleChatCallout('lowConfidenceGuidance');
  handleLastPromptEdit();
}
</script>

<template>
  <NuxtSlideover
    v-model:open="isChatOpen"
    :modal="chatModal"
    :title="labels.title"
    :ui="chatUi"
    aria-modal="true"
    :aria-keyshortcuts="shortcutsMeta.assistant.aria"
  >
    <NuxtTooltip
      id="open-chat"
      :aria-label="labels.openAssistant"
      :delay-duration="0"
      :kbds="[...shortcutsMeta.assistant.kbs]"
      :text="isAssistantLoading ? labels.loadingAssistant : labels.openAssistant"
      role="tooltip"
    >
      <Icon name="lucide:sparkles" size="25" role="button" :class="{ 'animate-pulse': isAssistantLoading }" />
    </NuxtTooltip>
    <template #header>
      <div class="u-space-p u-space-pb/2 flex items-center justify-start gap-2 w-full">
        <h3 :class="chatUi.title">{{ labels.title }}</h3>
        <NuxtTooltip
          id="close-chat"
          :aria-label="labels.closeAssistant"
          :delay-duration="0"
          :kbds="['Esc']"
          :text="labels.closeAssistant"
          role="tooltip"
        >
          <Icon
            aria-describedby="close-chat"
            class="absolute top-6 right-4 cursor-pointer opacity-50"
            name="lucide:circle-x"
            size="25"
            role="button"
            @click="handleChatOpen(false)"
          />
        </NuxtTooltip>
      </div>
      <ChatHistory
        v-if="!isChatHistoryEmpty"
        :is-loading="isChatLoading"
        :context-max="chatContextUsage.max"
        @load="handleChatLoadingFromHistory"
        @delete="handleChatDeleteFromHistory"
      />
    </template>
    <template #body>
      <div class="flex flex-col relative h-full">
        <div class="uc-chat-messages">
          <transition name="hide-placeholder">
            <template v-if="isChatEmpty && !isChatLoading">
              <span class="u-text-color-doomed text-sm">{{ labels.emptyChatPlaceholder }}</span>
            </template>
          </transition>
          <transition name="show-loading">
            <template v-if="isChatLoading">
              <figure>
                <Icon name="lucide:loader-circle" size="15" class="animate-spin" />
                <span class="u-text-color-doomed text-sm">{{ chatLoadingLabel }}</span>
              </figure>
            </template>
          </transition>
          <NuxtChatMessages
            v-if="!isChatEmpty"
            :messages="chatMessages"
            :status="chatStatus"
            :ui="messagesUi"
            should-auto-scroll
          >
            <template #content="{ message }: { message: ChatMessageEntity }">
              <ChatMessage :message="message" :base-timeout="baseTimeout" @navigate="handleChatOpen(false)" />
            </template>
            <template #indicator>
              <p class="m-0! flex items-center gap-1 text-sm">
                <Icon name="lucide:circle-dot-dashed" class="animate-spin opacity-80" />
                <span class="animate-pulse">{{ assistantPendingMessage }}</span>
              </p>
            </template>
          </NuxtChatMessages>
          <transition name="show-callout">
            <ChatCalloutPanel v-if="chatCallout" :callout="chatCallout" @dismiss="handleChatCallout('reset')" />
          </transition>
        </div>
        <ChatPrompt
          ref="chatPromptBarRef"
          v-model="chatPromptInput"
          :autofocus="chatInputFocus"
          :disabled="isChatDisabled"
          :context="chatContextUsage"
          @submit="handleUserPrompt(chatPromptInput)"
          @new="handleNewChatStart"
        />
      </div>
    </template>
  </NuxtSlideover>
</template>

<style lang="css">
/* Setup with not scoped styles - for the external components - seems to be more efficient and reliable.*/
@import '@vuehouse/dl/styles/utilities.css';

.uc-chat-messages {
  @apply u-space-p flex-1 relative overflow-y-scroll overflow-x-hidden;
  [data-slot='container'] {
    @apply u-space-pb;
    &:has(.dl-renderer) {
      @apply -mt-5!;
    }
  }
  [data-slot='viewport'] {
    button {
      /* Using regular CSS notation since TW converts variables being not effective with the change. */
      box-shadow: var(--app-shadow) !important;
    }
  }
  article {
    &:nth-of-type(1) {
      @apply u-space-mt/2;
    }
    &:last-of-type {
      @apply min-h-max!;
      > div {
        @apply pb-0! /* -mb-[var(--app-spacing)]; */;
      }
    }
    &[data-role='user'] {
      [data-slot='content'] {
        --bg: light-dark(var(--color-gray-200), var(--color-gray-900));
        @apply bg-(--bg);
      }
    }
    p,
    ul,
    ol {
      code {
        @apply align-baseline;
      }
    }
  }
  /* Class used to omit the long markup definition. */
  figure {
    --margin-bottom: var(--app-spacing) * 2.6;
    @apply u-space-p/2 u-space-mt/2 u-space-mb w-[90%] sticky top-(--app-spacing) mx-auto -mb-(--margin-bottom)! 
      u-background-color u-background-blur 
      u-border-color-doomed u-border-radius border border-dashed 
      flex items-center justify-center gap-2 
      shadow-(--app-shadow) z-10 transition-all;
  }
}
.uc-chat-prompt {
  @apply u-space-p u-background-blur u-box-shadow-none border-t u-border-color-doomed sticky bottom-0 z-9;
  form {
    @apply u-background-color u-box-shadow-none outline-none backdrop-blur-none;
    &::before {
      content: '';
      @apply uc-features-grid-tile-background! rounded-[0.35rem]!;
      background: var(--ui-bg) !important;
    }
    &::after {
      content: '';
      @apply uc-features-grid-tile-overlay uc-features-grid-tile-hover-overlay opacity-50;
    }
    &:has(textarea:focus) {
      &::after {
        @apply animate-[gradient-move_3s_linear_infinite];
      }
    }
  }
  button {
    @apply p-[0.2rem] h-8 w-8 -mr-[0.1rem] 
    flex justify-center cursor-pointer 
    opacity-80 hover:opacity-100 transition-opacity 
    disabled:opacity-80 disabled:cursor-not-allowed!;
  }
}
.uc-chat-callout {
  @apply u-space-p u-space-mt u-border-radius border relative;
  &[data-dl-type='error'],
  &[data-dl-type='alert'] {
    @apply border-(--app-callout-alert-border) bg-linear-(--app-callout-alert-bg);
  }
  &[data-dl-type='warning'] {
    @apply border-(--app-callout-warning-border) bg-linear-(--app-callout-warning-bg);
  }
  &[data-dl-type='info'] {
    @apply border-(--app-callout-info-border) bg-linear-(--app-callout-info-bg);
  }
}
/* ------ ANIMATIONS: Shake Context Badge ------ */
._fn-s {
  @apply animate-[shake_0.1s_linear_infinite];
}
@keyframes shake {
  0% {
    translate: 0 0;
  }
  50% {
    translate: 5px;
  }
  100% {
    translate: -5px;
  }
}
@keyframes gradient-move {
  0% {
    background-position: 0% 0%;
  }
  50% {
    background-position: 100% 100%;
  }
  100% {
    background-position: 0% 0%;
  }
}
/* ------ ANIMATIONS: Expand Chat Message ------ */
._fn-to {
  @apply max-h-0 overflow-hidden;
}
._fn-ti {
  @apply animate-[expand_3000ms_linear] overflow-hidden;
}
@keyframes expand {
  0% {
    max-height: 0;
  }
  100% {
    /* Cap only — used height follows content, so short replies don't inflate scrollHeight. */
    max-height: 200vh;
  }
}
/* ------ TRANSITIONS: Show Callout ------ */
.show-callout-enter-active,
.show-callout-leave-active {
  @apply translate-y-0 opacity-100 transition-all duration-300;
}
.show-callout-leave-active {
  @apply duration-0!;
}
.show-callout-enter-from,
.show-callout-leave-to {
  @apply translate-y-8 opacity-0;
}
/* ------ TRANSITIONS: Show Loading ------ */
.show-loading-enter-active,
.show-loading-leave-active {
  @apply translate-y-0 transition-all duration-500;
}
.show-loading-enter-from,
.show-loading-leave-to {
  @apply -translate-y-40;
}
/* ------ TRANSITIONS: Show Current Chat ------ */
.show-current-chat-enter-active,
.show-current-chat-leave-active {
  @apply max-h-40 transition-all duration-300;
}
.show-current-chat-leave-active {
  @apply duration-0!;
}
.show-current-chat-enter-from,
.show-current-chat-leave-to {
  @apply max-h-0! overflow-hidden;
}
</style>
