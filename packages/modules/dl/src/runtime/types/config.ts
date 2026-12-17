// @ts-nocheck :: TODO: fix dependency circularity issue
import type { ModuleOptions as NuxtIconOptions } from '@nuxt/icon';
import type { AppConfigInput } from '@nuxt/schema';
import type { PromptAsyncDataResponse } from '@vuehouse/dl-search/types';
import type { ModuleOptions as LLMOptions } from 'nuxt-llms';
import type { BundledLanguage, BundledTheme } from 'shiki/bundle/web';
import type {
  KeyPartial,
  Letter,
  LooseAutocomplete,
  NavLink,
  NavLinks,
  PathMap,
  Prettify,
  Primitive,
  PrimitiveRecord,
} from '.';

import type { DefineDoclayerModule } from '../../module';

/**
 * All the DocLayer module-specific configuration.
 *
 * Intended for use in the `dl` property of the `AppConfig` (`app.config.ts`).
 *
 * @template KeysToMakeOptional - Specific keys to be made required or optional based on the `IsOptional` condition.
 * @template IsOptional - Whether all properties are required (`true`) or optional (`false`).
 * @template IsModule - Whether to determine if the configuration comes from the module or the application.
 * @see {@link AppConfig}
 */
type DocLayerConfig<
  KeysToMakeOptional extends DocLayerConfigKeys = '_meta',
  IsOptional extends boolean = true,
  IsModule extends boolean = true,
> = KeyPartial<
  {
    /**
     * DocLayer internal metadata.
     * This object is for internal use only and should not be configured by the User.
     *
     * @private
     */
    readonly _meta: {
      /**
       * DocLayer domain.
       *
       * @default "doclayer.dev"
       */
      readonly domain: `${string}.${string}`;
      /**
       * DocLayer tag (name).
       *
       * @default "doclayer"
       */
      readonly tag: string;
      /**
       * DocLayer version.
       * Comes from the `@vuehouse/dl` package.
       */
      readonly version: string;
      /**
       * Nuxt metadata.
       * Used to set version compatibility consistency.
       */
      readonly nuxt: { version: string; compatibility: `${number}.x` | `${number}.${number}.x` };
    };
    /**
     * DocLayer adapters.
     *
     * These are used to extend internal functionalities with dynamic data fetching.
     * They can also be used to connect to external sources of data or services.
     *
     * @see {@link https://doclayer.dev/docs/adapters}
     * @see {@link Adapters}
     */
    adapters?: Adapters & AdapterRecord;
    /**
     * DocLayer components configuration.
     *
     * Currently only `DlCode` is configured globally.
     *
     * @see {@link https://doclayer.dev/docs/components}
     * @see {@link Components}
     */
    components: Components;
    /**
     * Transformers used across the app.
     * Can be used to transform code blocks or content before rendering.
     *
     * @see {@link https://doclayer.dev/docs/guidelines/configuration#dltransformers}
     */
    transformers: Transformers;
    /**
     * Map of content document paths.
     * Mapped by the collection, used within the `DlLink` component.
     *
     * Required if `DlLink` component is used.
     *
     * @see {@link https://doclayer.dev/docs/guidelines/configuration#dlpathmap}
     * @default undefined
     */
    pathMap: PathMap;
    /**
     * Locales, URL prefixes, and the locale switcher.
     *
     * The default locale stays unprefixed. Other locales use a first path segment such as `/de`.
     * With only the default locale configured, the switcher stays hidden.
     *
     * @default { default: 'en', locales: [{ code: 'en', label: 'English' }], cookie: 'dl-locale', untranslated: 'fallback' }
     * @see {@link Locale}
     */
    locale?: Locale;
    /**
     * Application internal UI config.
     */
    ui: Partial<{
      /**
       * Color mode.
       *
       * @default "dark"
       * @see {@link https://doclayer.dev/docs/guidelines/configuration#dluicolormode}
       */
      colorMode: 'dark' | 'light' | 'system';
      /**
       * Whether to show the Header on the Landing Page.
       *
       * @default true
       * @see {@link https://doclayer.dev/docs/guidelines/configuration#dluiheader}
       */
      header: boolean;
      /**
       * Header logo path.
       * The default path is relative to the `public` directory.
       * Replace logo with the same name and extension to avoid changing this configuration.
       *
       * @default "/logo.webp"
       * @see {@link https://doclayer.dev/docs/guidelines/configuration#dluiheaderlogopath}
       */
      headerLogoPath:
        | `/${string}`
        | {
            light: `/${string}`;
            dark: `/${string}`;
            fallback?: `/${string}`;
          };
      /**
       * Header logo width. Defined in rem's.
       *
       * @default "[x]rem"
       * @see {@link https://doclayer.dev/docs/guidelines/theming#css-variables}
       * @see {@link https://doclayer.dev/docs/guidelines/configuration#dluiheaderlogowoidth}
       */
      headerLogoWidth: `${string}rem` | 'auto';
      /**
       * Header logo height. Defined in rem's.
       *
       * @default "[x]rem"
       * @see {@link https://doclayer.dev/docs/guidelines/theming#css-variables}
       * @see {@link https://doclayer.dev/docs/guidelines/configuration#dluiheaderlogoheight}
       */
      headerLogoHeight: `${string}rem` | 'auto';
      /**
       * Header navigation icons size. Defined in rem's.
       *
       * @default "[x]rem"
       * @see {@link https://doclayer.dev/docs/guidelines/theming#css-variables}
       * @see {@link https://doclayer.dev/docs/guidelines/configuration#dluiheadericonsize}
       */
      headerIconSize: `${string}rem`;
      /**
       * Whether to reverse order of the Header icons.
       *
       * @default undefined
       * @see {@link https://doclayer.dev/docs/guidelines/configuration#dluiheadericonreverse}
       */
      headerIconsReverse: boolean;
      /**
       * Whether to reverse order of the Header links.
       *
       * @default undefined
       * @see {@link https://doclayer.dev/docs/guidelines/configuration#dluiheadernavreverse}
       */
      headerNavReverse: boolean;
      /**
       * Whether to reverse order of the Footer links.
       *
       * @default undefined
       * @see {@link https://doclayer.dev/docs/guidelines/configuration#dluifooternavreverse}
       */
      footerNavReverse: boolean;
      /**
       * Whether to show the preview tooltip in the page navigation.
       *
       * @default true
       * @see {@link https://doclayer.dev/docs/guidelines/configuration#dluinavpreview}
       */
      navPreview: boolean;
      /**
       * Whether to truncates page navigation title.
       *
       * @default true
       * @see {@link https://doclayer.dev/docs/guidelines/configuration#dluitruncatepagenavigationtitle}
       */
      truncatePageNavigationTitle: boolean;
      /**
       * Whether to truncates page navigation description.
       *
       * @default true
       * @see {@link https://doclayer.dev/docs/guidelines/configuration#dluitruncatepagenavigationdescription}
       */
      truncatePageNavigationDescription: boolean;
    }>;
    /**
     * Header navigation (middle section) links.
     *
     * @see {@link https://doclayer.dev/docs/guidelines/configuration#dlheadernav}
     */
    headerNav: {
      links: NavLinks;
    };
    /**
     * Header right-side navigation icons (links).
     *
     * @see {@link https://doclayer.dev/docs/guidelines/configuration#dlheadericons}
     */
    headerIcons: {
      links: Exclude<NavLink, '_overwrite'>[];
    };
    /**
     * Footer navigation links.
     *
     * @see {@link https://doclayer.dev/docs/guidelines/configuration#dlfooternav}
     */
    footerNav: {
      links: NavLinks;
    };
    /**
     * Options exposed to interact with dedicated plugin handling the LLMs Module.
     *
     * @see {@link https://doclayer.dev/docs/guidelines/internals#nuxtllms}
     * @see {@link https://doclayer.dev/docs/guidelines/configuration#dlllms}
     * @see {@link https://github.com/nuxt-content/nuxt-llms/blob/main/src/runtime/types.ts#L21}
     */
    llms: Omit<LLMOptions, 'sections'> & { sections?: LLMOptions['sections'] | undefined };
    /**
     * SEO metadata.
     *
     * @see {@link https://doclayer.dev/docs/guidelines/configuration#dlmeta}
     * @see {@link https://doclayer.dev/docs/guidelines/defining-metadata}
     * @see {@link https://nuxt.com/docs/4.x/api/composables/use-head}
     */
    meta: Meta;
    /**
     * Schema.org metadata.
     *
     * @see {@link https://doclayer.dev/docs/guidelines/configuration#dlschemaorg}
     * @see {@link https://doclayer.dev/docs/guidelines/defining-metadata}
     * @see {@link https://nuxt.com/modules/schema-org}
     * @see {@link https://schema.org}
     */
    schemaOrg: SchemaOrg;
    /**
     * Globally accessible static data that can be used within the content Markdown (`.md`) files.
     *
     * Use `$doc.customProperty` to retrieve the data.
     *
     * @see {@link https://doclayer.dev/docs/guidelines/configuration#dlindocdata}
     */
    inDocData: Record<string, Primitive | PrimitiveRecord<any>>;
  } & Flags,
  KeysToMakeOptional,
  IsOptional,
  IsModule
>;
/** Keys of the DocLayer primary config. */
export type DocLayerConfigKeys = keyof DocLayerConfig;
/**
 * App (in-module) Config. Contains all in-app configuration.
 *
 * Intended for use in the `app.config.ts` of the DocLayer-based app.
 * Can be extended by the user as needed with `defineDoclayerAppConfig` macro.
 * The config is fully typed - hover over any property (or template) to see its description and requirements.
 *
 * @see {@link defineDoclayerAppConfig}
 * @see {@link NuxtUI}
 * @template Refer to {@link DocLayerConfig}
 */
export interface AppConfig<
  KeysToMakeOptional extends DocLayerConfigKeys = DocLayerConfigKeys,
  IsOptional extends boolean = true,
  IsApp extends boolean = true,
> {
  /**
   * DocLayer configuration.
   *
   * @see {@link https://doclayer.dev/docs/guidelines/configuration}
   */
  dl: DocLayerConfig<KeysToMakeOptional, IsOptional, IsApp>;
  /**
   * Nuxt UI configuration options.
   *
   * Represents the structure for customizing Nuxt UI components.
   * Narrows the default configuration for better type inference.
   *
   * @see {@link https://ui.nuxt.com/docs/getting-started}
   */
  ui: NuxtUI;
  /**
   * Nuxt Icon module configuration.
   */
  icon?: NuxtIconOptions;
}
/**
 * Sets initial pre-module AppConfig.
 */
export type InitialAppConfig = typeof import('../config/app.server').default;
/**
 * DocLayer module-based config / options.
 * Configuration is optional.
 */
export type ModuleOptions = {
  /**
   * Whether to run the module in development mode.
   *
   * @see {@link https://doclayer.dev/docs/guidelines/installation#isdev}
   * @default false
   */
  isDev: boolean;
  /**
   * Base timeout used across the app.
   *
   * @see {@link https://doclayer.dev/docs/guidelines/installation#basetimeout}
   * @default 500
   */
  baseTimeout: number;
  /**
   * Whether to enable debug mode.
   * This will log additional information to the console, during dev or build mode(s).
   *
   * Potentially to be extended in the future.
   *
   * @see {@link https://doclayer.dev/docs/guidelines/installation#debug}
   * @default false
   */
  // TODO [next]: add more granular debug options
  debug: boolean;
  /**
   * Whether to convert `.markdownlint.js` into `.markdownlint.json` during prepare.
   * Enables markdownlint-cli usage (JSON + `--rules`) from the app's JS markdownlint config.
   *
   * @see {@link https://doclayer.dev/docs/guidelines/internals#markdownlint}
   * @default true
   */
  mdlConvert: boolean;
  /**
   * DocLayer experimental features.
   *
   * @see {@link https://doclayer.dev/docs/guidelines/installation#experimental}
   * @default undefined
   */
  experimental: Partial<{
    /**
     * Whether to enable LLM-based summary for the `llms.txt` file.
     *
     * @see {@link https://doclayer.dev/docs/guidelines/configuration#experimentalllmsummary}
     * @default false
     */
    llmSummary: boolean;
    /**
     * Whether to enable internal DocLayer modules execution.
     *
     * @see {@link https://doclayer.dev/docs/guidelines/configuration#experimentalmodules}
     * @default false
     * @experimental
     */
    modules: boolean;
  }>;
  /**
   * Internal DocLayer modules initialization.
   * Available only when the `experimental.modules` flag is on.
   *
   * Relies on the `defineDoclayerModule` macro to initialize the module.
   *
   * @see {@link https://doclayer.dev/docs/advanced/modules}
   * @see {@link https://doclayer.dev/docs/utilities/macros#definedoclayermodule}
   * @see {@link DefineDoclayerModule}
   * @example
   * ```ts
   * modules: [
   *   (defineDoclayerModule) => defineDoclayerModule({
   *     meta: { name: 'my-module' },
   *     setup: async (kit, context) => {
   *       console.log('my-module initialized');
   *     },
   *   }),
   * ],
   */
  modules?: Array<(defineDoclayerModule: DefineDoclayerModule) => ReturnType<DefineDoclayerModule>>;
  /**
   * Whether to sanitize HTML.
   * Linked with `utilSafeHTML` to assure safe HTML rendering across the codebase.
   *
   * @see {@link https://doclayer.dev/docs/guidelines/installation#senatizehtml}
   * @see {@link https://doclayer.dev/docs/utils/utilities#utilsafehtml}
   * @default true
   */
  sanitizeHTML: boolean;
  /**
   * Whether to prepare the application root directory before module run.
   * Enables initialization and cleanup routines for the root director before running module logic.
   *
   * If set to `true`, components and configs will be automatically added to the application on each run.
   * If set to `false`, these files will not be added, allowing you to use custom entry points.
   *
   * Can be also set granularly per assets group.
   *
   * @see {@link https://doclayer.dev/docs/guidelines/installation#rootprep}
   * @default true
   */
  rootPrep:
    | {
        /**
         * Whether to prepare the application components (`app.vue`, `error.vue`) before module run.
         * Enables initialization and cleanup routines for the components before running module logic.
         *
         * @default true
         * @next one-time add/prepare flow
         */
        components: boolean;
        /**
         * Whether to prepare the application configs (`content.config.ts`) before module run.
         * Enables initialization and cleanup routines for the configs before running module logic.
         *
         * @default true
         */
        configs: boolean;
        /**
         * Whether to prepare the application public assets (`public`) before module run.
         * Enables initialization and cleanup routines for the public assets before running module logic.
         *
         * @default true
         */
        public: boolean;
      }
    | boolean;
  /**
   * Shared components list, inferred from the auto-generated map.
   *
   * @internal
   * @see {@link https://doclayer.dev/docs/components/renderer#usage}
   */
  sharedComponents: {
    // @ts-ignore :: Since this file is generated at runtime and may not be recognized by the TS compiler initially.
    list: (typeof import('#build/doclayer/sc-map.json') & Record<string, string>) | Record<string, string>;
  };
  /**
   * Whether to strip prompts from the final rendered markup.
   *
   * @see {@link https://doclayer.dev/docs/guidelines/installation#stripprompts}
   * @default true
   */
  stripPrompts: boolean;
  /**
   * Serialized adapter configuration mirrored onto Nitro `runtimeConfig`.
   *
   * Used by serverless isolates (e.g. Vercel functions) that do not share Nuxt `globalThis`.
   * Callbacks such as `body` are omitted and rehydrated from `app.config` on the server.
   *
   * @internal
   */
  adapterData?: Record<string, Record<string, unknown>>;
};
/**
 * Meta information for the runtime configuration.
 * @see {@link https://doclayer.dev/docs/guidelines/configuration#dlmeta}
 * @see {@link https://doclayer.dev/docs/guidelines/defining-metadata}
 * @see {@link https://nuxt.com/docs/4.x/api/composables/use-head}
 */
export type Meta = Partial<
  Record<
    | 'title'
    | 'description'
    | 'keywords'
    | 'author'
    | 'robots'
    | 'tag'
    | 'locale'
    | `og:${string}`
    | `twitter:${string}`,
    string
  >
>;
/**
 * Runtime configuration.
 * Used to extend the runtime configuration with the module options.
 */
export type RuntimeConfig = {
  /** Meta information for the runtime configuration. */
  $meta: {
    nitro?: Partial<{
      outputDir?: string;
      publicDir?: string;
    }>;
  };
  dl: ModuleOptions;
  public: {
    locale?: Locale;
    baseUrl: string;
    meta: Meta;
  };
};

/**
 * List of built-in DocLayer adapter types.
 *
 * Can be extended with the custom adapter types as needed.
 * Used to identify supported integrations adapters.
 */
export type AdapterID =
  | 'newsletter-resend'
  | 'newsletter-substack'
  | 'newsletter-custom'
  | 'assistant-custom'
  | 'analytics-google'
  | 'analytics-custom'
  | 'analytics-posthog'
  | 'csm-custom'
  | 'effect-custom'
  | `${string}-custom`;
/**
 * Default adapter context record.
 */
type AdapterContextInput = Record<string, string> | undefined;
type AdapterContextRecord<Input extends AdapterContextInput = AdapterContextInput> = {
  config: Record<string, string>;
  input: Input;
};
/**
 * Context object passed to a DocLayer adapter, containing both the adapter's configuration
 * and the runtime input. The `config` field provides the static configuration for the adapter instance,
 * and the `input` field contains runtime data (such as user-submitted form fields).
 *
 * @see {@link https://doclayer.dev/docs/adapters}
 */
export type AdapterContext<T extends AdapterContextRecord = AdapterContextRecord> = {
  config: Prettify<AdapterConfig<T>>;
  input: AdapterContextRecord<T['input']>['input'];
};
/**
 * Global configuration object for a DocLayer adapter.
 * Record of string values (e.g., API keys, inbox addresses, etc.).
 * Optionally, the configuration can include a `body` function, which takes a `AdapterContext`
 * and outputs a string (commonly used for serializing payloads such as JSON strings).
 *
 * @see {@link https://doclayer.dev/docs/adapters}
 */
export type AdapterConfig<T extends AdapterContextRecord = AdapterContextRecord<T['input']>> = T['config'] & {
  body?: AdapterRequestBody<T>;
};
/**
 * Represents the API Request body function for an adapter.
 * It's a callback getting the adapter context and returning the API Request body.
 *
 * @param context - Adapter context.
 * @returns API Request body.
 * @see {@link https://doclayer.dev/docs/adapters}
 */
export type AdapterRequestBody<T extends AdapterContext<AdapterContextRecord> = AdapterContextRecord> = (context: {
  input: AdapterContext<T>['input'];
  config: Prettify<Omit<AdapterContext<T>['config'], 'body'>>;
}) => string;
/**
 * Data structured response returned by an adapter.
 */
export type AdapterResponse = (Record<string, unknown> & object) | void;
/**
 * Callable shape of `useAsyncData` as passed in from the app (`#imports`).
 *
 * Must not be `typeof import('nuxt/app').useAsyncData`: that interface is a different overload set
 * than `#imports` / `#app/composables/asyncData`, so passing the real composable fails assignability.
 * Method-parameter bivariance accepts either source.
 */
export type AdapterUseAsyncData = {
  bivariance(key: string, handler: (...args: any[]) => Promise<any>, opts?: any): any;
}['bivariance'];
/**
 * Return type of `defineDoclayerAdapter`.
 *
 * Kept as an interface so declaration emit can name it from the macro return type without call-site helpers.
 */
export interface AdapterInfer<Context extends AdapterContext = AdapterContext, Response = AdapterResponse> {
  (
    id: AdapterID,
    config: AdapterConfig<Context> & Partial<Pick<AdapterContext<Context>['config'], 'body'>>,
  ): (
    input?: Context['input'] | Record<keyof Context['input'], string>,
    useAsyncData?: AdapterUseAsyncData,
  ) => import('nuxt/app').AsyncData<Response, import('nuxt/app').NuxtError | undefined>;
}
/**
 * Open map of adapter callables, including custom keys.
 *
 * Parameters are bivariant so an adapter with a narrower `input`, such as `{ email: string }`, can be stored
 * on this index. The default context input is `Record<string, string> | undefined`, and `keyof` of that union
 * is `never`, which collapses the slot's input to `{}`.
 */
type _Adapter = {
  bivariance(
    input?: AdapterContextInput,
    useAsyncData?: AdapterUseAsyncData,
  ): import('nuxt/app').AsyncData<any, import('nuxt/app').NuxtError | undefined>;
}['bivariance'];
type AdapterRecord = {
  [key: string]: _Adapter | _Adapter[];
};
/**
 * Input inference for adapter(s).
 *
 * Since the adapter is loaded through the application, and the module uses a general type,
 * the module can't infer the config and input types properly. To correctly type components
 * that use adapters, it's necessary to predefine the config and input types here.
 *
 * Within the application the adapter interface is inferred properly providing user-defined adapter types.
 *
 * @see {@link https://doclayer.dev/docs/adapters#building-a-new-adapter}
 */
type AdapterInputProvider<Context extends AdapterContext, Response = AdapterResponse> = ReturnType<
  AdapterInfer<Context, Response>
>;
/** Custom, generic adapter. */
type CustomAdapter = AdapterInputProvider<{ config: Record<string, string>; input: Record<string, string> }>;
/** Single analytics adapter type. Can be handles as an array. */
type AnalyticsAdapter = AdapterInputProvider<{ config: Record<string, string>; input: undefined }, AdapterResponse>;
/** Adapter(s) interface. */
export interface Adapters {
  /**
   * Newsletter adapter.
   *
   * Adapter dedicated to handle newsletter subscriptions for the `DlNewsletter` component.
   */
  newsletter?: AdapterInputProvider<{ config: Record<string, string>; input: { email: string } }, AdapterResponse>;
  /**
   * Analytics adapter.
   *
   * Adapter dedicated to handle analytics within the application. Can be defined as an array.
   */
  analytics?: AnalyticsAdapter | AnalyticsAdapter[];
  /**
   * Assistant adapter.
   *
   * Used when Search Assistant `model.type` is `'remote'`. Receives retrieved `{ prompt, context }`.
   *
   * @see {@link https://doclayer.dev/docs/search/configuration#assistantmodeltyperemote}
   */
  assistant?: AdapterInputProvider<
    { config: Record<string, string>; input: { prompt: string; context: string } },
    PromptAsyncDataResponse['data']
  >;
  /**
   * Custom adapter.
   *
   * Used to register a custom adapter.
   *
   * @see {@link https://doclayer.dev/docs/adapters#building-a-new-adapter}
   * @disabled Temporarily disabled to avoid conflicts with the new adapter system.
   */
  [adapter: string]: CustomAdapter | CustomAdapter[];
}
/**
 * Locale routing and switcher configuration.
 *
 * The default locale is unprefixed. Other locales use a URL prefix such as `/de/docs/guide`.
 * The switcher stays hidden while `locales` lists only the default locale.
 */
export type Locale = {
  /**
   * Locale used when the URL has no locale prefix.
   *
   * @default 'en'
   */
  default: string;
  /**
   * Locales this site can render.
   *
   * @default [{ code: 'en', label: 'English' }]
   */
  locales: {
    /**
     * BCP 47 code. An ISO 639-1 language, or that language plus a short region.
     *
     * @example 'en'
     * @example 'pt-BR'
     */
    code: string;
    /**
     * Label shown in the locale switcher.
     *
     * @example 'English'
     */
    label: string;
  }[];
  /**
   * Cookie name that stores the selected locale.
   *
   * @default 'dl-locale'
   */
  cookie?: LooseAutocomplete<`dl-${string}`>;
  /**
   * Behavior when the active locale has no translation slot.
   * `fallback` renders the default slot. `strict` leaves that block empty.
   *
   * @default 'fallback'
   */
  untranslated?: LooseAutocomplete<'fallback' | 'strict'>;
};
/**
 * Allowlist written to `.nuxt/doclayer/locale.json`.
 *
 * @private
 */
export type LocaleRegistry = {
  /**
   * Allowlisted locale codes, including the default.
   *
   * @default ['en']
   */
  codes: string[];
  /**
   * Switcher labels keyed by locale code.
   *
   * @default { en: 'English' }
   */
  labels: Record<string, string>;
  /**
   * Locale configuration.
   *
   * @see {@link Locale}
   */
  config: Locale;
};
/** Components interface. */
export type Components = Partial<{
  /**
   * `DlCode` component configuration.
   *
   * @see {@link https://doclayer.dev/docs/components/code#configuration}
   */
  DlCode: Partial<{
    /**
     * File extension to icon mapping.
     *
     * @see {@link https://doclayer.dev/docs/guidelines/internals#nuxticon}
     * @see {@link https://doclayer.dev/docs/components/code#extensionicons}
     * @see {@link https://icon-sets.iconify.design}
     */
    extensionIcons: Record<LooseAutocomplete<'default'>, string>;
    /**
     * Shiki highlighter config.
     * Web bundle is used by default.
     *
     * The configuration has been slightly adjusted for simplification and to improve integration with `DlCodeHighlighter`.
     *
     * @see {@link Highlighter}
     * @see {@link https://shiki.style/guide/install#usage}
     */
    highlighter: Prettify<Highlighter>;
    /**
     * Maximum (initial) height of the component's container.
     *
     * @default "[x]rem"
     */
    maxHeight: `${string}rem`;
    /**
     * Whether to lazy-load the component.
     *
     * @default false
     */
    lazy: boolean;
  }>;
}>;
/**
 * Shiki highlighter config.
 * Web bundle is used by default.
 *
 * The configuration has been slightly adjusted for simplification and to improve integration with `DlCodeHighlighter`.
 *
 * @see {@link https://shiki.style/guide/install#usage}
 */
export type Highlighter = Prettify<{
  /**
   * Languages loaded to be highlighted (parse).
   *
   * @see {@link https://shiki.style/languages#languages}
   * @default ['sh','bash','html','xml','md','mdc','markdown','vue','yml','ts','typescript','js','json','css','scss','php']
   */
  langs: BundledLanguage[];
  /**
   * Theme definition(s) for light & dark mode.
   *
   * @see {@link https://shiki.style/themes}
   * @default {light:'github-light',dark:'github-dark'}
   */
  themes: {
    light: BundledTheme;
    dark: BundledTheme;
  };
}>;
/** Transformers interface. */
export type Transformers = Partial<{
  /**
   * Code blocks transformer. Used by the `DlCode` component and Shiki highlighter.
   *
   * Default: Escaping code closed within `[[ esc ]]...[[ /esc ]]` tags (spaces added to avoid escaping).
   *
   * @param code - Code (AST string) to transform.
   * @returns Transformed code.
   */
  code: (code: string) => string;
  /**
   * Content transformer(s). Used to transform content before and after rendering.
   * Used by the `utilCodeTransformer` utility and `contentTransform` Module.
   *
   * @param content - Content object to transform (`post` & `pre`).
   * @returns Transformed content.
   */
  content: {
    /**
     * Transforms Markdown string with given mods; before generating it to AST.
     *
     * @param content - Markdown to transform.
     * @returns Transformed Markdown.
     */
    pre: (content: string) => string;
    /**
     * Transforms AST string with given mods; before rendering to HTML.
     *
     * @param content - AST to transform.
     * @returns Transformed AST.
     * @see {@link https://doclayer.dev/docs/utils/utilities#utilCodeTransformer}
     */
    post: (content: string) => string;
  };
}>;
/** Schema.org metadata interface. */
export type SchemaOrg = Partial<{
  /**
   * Predefined language.
   * Accordingly to the BCP 47 standard.
   *
   * @see {@link https://www.rfc-editor.org/info/bcp47}
   * @example 'en', 'de', 'es'
   */
  inLanguage: `${Letter}${Letter}`;
  /**
   * Publisher data.
   *
   * @see {@link https://schema.org/publisher}
   */
  publisher: {
    /**
     * Publisher type. Either `Organization` or `Person`.
     */
    '@type': 'Organization' | 'Person';
    /**
     * Publisher name.
     */
    name: string;
    /**
     * Publisher website URL.
     * Validated to the `https` protocol.
     */
    url: `https://${string}`;
  };
}>;
/** Internal flags interface. */
type Flags = {
  /**
   * DocLayer internal flags.
   * This object is for internal use only and should not be configured by the User.
   *
   * @private
   */
  _flags?: {
    footerClaim: boolean;
  };
};
/** Nuxt UI configuration interface. */
type NuxtUI = Partial<{
  colors: {
    primary: string;
  };
  /**
   * Base configuration for the UI container element.
   */
  container: Record<'base', string>;
  /**
   * Toast variants customization.
   */
  toast: {
    variants: {
      color: Record<'success', Record<'icon' | 'progress', string>>;
    };
  };
}> &
  AppConfigInput['ui'];
