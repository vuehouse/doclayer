// @ts-ignore :: Since this file is generated at runtime and may not be recognized by the TS compiler initially.
import pathMapRegistry from '#build/doclayer/path-map.json';
import { useAppConfig, useContentGuard, useRoute, useURLResolver, utilBooleanString, utilCastItem } from '#imports';

import type { AppConfig, DeepNonNullable, PathMap, PathMapCustomRecord, PathMapUrl } from '@vuehouse/dl/types';

/** Options for resolving a path marker or a literal link. */
export type PathMarkerOptions = {
  /** Label stored with the resolved record. Required for registry markers unless `label` is `false`. */
  label?: string | false;
  /** Extra path, or a `?query` string, appended to the resolved URL. */
  path?: string;
  /**
   * Hash fragment appended to the resolved URL.
   * `$current` reuses the active route hash. `$unset` is appended without the leading `$`.
   */
  hash?: string | '$current' | '$unset';
  /** Treat the marker as a local URL instead of a path-map key. */
  local?: boolean | string;
  /** Component or caller name reported by the content guard. */
  source: string;
  /**
   * Return values that do not start with `$` as literal URLs.
   *
   * @default false
   */
  literal?: boolean;
};
/** Record resolved from the path map, before path and hash are applied. */
export type ResolvedPathMarker = {
  /** Resolved URL from the registry, a custom record, or a literal value. */
  url: PathMapUrl;
  /** Label from the caller or the custom path-map record. */
  label?: string;
};
/** Resolved record plus the URL `href` ready for navigation. */
export type ResolvedPathMarkerLink = ResolvedPathMarker & {
  /** Absolute or app URL, including path and hash. */
  href: string;
};
/** Marker split into its key and optional hash. */
type ParsedPathMarker = {
  /** Path-map key. */
  marker: string;
  /** Hash from the `marker|hash` form, or the hash passed by the caller. */
  hash?: PathMarkerOptions['hash'];
};

/**
 * `usePathMarker` composable
 *
 * Resolves a `$path-marker` against the generated path registry and `dl.pathMap`.
 * Custom records override registry URLs. A `marker|hash` value sets the hash when the caller did not pass one.
 *
 * @returns Path-marker parsers and resolvers.
 * @example
 * ```ts
 * const { resolve } = usePathMarker();
 * const link = resolvePath('/docs/getting-started', {
 *   source: 'DlComponent',
 *   label: false,
 * });
 * ```
 * @example
 * ```ts
 * const { resolvePathData } = usePathMarker();
 * const data = resolvePathData('$docs-components', {
 *   source: 'DlComponent',
 *   label: 'Components',
 * });
 * ```
 */
export default function usePathMarker() {
  const { dl } = utilCastItem<DeepNonNullable<AppConfig>>(useAppConfig());
  const route = useRoute();
  /**
   * Splits a `marker|hash` value.
   * An explicit hash takes precedence over the hash encoded in the marker.
   *
   * @param rawMarker - Marker, local URL, literal, or `marker|hash` string.
   * @param hash - Hash passed by the caller.
   * @returns Marker key and the hash to append.
   * @example
   * ```ts
   * parseMarker('$docs-getting-started|features');
   * ```
   */
  function parseMarker(rawMarker: string | undefined, hash?: PathMarkerOptions['hash']): ParsedPathMarker {
    let marker = rawMarker ?? '';
    let pathHash = hash;
    if (marker.includes('|')) {
      const [resolvedMarker, resolvedHash] = marker.split('|') as [string, string];
      if (!hash) pathHash = resolvedHash;
      marker = resolvedMarker;
    }
    return { marker: marker, hash: pathHash };
  }
  /**
   * Resolves the path-map record for a marker. The marker must already be parsed.
   *
   * @param marker - Path-map key, local URL, or literal value.
   * @param options - Resolution options. `hash` is only used for the `$current` / `$unset` guard.
   * @returns Resolved URL and label, or `undefined` when a guard stops resolution.
   * @example
   * ```ts
   * resolvePathData('$docs-components', { source: 'DlLink', label: 'Components' });
   * ```
   */
  function resolvePathData(marker: string, options: PathMarkerOptions): ResolvedPathMarker | undefined {
    const source = options.source;
    const label = options.label! as string;
    const requireLabel = !!options.label;
    // Define guards labels
    const labels = (dynamicInsert: string = marker) => ({
      invalidMarker: 'Missing or invalid path marker',
      invalidLocal: 'Looks like your local link is invalid or missing',
      invalidLabel: 'Missing label property',
      invalidHash: 'You cannot use this hash value without using a local link',
      emptyPathMap: 'Looks like the dl.pathMap array is empty or undefined',
      notRegisteredMarker: `Looks like the '${dynamicInsert}' path marker is not registered in the dl.pathMap array`,
    });
    /**
     * Resolves a registry URL. A custom record for the same marker returns `undefined`
     * so the caller can apply that override.
     *
     * @param pathMap - User path map, or a one-item local record.
     * @returns Registry or local URL, or `undefined` when a custom record overrides it.
     */
    function resolvePathData(pathMap: PathMap): ResolvedPathMarker | undefined {
      if (pathMap?.some((item) => typeof item === 'object' && item.marker === marker && !options.local)) return;
      const registryPath = utilCastItem<Record<string, PathMapUrl>>(pathMapRegistry)[marker];
      if (registryPath && utilCastItem<string[]>(pathMap).includes(marker)) {
        return { url: registryPath, label };
      } else if (options.local) {
        const [localPath] = pathMap as [PathMapCustomRecord];
        return { url: localPath.url, label: localPath.label };
      }
      useContentGuard(!registryPath || !utilCastItem<string[]>(pathMap).includes(marker), {
        message: labels().notRegisteredMarker,
        source,
      });
    }
    if (utilBooleanString(options.local)) {
      const localUrl = useURLResolver<string>(marker);
      if (options.path?.startsWith('?'))
        return { url: (route?.path as PathMapUrl) || '/', label: options.label! as string };
      useContentGuard(!localUrl.startsWith('https://'), { message: labels().invalidLocal, source });
      return resolvePathData([{ marker: '$local', url: localUrl as PathMapUrl, label }]);
    }
    if (options.literal && !marker.startsWith('$')) {
      return { url: marker as PathMapUrl, label };
    }

    useContentGuard(!dl.pathMap || dl.pathMap.length === 0, { message: labels().emptyPathMap, source });
    useContentGuard((options.hash === '$current' || options.hash === '$unset') && !utilBooleanString(options.local), {
      message: labels().invalidHash,
      source,
    });

    const resolvedPath = useContentGuard(
      !(marker && marker.startsWith('$') && marker !== '$'),
      { message: labels().invalidMarker, source },
      () => resolvePathData(dl.pathMap!),
    );
    if (typeof resolvedPath === 'object' && resolvedPath) {
      if (!requireLabel) return resolvedPath;
      return useContentGuard(!resolvedPath.label, { message: labels().invalidLabel, source }, () => resolvedPath);
    }
    const customPath = utilCastItem<PathMapCustomRecord | undefined>(
      dl.pathMap?.find((item): item is PathMapCustomRecord => typeof item === 'object' && item.marker === marker),
    );
    if (requireLabel) {
      useContentGuard(!!(customPath && !customPath.label), { message: labels().invalidLabel, source });
    }
    return useContentGuard<ResolvedPathMarker>(
      !customPath,
      { message: labels(marker).notRegisteredMarker, source },
      () => ({
        url: customPath!.url,
        label: label ?? customPath!.label,
      }),
    );
  }
  /**
   * Resolves a marker, literal, or `marker|hash` string to a record and href.
   *
   * @param identifier - Value from a link slot, prop, or tile.
   * @param options - Resolution options.
   * @returns Resolved link, or `undefined` when a guard stops resolution.
   * @example
   * ```ts
   * resolve('/docs/getting-started', { source: 'DlFeaturesGrid', allowLiteral: true, requireLabel: false });
   * ```
   */
  function resolvePath(
    identifier: string,
    options: PathMarkerOptions = { source: 'usePathMarker' },
  ): ResolvedPathMarkerLink | undefined {
    const { marker, hash } = parseMarker(identifier, options.hash);
    const resolvedPathData = resolvePathData(marker, options);
    if (!resolvedPathData?.url) return;

    const href = resolveURL(resolvedPathData.url, {
      hash,
      path: options.path,
      local: options.local,
    });
    if (!href) return;
    return { url: resolvedPathData.url, label: resolvedPathData.label, href };
  }
  /**
   * Appends path, query, and hash to a resolved URL.
   *
   * @param url - URL from `resolveData`.
   * @param options - Path, hash, and local-query options.
   * @returns URL ready for a link or `navigateTo`.
   * @example
   * ```ts
   * resolveHref('/docs/getting-started', { hash: 'features' });
   * ```
   */
  function resolveURL(
    url: string | undefined,
    options: Pick<PathMarkerOptions, 'path' | 'hash' | 'local'> = {},
  ): string | undefined {
    if (!url) return;
    if (url.startsWith('mailto:')) return url;

    const pathQuery = options.path?.startsWith('?') ? options.path : undefined;
    const isLocalPath = !!(utilBooleanString(options.local) && pathQuery);
    return useURLResolver(
      isLocalPath ? (route?.path as PathMapUrl) || '/' : url,
      pathQuery && isLocalPath ? resolveQuery(pathQuery) : options.path,
      options.hash === '$current' ? route.hash : options.hash === '$unset' ? options.hash.slice(1) : options.hash,
    );
  }
  /**
   * Merges the current route query with an extra query string.
   *
   * @param query - Query string to merge, including the leading `?`.
   * @returns Merged query string, or `undefined` when nothing remains.
   * @example
   * ```ts
   * resolvePath('?assistant=true');
   * ```
   */
  function resolveQuery(query: string): string | undefined {
    const pathParams = new URLSearchParams();
    Object.entries(route.query).forEach(([key, value]) =>
      (Array.isArray(value) ? value : [value]).forEach((item) => {
        const sanitizedQuery = sanitizeQuery(item);
        if (sanitizedQuery !== undefined) pathParams.set(key, sanitizedQuery);
      }),
    );
    new URLSearchParams(query.replace(/^\?/, '')).forEach((value, key) => {
      const sanitized = sanitizeQuery(value);
      if (sanitized !== undefined) pathParams.set(key, sanitized);
    });
    const serializedQuery = pathParams.toString();
    return serializedQuery ? `?${serializedQuery}` : undefined;
  }
  /**
   * Strips a concatenated extra query that leaked into a query value.
   *
   * @param value - Raw query value from the current route or extra query string.
   * @returns Sanitized query value, or `undefined` when empty.
   * @example
   * ```ts
   * sanitizeQuery('true?key=true');
   * ```
   */
  function sanitizeQuery(value: unknown): string | undefined {
    if (value == null) return undefined;

    const sanitized = String(value).replace(/\?.*$/, '').trim();
    return sanitized.length > 0 ? sanitized : undefined;
  }

  return { parseMarker, resolvePathData, resolveURL, resolvePath };
}
