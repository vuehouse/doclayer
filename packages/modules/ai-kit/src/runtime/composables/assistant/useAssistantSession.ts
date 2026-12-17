/// CAUTION: CLIENT SIDE ONLY
/// This file resolves client-side logic, it's not a part of the backend module generation.
/// It will be injected into the final statically generated app.

/**
 * Code intelligently merges context chunks and builds retrieval prompts to deliver the most relevant answers,
 * supporting a seamless, natural, and neutral conversation flow for the user.
 *
 * By default, this logic is purely algorithmic and is not AI-assisted; it may occasionally make errors
 * or provide incorrect context resolutions. On the other hand it appears as quite fast and efficient.
 *
 * Some examples described herein were provided for context; however, they reflect universal definitions.
 *
 * The collected logic is responsible for the following:
 *  - tracking the session state across turns
 *  - building the retrieval prompt
 *  - detecting standalone prompts
 *  - detecting session prompts
 *  - detecting topic shifts
 *  - detecting fragment starts
 *  - detecting elliptical follow-ups
 *  - detecting context continuations
 *  - detecting anaphoric (references/connections) continuations
 *  - detecting anchor necessity
 *  - detecting context dump continuation
 *
 * @preserve
 * @see {@link resolvePrompt `@vuehouse/dl-search`}
 */

import {
  dictionary,
  sessionDeicticNouns,
  sessionEllipticalStart,
  sessionHowtoActionVerb,
  sessionIntentSynonyms,
  sessionLeadConjunction,
  sessionNonPlurals,
  sessionSoftConjunction,
  sessionSoftLead,
  sessionStandaloneOpener,
  sessionStopwords,
  sessionWeakTokens,
  sessionWHOpener,
} from '../../static/dict';
import { clean } from '../../utils/text';

/**
 * Optional chat session state carried across follow-up turns.
 *
 * Used on the client to rewrite retrieval queries and merge prior context chunks.
 * Assistant answers are intentionally excluded - only user turns are tracked.
 */
export type AssistantSession = {
  /** Prior user turns only - never assistant answers. */
  priorPrompts: string[];
  /** `contextDump` from the previous turn. */
  priorContext: string;
  /** Content page paths that contributed to the previous turn's context. */
  priorPaths?: string[];
  /**
   * Confidence of the previous remote-model answer.
   *
   * When `low` or `cref_only`, retrieval is widened and prior context is more likely to be carried forward.
   */
  priorConfidence?: 'high' | 'medium' | 'low' | 'cref_only';
  /** Prior answer digest. */
  digest?: string;
};
/**
 * Knobs for session-anchored prompt building (retrieval vs generation).
 *
 * @see {@link buildRetrievalPrompt}
 * @see {@link buildGenerationPrompt}
 */
type SessionPromptOptions = {
  /**
   * When true, allow embedding the follow-up alone if it introduces its own topic nouns
   * (aspect narrowing). Generation should keep this `false` so anaphora keeps the root.
   *
   * @default true for retrieval, false for generation
   */
  aspectNarrow?: boolean;
  /**
   * When true, append intent-verb synonym peers to the prompt for embedding recall
   * (e.g. build → create/add/implement). Skip for generation to avoid noise.
   *
   * @default true for retrieval, false for generation
   */
  expandSynonyms?: boolean;
};

const { SESSION_CLARIFICATION, SESSION_FRAGMENT_START, SESSION_ANAPHORA } = dictionary;
// Minimum topical overlap (excluding brand/weak tokens) to treat prompts as the same topic.
// TODO: make it configurable from the module config (both)
const TOPIC_OVERLAP_THRESHOLD = 0.25;
// Looser threshold used only for context-dump continuation checks.
// const TOKEN_OVERLAP_THRESHOLD = 0.15;
// Max intent-synonym phrases appended to a retrieval embedding query.
const SYNONYM_EXPAND_LIMIT = 3;

/**
 * `useAssistantSession` composable
 *
 * Handles assistant session state and prompt building.
 *
 * @return Assistant session toolkit.
 * @knipignore
 */
export default function useAssistantSession() {
  return {
    detectTopicShift,
    resolveContextDump,
    buildRetrievalPrompt,
    buildGenerationPrompt,
    shouldMergePriorContext,
  };
}
/**
 * Shared session-anchoring for retrieval / generation prompts.
 *
 * @param prompt - Current user prompt.
 * @param priorPrompts - Earlier user prompts, oldest first.
 * @param priorContext - Prior retrieved context dump.
 * @param options.aspectNarrow - When true, allow embedding the follow-up alone (retrieval).
 *                               Generation should pass `false` so the model always sees the
 *                               root subject for anaphora.
 */
function resolveAnchoredPrompt(
  prompt: string,
  priorPrompts: string[] = [],
  priorContext?: string,
  options?: Pick<SessionPromptOptions, 'aspectNarrow'>,
): string {
  const promptIntent = resolveIntentPrompt(prompt);
  if (priorPrompts.length === 0) return promptIntent;

  const activeRootPrompt = resolveRootPrompt(priorPrompts);
  const linkedContext = checkContextContinuation(promptIntent, priorContext, activeRootPrompt);
  if (!linkedContext && !checkSessionPrompt(promptIntent, priorPrompts)) return promptIntent;
  if (!linkedContext && checkTopicShift(activeRootPrompt, promptIntent, priorPrompts, priorContext)) {
    return promptIntent;
  }
  // Aspect narrowing (retrieval only): embed follow-up alone when it brings its own topic nouns.
  // Pure deictics / fragments must keep the root. Category nouns after demonstratives ("this macro")
  // are not real new topics — keep the root.
  if (options?.aspectNarrow) {
    const followUpTopicKeys = extractTopicKeys(promptIntent).filter((key) => !sessionDeicticNouns.has(key));
    if (
      linkedContext &&
      followUpTopicKeys.length > 0 &&
      checkDistinctTopics(activeRootPrompt, promptIntent) &&
      checkStandalonePrompt(extractTopicConjunction(promptIntent)) &&
      !checkFragment(promptIntent)
    ) {
      return promptIntent;
    }
  }

  const rootPromptAnchor = resolveRetrievalPromptAnchor(priorPrompts, promptIntent, priorContext);
  return clean(`${rootPromptAnchor} ${promptIntent}`);
}
/**
 * Builds a session-anchored prompt, optionally expanding intent-verb synonyms.
 *
 * @param prompt - Current user prompt.
 * @param session - Chat session from the previous turn, if any.
 * @param options - {@link SessionPromptOptions} (`aspectNarrow`, `expandSynonyms`).
 */
function buildSessionPrompt(prompt: string, session?: AssistantSession, options?: SessionPromptOptions): string {
  const anchoredPrompt = resolveAnchoredPrompt(prompt, session?.priorPrompts ?? [], session?.priorContext, {
    aspectNarrow: options?.aspectNarrow,
  });
  return options?.expandSynonyms ? expandRetrievalPrompt(anchoredPrompt) : anchoredPrompt;
}
/**
 * Builds a retrieval prompt for the embedding extractor.
 *
 * Related follow-ups are usually anchored to the session root as `root` + `current`.
 * When the follow-up is only linked via prior retrieved context and targets different topic nouns
 * (aspect narrowing), the embedding query uses the follow-up alone so root nouns do not drown
 * retrieval - prior context is still merged for the model. Synonym peers are appended when
 * {@link SessionPromptOptions.expandSynonyms} is enabled (default).

 * @param prompt - Current user prompt.
 * @param session - Chat session from the previous turn, if any.
 * @param options - Override defaults (`aspectNarrow: true`, `expandSynonyms: true`).
 */
function buildRetrievalPrompt(prompt: string, session?: AssistantSession, options?: SessionPromptOptions): string {
  return buildSessionPrompt(prompt, session, {
    aspectNarrow: true,
    expandSynonyms: true,
    ...options,
  });
}
/**
 * Builds the prompt sent to the answer model (remote / local generator).
 *
 * Same session anchoring as retrieval, but by default:
 * - never aspect-narrows away the root (LLM needs the named subject for "this macro" / "it")
 * - never appends synonym expansion noise
 *
 * @param prompt - Current user prompt.
 * @param session - Chat session from the previous turn, if any.
 * @param options - Override defaults (`aspectNarrow: false`, `expandSynonyms: false`).
 */
function buildGenerationPrompt(prompt: string, session?: AssistantSession, options?: SessionPromptOptions): string {
  return buildSessionPrompt(prompt, session, {
    aspectNarrow: false,
    expandSynonyms: false,
    ...options,
  });
}
/**
 * Detects whether the current prompt starts a new topic relative to the chat session.
 *
 * @param prompt - Current user prompt.
 * @param priorPrompts - Earlier user prompts in the session, oldest first (excluding `prompt`).
 * @param priorContext - Retrieved context dump from the previous turn.
 * @returns `true` when the prompt should be treated as a new topic.
 */
function detectTopicShift(prompt: string, priorPrompts: string[], priorContext?: string): boolean {
  const cleanPrompt = clean(prompt);
  const splitPrompts = extractPrompts(cleanPrompt);
  // Check if there are no prior prompts, most likely a standalone prompt.
  if (priorPrompts.length === 0) {
    if (splitPrompts.length <= 1) return false;
    return checkDistinctTopics(splitPrompts.at(0)!, splitPrompts.at(-1)!);
  }

  const intentPrompt = resolveIntentPrompt(cleanPrompt);
  const rootPrompt = resolveRootPrompt(priorPrompts);
  // Prefer structural topic-shift over soft context glue
  if (checkTopicShift(rootPrompt, intentPrompt, priorPrompts, priorContext)) return true;
  if (checkContextContinuation(intentPrompt, priorContext, rootPrompt)) return false;
  // Anaphoric follow-ups ("... on top of it?") continue the thread even when topic nouns are weak/empty
  if (SESSION_ANAPHORA.test(intentPrompt)) return false;
  // Standalone prompts with no prompt-history link are a shift - unless prior context grounds them.
  if (
    !checkSessionPrompt(intentPrompt, priorPrompts) &&
    !checkContextContinuation(intentPrompt, priorContext, rootPrompt) &&
    checkStandalonePrompt(extractTopicConjunction(intentPrompt))
  ) {
    return true;
  }
  // Multi-question turns shift only when the last prompt is a real new topic — not a soft
  // clarification of the first ("how to build an adapter? can you show me the example?").
  if (
    splitPrompts.length > 1 &&
    intentPrompt === getLastPrompt(cleanPrompt) &&
    checkDistinctTopics(splitPrompts.at(0)!, intentPrompt) &&
    !checkSoftContinuation(intentPrompt, splitPrompts.at(0)!) &&
    !SESSION_ANAPHORA.test(intentPrompt)
  ) {
    return true;
  }
  return false; // No topic shift detected
}
/**
 * Returns the last prompt segment from a multi-prompt user prompt.
 *
 * @param prompt - User prompt.
 */
function getLastPrompt(prompt: string): string {
  return extractPrompts(prompt).at(-1)!;
}
/**
 * Whether prior retrieved context should be unioned with the new retrieval.
 * Related follow-ups always extend prior context; topic shifts start fresh.
 *
 * @param session - Chat session from the previous turn, if any.
 * @param prompt - Current user prompt; when provided, prior context is not carried across topic shifts.
 */
function shouldMergePriorContext(session: AssistantSession | undefined, prompt?: string): boolean {
  if (!session?.priorContext) return false;
  // Check if there are no prior prompts
  const priorPrompts = session.priorPrompts ?? [];
  if (!prompt || priorPrompts.length === 0) return true;

  const intentPrompt = resolveIntentPrompt(prompt);
  const rootPrompt = resolveRootPrompt(priorPrompts);
  // Explicit topic shifts never carry prior context - even if the dump shares soft tokens.
  if (checkTopicShift(rootPrompt, intentPrompt, priorPrompts, session.priorContext)) return false;
  if (checkContextContinuation(intentPrompt, session.priorContext, rootPrompt)) return true;
  if (!checkSessionPrompt(intentPrompt, priorPrompts)) return false;
  return true; // Context should be merged
}
// ---------------- RESOLVERS ---------------- //
/**
 * Resolves (merges) prior and newly retrieved context dump.
 *
 * Chunks are normalized, deduplicated, and subsumed duplicates are removed.
 * No chunk cap is applied - the full embedding-resolved payload is preserved.
 *
 * @param priorContext - Context dump from the previous turn.
 * @param newContext - Context chunk strings from the current retrieval pass.
 */
function resolveContextDump(priorContext: string, newContext: string[]): string {
  const resolvedContext: string[] = [];
  // Iterate over all context chunks
  [...priorContext.split('\n\n'), ...newContext].forEach((rawContextChunk) => {
    const cleanContextChunk = sanitize(rawContextChunk);
    if (!cleanContextChunk) return;
    // Leave if the context chunk is already in the resolved context
    const contextChunkKey = extractIdentifier(cleanContextChunk);
    if (resolvedContext.some((keptChunk) => extractIdentifier(keptChunk) === contextChunkKey)) return;
    // Leave if the context chunk is subsumed by another context chunk
    const prunedContext = resolvedContext.filter(
      (keptChunk) => !checkSubsumedIdentifier(extractIdentifier(keptChunk), contextChunkKey),
    );
    if (prunedContext.some((keptChunk) => checkSubsumedIdentifier(contextChunkKey, extractIdentifier(keptChunk)))) {
      return;
    }
    prunedContext.push(cleanContextChunk);
    resolvedContext.length = 0;
    resolvedContext.push(...prunedContext);
  });

  return resolvedContext.join('\n\n');
}
/**
 * Resolves multiple prompts into a single prompt.
 *
 * When a single prompt contains multiple prompts, function keeps the last prompt for retrieval
 * if it targets a different topic than the first.
 *
 * @param prompt - Raw current user prompt.
 * @returns Retrieval intent string (possibly narrowed to the last prompt).
 */
function resolveIntentPrompt(prompt: string): string {
  // Check if the prompt is a single prompt
  const cleanPrompt = clean(prompt);
  const prompts = extractPrompts(cleanPrompt);
  if (prompts.length <= 1) return cleanPrompt;
  // Check if the first prompt is distinct from the last prompt
  const firstPrompt = prompts.at(0)!;
  const lastPrompt = prompts.at(-1)!;
  if (checkDistinctTopics(firstPrompt, lastPrompt)) return lastPrompt;

  return cleanPrompt;
}
/**
 * Expands a retrieval prompt with intent-verb synonyms so embedding search covers wording diversity
 * (e.g. "how to build an adapter" also retrieves for create/add/implement adapter).

 * Randomly samples up to {@link SYNONYM_EXPAND_LIMIT} peers so larger dictionary groups stay useful
 * without bloating every embedding query.
 *
 * Applied only to the embedding query - the remote API still receives the raw user prompt.
 *
 * @param prompt - Retrieval prompt after intent resolution / session anchoring.
 * @returns Prompt plus synonym topic phrases when intent verbs are present.
 */
function expandRetrievalPrompt(prompt: string): string {
  // Expand from the latest question only so anchored roots do not pollute synonym phrases.
  const promptFocus = getLastPrompt(prompt) || prompt;
  const promptIntents = [...extractIntentTokens(promptFocus)];
  if (promptIntents.length === 0) return prompt;
  // Prefer trailing topic nouns (e.g. "adapter") - skip weak fillers and intent verbs.
  // Without a real topic noun, bare peers ("create", "add") or phrase leftovers ("top" from
  // "on top of it") pollute embeddings toward unrelated docs (e.g. CSS utilities).
  let topicTokens = extractTopicTokens(promptFocus);
  if (topicTokens.length === 0) topicTokens = extractTopicTokens(prompt);
  if (topicTokens.length === 0) return prompt;
  // Collect peer synonyms for the prompt intents (excluding the verbs already in the prompt)
  const inPromptSynonyms = new Set<string>();
  promptIntents.forEach((intent) => {
    (sessionIntentSynonyms.get(intent) ?? []).forEach((peerIntent) => {
      if (peerIntent !== intent) inPromptSynonyms.add(peerIntent);
    });
  });
  if (inPromptSynonyms.size === 0) return prompt;
  const topic = topicTokens.slice(-2).join(' ');
  const resolvedPhrases = randomize([...inPromptSynonyms], SYNONYM_EXPAND_LIMIT).map(
    (synonym) => `${synonym} ${topic}`,
  );
  return clean(`${prompt} ${resolvedPhrases.join(' ')}`);
}
/**
 * Resolves the root prompt of the active topic topic.
 *
 * Walks backward through prior turns and returns the most recent prompt that started a new topic,
 * not the first prompt in the entire session.
 *
 * @param priorPrompts - Earlier user prompts, oldest first.
 * @returns Root prompt for anchoring related follow-up retrieval queries.
 */
function resolveRootPrompt(priorPrompts: string[]): string {
  // Walk backward so the active topic root is the most recent topic shift, not the session opener.
  for (let index = priorPrompts.length - 1; index >= 0; index--) {
    const cleanPrompt = clean(priorPrompts[index]!);
    if (checkFragment(cleanPrompt)) continue;

    const previousPrompts = priorPrompts.slice(0, index);
    // Intent-narrow multi-question turns so dual topics never become a glued root.
    const intentPrompt = resolveIntentPrompt(cleanPrompt);
    const intentFocus = extractTopicConjunction(intentPrompt);
    if (previousPrompts.length === 0) return intentFocus;
    // Resolve the earlier root prompt, if exists, if detected as a topic shift.
    const earlierRoot = resolveSparePrompt(previousPrompts);
    if (checkTopicShift(earlierRoot, intentPrompt, previousPrompts)) return intentFocus;
    // Standalone prompts that introduce new topic nouns become the active root - but not
    // session-linked follow-ups ("how to initialize it?" after "what's [this]?").
    if (
      checkStandalonePrompt(intentFocus) &&
      extractTopicKeys(intentFocus).length > 0 &&
      checkDistinctTopics(earlierRoot, intentFocus) &&
      !checkSessionPrompt(intentPrompt, previousPrompts)
    ) {
      return intentFocus;
    }
  }
  // Return the first spare (non-fragment, non-anaphoric) prompt, intent-narrowed.
  return resolveSparePrompt(priorPrompts);
}
/**
 * Resolves the root prompt used when anchoring retrieval embeddings for a continuing topic.
 *
 * Prefers the session opener while the active topic has not shifted away from it; once a later
 * turn establishes a new topic (e.g. deploy after hero), follow-ups anchor to that active root.
 *
 * @param priorPrompts - Earlier user prompts, oldest first.
 * @param promptIntent - Current retrieval intent.
 * @param priorContext - Retrieved context dump from the previous turn.
 */
function resolveRetrievalPromptAnchor(priorPrompts: string[], promptIntent: string, priorContext?: string): string {
  const sessionRootPrompt = resolveSparePrompt(priorPrompts);
  const activeRootPrompt = resolveRootPrompt(priorPrompts);
  // Check if it's a topic shift to return the active root prompt
  if (checkTopicShift(sessionRootPrompt, promptIntent, priorPrompts, priorContext)) return activeRootPrompt;
  // Resolve session prompts against the active one to determinate the correct anchor
  if (activeRootPrompt !== sessionRootPrompt) {
    const continuesActiveTopic = !checkTopicShift(activeRootPrompt, promptIntent, priorPrompts, priorContext);
    if (continuesActiveTopic) {
      const recentTopicPrompt = resolveRecentTopicPrompt(priorPrompts);
      if (checkTopicShift(sessionRootPrompt, activeRootPrompt, priorPrompts, priorContext)) {
        // Check if the prompt is elliptical or an elliptical follow-up
        const elliptical = checkFragment(promptIntent) || checkEllipticalFollowup(promptIntent);
        if (!elliptical || activeRootPrompt === recentTopicPrompt) return activeRootPrompt;
      }
      if (
        checkFragment(promptIntent) ||
        checkEllipticalFollowup(promptIntent) ||
        (SESSION_ANAPHORA.test(promptIntent) && checkSessionPrompt(promptIntent, priorPrompts))
      ) {
        return recentTopicPrompt !== sessionRootPrompt ? recentTopicPrompt : activeRootPrompt;
      }
    }
  }
  // Final try: elliptical / true fragments narrow the most recent non-fragment turn
  // (e.g. "only these?" after "what built-in components it has?"). Short how/what + anaphora
  // questions are not fragments (see {@link checkFragment}), so they keep the session opener.
  if (checkFragment(promptIntent) || checkEllipticalFollowup(promptIntent)) {
    const recentThreadPrompt = resolveRecentTopicPrompt(priorPrompts);
    if (recentThreadPrompt !== sessionRootPrompt) return recentThreadPrompt;
  }

  return sessionRootPrompt;
}
/**
 * Resolves the most recent non-fragment user turn - used when elliptical follow-ups ("for content?") narrow
 * the latest topic without establishing a new {@link resolveRootPrompt} active root.
 *
 * @param priorPrompts - Earlier user prompts, oldest first.
 */
function resolveRecentTopicPrompt(priorPrompts: string[]): string {
  for (let index = priorPrompts.length - 1; index >= 0; index--) {
    const prompt = clean(priorPrompts[index]!);
    if (!checkFragment(prompt)) return resolveIntentPrompt(prompt);
  }
  return resolveSparePrompt(priorPrompts);
}
/**
 * Returns the first non-fragment prompt in the given history slice. Fragment starts with a pattern or
 * is an anaphoric continuation. Multi-question turns are narrowed via {@link resolveIntentPrompt}.
 *
 * @param priorPrompts - User prompts, oldest first.
 */
function resolveSparePrompt(priorPrompts: string[]): string {
  for (const prompt of priorPrompts) {
    if (checkFragment(prompt)) continue;
    return resolveIntentPrompt(clean(prompt));
  }
  return resolveIntentPrompt(clean(priorPrompts.at(0)!));
}
// ---------------- NORMALIZERS ---------------- //
/**
 * Strips meta records and normalizes whitespace in a text (context chunk).
 *
 * @param text - Raw text.
 *
 * TODO: use global meta sanitize function instead of custom one
 */
function sanitize(text: string): string {
  return clean(
    text.replace(
      /\[meta:(?:\s*(?:[a-zA-Z0-9_-]+="(?:\\.|[^"\\])*"(?:\s*[:,]\s*[a-zA-Z0-9_-]+="(?:\\.|[^"\\])*")*)?|\s*)\]/g,
      '',
    ),
  );
}
/**
 * Tokenizes text for session topic-overlap comparison.
 *
 * Applies light plural normalization, lowercasing, filters {@link sessionStopwords}, and includes
 * dot-path segments from backtick anchors.
 *
 * @param text - Input text.
 * @returns Deduplicated comparison tokens.
 */
// TODO: try to use global tokenizer instead of custom one
function tokenize(text: string): string[] {
  const tokens = clean(text)
    .toLowerCase()
    // replace all non-alphanumeric, non-hyphen, non-slash, non-space characters with a space
    .replace(/[^a-z0-9_\-./\s]/g, ' ')
    // split the text into tokens
    .split(/\s+/)
    // Drop stopwords before plural stripping so "this" never becomes "thi"
    .filter((token) => token.length >= 3 && !sessionStopwords.has(token))
    .map(singularizeToken)
    .filter((token) => token.length >= 3 && !sessionStopwords.has(token));
  return [
    ...new Set([
      ...tokens,
      ...extractAnchors(text).flatMap((anchor) => anchor.split(/[./\s]+/) /* splits on ., /, and spaces */),
    ]),
  ];
}
/**
 * Randomly samples up to `limit` items (Fisher–Yates shuffle).
 *
 * @param items - Candidate items.
 * @param limit - Maximum items to keep.
 * @see {@link https://en.wikipedia.org/wiki/Fisher%E2%80%93Yates_shuffle}
 */
function randomize<Item>(items: Item[], limit: number): Item[] {
  if (items.length <= limit) return items;
  // Create a memoized pool of items to shuffle
  const pool = [...items];
  // Shuffle the pool of items
  for (let index = pool.length - 1; index > 0; index--) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    const current = pool[index]!;
    pool[index] = pool[swapIndex]!;
    pool[swapIndex] = current;
  }
  return pool.slice(0, limit);
}
/**
 * Applies light plural normalization for overlap matching.
 * Helps with overlap matching by normalizing tokens to their singular form.
 *
 * @param token - Lowercased token from {@link tokenize}.
 * @returns Singular or normalized token form.
 */
function singularizeToken(token: string): string {
  // Non-plurals that end in "s" (see {@link sessionNonPlurals})
  if (sessionNonPlurals.has(token)) return token;
  // Check for plural forms and return the singular form
  if (token.endsWith('ies') && token.length > 4) return `${token.slice(0, -3)}y`;
  // Check for plural forms and return the singular form
  if (token.endsWith('s') && token.length > 3 && !token.endsWith('ss')) {
    const singular = token.slice(0, -1);
    if (singular.length >= 3) return singular;
  }
  return token;
}
// ---------------- EXTRACTORS ---------------- //
/**
 * Extracts a normalized comparison key for text deduplication.
 *
 * The identifier is used to determine if two texts are the same.
 *
 * @param text - Text/chunk to extract the identifier from.
 * @returns Lowercased identifier for comparison.
 */
function extractIdentifier(text: string): string {
  return sanitize(text).toLowerCase();
}
/**
 * Extracts individual prompts from a user prompt on `?` boundaries.
 *
 * @param text - User prompt.
 * @returns Prompt strings, each ending with `?`.
 */
function extractPrompts(prompt: string): string[] {
  return prompt
    .split(/(?<=\?)\s+/)
    .map((part) => clean(part))
    .filter(Boolean)
    .map((part) => (part.endsWith('?') ? part : `${part}?`));
}
/**
 * Collects unique inline-code identifiers from backtick anchors.
 * Backtick anchors are used to identify the potential context of a prompt.
 *
 * @param text - Text potentially containing `identifier` backtick anchors.
 * @returns Lowercased anchor strings in order of first appearance.
 */
function extractAnchors(text: string): string[] {
  const anchors = new Set<string>();
  // Iterate over all matches of the backtick anchor pattern
  text.matchAll(/`([^`]+)`/g).forEach((match) => {
    const anchor = clean(match.at(1)!);
    if (anchor) anchors.add(anchor.toLowerCase());
  });
  return [...anchors];
}
/**
 * Extracts primary intent tokens from a prompt (support, build, deploy, etc.).
 *
 * @param prompt - User prompt.
 * @returns Set of intent tokens found in the prompt.
 */
function extractIntentTokens(prompt: string): Set<string> {
  // Keep in sync with {@link sessionIntentSynonyms} keys from the dictionary.
  const intentVerbs = [...sessionIntentSynonyms.keys()].join('|');
  if (!intentVerbs) return new Set();
  // Extract the intent tokens from the prompt
  return new Set(
    [...prompt.toLowerCase().matchAll(new RegExp(`\\b(${intentVerbs})\\b`, 'gi'))].map((match) =>
      match.at(1)!.toLowerCase(),
    ),
  );
}
/**
 * Extracts topic nouns that identify a documentation topic.
 *
 * Structural only: drop stopwords/weak fillers, drop the how-to action verb when present,
 * drop known intent-synonym verbs. No domain word lists - trailing nouns carry identity.
 *
 * @param text - Prompt or context text.
 */
function extractTopicTokens(text: string): string[] {
  const remainder = extractTopicConjunction(text);
  let tokens = tokenize(remainder).filter(
    (token) => !sessionWeakTokens.has(token) && !sessionIntentSynonyms.has(token),
  );
  // Universal how-to / what-to verb strip: "how to set seo metadata" = seo, metadata
  const actionVerb = remainder.toLowerCase().match(sessionHowtoActionVerb);
  const verb = singularizeToken((actionVerb?.at(1) || actionVerb?.at(2) || '').toLowerCase());
  if (verb && tokens.length > 1) {
    const verbIndex = tokens.findIndex((token) => checkTokensMatch(token, verb));
    if (verbIndex >= 0) tokens = tokens.filter((_, index) => index !== verbIndex);
  }
  return tokens;
}
/**
 * Trailing topic keys used for identity (last up to two topic nouns).
 *
 * @param text - Prompt text.
 */
function extractTopicKeys(text: string): string[] {
  return extractTopicTokens(text).slice(-2);
}
/**
 * Extracts leading conjunctions used as conversational glue (`and`, `also`, ...).
 *
 * @param prompt - User prompt.
 * @returns Prompt without leading conjunctions.
 */
function extractTopicConjunction(prompt: string): string {
  return clean(prompt).replace(sessionLeadConjunction, '');
}
// ---------------- CHECKERS ---------------- //
/**
 * Checks whether two texts share at least one identical backtick anchor.
 *
 * @param a - Initial text.
 * @param b - Following text.
 * @returns Whether a shared `` `identifier` `` appears in both strings.
 */
function checkSharedAnchors(a: string, b: string): boolean {
  return extractAnchors(a).some((anchor) => extractAnchors(b).includes(anchor));
}
/**
 * Checks normalized lexical overlap between two texts.
 *
 * @param a - Initial text.
 * @param b - Following text.
 * @param options - When `topical` is true, brand/weak tokens (e.g. doclayer) are ignored.
 * @returns Ratio of shared tokens to the larger token set, in the range `[0, 1]`.
 */
function checkTokenOverlap(a: string, b: string, options?: { topical?: boolean }): number {
  const filter = options?.topical ? (token: string) => !sessionWeakTokens.has(token) : () => true;
  const _a = tokenize(a).filter(filter);
  const _b = tokenize(b).filter(filter);
  if (_a.length === 0 || _b.length === 0) return 0;
  // Calculate the number of shared tokens
  const sharedTokens = _a.filter((tokenA) => _b.some((tokenB) => checkTokensMatch(tokenA, tokenB))).length;
  return sharedTokens / Math.max(_a.length, _b.length);
}
/**
 * Topical overlap excluding brand/product weak tokens.
 *
 * @param a - Initial text.
 * @param b - Following text.
 */
function checkTopicalOverlap(a: string, b: string): number {
  return checkTokenOverlap(a, b, { topical: true });
}
/**
 * Whether two prompts share any trailing topic key.
 *
 * @param a - Initial text.
 * @param b - Following text.
 */
function checkTopicKeyOverlap(a: string, b: string): boolean {
  const _a = extractTopicKeys(a);
  const _b = extractTopicKeys(b);
  if (_a.length === 0 || _b.length === 0) return false;
  // Check if the keys are shared in the two texts
  return _a.some((keyA) => _b.some((keyB) => checkTokensMatch(keyA, keyB)));
}
/**
 * Checks overlap of topic nouns between two texts (excludes weak tokens and intent verbs).
 *
 * @param a - Initial text.
 * @param b - Following text.
 * @returns Ratio of shared topic tokens to the larger topic set, in `[0, 1]`.
 */
function checkTopicOverlap(a: string, b: string): number {
  // Extract the topic tokens from the two texts
  const _a = extractTopicTokens(a);
  const _b = extractTopicTokens(b);
  if (_a.length === 0 || _b.length === 0) return 0;
  // Compare the tokens of the two topics
  const sharedTopicSize = _a.filter((tokenA) => _b.some((tokenB) => checkTokensMatch(tokenA, tokenB))).length;
  return sharedTopicSize / Math.max(_a.length, _b.length);
}
/**
 * Checks fraction of the prompt's trailing topic keys that appear in prior context.
 *
 * @param prompt - Current user prompt.
 * @param context - Prior retrieved context dump.
 */
function checkTopicCoverage(prompt: string, context: string): number {
  const keys = extractTopicKeys(prompt);
  if (keys.length === 0) return 0;
  // Check if the keys are shared in the context
  const contextTokens = tokenize(context);
  const shared = keys.filter((key) => contextTokens.some((token) => checkTokensMatch(key, token))).length;
  return shared / keys.length;
}
/**
 * Compares two tokens for equality or plural forms (e.g. `tab` / `tabs`, `icon` / `icons`).
 *
 * Prefix matching is intentionally limited to plural suffixes so unrelated words such as
 * `tab` and `adapter` are (should be) never treated as related.
 *
 * @param a - First token.
 * @param b - Second token.
 * @returns `true` when tokens are equal or plural variants of each other.
 */
function checkTokensMatch(a: string, b: string): boolean {
  if (a === b) return true;
  // Check if the tokens are equal
  const [singularToken, pluralToken] = a.length <= b.length ? [a, b] : [b, a];
  if (singularToken.length < 3) return false;
  // Check if the tokens are plural variants of each other
  if (pluralToken === `${singularToken}s` || pluralToken === `${singularToken}es`) return true;
  // Check if the tokens are singular and plural variants of each other
  if (singularToken.endsWith('y') && pluralToken === `${singularToken.slice(0, -1)}ies`) return true;
  return false;
}
/**
 * Whether two prompts target clearly different topics.
 *
 * Universal rule: trailing topic keys (last nouns after stripping how-to verbs) must overlap.
 * No shared keys ⇒ distinct - independent of domain-specific word lists.
 *
 * @param a - First prompt.
 * @param b - Second/last prompt.
 * @returns `true` when the prompts should not share retrieval context.
 */
function checkDistinctTopics(a: string, b: string): boolean {
  if (checkSharedAnchors(a, b)) return false;
  const keysA = extractTopicKeys(a);
  const keysB = extractTopicKeys(b);
  if (keysA.length > 0 && keysB.length > 0) return !checkTopicKeyOverlap(a, b);
  // When a side has no keys, fall back to full topic-token / topical overlap
  if (checkTopicOverlap(a, b) > 0) return false;
  return checkTopicalOverlap(a, b) < TOPIC_OVERLAP_THRESHOLD;
}
/**
 * Checks whether the current prompt continues the same topic as the prior context dump.
 *
 * Continues only on structural signals: shared backticks, anaphora, or every trailing topic key
 * of the follow-up appearing in the dump while still matching the active root. Soft single-token
 * hits never glue unrelated standalone questions together.
 *
 * @param prompt - Current user prompt.
 * @param priorContext - Retrieved context dump from the previous turn.
 * @param rootPrompt - Active topic root; when set, distinct standalone follow-ups do not continue.
 * @returns `true` when the `prompt` should be treated as a related follow-up to the session.
 */
function checkContextContinuation(prompt: string, priorContext?: string, rootPrompt?: string): boolean {
  if (!priorContext || !clean(priorContext)) return false;

  const intentPrompt = resolveIntentPrompt(prompt);
  if (checkSharedAnchors(intentPrompt, priorContext)) return true;
  // Anaphoric continuations grounded in prior context
  if (SESSION_ANAPHORA.test(intentPrompt)) {
    const topics = extractTopicTokens(intentPrompt);
    if (topics.length === 0) return true;
    const contextTokens = tokenize(priorContext);
    if (topics.some((topic) => contextTokens.some((token) => checkTokensMatch(topic, token)))) return true;
  }
  // Every trailing topic key must appear in the dump (no partial soft hits)
  if (checkTopicCoverage(intentPrompt, priorContext) < 1) return false;
  // Distinct standalone questions are shifts even when keys accidentally appear in a large dump.
  const cleanPrompt = extractTopicConjunction(intentPrompt);
  if (
    rootPrompt &&
    checkStandalonePrompt(cleanPrompt) &&
    !SESSION_ANAPHORA.test(intentPrompt) &&
    checkDistinctTopics(rootPrompt, cleanPrompt)
  ) {
    return false;
  }
  return true;
}
/**
 * Detects incomplete follow-up fragments (opener phrases or short anaphoric continuations).
 *
 * Conjunction + a full standalone question (e.g. "and how to set seo metadata?") is not a fragment -
 * that is a new prompt that may still start with "and" for conversational flow.
 *
 * @param prompt - User prompt to inspect.
 * @returns `true` when the `prompt` reads as a fragment rather than a standalone prompt.
 */
function checkFragment(prompt: string): boolean {
  let cleanPrompt = clean(prompt);
  if (SESSION_FRAGMENT_START.test(cleanPrompt)) {
    cleanPrompt = extractTopicConjunction(cleanPrompt);
    // Full questions after "and/also" are real turns, not incomplete fragments
    // (e.g. "and where should I put this configuration?").
    if (checkStandalonePrompt(cleanPrompt)) return false;
    return true;
  }
  // Short anaphoric continuations ("only these?", "and that one?") — but not short how/what
  // questions ("how to install it?"), which are real turns even when under the standalone length floor.
  if (SESSION_ANAPHORA.test(cleanPrompt) && cleanPrompt.length < 64 && !checkStandalonePrompt(cleanPrompt)) {
    if (sessionWHOpener.test(cleanPrompt)) return false;
    return true;
  }
  // Elliptical clarifications that only make sense with the prior turn ("for content?", "in the config?")
  return checkEllipticalFollowup(cleanPrompt);
}
/**
 * Incomplete prepositional / short clarifications that depend on the prior turn,
 * e.g. "for content?", "in app.config?", "about collections?" - not full standalone questions,
 * so they must stay anchored to the active topic for retrieval.
 *
 * @param prompt - User prompt.
 */
function checkEllipticalFollowup(prompt: string): boolean {
  const cleanPrompt = clean(prompt);
  if (!cleanPrompt || checkStandalonePrompt(cleanPrompt)) return false;
  // Short why-questions are standalone openers, not elliptical fragments ("what's [this]?").
  if (sessionWHOpener.test(cleanPrompt) && cleanPrompt.endsWith('?')) return false;
  // Preposition-led fragments from {@link sessionEllipticalStart}
  if (sessionEllipticalStart.test(cleanPrompt)) return true;
  // Very short non-standalone replies ("the collection?", "custom one?")
  return cleanPrompt.length < 32 && tokenize(cleanPrompt).length <= 3;
}
/**
 * Clarifies soft continuations / lead-ins that continue the active topic ("what about X?", "and server-side?").
 *
 * Conjunction-led full questions without anaphora are only soft continuations when they still share
 * topic nouns with the root - otherwise e.g. "and how to set seo metadata?" after a "utility" question is a shift.
 *
 * @param prompt - Current user prompt.
 * @param rootPrompt - Active topic root, when available.
 */
function checkSoftContinuation(prompt: string, rootPrompt?: string): boolean {
  const cleanPrompt = clean(prompt);
  // "what about / how about / tell me more / ..." always soft-continue
  if (sessionSoftLead.test(cleanPrompt)) return true;
  if (checkFragment(cleanPrompt)) return true;
  // Conjunction-led full questions: continue only when topics still match the root
  if (sessionSoftConjunction.test(cleanPrompt)) {
    const remainder = extractTopicConjunction(cleanPrompt);
    if (checkStandalonePrompt(remainder) && !SESSION_ANAPHORA.test(cleanPrompt)) {
      if (!rootPrompt) return false;
      return !checkDistinctTopics(rootPrompt, remainder);
    }
    return true;
  }
  return SESSION_CLARIFICATION.test(cleanPrompt);
}
/**
 * Determines whether `prompt` continues the same documentation topic as the session history.
 *
 * Uses shared backtick anchors, follow-up heuristics, and lexical overlap against the full session,
 * the root prompt, and individual prior turns.
 *
 * @param prompt - Current user prompt.
 * @param priorPrompts - Earlier user prompts in the session.
 * @returns `true` when `prompt` should be treated as a related follow-up to the session.
 */
function checkSessionPrompt(prompt: string, priorPrompts: string[]): boolean {
  const sessionPrompts = priorPrompts.join(' ');
  const rootPrompt = resolveRootPrompt(priorPrompts);
  // Check for shared backtick anchors
  if (checkSharedAnchors(prompt, sessionPrompts)) return true;
  // Soft clarifications / true fragments continue the active topic
  if (checkSoftContinuation(prompt, rootPrompt)) return true;
  // Anaphora: pure deictics ("only these?", "and that one?") always continue.
  // Category nouns after demonstratives ("this macro", "that helper") still bind to the prior topic.
  // Real entity nouns ("this adapter") must still overlap the root or count as a shift —
  // except when the root itself has no topic keys (brand-only opener like "what is doclayer?"),
  // where "it" binds to that product thread even if the follow-up adds aspect nouns ("with npm").
  if (SESSION_ANAPHORA.test(prompt)) {
    const topicKeys = extractTopicKeys(prompt).filter((key) => !sessionDeicticNouns.has(key));
    if (topicKeys.length === 0) return true;
    // Non-standalone requests ("show me ... this macro") stay on-thread even with extra nouns
    if (!checkStandalonePrompt(extractTopicConjunction(prompt))) return true;
    if (extractTopicKeys(rootPrompt).length === 0) return true;
    return !checkDistinctTopics(rootPrompt, prompt);
  }
  // Require shared topic nouns, not just intent synonyms or weak fillers like "new".
  if (checkTopicOverlap(prompt, sessionPrompts) >= TOPIC_OVERLAP_THRESHOLD) return true;
  if (checkTopicOverlap(prompt, rootPrompt) >= TOPIC_OVERLAP_THRESHOLD) return true;
  if (priorPrompts.some((prior) => checkTopicOverlap(prompt, prior) >= TOPIC_OVERLAP_THRESHOLD)) return true;
  if (clean(prompt).length < 64 && checkTopicOverlap(prompt, sessionPrompts) > 0) return true;
  // Prompt is not related to the session
  return false;
}
/**
 * Whether the prompt is a self-contained prompt (not a short fragment, e.g. "and ...").
 *
 * @param prompt - User prompt.
 * @returns `true` for full prompts such as "how do I build a new ...?".
 */
function checkStandalonePrompt(prompt: string): boolean {
  const cleanPrompt = clean(prompt);
  return sessionStandaloneOpener.test(cleanPrompt) && cleanPrompt.length >= 20;
}
/**
 * Whether `innerText` text is fully contained in `outerText` and is strictly shorter.
 *
 * @param innerText - Candidate subsumed text.
 * @param outerText - Potentially larger text.
 * @returns `true` when `innerText` should be dropped in favour of `outerText`.
 */
function checkSubsumedIdentifier(innerText: string, outerText: string): boolean {
  return innerText.length > 0 && innerText.length < outerText.length && outerText.includes(innerText);
}
/**
 * Detects when the latest prompt starts a new topic instead of continuing the session root.
 *
 * @param rootPrompt - First substantive prompt in the session.
 * @param prompt - Current retrieval intent (user prompt).
 * @param priorPrompts - Full prior user history (used to detect facet continuations).
 * @param priorContext - Retrieved context dump from the previous turn.
 * @returns `true` when `prompt` should not be anchored to `rootPrompt`.
 */
function checkTopicShift(rootPrompt: string, prompt: string, priorPrompts: string[], priorContext?: string): boolean {
  // Grounded in prior retrieved context = same topic even if wording differs from root.
  // Soft context hits are ignored when the follow-up is a distinct standalone topic.
  if (checkContextContinuation(prompt, priorContext, rootPrompt)) return false;
  // Soft clarifications / true fragments / anaphora continue the topic
  if (checkSoftContinuation(prompt, rootPrompt) || SESSION_ANAPHORA.test(prompt)) return false;
  // Conjunction lead-ins must not block standalone detection ("and how to set seo metadata?")
  const shiftPrompt = extractTopicConjunction(prompt);
  if (!checkStandalonePrompt(shiftPrompt)) return false;
  // Allow facet continuations when a prior turn shares a real topic nouns.
  // This is intent-narrowing: if a previous turn covered multiple topics (e.g. "install ...? build ...?"),
  // follow-ups will only maintain links with the relevant topic facet rather than all previous topics.
  if (priorPrompts.some((prior) => checkTopicOverlap(shiftPrompt, resolveIntentPrompt(prior)) > 0)) return false;
  // Check for distinct topics
  return checkDistinctTopics(rootPrompt, shiftPrompt);
}
