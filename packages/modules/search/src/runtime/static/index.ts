import type { DeepExclude, ModuleOptions } from '@vuehouse/dl-search/types';

// Exclusions for the AST Parser.
export const exclusions = {
  // AST (Abstract Syntax Tree) exclusions
  ast: ['/.navigation', '/.navigation.yml'],
  // Definitions (types) of the content block(s) (AST) that will be removed (entirely) from the content.
  def: [
    'style',
    'html',
    /* shiki inserts are located inside span blocks */ 'span',
    'dl-code',
    'dl-image',
    'thead',
    'th',
  ],
  // Tags that will be removed from the content
  tag: [
    // Native HTML elements
    'undefined',
    'style',
    'pre',
    'code',
    'blockquote',
    'html',
    'span',
    'input',
    'strong',
    'span',
    'template',
    'div',
    'p',
    'hr',
    'ul',
    'ol',
    'li',
    'img',
    'a',
    'em',
    'b',
    'i',
    'u',
    's',
    'br',
    'table',
    'thead',
    'tbody',
    'th',
    'tr',
    'td',
    // Custom DocLayer components
    'dl-callout',
    'dl-prompter',
    'dl-code',
    'dl-section',
    'dl-features-grid',
    'dl-heading',
    'dl-stepper',
    'dl-hero',
    'dl-format',
    'dl-hero-typeman',
    'dl-tooltip',
    'dl-image',
    'dl-newsletter',
    'dl-link',
    'dl-renderer',
    'dl-code-inline',
    'dl-code-i',
    // Nuxt components
    'nuxt-kbd',
  ],
  // Keep these tags in the content
  kic: ['template'],
  // Custom tags and inserts that will be removed from the content
  custom: {
    // only tags
    tag: [
      // `FeaturesGrid` component tags
      '{title}',
      '{description}',
      '{icon}',
      '{position}',
      '/strong/',
      '/i/',
      '/code/',
      '/br/',
      // `Renderer` component rendering reference tags
      'rref:',
    ],
    // tags with content inside
    content: ['icon', 'position'],
  },
} satisfies DeepExclude<ModuleOptions['exclusions'], undefined>;
// Paths for the operations.
export const paths = {
  // Public data path (dedicated to operations)
  publicData: 'public/.doclayer/data',
  // Public models path (dedicated to operations)
  publicModels: 'public/.doclayer/models',
  // In-app (built) public data path
  data: '/.doclayer/data',
  // In-app (built) public cref path
  cref: '/.doclayer/cref',
  // In-app (built) public models path
  models: '/.doclayer/models',
  // Local (in-module) data path
  _db: './runtime/data',
  // Local (in-module) AI path
  _ai: './runtime/ai',
  // Local (in-module) AI data path
  _aiData: './runtime/ai/data',
  // Local (in-module) models path
  _models: './runtime/ai/models',
  // Local (in-module) Hugging Face model download cache
  _cache: './.nuxt/doclayer/cache/models',
};
// File names for the public (Nuxt app) saved data.
export const fileNames = {
  content: '_content.json',
  contentCompressed: '_content.json.gz',
  vectors: '_vectors.json',
  vectorsCompressed: '_vectors.json.gz',
  test: 'st.txt',
};
// Model names / locations.
export const models = {
  search: 'search',
  embed: 'embed/allmini',
  allmini: 'embed/allmini',
  e5: 'embed/e5',
  custom: 'embed/custom',
  summary: 'summary',
} satisfies Record<'search' | 'embed' | 'allmini' | 'e5' | 'custom' | 'summary', string>;
/** Logger tag. */
export const loggerTag = '';

// Define internal cache values.
export const AI_STATUS_COOKIE_NAME: string = 'dl-search-status';
// AI build timestamp cookie name.
export const AI_BUILD_TS_COOKIE_NAME: string = 'dl-search-ts'; // ts stands for timestamp
// Define internal cache name values.
export const CACHE_STORE = {
  default: 'dl-default',
  content: 'dl-content',
  vectors: 'dl-vectors',
  modelEmbed: 'dl-model-embed',
  modelSearch: 'dl-model-search',
  remoteApi: 'dl-remote-api',
} as const;

/** Cache name key union. */
type CacheNameKey = keyof typeof CACHE_STORE;
/** Cache name union extracted from the cache store object. */
export type CacheName = (typeof CACHE_STORE)[CacheNameKey];

export * from './dict';
