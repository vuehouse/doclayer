import type { pipeline as Pipeline } from '@huggingface/transformers';
import type { Resolver, useLogger } from '@nuxt/kit';
import type { Nuxt } from '@nuxt/schema';

import type {
  DeepNonNullable,
  NumberRange,
  PromptApiRequestBody,
  PromptApiResponseSuccess,
} from '@vuehouse/dl-search/types';

/** Hugging Face pipeline options. */
export type HuggingFacePipelineOptions = Parameters<typeof Pipeline>[2];
/** Logger, set by the module. */
export type Logger = ReturnType<typeof useLogger>;

/**
 * Unset handler.
 *
 * @private
 */
declare const _UNSET: unique symbol;
/** Unset type. */

type UNSET = typeof _UNSET;

/**
 * `dl-search` module configuration options.
 *
 * @see {@link https://doclayer.dev/docs/search/configuration}
 */
export type ModuleOptions<DebugExtended extends boolean | UNSET = UNSET> = {
  /**
   * Build timestamp of the module.
   *
   * @private
   */
  readonly _buildTimestamp?: number;
  /**
   * The content collections to process.
   *
   * @default ['docs']
   * @see {@link https://doclayer.dev/docs/search/configuration#collections}
   */
  collections?: string[];
  /**
   * Search Assistant configuration.
   *
   * @see {@link https://doclayer.dev/docs/search/configuration#assistant}
   */
  assistant?: {
    /**
     * Whether the Assistant is enabled.
     *
     * @default false
     * @see {@link https://doclayer.dev/docs/search/configuration#assistantenabled}
     */
    enabled?: boolean;
    /**
     * Whether to use provided context meta from the assistant message.
     *
     * @default true
     * @see {@link https://doclayer.dev/docs/search/configuration#assistantcontextmeta}
     */
    contextMeta?: boolean;
    /**
     * Whether to use the fully precised context for the Assistant.
     *
     * When values for `contextTopK` or `contentTopK` set to higher number precising the context may significantly
     * increase the resolution time. Be careful as the background task may hang the application too.
     *
     * @default false
     * @see {@link https://doclayer.dev/docs/search/configuration#assistantprecisecontext}
     */
    preciseContext?: boolean;
    /**
     * Number of top (best ranked) context chunks to use for the answer.
     *
     * When `extractContextFrom` is set to `page` this has no effect.
     *
     * Higher values improve recall but increase computation.
     * It is not recommended to set this value above 5, as performance may degrade noticeably.
     * Maximum value is 10.
     *
     * @default 3
     * @see {@link https://doclayer.dev/docs/search/configuration#assistantcontexttopk}
     */
    contextTopK?: NumberRange<1>;
    /**
     * Number of top (best ranked) content sections to consider during coarse retrieval.
     *
     * When `extractContextFrom` is set to `page`, it might pick many pages for the resolution. This leads to the mixed
     * context dump and can increase its variety. By default up to 3 pages will be included with the context.
     *
     * Higher values improve recall but increase computation / token use.
     * It is not recommended to set this value above 5, as performance may degrade significantly.
     * Maximum value is 10.
     *
     * @default 3
     * @see {@link https://doclayer.dev/docs/search/configuration#assistantcontenttopk}
     */
    contentTopK?: NumberRange<3>;
    /**
     * How retrieved hits are expanded into the model context dump.
     *
     * - `section` — use ranked section chunks only (legacy / smaller payloads).
     * - `page` — rank by section, then deliver each winning page as its full flattened sections
     *            so sibling facts stay available. Context (page body) will be limited to the top `contextTopK`.
     *
     * @default 'section'
     * @see {@link https://doclayer.dev/docs/search/configuration#assistantextractsourcefrom}
     */
    extractContextFrom?: 'section' | 'page';
    /**
     * Whether to extract code from the context or the answer.
     *
     * If the remote model is properly instructed, it should provide the code reference along with the answer,
     * correctly injected within the answer context. If undefined code references will not be extracted.
     *
     * @default undefined
     * @see {@link https://doclayer.dev/docs/search/configuration#extractcodefrom}
     */
    extractCodeFrom?: 'context' | 'answer';
    /**
     * Model to use for the Assistant.
     *
     * @throws Not operational as for now - TBA.
     * @see {@link ModelConfig}
     * @see {@link https://doclayer.dev/docs/search/configuration#assistantmodel}
     */
    model?: ModelConfig;
    /**
     * Embeddings configuration.
     *
     * @default undefined
     * @see {@link https://doclayer.dev/docs/search/configuration#embedding}
     */
    embedding?: {
      /**
       * Embedding model name/type to use.
       *
       * @default 'e5'
       * @see {@link https://doclayer.dev/docs/search/configuration#embedding}
       */
      model: 'allmini' | 'e5' | 'custom';
    };
  };
  /**
   * AST parser exclusions.
   *
   * All of the special characters, tags, definitions, etc. that should be excluded from the AST parser.
   *
   * @default undefined
   * @see {@link Exclusions}
   * @see {@link https://doclayer.dev/docs/search/configuration#exclusions}
   */
  exclusions?: Exclusions | (() => Exclusions);
  /**
   * Number of module iterations (parsing content and building static assets).
   *
   * To avoid running the module (generating assets) each time templates are generated,
   * the module will run a given number of times.
   *
   * @default { current: 0, total: 1 }
   * @see {@link https://doclayer.dev/docs/search/configuration#iterations}
   */
  iterations?: {
    /**
     * Current number of module iterations.
     * Should stay unchanged.
     *
     * @default 0
     * @private
     */
    current: number;
    /**
     * Total number of module iterations.
     * It will react each time templates will be regenerated, until it reaches the total value.
     *
     * @default 1
     */
    total: number;
  };
  /**
   * Whether to enable debug mode.
   *
   * @see {@link https://doclayer.dev/docs/search/configuration#debug}
   */
  debug?: [DebugExtended] extends [UNSET] ? DebugOptions : DebugOptions | boolean;
  /**
   * Record mode for the module.
   *
   * Defines if the module should record (save) the content Collections to files as AST(s) (parsed & raw).
   *
   * @default false
   * @private
   */
  readonly record?: boolean;
};
/** Debug options. */
type DebugOptions = {
  /**
   * While `debug.parser` (required) is disabled, mint mode (`mint`) is on, reporting issues only once.
   *
   * @default false
   * @private
   */
  mint?: boolean;
  /**
   * Enable debug mode for the AST building process.
   *
   * @default false
   */
  parser?: boolean;
  /**
   * Enable debug mode for the Assistant process.
   *
   * @default false
   */
  assistant?: boolean;
  /**
   * Whether to compress the content & embeddings.
   *
   * @default false
   */
  compression?: boolean;
};

/** Type of AI model. */
type ModelTypeRecord = { type: 'local' | 'dl' | 'custom' | 'remote' };
/** AI model type discriminator. */
type ModelType = ModelTypeRecord['type'];
/** Type alias indicating which model type(s) require a configuration object. */
type ModelTypeRequired = 'dl';
/**
 * Helper type for ensuring a given type extends ModelBaseConfig.
 *
 * @template T - The type to check.
 */
type ModelBaseConfigStrictCheck<T extends { type: ModelType }> = T extends { type: infer U extends ModelType }
  ? U extends ModelTypeRequired
    ? T extends { config: infer C }
      ? undefined extends C
        ? never
        : T
      : never
    : T
  : never;
type ModelBaseConfigCheck<T extends { type: ModelType }> = [T] extends [ModelBaseConfigStrictCheck<T>] ? T : never;
export type RemoteModelHandler = (requestBody: PromptApiRequestBody) => Promise<PromptApiResponseSuccess>;
/** Resolved non-nullable assistant options. */
export type AssistantOptions = DeepNonNullable<ModuleOptions>['assistant'];
/** Type of AI model configuration. */
export type ModelConfig = ModelBaseConfigCheck<
  | {
      type: 'local';
      /**
       * Local model configuration.
       *
       * @default undefined
       * @requires `type` to be set to `local`
       */
      config?:
        | {
            /**
             * Number of answers to return from the Assistant.
             *
             * Must be an integer in the range of 1 to 5.
             *
             * @default 1
             */
            answerCount?: NumberRange<1, 5>;
            /**
             * Whether to process the answer with the question-answering model.
             *
             * If `false`, the Assistant will return the raw answer from the content context comparison algorithm.
             *
             * @default true
             */
            modelProcessedAnswer?: boolean;
            /**
             * Whether to extract richest answer from the Assistant search.
             *
             * It will be ignored if `answerCount` set to `1`.
             *
             * @default undefined
             */
            extractRichestAnswer?: boolean;
          }
        | undefined;
    }
  | {
      /**
       * Resolves answers through `dl.adapters.assistant` from `app.config.ts`.
       *
       * Register an assistant adapter with `defineDoclayerAdapter`.
       * The adapter receives `{ prompt, context }` after local retrieval. For secrets, have the adapter
       * call a server route.
       *
       * @see {@link https://docs.doclayer.com/docs/search/configuration#assistantmodeltyperemote}
       * @see {@link https://docs.doclayer.com/docs/adapters}
       */
      type: 'remote';
    }
  | {
      type: 'dl';
      /**
       * DocLayer AI model configuration.
       *
       * @requires `type` to be set to `dl`
       */
      config: {
        /** Endpoint of the remote API handling the model to use. */
        endpoint: `https://${string}/api` | `http://localhost:${number}/api` | `http://127.0.0.1:${number}/api`;
        /** First stage API signature. Used only to config the request origin. */
        token: string;
      };
    }
  | {
      /**
       * @deprecated for now as unused
       */
      type: 'custom';
      /**
       * Custom model configuration.
       *
       * @deprecated
       */
      config?: HuggingFacePipelineOptions;
    }
>;
/**
 * Exclusions for the AST parser.
 */
export type Exclusions = {
  /**
   * AST exclusions for the AST parser.
   *
   * Excluding content entries with the following paths.
   *
   * @default ['.navigation', '.navigation.yml']
   */
  ast?: string[];
  /**
   * AST block definition (name) exclusions for the AST parser.
   *
   * Entirely excluding AST blocks (along with its inner content) with the following definitions (names).
   * Mostly, these are code-related tags that are extracted by the `cref` internal algorithm.
   *
   * Example: `pre`, `code`, `blockquote`, `html`, `style`, `dl-code`, `dl-renderer`, etc.
   */
  def?: string[];
  /**
   * AST block name (tag) exclusions for the AST parser.
   *
   * Excluding all of the AST block names (tags) (like `style`, `html`, `span`, etc.).
   * Content inside these blocks is not excluded.
   */
  tag?: string[];
  /**
   * Makes conditional check for in-content tags. Leave these untouched.
   *
   * @default ['template']
   */
  kic?: string[];
  /**
   * Custom Markdown tag exclusions for the AST parser.
   *
   * These exclusions are related to the internal custom Markdown notations used along the content components.
   * Mostly these should be untouched.
   */
  custom?: {
    /**
     * Custom tags (defined along with the Markdown content) to exclude.
     *
     * Example: `/strong/`, `/code/`
     *
     * @default undefined
     */
    tag: string[];
    /**
     * Content to exclude between these custom tags (define along with the Markdown content).
     *
     * @default undefined
     */
    content: string[];
  };
};

/** Node File System */
type NodeFS = typeof import('node:fs/promises');
/** JSON5 initializer */
type JSON5 = typeof import('json5');
/** Module internal server dependencies. */
export type ModuleDependencyGraph = {
  // Nuxt Internals
  nuxt: Nuxt;
  logger: Logger;
  resolvePath: Resolver['resolve'];
  // Node-sql-parser
  Parser: typeof import('node-sql-parser').Parser;
  // Data (JSON) Handlers
  parse: JSON5['parse'];
  stringify: JSON5['stringify'];
  jsonrepair: typeof import('jsonrepair').jsonrepair;
  // Using custom merger as defu initializes twice?
  defu: typeof import('../utils/tools').mergeConfigs;
  // Node FS Promises APIs
  copyFile: NodeFS['copyFile'];
  readFile: NodeFS['readFile'];
  writeFile: NodeFS['writeFile'];
  appendFile: NodeFS['appendFile'];
  cp: NodeFS['cp'];
  rm: NodeFS['rm'];
  stat: NodeFS['stat'];
  mkdir: NodeFS['mkdir'];
  readdir: NodeFS['readdir'];
  gzip: typeof import('node:zlib').gzip;
};
/** Module runtime configuration. */
// TODO [next]: provide types
export type GenericFunction = (...args: any[]) => any;
export type ModuleRuntimeConfig = {
  useAsyncData?: GenericFunction;
  assistant?: GenericFunction;
};
/** Locale public runtime configuration. */
export type LocaleRuntimeConfig = {
  default?: unknown;
};
