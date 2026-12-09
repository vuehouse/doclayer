import { navigateTo, useRoute, useRouter, utilShortcut } from '#imports';
import { computed, shallowRef, toValue, watch, type MaybeRefOrGetter } from 'vue';

/**
 * Chat panel chrome: open state, shortcut, and assistant query param.
 *
 * @param config.onClose - Runs when the panel closes, before the query is cleared.
 * @param config.controlled - When set, the panel can only open while this value is true.
 */
export default function useChatPanel(config: {
  onClose?: () => void | Promise<void>;
  controlled?: MaybeRefOrGetter<boolean>;
}) {
  const route = useRoute();
  const router = useRouter();

  const chatOpen = shallowRef<boolean>(false);
  const isChatAllowed = computed<boolean>(() =>
    typeof config.controlled === 'undefined' ? true : Boolean(toValue(config.controlled)),
  );
  const isChatOpen = computed<boolean>({
    get: () => chatOpen.value,
    set: (value: boolean) => (chatOpen.value = value && isChatAllowed.value),
  });
  /**
   * Opens the chat modal.
   *
   * @param value - Defines whether to open or close the chat modal.
   * @param path - Optional path to navigate to.
   */
  function handleChatOpen(value: boolean = true, path?: string): void {
    isChatOpen.value = value;
    // Timeout used to restack the route change event execution.
    // Navigation link should be resolved as a consequence of the click event.
    if (path) setTimeout(() => navigateTo(path), 1);
  }

  utilShortcut({
    eventType: 'keydown',
    shortcut: 'assistantOpen',
    fallback: () => handleChatOpen(!isChatOpen.value),
  });
  utilShortcut({
    eventType: 'keydown',
    shortcut: 'escape',
    fallback: () => handleChatOpen(false),
  });

  watch(isChatAllowed, (allowed) => {
    if (!allowed) chatOpen.value = false;
  });
  watch(route, (value) => value.query.assistant && handleChatOpen(true), {
    flush: 'post',
  });
  watch(isChatOpen, async (open) => {
    if (!open) {
      await config.onClose?.();
      // On close, reset query and hash to avoid leaking the assistant query param to other pages.
      route.query.assistant &&
        (await router.replace({ query: { ...route.query, assistant: undefined }, hash: route.hash }));
    }
  });

  return {
    isChatOpen,
    handleChatOpen,
  };
}
