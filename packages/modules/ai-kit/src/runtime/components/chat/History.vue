<script setup lang="ts">
import { inject, ref } from 'vue';
import { chatHistoryKey } from '../../composables/chat/useChatHistory';
import { chatLabels } from '../../static/labels';
import { clean } from '../../utils/text';

import type { PopoverProps } from '@nuxt/ui/components/Popover.vue';
import type { ChatHistoryRow } from '@vuehouse/dl-ai-kit/types';

const props = defineProps<{
  isLoading: boolean;
  contextMax: number;
}>();
const emits = defineEmits<{
  (event: 'load' | 'delete', chatId: string): void;
}>();

const popoverUi = {
  content: 'u-space-p w-[20rem]',
} satisfies PopoverProps['ui'];

const isChatHistoryDeleteOpen = ref<boolean>(false);
const labels = chatLabels.history;
const history = inject(chatHistoryKey);
if (!history) throw new Error('ChatHistory must be used inside Chat');
const { currentChat, currentChatId, chatHistory, chatHistoryLimit, isChatHistoryOpen, isChatHistoryEmpty } = history;

/**
 * Opens the chat history delete popover.
 *
 * @param value - Value of the popover open state.
 */
function toggleChatDeleteFromHistoryPopover(value: boolean) {
  isChatHistoryDeleteOpen.value = value;
}
/**
 * Checks if the provided chat ID is the current active chat.
 *
 * @param chatId - Chat ID.
 */
function checkActiveChat(chatId: string) {
  return currentChatId.value === chatId;
}
/**
 * Checks if the provided chat ID is the current active chat and is loading/will be loaded.
 *
 * @param chatId - Chat ID.
 */
function checkCurrentChatLoading(chatId: string) {
  return currentChatId.value === chatId && props.isLoading;
}
/**
 * Checks if given (current) chat context reached full capacity.
 *
 * @param chat - Current chat to check context capacity in.
 */
function checkChatFullContext(chat: ChatHistoryRow): boolean {
  return chat.userTurns >= props.contextMax;
}
/**
 * Formats the date string to a readable date string.
 *
 * @param date - Date string.
 */
function handleDateFormatting(date: string): string {
  return new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}
</script>

<template>
  <div class="uc-chat-history u-border-color-doomed border-dashed border-t u-background-blur w-full">
    <NuxtCollapsible v-model:open="isChatHistoryOpen" :unmount-on-hide="false" class="flex flex-col w-full">
      <div class="u-space-p flex items-center justify-between gap-2 w-full min-w-0 cursor-pointer">
        <div class="flex items-center justify-start gap-2 w-full min-w-0 flex-1">
          <Icon class="opacity-50" name="lucide:clock" size="12" />
          <NuxtTooltip
            v-if="currentChat"
            id="chat-history-toggle"
            :content="{ side: 'left', align: 'start', alignOffset: -5 }"
            :text="isChatHistoryOpen ? labels.hideHistory : labels.showHistory"
            :delay-duration="0"
            aria-label="Tooltip chat history"
            role="tooltip"
          >
            <div
              aria-describedby="chat-history-toggle"
              class="flex items-center justify-start gap-1 text-xs max-w-[95%]! min-w-0 flex-1"
            >
              <strong class="whitespace-nowrap">Current chat:</strong>
              <span class="u-heading-overflow text-left first-letter:uppercase">
                {{ clean(currentChat?.title, { specialCharacters: false }) }}
              </span>
            </div>
          </NuxtTooltip>
          <span v-else class="text-xs">
            {{ isChatHistoryOpen ? labels.hideHistory : labels.showHistory }}
          </span>
        </div>
        <Icon
          :class="{ 'rotate-180': isChatHistoryOpen }"
          class="justify-self-end transition-all shrink-0"
          name="lucide:chevron-down"
          size="12"
        />
      </div>
      <template #content>
        <template v-if="isChatHistoryEmpty">
          <span class="u-text-color-doomed text-sm">{{ labels.emptyHistory }}</span>
        </template>
        <template v-else>
          <ul class="u-space-px m-0! list-none! max-h-[33vh] overflow-y-auto">
            <li
              v-for="chat in chatHistory"
              :key="`dl-assistant-chat-history-${chat.id}`"
              class="flex items-center justify-between gap-1 pl-[0.15rem]! text-xs! w-full"
            >
              <div
                class="flex items-center justify-start gap-2 w-auto max-w-[90%] cursor-pointer"
                @click="emits('load', chat.id)"
              >
                <div class="w-3 mt-[0.1rem] shrink-0">
                  <template v-if="checkCurrentChatLoading(chat.id)">
                    <Icon class="animate-spin u-text-color-secondary" name="lucide:loader-circle" size="12" />
                  </template>
                  <template v-else>
                    <NuxtTooltip
                      v-if="checkChatFullContext(chat)"
                      id="chat-history-full-context"
                      :aria-label="labels.fullContextTooltip"
                      :content="{ side: 'left', align: 'start', alignOffset: -5 }"
                      :delay-duration="0"
                      :text="labels.fullContextTooltip"
                      role="tooltip"
                    >
                      <Icon
                        aria-describedby="chat-history-full-context"
                        class="opacity-50"
                        name="lucide:message-circle-off"
                        size="12"
                      />
                    </NuxtTooltip>
                    <Icon v-else class="opacity-50" name="lucide:message-circle" size="12" />
                  </template>
                </div>
                <NuxtTooltip
                  id="chat-history-creation-date"
                  :aria-label="`${labels.creationDate} ${handleDateFormatting(chat.created_at)}`"
                  :content="{ side: 'left', align: 'start' }"
                  :delay-duration="0"
                  :text="`${labels.creationDate} ${handleDateFormatting(chat.created_at)}`"
                  role="tooltip"
                >
                  <span
                    :class="[
                      checkActiveChat(chat.id)
                        ? !isLoading
                          ? 'u-text-color-secondary'
                          : 'u-link-style! cursor-pointer'
                        : 'u-link-style! cursor-pointer',
                    ]"
                    aria-describedby="chat-history-creation-date"
                    class="u-heading-overflow leading-5 first-letter:uppercase h-[1.4rem]"
                  >
                    {{ clean(chat.title, { specialCharacters: false }) }}
                  </span>
                </NuxtTooltip>
              </div>
              <div class="flex items-center gap-1">
                <NuxtPopover
                  :content="{ side: 'left', align: 'center' }"
                  :ui="popoverUi"
                  @update:open="toggleChatDeleteFromHistoryPopover"
                >
                  <NuxtTooltip
                    id="assistant-chat-history-delete"
                    :content="{ side: 'left', align: 'center' }"
                    :delay-duration="0"
                    :disabled="isChatHistoryDeleteOpen"
                    aria-label="Delete chat"
                    text="Delete chat"
                    role="tooltip"
                  >
                    <Icon
                      aria-label="Delete chat"
                      aria-describedby="assistant-chat-history-delete"
                      class="justify-self-end cursor-pointer opacity-50 hover:opacity-100 transition-opacity"
                      name="lucide:trash"
                      size="12"
                    />
                  </NuxtTooltip>
                  <template #content="{ close: handleChatHistoryDeleteClose }">
                    <div class="flex flex-col items-start justify-start gap-4">
                      <div class="flex flex-col items-center gap-2 text-sm w-full">
                        <div>{{ labels.historyDeleteConfirmation }}</div>
                        <div class="first-letter:uppercase u-text-weight-bold text-center">{{ chat.title }}</div>
                      </div>
                      <div class="flex flex-row items-center justify-start gap-2 w-full">
                        <NuxtButton
                          data-dl-type="button-ghost"
                          class="bg-transparent! w-full justify-center"
                          role="button"
                          tabindex="0"
                          variant="outline"
                          @click="handleChatHistoryDeleteClose"
                        >
                          <span class="text-xs">Cancel</span>
                        </NuxtButton>
                        <NuxtButton
                          data-dl-type="button-ghost"
                          class="w-full justify-center"
                          role="button"
                          tabindex="0"
                          @click="emits('delete', chat.id)"
                        >
                          <span class="text-xs">Delete</span>
                        </NuxtButton>
                      </div>
                    </div>
                  </template>
                </NuxtPopover>
              </div>
            </li>
          </ul>
        </template>
        <abbr class="u-space-p block u-text-color-doomed text-[0.6rem]">
          {{ labels.historyLimit(chatHistoryLimit, chatHistory?.length ?? 0) }}
        </abbr>
      </template>
    </NuxtCollapsible>
  </div>
</template>
