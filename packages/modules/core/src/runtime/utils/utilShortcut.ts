/** Limited event types for keyboard shortcuts */
type EventTypeMap =
  | 'keydown'
  | 'keyup'
  | 'keypress'
  | 'mouseup'
  | 'mousedown'
  | 'click'
  | 'scroll'
  | 'wheel'
  | 'focus'
  | 'blur'
  | 'focusin'
  | 'focusout';

// Define shortcuts metadata for documentation and UI components
export const shortcutsMeta = {
  assistant: {
    kbs: ['⌘', 'I'] as const,
    aria: '⌘⇧I' as const,
  },
  search: {
    kbs: ['⌘', 'K'] as const,
    aria: '⌘K' as const,
  },
};
// Default shortcuts
const cmdI = (event: KeyboardEvent) =>
  event.code === 'KeyI' && (event.metaKey || event.ctrlKey) && !event.shiftKey && !event.altKey;
const cmdK = (event: KeyboardEvent) =>
  event.code === 'KeyK' && (event.metaKey || event.ctrlKey) && !event.shiftKey && !event.altKey;
const shortcuts = {
  assistantOpen: cmdI,
  searchOpen: cmdK,
  escape: (event: KeyboardEvent) => event.code === 'Escape',
};

/**
 * `shortcutsMeta` utility function
 *
 * DocLayer keyboard shortcut matchers and metadata.
 *
 * @param customShortcuts - Optional custom shortcuts to add to the default shortcuts.
 *
 * @example
 * ```ts
 * const shortcuts = utilShortcuts();
 * document.addEventListener('keydown', (event) => {
 *   if (!shortcuts.assistantOpen(event)) return;
 *   event.preventDefault();
 * });
 * ```
 * @example
 * With event listener:
 * ```ts
 * utilShortcuts({
 *   shortcut: 'assistantOpen',
 *   fallback: () => {
 *     console.log('Assistant opened');
 *   },
 * });
 * @example
 * With prevent default disabled, and custom event type:
 * ```ts
 * utilShortcuts({
 *   shortcut: 'assistantOpen',
 *   listener: 'keyup',
 *   preventDefault: false,
 *   fallback: () => {
 *     console.log('Assistant opened');
 *   },
 * });
 */
export default function utilShortcuts(config?: {
  preventDefault?: boolean;
  eventType: EventTypeMap;
  shortcut: keyof typeof shortcuts;
  fallback?: (...args: any[]) => void;
}) {
  if (config) {
    const { preventDefault = true } = config ?? {};
    const $document = globalThis?.document || globalThis?.window?.document || document;
    if (!$document) return;

    return $document.addEventListener(
      config.eventType,
      (event) => {
        if (!shortcuts[config.shortcut](event as KeyboardEvent)) return;
        if (preventDefault) event.preventDefault();
        if (config.fallback && typeof config.fallback === 'function') config.fallback();
      },
      { capture: true },
    );
  }
  return shortcuts;
}
