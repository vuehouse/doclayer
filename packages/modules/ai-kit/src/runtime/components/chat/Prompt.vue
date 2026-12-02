<script setup lang="ts">
import { ref } from 'vue';
import { chatLabels } from '../../static/labels';

import type { ChatPromptProps } from '@nuxt/ui/components/ChatPrompt.vue';
import type { ChatContextUsage } from '@vuehouse/dl-ai-kit/types';

defineProps<{
  autofocus: boolean;
  disabled: boolean;
  context: ChatContextUsage;
}>();
const emits = defineEmits<{
  (event: 'submit', prompt?: string | Event): void;
  (event: 'new'): void;
}>();

const promptUi = {
  base: 'leading-7 max-md:text-base! md:text-sm! p-0!',
  footer: 'min-h-[2rem] w-full',
} satisfies ChatPromptProps['ui'];

const labels = chatLabels.prompt;
const chatContextUsageRef = ref<HTMLDivElement | null>(null);
const chatPromptInput = defineModel<string>({ required: true });

defineExpose({
  contextUsageEl: chatContextUsageRef,
});
</script>

<template>
  <div class="uc-chat-prompt">
    <NuxtChatPrompt
      v-model="chatPromptInput"
      :autofocus="autofocus"
      :placeholder="labels.placeholder"
      :maxrows="6"
      :rows="1"
      :ui="promptUi"
      aria-describedby="similar-prompt"
      @submit="emits('submit', $event)"
    >
      <template #footer>
        <div ref="chatContextUsageRef" class="flex-1">
          <NuxtTooltip
            id="context-usage"
            :aria-label="labels.maxContextTooltip(context.max)"
            :delay-duration="100"
            :ui="{ content: 'uc-tooltip-appearance!' }"
            :text="labels.maxContextTooltip(context.max)"
            role="tooltip"
          >
            <div
              aria-describedby="context-usage"
              class="u-text-color-doomed u-border-color-doomed border rounded-full pl-[0.4rem] pr-[0.6rem] py-[0.2rem] flex items-center gap-1 w-fit text-xs cursor-pointer"
            >
              <Icon name="lucide:info" size="12" />
              <span>context usage:</span>
              <div>
                <strong>{{ context.current }}</strong>
                <span>/</span>
                <strong>{{ context.max }}</strong>
              </div>
            </div>
          </NuxtTooltip>
        </div>
        <div class="flex items-center justify-center gap-2">
          <NuxtTooltip
            id="new-thread"
            :aria-label="labels.startNewChatTooltip"
            :delay-duration="0"
            :text="labels.startNewChatTooltip"
            role="tooltip"
          >
            <NuxtButton
              type="button"
              :aria-label="labels.startNewChatTooltip"
              class="cursor-pointer"
              data-dl-type="button-ghost"
              tabindex="0"
              role="button"
              @click="emits('new')"
            >
              <Icon name="lucide:plus-circle" size="15" />
            </NuxtButton>
          </NuxtTooltip>
          <NuxtTooltip
            id="ask-assistant"
            :aria-label="labels.submitPromptTooltip"
            :delay-duration="0"
            :text="labels.submitPromptTooltip"
            :kbds="['Enter']"
            role="tooltip"
          >
            <NuxtButton
              :aria-label="labels.submitPromptTooltip"
              :disabled="disabled"
              data-dl-type="button-ghost"
              tabindex="0"
              role="button"
              @click="emits('submit', $event)"
            >
              <Icon name="lucide:arrow-up" size="15" />
            </NuxtButton>
          </NuxtTooltip>
        </div>
      </template>
    </NuxtChatPrompt>
  </div>
</template>
