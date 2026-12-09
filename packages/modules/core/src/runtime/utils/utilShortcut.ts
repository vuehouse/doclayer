/** Limited event types for keyboard-like shortcuts */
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
/** `utilShortcut` configuration as an event listener */
type UtilShortcutConfig = {
  preventDefault?: boolean;
  eventType: EventTypeMap;
  shortcut: keyof typeof shortcutMatcher;
  fallback?: (...args: any[]) => void;
};
/** Union for keyboard events */
type KeyboardEventUnion = KeyboardEvent | Event | undefined;
/** Registered shortcut handlers keyed by event type */
type UtilShortcutListenerEntry = {
  preventDefault: boolean;
  shortcut: keyof typeof shortcutMatcher;
  fallback?: (...args: any[]) => void;
};

// Define shortcuts metadata for documentation and UI components
export const shortcutMeta = {
  assistant: {
    kbs: ['⌘', 'I'] as const,
    aria: 'Meta+I Control+I' as const,
  },
  search: {
    kbs: ['⌘', 'K'] as const,
    aria: 'Meta+K Control+K' as const,
  },
};
// Default shortcut handlers
const cmdI = <E extends KeyboardEventUnion = KeyboardEvent>(event: E) => {
  const $event = event as KeyboardEvent;
  return $event?.code === 'KeyI' && ($event?.metaKey || $event?.ctrlKey) && !$event?.shiftKey && !$event?.altKey;
};
const cmdK = <E extends KeyboardEventUnion = KeyboardEvent>(event: E) => {
  const $event = event as KeyboardEvent;
  return $event?.code === 'KeyK' && ($event?.metaKey || $event?.ctrlKey) && !$event?.shiftKey && !$event?.altKey;
};
// Define shortcut matchers
const shortcutMatcher = {
  cmdI,
  cmdK,
  searchOpen: cmdK,
  assistantOpen: cmdI,
  escape: <E extends KeyboardEventUnion = KeyboardEvent>(event: E) => {
    const $event = event as KeyboardEvent;
    return $event?.code === 'Escape';
  },
};
// Define listeners store
const listenerMap = new Map<EventTypeMap, UtilShortcutListenerEntry[]>();
const listenerTypeSet = new Set<EventTypeMap>();

/**
 * `utilShortcut` utility function
 *
 * Defines DocLayer keyboard shortcut matchers and metadata.
 *
 * @param customShortcuts - Optional custom shortcuts to add to the default shortcuts.
 * @example
 * ```ts
 * const shortcut = utilShortcut();
 * document.addEventListener('keydown', (event) => {
 *   if (!shortcut.assistantOpen(event)) return;
 *   event.preventDefault();
 * });
 * ```
 * @example
 * With event listener:
 * ```ts
 * utilShortcut({
 *   eventType: 'keydown',
 *   shortcut: 'assistantOpen',
 *   fallback: () => {
 *     console.log('Assistant opened');
 *   },
 * });
 * @example
 * With prevent default disabled, and custom event type:
 * ```ts
 * utilShortcut({
 *   eventType: 'keyup',
 *   shortcut: 'assistantOpen',
 *   preventDefault: false,
 *   fallback: () => {
 *     console.log('Assistant opened');
 *   },
 * });
 */
export default function utilShortcut(): typeof shortcutMatcher;
export default function utilShortcut(config?: UtilShortcutConfig): void;
export default function utilShortcut(config?: UtilShortcutConfig) {
  if (!config) return shortcutMatcher;
  const { preventDefault = true, eventType, shortcut, fallback } = config;
  const document = resolveShortcutDocument();
  if (!document) return;

  const listeners = listenerMap.get(eventType) ?? [];
  listeners.push({ preventDefault, shortcut, fallback });
  listenerMap.set(eventType, listeners);
  registerListener(document, eventType);
}
/**
 * Resolves the document for global shortcut listeners.
 */
function resolveShortcutDocument() {
  return (
    globalThis?.document || globalThis?.window?.document || (typeof document !== 'undefined' ? document : undefined)
  );
}
/**
 * Registers a single capture-phase listener per event type and dispatches registered handlers.
 *
 * @param document - Target document.
 * @param eventType - DOM event type to listen for.
 */
function registerListener(document: Document, eventType: EventTypeMap) {
  if (listenerTypeSet.has(eventType)) return;

  listenerTypeSet.add(eventType);
  document.addEventListener(
    eventType,
    (event) => {
      const listeners = listenerMap.get(eventType);
      if (!listeners?.length) return;
      for (const entry of listeners) {
        if (!shortcutMatcher[entry.shortcut](event as KeyboardEvent)) continue;
        if (entry.preventDefault) event.preventDefault();
        if (typeof entry.fallback === 'function') entry.fallback();
      }
    },
    { capture: true },
  );
}
