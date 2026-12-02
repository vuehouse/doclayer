import { utilCastItem } from '#imports';
import { computed, ref, shallowRef } from 'vue';
import { chatLabels } from '../../static/labels';
import { clean } from '../../utils';

import type { ChatContextUsage, ChatMessageEntity, ChatMessageText, ChatStatus, Meta } from '@vuehouse/dl-ai-kit/types';
import type { Ref } from 'vue';
import type { AssistantSession } from '../assistant/useAssistantSession';

/**
 * Live chat thread: messages, session, status, and context usage.
 *
 * @param options.emitSession - Emits the chat session object.
 */
export default function useChatThread(config: { emitSession: (session: AssistantSession | undefined) => void }) {
  const labels = chatLabels.loading;
  const chatMessages: Ref<ChatMessageEntity[]> = ref([]);
  const chatMessagesCount = computed<number>(() => chatMessages.value.length);
  const chatSession = ref<AssistantSession>();
  const chatStatus = shallowRef<ChatStatus>('ready');
  const chatLoadingLabel = shallowRef<string>();
  const chatTopicShift = shallowRef<'shift' | 'continue'>();
  const chatConfidenceStreak = shallowRef<number>(0);
  const chatContextUsage = computed<ChatContextUsage>(() => ({
    max: 10,
    current: chatMessages.value.filter((message) => message.role === 'user').length,
  }));
  const isChatEmpty = computed<boolean>(() => chatMessages.value.length === 0);
  const isChatLoading = computed<boolean>(() => chatStatus.value === 'loading');
  const isChatContextFull = computed<boolean>(() => chatContextUsage.value.current >= chatContextUsage.value.max);

  /**
   * Pins `chatMessages` so declaration emit can name `ChatMessageEntity`
   * without expanding `typeof utilMDtoHAST`. `rest` stays inferred.
   */
  function resolveThread<T>(rest: T): { chatMessages: Ref<ChatMessageEntity[]> } & T {
    return { chatMessages, ...rest };
  }
  /**
   * Updates the current chat status.
   *
   * @param config - Optional chat status and loading label configuration.
   * @param config.status - Chat status.
   * @param config.label - Chat loading label.
   * @default {
   *   status: 'ready',
   *   label: chatLoadingLabels.loadingFromHistory,
   * }
   */
  function handleChatCurrentStatus(
    config?: Partial<{
      status: ChatStatus;
      label: string;
    }>,
  ): void {
    const $config: typeof config = {
      status: 'ready',
      label: labels.loadingFromHistory,
      ...config,
    };
    chatStatus.value = $config.status ?? 'ready';
    if (chatStatus.value === 'loading') chatLoadingLabel.value = $config.label;
  }
  /**
   * Handles the chat session update.
   *
   * @param prompt - User prompt, if `undefined`, the session will be reset.
   * @param priorSession - Prior session.
   * @emits update:session - Emits the chat session object.
   */
  function handleChatSessionUpdate(prompt: string | undefined, priorSession?: AssistantSession): void {
    let isSessionUpdated = false;
    if (!prompt) {
      chatSession.value = priorSession ?? undefined;
      config.emitSession(chatSession.value);
      isSessionUpdated = true;
      return;
    }
    if (!priorSession) return;
    const { priorContext, priorPrompts, priorPaths, priorConfidence, digest } = priorSession;
    chatSession.value = {
      digest,
      priorContext,
      priorPrompts: [...new Set([...(chatSession.value?.priorPrompts ?? []), ...(priorPrompts ?? []), prompt])],
      priorPaths: [...new Set([...(chatSession.value?.priorPaths ?? []), ...(priorPaths ?? [])])],
      priorConfidence,
    };
    !isSessionUpdated && config.emitSession(chatSession.value);
  }
  /**
   * Tracks consecutive confidence answers in the open chat window.
   *
   * @param confidence - Confidence returned with the assistant result.
   * @returns Whether prompt-writing guidance should be shown (2nd+ confidence in a row).
   */
  function handleConfidenceTracking(confidence: Meta['confidence'], type: 'low' | 'high' | 'medium' = 'low'): boolean {
    if (confidence === type) {
      chatConfidenceStreak.value += 1;
      return chatConfidenceStreak.value >= 2;
    }
    chatConfidenceStreak.value = 0;
    return false;
  }
  /**
   * Resets the consecutive confidence streak (new chat / topic shift).
   */
  function resetConfidenceStreak(): void {
    chatConfidenceStreak.value = 0;
  }
  /**
   * Whether the latest assistant message in the thread was already confidence.
   *
   * Currently for low-confidence only.
   */
  function checkConfidence(): boolean {
    const lastAssistant = chatMessages.value.findLast((message) => message.role === 'assistant');
    return lastAssistant?.meta?.confidence === 'low';
  }
  /**
   * Whether a new low-confidence reply should be skipped (already trailing a low one).
   *
   * @param confidence - Confidence of the incoming assistant result.
   */
  function skipConfidence(confidence: Meta['confidence']): boolean {
    return confidence === 'low' && checkConfidence();
  }
  /**
   * Drops an unanswered trailing user turn that matches `storedPrompt`.
   *
   * @param storedPrompt - Last submitted prompt text.
   * @returns Whether a matching user turn was removed.
   */
  function handleUserPromptDrop(storedPrompt: string): boolean {
    const lastMessage = chatMessages.value.at(-1);
    if (lastMessage?.role !== 'user') return false;
    const messageText = utilCastItem<ChatMessageText>(lastMessage.parts.at(0))?.text;
    if (!messageText || clean(messageText) !== clean(storedPrompt)) return false;
    chatMessages.value.pop();
    return true;
  }

  return resolveThread({
    chatMessagesCount,
    chatSession,
    chatStatus,
    chatLoadingLabel,
    chatLowConfidenceStreak: chatConfidenceStreak,
    chatTopicShift,
    chatContextUsage,
    isChatEmpty,
    isChatLoading,
    isChatContextFull,
    handleUserPromptDrop,
    handleChatCurrentStatus,
    handleChatSessionUpdate,
    handleConfidenceTracking,
    resetConfidenceStreak,
    checkConfidence,
    skipConfidence,
  });
}

/** Live chat thread state returned by `useChatThread`. */
export type ChatThreadContext = ReturnType<typeof useChatThread>;
