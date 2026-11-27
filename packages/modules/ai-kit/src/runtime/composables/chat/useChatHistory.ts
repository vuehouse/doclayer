/// CAUTION: CLIENT SIDE ONLY
/// This file resolves client-side logic, it's not a part of the backend module generation.

import { useLocalDB, useNuxtApp, utilLogger, utilLogMessage, utilUID } from '#imports';
import { computed, ref, shallowRef } from 'vue';

import type { InjectionKey } from 'vue';
import type { ChatHistoryRow, ChatMessageEntity, LocalDBSchema } from '@vuehouse/dl-ai-kit/types';
import type { AssistantSession } from '../assistant/useAssistantSession';

/**
 * Chat history persistence (IndexedDB).
 *
 * @param config.name - Component label used for logging.
 */
export default async function useChatHistory(config: { name: string }) {
  let localDB: Awaited<ReturnType<typeof useLocalDB<LocalDBSchema>>> | undefined;
  if (import.meta.client && !useNuxtApp().ssrContext) {
    localDB = await useLocalDB<LocalDBSchema>('dl-assistant-chat-history', {
      chat: 'id, created_at, updated_at, title, messages',
    });
  }

  const currentChat = ref<ChatHistoryRow>();
  const currentChatId = shallowRef<string>();
  const chatHistory = ref<ChatHistoryRow[]>();
  const chatHistoryLimit = shallowRef<number>(50);
  const isChatHistoryOpen = shallowRef<boolean>(false);
  const isChatHistoryLimitIgnored = shallowRef<boolean>(false);
  const isChatHistoryEmpty = computed<boolean>(() => chatHistory.value?.length === 0);
  const isChatHistoryFull = computed<boolean>(() => (chatHistory.value?.length ?? 0) >= chatHistoryLimit.value);

  /**
   * Loads the chat history.
   *
   * @async
   */
  async function loadChatHistory() {
    try {
      chatHistory.value = await localDB?.getEntities('chat', {
        reverse: true,
        limit: chatHistoryLimit.value,
      });
    } catch (error: any) {
      return utilLogger.warn(
        utilLogMessage([`Unable to load chat history | ${error.message || 'Unknown error'}`, config.name, 'doclayer']),
      );
    }
  }
  /**
   * Loads a stored chat entity.
   *
   * @async
   * @param chatId - Chat ID.
   */
  async function loadChatEntity(chatId: string | undefined) {
    if (!chatId) return;
    return localDB?.getEntity('chat', chatId);
  }
  /**
   * Handles the chat history update.
   *
   * @async
   * @param prompt - User prompt.
   * @param messages - Current chat messages.
   * @param session - Current chat session.
   */
  async function handleChatHistoryUpdate(
    prompt: string,
    messages: ChatMessageEntity[],
    session: AssistantSession | undefined,
  ) {
    if (!currentChat.value && isChatHistoryFull.value) return;
    try {
      if (!currentChatId.value) currentChatId.value = utilUID();
      const commonChatEntity = {
        messages: JSON.stringify(
          messages.map((message) => ({
            ...message,
            // To avoid assistant message (each) loading animation on history read,
            // save the messages with the streaming flag set to false.
            streaming: false,
          })),
        ),
        session: JSON.stringify(session),
        userTurns: messages.filter((message) => message.role === 'user').length,
      } satisfies Partial<LocalDBSchema['chat']>;
      if (currentChat.value) {
        await localDB?.upsertEntity('chat', currentChat.value.id, {
          title: currentChat.value.title,
          updated_at: new Date().toISOString(),
          ...commonChatEntity,
        });
      } else {
        await localDB?.addEntity('chat', {
          title: prompt,
          id: currentChatId.value,
          created_at: new Date().toISOString(),
          ...commonChatEntity,
        });
      }
      currentChat.value = await localDB?.getEntity('chat', currentChatId.value);
      chatHistory.value = await localDB?.getEntities('chat', {
        limit: chatHistoryLimit.value,
        reverse: true,
      });
    } catch (error: any) {
      return utilLogger.warn(
        utilLogMessage([
          `Unable to update chat history | ${error.message || 'Unknown error'}`,
          config.name,
          'doclayer',
        ]),
      );
    }
  }
  /**
   * Deletes a chat from the history.
   *
   * @async
   * @param chatId - Chat ID.
   */
  async function deleteChatFromHistory(chatId: string): Promise<void> {
    await localDB?.deleteEntity('chat', chatId);
    await loadChatHistory();
  }

  return {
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
  };
}

/** Shared history instance provided by `Chat.vue`. */
export type ChatHistoryContext = Awaited<ReturnType<typeof useChatHistory>>;
export const chatHistoryKey: InjectionKey<ChatHistoryContext> = Symbol('dl-ai-chat-history');
