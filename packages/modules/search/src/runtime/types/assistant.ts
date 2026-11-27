import type { QuestionAnsweringOutput } from '@huggingface/transformers';

import type { PromptConfidence } from './api';

/** Code output structure. */
type CodeOutput = { code: string; lang: string };
/**
 * Context meta structure.
 * Used to store context metadata within the model response.
 */
export type ContextMeta = {
  /** Context dump string. */
  contextDump: string;
  /** Paths to the content pages retrieved for the current turn only. */
  paths: string[];
  /** Cref(s) found in the context dump. */
  cref: (string | undefined)[];
  /** Resolved code blocks from the cref(s) found in the context dump. */
  code?: CodeOutput[];
  /** Remote model confidence, when available. */
  confidence?: PromptConfidence;
  /** Whether this turn shifted to a new topic compared to the chat session. */
  topicShift?: boolean;
  /** Retrieval prompt string passed to the embedding extractor for the current turn. */
  retrievalPrompt?: string;
  /** Prompt sent to the answer model (session-anchored, no synonym expansion). */
  generationPrompt?: string;
  /** Digest of the chat session. */
  digest?: string;
};
/**
 * Returns structured assistant output as an prompt answer array.
 * It's enriched with additional metadata about the context and code blocks.
 *
 * @template Answer - Model answer.
 */
export type AssistantOutput<Answer = string | null> = (Omit<Partial<QuestionAnsweringOutput>, 'answer'> & {
  answer: Answer;
  meta?: ContextMeta | undefined;
})[];
/**
 * Preparation status union for the Search Assistant.
 */
export type PreparationStatus = 'initialized' | 'finished' | 'rejected';
/** Public assistant preparation status, including the unset state. */
export type AssistantStatus = PreparationStatus | null;
