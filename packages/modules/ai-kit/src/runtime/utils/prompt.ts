import { dictionary } from '../static/dict';

const { PROMPT_FILLER_PHRASES, PROMPT_STOP_WORDS } = dictionary;

/**
 * Normalizes a prompt/title for lightweight similarity comparison.
 *
 * @param prompt - Raw user prompt or chat title.
 */
export function handlePromptNormalization(prompt: string): string {
  let normalizedPrompt = prompt
    .toLowerCase()
    .trim()
    .replace(/[^\w\s]/g, ' ')
    .replace(/\s+/g, ' ');
  PROMPT_FILLER_PHRASES.forEach((phrase) => {
    normalizedPrompt = normalizedPrompt.replace(new RegExp(`\\b${phrase.replace(/\s+/g, '\\s+')}\\b`, 'g'), ' ');
  });
  // Return finally normalized prompt
  return normalizedPrompt.replace(/\s+/g, ' ').trim();
}
/**
 * Extracts meaningful stopwords from a normalized prompt/title.
 *
 * @param prompt - Normalized prompt or chat title.
 */
export function handlePromptStopwords(prompt: string): string[] {
  return prompt.split(' ').filter((word) => word.length > 1 && !PROMPT_STOP_WORDS.has(word));
}
/**
 * Detects if the user prompt is similar to any stored chat.
 *
 * Uses normalized exact match, substring overlap, then shared-word ratio. Skips the currently active chat.
 *
 * If a prompt has 8 words and a stored title has 10 (hypothetical example),
 * at least 6 of the shorter side's words must appear in the other string.
 *
 * The threshold of 75% of has been used. Why ~75% (0.75)?
 * High enough to ignore loosely related questions.
 * "how do I configure auth" vs "how do I deploy the app" share only a few words - should not match.
 * Low enough to catch small rephrasings.
 * "how to setup docker compose" vs "how to set up docker compose for dev" share most words - should match.
 *
 * It's a flawed algorithm, but it's a good enough as a compromise between accuracy and performance.
 *
 * TODO:
 * - Make comparison of all the prompts inside the chat messages to find a similarity.
 *
 * @param prompt - User prompt.
 * @param history - Stored chats to compare against.
 * @param currentChatId - Active chat id to skip.
 * @returns Matching history chat or undefined.
 */
export function findSimilarChat<T extends { id: string; title: string }>(
  prompt: string,
  history: T[] | undefined,
  currentChatId: string | undefined,
): T | undefined {
  const normalizedPrompt = handlePromptNormalization(prompt);
  if (!normalizedPrompt || !history?.length) return;

  let matchedChat: T | undefined;
  const threshold = 0.75;
  // Iterate over history chats to find a similarity
  history.forEach((chat) => {
    // Don't check the current chat since it's already the active one
    if (matchedChat || chat.id === currentChatId) return;

    const title = handlePromptNormalization(chat.title);
    if (!title) return;
    if (normalizedPrompt === title) {
      matchedChat = chat;
      return;
    }
    // Check for substring overlap, detect potential prompt extension
    const [shortPrompt, longPrompt] =
      normalizedPrompt.length <= title.length ? [normalizedPrompt, title] : [title, normalizedPrompt];
    if (longPrompt.includes(shortPrompt) && shortPrompt.length / longPrompt.length >= threshold) {
      matchedChat = chat;
      return;
    }
    // Check for shared-word ratio using meaningful words only
    const promptStopWords = handlePromptStopwords(normalizedPrompt);
    const titleStopWords = handlePromptStopwords(title);
    const titleWordSet = new Set(titleStopWords);
    const wordOverlap = promptStopWords.filter((word) => titleWordSet.has(word)).length;
    const wordCount = Math.min(promptStopWords.length, titleStopWords.length);
    if (wordCount > 2 && wordOverlap / wordCount >= threshold) matchedChat = chat;
  });

  return matchedChat;
}
