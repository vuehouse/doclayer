import type { Dictionary } from '@vuehouse/dl-search/types';

export const dictionary = {
  EXTENSIONS:
    'js|ts|md|json|yml|yaml|css|scss|html|vue|txt|pdf|docx|png|jpg|jpeg|gif|svg|webp|mp3|mp4|avi|mov|zip|tar|gz|tgz|exe|dll|bat|sh|cjs|mjs|jsx|tsx|csv|xml|mdx|lock|conf|ini|env|log|rb|py|go|rs|php|java|c|cpp|h|hpp|swift|kt|dart|pl|r|sql|db|sqlite',
  COMMANDS: 'cleanup|build|dev|lint|predev|prebuild|prepare|stub|prepack|publish|docs|dl|module',
  SHORTS:
    'the|a|an|or|but|of|in|on|to|it|and|nor|for|yet|so|either|neither|both|i|you|he|she|we|they|me|him|her|us|them|this|that|these|those|some|any|each|every|all|no|at|by|with|as|from|into|onto|upon|off|up|down|out|over|under|is|am|are|was|were|be|been|being|do|did|does|has|have|had|can|could|will|would|shall|should|may|might|must|great|you|we|they|he|she|it|there|here|that|what|who',
  CONJUNCTIONS: 'to|from|in|on|by|with|as|and|or',
  CODEBLINGS:
    'required|default|optional|type|name|description|key|property|argument|parameter|option|field|prop|slot|event|method|directories|modules|artifacts|files|folders|standards|rules|order|types|example|syntax|options|settings|properties|variables|utilities|slots|methods|parameters|arguments|fields|keys|values|conventions|guidelines|practices|requirements|steps|items|components|adapters|features|columns|headers|markers|paths|labels|titles|sections|blocks|pages|layouts|routes|links|icons|scripts|styles|themes|tests|docs|guides|samples|demos|templates|variants|versions|tasks|issues|details|overviews|summaries|introductions|appendices|glossaries|indexes|tables|figures|diagrams|lists|menus|navs|panels|dialogs|modals|tooltips|callouts|badges|cards|grids|notes|monorepo|behavior|maintain|always|define|include|remarks|consistency|reference|compiler|documentation|contribution|repository|metadata|turborepo|unexpected|primitive|separately|initializations|composables|structure|performance|optimization|application|implementation|integration|preparation|initialization|composition|accessibility|availability|reliability|scalability|flexibility|modularity|simplicity|complexity|readability|reusability|testability|debugging|deployment|development|production|environment|dependencies|workspace|packages|pipelines|workflows|organizations|permissions|authentication|authorization|credentials|functions|classes|interfaces|generics|helpers|handlers|listeners|observers|providers|consumers|producers|factories|builders|parsers|processors|generators|validators|formatters|transformers|converters|serializers|deserializers|loaders|readers|writers|fetchers|senders|receivers|transmitters',
  STARTERS:
    'Whether|Optional|Human-readable|Browser|Special|Path|Additional|Controls|Determines|Comma-separated|Label|Placeholder|Tooltip|Position|Grid|Handles|Type|Value|Maximum|Minimum|Custom|Inline|Image|Alternative|Whether the|Whether to|As|However|But|So|And|In|For|When|While|Then|Or|Because|If|Moreover|Therefore|Also|Otherwise|Next|Afterward|Thus|Consequently|Finally|Additionally|Since',
  TERMS:
    'On the other hand|For example|For instance|Meanwhile|Similarly|Nonetheless|Nevertheless|Instead|Conversely|Accordingly|Subsequently|Likewise|Alternatively|Overall|Furthermore',
  // prettier-ignore
  STEMS: [
      /\bi\s+(ternal)/gi,                     // internal, internals
      /\bi\s+(dex\w*)/gi,                     // index, indexing, indexed
      /\bi\s+(cluding)/gi,                    // including, included, include
      /\bi\s+(stall\w*)/gi,                   // install, installed, installation
      /\bi\s+(troduc\w*)/gi,                  // introduce, introduced, introduction
      /\bi\s+(clud[ea]d?|clud(?:es|ing)?)/gi, // clude, cluded, includes
      /\bi\s+(tegr\w*)/gi,                    // integrate, integrated, integration
      /\bi\s+(stanc\w*)/gi,                   // instance, instances
      /\bi\s+(telligen\w*)/gi,                // intelligent
      /\bi\s+(side)\b/gi,                     // inside
    ],
  // end-prettier-ignore
  CONFIGS: [
    'app.config.ts',
    'app.config.js',
    'nuxt.config.ts',
    'nuxt.config.js',
    'vite.config.ts',
    'vite.config.js',
    'tsconfig.json',
    'jsconfig.json',
  ],
  TABLE_HEADERS: [
    'name type default description',
    'type key default description',
    'name key type default description',
    'property type default description',
    'argument type default description',
    'type default required',
    'type description',
    'name description',
    'name value description',
    'parameter type description',
    'argument type description',
    'option type default description',
    'field type default description',
    'prop type default description',
    'slot name description',
    'event name description',
    'method name type description',
    'method type description',
    'property description',
  ],
  DOMAINS: [
    'com',
    'org',
    'net',
    'io',
    'co',
    'uk',
    'us',
    'de',
    'fr',
    'jp',
    'cn',
    'au',
    'ca',
    'edu',
    'gov',
    'mil',
    'dev',
    'app',
    'tech',
    'info',
  ],
  PLACEHOLDERS: ['__CODE_DOLLAR__'],
  // Single-word assistant leaks that belong in prose, not `<code>`.
  INLINE_PROSE_LEAKS: 'your|yours|its|their|them|there|here|this|that',
  // Extra stopwords for session retrieval tokenization (merged with SHORTS)
  SESSION_STOPWORDS: 'how|about|when|where|why|which|use|using',
  // Brand / ultra-generic fillers that alone must not identify a topic
  SESSION_WEAK_TOKENS:
    'doclayer|nuxt|vue|vuehouse|docs|documentation|page|content|module|package|app|application|new|custom|own|basic|simple|dedicated|global|local|project|example|sample|main|test|minimal|template|demo|reference|doc|site|website|guide|platform|library|cli|api|sdk|sample|starter|scaffold|framework|workspace|repo|monorepo|setup|starter-kit|default|standard|skeleton|quickstart|boilerplate|initial|base|core|primary|secondary|first|second|third|case|instance|object|thing|file|files|folder|directory|my|your|their|his|her|quick|fast|old|modern|simple',
  // Follow-up prompts that clarify or narrow the prior question
  SESSION_CLARIFICATION: /^(what about|how about|and |also |can you|more (specific|detail)|tell me more|that|it\b)/i,
  // Message-openers that indicate an incomplete follow-up fragment
  SESSION_FRAGMENT_START: /^(?:and|also|but|so|then|plus|or|what about|how about)\b/i,
  // Pronouns and deictics that refer back to the session topic
  SESSION_ANAPHORA: /\b(?:it|its|this|that|these|those|them|the same|one|another)\b/i,
  /**
   * Intent-verb synonym groups for retrieval embedding diversity.
   * Groups may be larger — expansion randomly samples up to 3 peers per query.
   * Single tokens only (multi-word phrases never match prompt tokenization).
   */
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
} satisfies Dictionary;
