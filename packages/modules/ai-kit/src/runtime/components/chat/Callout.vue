<script setup lang="ts">
import type { ChatCallout } from '@vuehouse/dl-ai-kit/types';

type CalloutAction = Exclude<ChatCallout['actions'][number], undefined>;

defineProps<{
  callout: Omit<ChatCallout, 'scope'>;
}>();
const emits = defineEmits<{
  (event: 'dismiss'): void;
}>();

/**
 * Filters out undefined actions from the callout actions.
 *
 * @param actions - Callout actions.
 */
function getCalloutActions(actions: ChatCallout['actions']): CalloutAction[] {
  return actions.filter((action): action is CalloutAction => action !== undefined) as CalloutAction[];
}
</script>

<template>
  <div class="uc-chat-callout" :data-dl-type="callout.type">
    <Icon
      name="lucide:circle-x"
      class="absolute top-2 right-2 opacity-50 hover:opacity-100 transition-all cursor-pointer"
      @click="emits('dismiss')"
    />
    <strong>{{ callout.title }}</strong>
    <p class="u-space-my/2! text-sm leading-6!">{{ callout.message }}</p>
    <ul v-if="callout.tips?.length" class="u-space-my/2! m-0! pl-4! text-sm leading-6! list-disc">
      <li v-for="tip in callout.tips" :key="tip">{{ tip }}</li>
    </ul>
    <div class="flex items-center justify-start gap-2 text-xs leading-5!">
      <span
        v-for="({ label, action }, index) in getCalloutActions(callout.actions)"
        :key="`dl-chat-callout-action-${index}`"
        class="u-link-style! cursor-pointer"
        @click="action"
      >
        {{ label }}
      </span>
    </div>
  </div>
</template>
