/** Dictionary for search and content processing. */
export type Dictionary = Record<string, string | string[] | RegExp | RegExp[] | Set<string>>;

export const dictionary = {
  // Single-word fillers ignored during shared-word comparison
  PROMPT_STOP_WORDS: new Set([
    'a',
    'an',
    'the',
    'is',
    'are',
    'do',
    'i',
    'you',
    'me',
    'to',
    'for',
    'in',
    'on',
    'with',
    'about',
    'and',
    'or',
  ]),
  // Common question phrases stripped before similarity comparison
  PROMPT_FILLER_PHRASES: [
    'how to',
    'how do i',
    'how do you',
    'how can i',
    'how can you',
    'what is',
    'what are',
    'what does',
    'can you',
    'can i',
    'tell me',
    'show me',
    'why is',
    'why does',
  ],
  // Short words ignored during shared-word comparison
  SHORTS:
    'the|a|an|or|but|of|in|on|to|it|and|nor|for|yet|so|either|neither|both|i|you|he|she|we|they|me|him|her|us|them|this|that|these|those|some|any|each|every|all|no|at|by|with|as|from|into|onto|upon|off|up|down|out|over|under|is|am|are|was|were|be|been|being|do|did|does|has|have|had|can|could|will|would|shall|should|may|might|must|great|you|we|they|he|she|it|there|here|that|what|who',
  // Extra stopwords for session retrieval tokenization (merged with SHORTS)
  SESSION_STOPWORDS: 'how|about|when|where|why|which|use|using',
  // Tokens ending in "s" that are not plurals — must not be stripped by singularize
  SESSION_NON_PLURALS: 'this|thus|alias|status|basis|analysis|canvas|series|species|news',
  // Brand / ultra-generic fillers that alone must not identify a topic
  SESSION_WEAK_TOKENS:
    'doclayer|nuxt|vue|vuehouse|docs|documentation|page|content|module|package|app|application|new|custom|own|basic|simple|dedicated|global|local|project|example|sample|main|test|minimal|template|demo|reference|doc|site|website|guide|platform|library|cli|api|sdk|sample|starter|scaffold|framework|workspace|repo|monorepo|setup|starter-kit|default|standard|skeleton|quickstart|boilerplate|initial|base|core|primary|secondary|first|second|third|case|instance|object|thing|file|files|folder|directory|my|your|their|his|her|quick|fast|old|modern|simple|top|bottom|above|below|ahead|behind|front|back|side|middle|end|start|way|ways|part|parts|kind|sort|bit|lot|lots|much|many|more|most|less|least|other|others|same|such|step|steps|properly|machine|machines|device|devices',
  // Follow-up prompts that clarify or narrow the prior question
  SESSION_CLARIFICATION:
    /^(what about|what if|how about|and |also |can you|more (specific|detail)|tell me more|that|it\b)/i,
  // Message-openers that indicate an incomplete follow-up fragment
  SESSION_FRAGMENT_START: /^(?:and|also|but|so|then|plus|or|what about|how about)\b/i,
  // Pronouns and deictics that refer back to the session topic (incl. locative "inside"/"here")
  SESSION_ANAPHORA: /\b(?:it|its|this|that|these|those|them|the same|one|another|inside|here)\b/i,
  /**
   * Generic type nouns after demonstratives ("this macro", "that helper") that name the
   * prior subject by category rather than introducing a new documentation topic.
   * Domain entities that often start a new facet (adapter, route, collection, ...) stay out.
   */
  SESSION_DEICTIC_NOUNS:
    'macro|function|method|helper|utility|util|hook|composable|class|type|interface|prop|props|feature|tool|thing|pattern|approach|snippet|sample|demo|example',
  // Prepositions that open elliptical follow-ups depending on the prior turn
  SESSION_ELLIPTICAL_PREPOSITIONS:
    'for|in|on|at|with|about|from|to|of|as|by|via|per|under|over|into|onto|upon|within|without|between|among|against|across|through|during|after|before|until|toward|towards|regarding|concerning|around|near|like|unlike|besides|instead|beyond|along|following|including|excluding|versus|vs|re|re:',
  // Intent-verb synonym groups for retrieval embedding diversity.
  SESSION_INTENT_SYNONYMS: [
    'build|create|add|implement|make',
    'configure|setup|adjust|tune|customize|customise',
    'install|setup|download|upgrade|update',
    'deploy|publish|host|release|launch',
    'extend|customize|customise|modify|enhance|tweak',
    'integrate|connect|link|embed',
    'use|using|utilize|apply|leverage',
    'enable|activate|start',
    'disable|deactivate|stop',
    'support|help|assist|guide',
    'test|validate|verify|check',
    'debug|diagnose|troubleshoot|trace',
    'find|search|locate|query',
    'explain|describe|define|outline',
    'remove|delete|uninstall|clear',
    'update|upgrade|patch|migrate',
    'show|display|render|list',
  ],
  // Interrogatives used in how-to / what-to action-verb stripping
  SESSION_WH_WORDS: 'how|what|where|when|why|which',
  // Helpers after WH words ("how to", "what about")
  SESSION_HOWTO_AUX: 'to|do|does|about',
  // Modal / copula verbs in "can I ..." constructions
  SESSION_MODALS: 'can|could|should|would|do|does|is|are',
  // Subjects after modals in how-to constructions
  SESSION_HOWTO_SUBJECTS: 'i|we|you|one',
  // WH openers that mark a short why-question (not an elliptical fragment)
  SESSION_WH_OPENERS: 'how|what|where|when|why|which|who',
  // Leading conjunctions stripped as conversational glue
  SESSION_LEAD_CONJUNCTIONS: 'and|also|but|so|then|plus|or',
  // Conjunctions that open a full follow-up question
  SESSION_SOFT_CONJUNCTIONS: 'and|also',
  // Soft continuation lead-ins (clarifications without and/also)
  SESSION_SOFT_LEADS:
    'what about|what if|how about|can you|show me|tell me|more (?:specific|detail)|tell me more|that|it\\b',
} satisfies Dictionary;

// Stopwords for session topic-overlap tokenization (SHORTS + session extras).
export const sessionStopwords = new Set<string>([
  ...dictionary.SHORTS.split('|'),
  ...dictionary.SESSION_STOPWORDS.split('|'),
]);
// Brand/product tokens ignored when deciding whether two prompts share a real topic.
export const sessionWeakTokens = new Set<string>(dictionary.SESSION_WEAK_TOKENS.split('|'));
// Non-plural tokens ending in "s" that singularize must leave untouched.
export const sessionNonPlurals = new Set<string>(dictionary.SESSION_NON_PLURALS.split('|'));
// Category nouns used with demonstratives ("this macro") — not new topic identity.
export const sessionDeicticNouns = new Set<string>(dictionary.SESSION_DEICTIC_NOUNS.split('|'));
// Preposition-led elliptical follow-up openers ("for content?", "in app.config?").
export const sessionEllipticalStart = new RegExp(`^(?:${dictionary.SESSION_ELLIPTICAL_PREPOSITIONS})\\b`, 'i');
// How-to / what-to action verb: "how to set ..." or "can I configure ...".
export const sessionHowtoActionVerb = new RegExp(
  `\\b(?:${dictionary.SESSION_WH_WORDS})\\s+(?:${dictionary.SESSION_HOWTO_AUX})\\s+([a-z][a-z-]*)\\b|\\b(?:${dictionary.SESSION_MODALS})\\s+(?:${dictionary.SESSION_HOWTO_SUBJECTS})\\s+([a-z][a-z-]*)\\b`,
  'i',
);
// Short why-question openers ("what's [this]?", "who ...?").
export const sessionWHOpener = new RegExp(`^(?:${dictionary.SESSION_WH_OPENERS})\\b`, 'i');
// Full standalone question openers ("how do I ...", "can I ...").
export const sessionStandaloneOpener = new RegExp(
  `^(${dictionary.SESSION_WH_WORDS}|${dictionary.SESSION_MODALS})\\b`,
  'i',
);
// Leading conjunctions stripped from conversational glue
export const sessionLeadConjunction = new RegExp(`^(?:${dictionary.SESSION_LEAD_CONJUNCTIONS})\\s+`, 'i');
// Conjunction-led full follow-ups ("and how to ...", "also ...")
export const sessionSoftConjunction = new RegExp(`^(?:${dictionary.SESSION_SOFT_CONJUNCTIONS})\\s+`, 'i');
// Soft clarification lead-ins ("what about ...", "tell me more")
export const sessionSoftLead = new RegExp(`^(?:${dictionary.SESSION_SOFT_LEADS})`, 'i');
// Intent verb = peer synonyms (including itself) for retrieval expansion and topic matching.
export const sessionIntentSynonyms = (() => {
  const synonyms = new Map<string, string[]>();
  for (const group of dictionary.SESSION_INTENT_SYNONYMS) {
    const verbs = [
      ...new Set(
        group
          .split('|')
          .map((verb) => verb.trim().toLowerCase())
          .filter((verb) => verb.length > 0 && !verb.includes(' ')),
      ),
    ];
    verbs.forEach((verb) => synonyms.set(verb, verbs));
  }
  return synonyms;
})();
