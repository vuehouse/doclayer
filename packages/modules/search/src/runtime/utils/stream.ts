/**
 * CAUTION: CLIENT SIDE ONLY
 * This file resolves client-side logic, it's not a part of the backend module generation.
 * It will be injected into the final statically generated app.
 * @preserve
 */
import type { Reactive } from 'vue';

// Set streaming indicators
const output: Record<string, string> = {};
const streaming: Record<string, boolean> = {};
/**
 * Streams (synthetically) AI Assistant returned answer once per key; restarts if the text changes.
 *
 * @param key - Unique key to identify the stream (can be an index from the AI Assistant answers array).
 * @param answer - Answer (text) to stream.
 * @param store - Store to store the streamed answer.
 * @param callback - Callback to call when the streaming is finished.
 * @returns AI Assistant answer streaming.
 * @example
 * ```vue
 * <script setup lang="ts">
 * import { stream } from '@vueuse/dl-search/client';
 *
 * const text = ref('Hello, world!');
 * const stream = computed(() => stream(text.value, 'unique-key', assistantStreamingStore, () => console.log('callback')));
 * </script>
 *
 * <template>
 * <div>{{ stream }}</div>
 * </template>
 * ```
 *
 * Or within the template straight away:
 *
 * ```vue
 * <template>
 * <div>{{ stream('Hello, world!', 'unique-key', assistantStreamingStore, () => console.log('callback')) }}</div>
 * </template>
 * ```
 */
export function resolveStream(
  key: string | number,
  answer: string | null,
  store: Reactive<Record<string, string>>,
  callback: () => void = () => {},
): string {
  if (!answer) return '🥺 No results found';
  // Set internal stream id (as string, built on top of provided key)
  const id = String(key);
  // Start (or restart) streaming if text changed for this key
  if (output[id] !== answer) {
    output[id] = answer;
    store[id] = '';
    // Stop any prior run to avoid overlapping streams
    streaming[id] = false;
    streaming[id] = true;
    (async () => {
      for (const [index, token] of tokenize(answer).entries()) {
        // Cancel run by a new update to avoid overlapping streams
        if (!streaming[id]) return;
        // Write reactive value
        store[id] += token;
        if (index + 1 === tokenize(answer).length) callback();
        await sleep(50);
      }
      streaming[id] = false;
    })();
  }
  return store[id] || '';
}
/**
 * Delays execution for a given time.
 *
 * @param time - Time to sleep in milliseconds.
 * @returns Delay promise.
 */
function sleep(time: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, time));
}
/**
 * Simply tokenizes the input text into an array of tokens.
 *
 * @param text - Text to tokenize.
 * @returns Tokens array (tokenized input text).
 */
function tokenize(text: string): string[] {
  return text?.match(/(\S+\s*|\s+)/g) ?? [];
}
