// @ts-nocheck :: TODO: fix dependency circularity issue
import type { AdapterConfig, AdapterID, ExtractDelimiterString, LooseAutocomplete, Prettify } from '.';

/**
 * App Link(s)
 *
 * Representing multiple structure implementation:
 * * header nav links
 * * footer links
 * * header icons
 */
export type NavLink = {
  /**
   * Link URL
   */
  url: string;
  /**
   * Link Label
   */
  label: string;
  /**
   * Link Icon
   */
  icon?: string;
};
export type NavLinks = (NavLink | '_overwrite')[];
// Path Map(s)
export type PathMapKey = `$${string}`;
export type PathMapUrl = `/${string}` | `/${string}/` | `https://${string}` | `https://${string}/` | `mailto:${string}`;
export type PathMapRecord = Record<PathMapKey, PathMapUrl>;
export type PathMapCustomRecord =
  | {
      /**
       * Path special key, used with `DlLink` component.
       *
       * @example `$docs-getting-started` | `$tailwind`
       */
      // @ts-ignore :: Since this file is generated at runtime and may not be recognized by the TS compiler initially.
      marker: keyof typeof import('#build/doclayer/path-map.json') | '$local';
      /**
       * Path label, used with `DlLink` component.
       */
      label: string;
      /**
       * URL, used with `DlLink`.
       *
       * It restricts only internal paths or external links (URLs) with `https`.
       * The `http://` is not allowed due to potential security issues.
       * The final URL is resolved with `useURLResolver` composable.
       *
       * @see {@link useURLResolver}
       * @see {@link PathMapUrl}
       */
      url: PathMapUrl;
    }
  | { marker: PathMapKey; label: string; url: PathMapUrl };
// @ts-ignore :: Since this file is generated at runtime and may not be recognized by the TS compiler initially.
export type PathMap = (keyof typeof import('#build/doclayer/path-map.json') | PathMapCustomRecord)[];
/**
 * Sets DocLayer Global Instance.
 * Accessible via `globalThis.__DL__`.
 */
export type GlobalInstance = {
  __DL__: {
    version: string;
    appConfig: Prettify<import('./config').AppConfig>;
    adapterData: Prettify<Record<LooseAutocomplete<ExtractDelimiterString<AdapterID>>, Prettify<AdapterConfig>>>;
    utils: {
      utilLogger: typeof import('#imports').utilLogger;
      utilCastItem: typeof import('#imports').utilCastItem;
      utilLogMessage: typeof import('#imports').utilLogMessage;
      utilWarnPatternCheck: typeof import('#imports').utilWarnPatternCheck;
    };
    tools: {
      parseMarkdown: typeof import('@nuxtjs/mdc/runtime').parseMarkdown;
    };
  };
} & typeof globalThis;
