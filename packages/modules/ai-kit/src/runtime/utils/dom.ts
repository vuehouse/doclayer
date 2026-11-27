import { nextTick } from 'vue';

/**
 * Focuses the chat prompt input (textarea).
 */
export function focusChatPromptInput() {
  nextTick(() => (document.querySelector('.uc-chat-prompt textarea') as HTMLTextAreaElement)?.focus());
}
/**
 * Scrolls the chat messages to the top or bottom.
 *
 * @param config - Configuration object.
 * @param config.direction - Direction to scroll to.
 * @param config.behavior - Behavior of the scroll.
 * @param config.distance - Distance to scroll to; must be defined with 'direction' set to 'bottom'.
 * @param baseTimeout - Base timeout delaying certain component actions.
 */
export function handleChatAutoScroll(
  config?: {
    direction: 'top' | 'bottom';
    behavior: 'smooth' | 'instant';
    distance?: number;
    timeout?: number;
  },
  baseTimeout: number = 500,
) {
  const $config: NonNullable<typeof config> = {
    direction: 'top',
    behavior: 'instant',
    timeout: baseTimeout / 5,
    ...config,
  };
  const chatMessagesRef = document.querySelector('.uc-chat-messages');
  nextTick(() => {
    // Set a timeout to ensure smooth rendering and prevent flickering
    setTimeout(
      () =>
        chatMessagesRef?.scrollTo({
          top: $config.direction === 'top' ? 0 : ($config.distance ?? chatMessagesRef?.scrollHeight ?? 100),
          behavior: $config.behavior,
        }),
      $config.timeout,
    );
  });
}
/**
 * Hides the chat viewport. Shows it again when scroll is available.
 */
export function hideChatViewport() {
  const chatViewportRef = document.querySelector('.uc-chat-viewport');
  chatViewportRef?.classList.add('hidden');
  document
    .querySelector('.uc-chat-messages')
    ?.addEventListener('scroll', () => chatViewportRef?.classList.remove('hidden'), { once: true });
}
