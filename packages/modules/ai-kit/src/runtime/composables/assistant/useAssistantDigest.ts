import { tokenize } from '../../utils/text';

// Caps for the rolling "already said" digest sent as <prior_answer>.
const DIGEST_MAX_CHARS = 1000;
const SLICE_MAX_CHARS = 420; // how much of each new answer to consider
const OVERLAP_THRESHOLD = 0.55; // sentence vs digest → drop as paraphrase

/**
 *
 * `useAssistantDigest` composable
 *
 * Provide the `updateDigest` function to build / updates a cumulative prior-answer digest
 * for the active topic thread.
 *
 * @knipignore
 */
export default function useAssistantDigest(): {
  updateDigest: typeof updateDigest;
} {
  return {
    updateDigest,
  };
}
/**
 * Builds / updates a cumulative prior-answer digest for the active topic thread.
 *
 * - Strips crefs / light markdown
 * - Keeps novel sentences only
 * - Caps with head+tail so early overview + latest facts both survive
 *
 * Reset by calling with `digest = ''` after a topic shift.
 *
 * @param digest - Current digest.
 * @param answer - New answer.
 * @param topicShift - Whether the topic has shifted.
 */
function updateDigest(digest: string, answer: string, topicShift = false): string {
  if (topicShift) return '';
  const slicedAnswer = sliceAnswer(answer);
  if (!slicedAnswer) return trimDigest(digest);
  // Split the digest into sentences, filter out overlapping ones, quit if no new content.
  const existingDigest = splitSentences(digest);
  const incomingDigest = splitSentences(slicedAnswer).filter(
    (sentence) => !existingDigest.some((kept) => checkSentenceOverlap(kept, sentence) >= OVERLAP_THRESHOLD),
  );
  if (incomingDigest.length === 0) return trimDigest(digest);
  // Join the existing and incoming digest sentences
  return trimDigest([...existingDigest, ...incomingDigest].join(' '));
}
/**
 * Strips answer that must not pollute the rolling prior-answer digest.
 *
 * @param text - Raw answer or digest text.
 */
function sanitizeDigest(text: string): string {
  return (
    text
      .replace(/<cref:[^>]+>/gi, ' ')
      // remove MDC / DocLayer component chrome before light markdown cleanup
      // (otherwise `-` stripping turns `::dl-code{...}::` into `::dl code{...} ::`)
      .replace(/::[\w-]+[\s\S]*?::/g, ' ')
      .replace(/:[\w-]+\[[^\]]*\](?:\{[^}]*\})?/g, ' ')
      .replace(/::[\w-]+(?:\{[^}]*\})?/g, ' ')
      // remove already-mangled leftovers from older digests (`::dl code{...} ::`)
      .replace(/::[\w\s-]+\{[^}]*\}\s*::?/g, ' ')
      .replace(/```[\s\S]*?```/g, ' ')
      .replace(/`[^`]+`/g, (m) => m.slice(1, -1)) // keep identifiers, drop ticks
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      // remove markdown emphasis / headings only — keep hyphens inside words
      .replace(/[#*_>]+/g, ' ')
      .replace(/^\s*[-*]\s+/gm, ' ')
      .replace(/\s+/g, ' ')
      .trim()
  );
}
/**
 * Trims the digest to the maximum number of characters.
 *
 * @param digest - Digest to trim.
 * @param maxChars - Maximum number of characters to return.
 * @returns Trimmed digest.
 */
function trimDigest(digest: string, maxChars: number = DIGEST_MAX_CHARS): string {
  const cleanDigest = sanitizeDigest(digest);
  if (cleanDigest.length <= maxChars) return cleanDigest;
  // Keep start (overview) + end (latest facts) when over budget
  const head = Math.floor(maxChars * 0.55);
  const tail = maxChars - head - 5; // 5 as the length of the ellipsis (...)
  return `${cleanDigest.slice(0, head).trim()} ... ${cleanDigest.slice(-tail).trim()}`;
}
/**
 * Slices the answer to the maximum number of characters.
 *
 * @param answer - Answer to slice.
 * @param maxChars - Maximum number of characters to return.
 */
function sliceAnswer(answer: string, maxChars: number = SLICE_MAX_CHARS): string {
  const plainAnswer = sanitizeDigest(answer);
  if (plainAnswer.length <= maxChars) return plainAnswer;
  // Prefer first paragraphs (overview that tends to get repeated)
  const cutAnswer = plainAnswer.slice(0, maxChars);
  const lastStop = Math.max(cutAnswer.lastIndexOf('. '), cutAnswer.lastIndexOf('? '), cutAnswer.lastIndexOf('! '));
  return (lastStop > maxChars * 0.4 ? cutAnswer.slice(0, lastStop + 1) : cutAnswer).trim();
}
/**
 * Splits the text into sentences.
 *
 * @param text - Text to split.
 * @returns Array of sentences.
 */
function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 20);
}
/**
 * Checks the overlap between two sentences.
 *
 * @param a - First sentence.
 * @param b - Second sentence.
 * @returns Overlap percentage.
 */
// TODO: reuse from the session?
function checkSentenceOverlap(a: string, b: string): number {
  const _a = tokenize(a);
  const _b = tokenize(b);
  if (_a.size === 0 || _b.size === 0) return 0;

  let shared = 0;
  for (const t of _a) if (_b.has(t)) shared++;
  return shared / Math.max(_a.size, _b.size);
}
