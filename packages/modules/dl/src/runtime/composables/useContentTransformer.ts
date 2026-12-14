import { appHelpers, useAppConfig, useLocale, useModuleOptions, useRuntimeConfig, utilCastItem } from '#imports';
import { computed, toValue } from 'vue';

import type { PageCollectionItemBase } from '@nuxt/content';
import type { LocaleSlotStrip } from '@vuehouse/dl-core/exports';
import type { DeepNonNullable, InitialAppConfig, RuntimeConfig } from '@vuehouse/dl/types';
import type { ComputedRef } from 'vue';

/** Casts an item to a specific type, either string or object. */
type Code = string | PageCollectionItemBase;
/** Temporary set content page object. */
// TODO [next]: proper Minimark format resolving
type ResolvedCollectionItem = Omit<PageCollectionItemBase, 'body'> & { body: unknown };

/**
 * `useContentTransformer` composable
 *
 * Transforms content using `dl.transformers.content.post`, then applies safe tree walks:
 * - `dl-prompter` removal when `stripPrompts` is on,
 * - inactive `dl-t` locale slots:
 *   - keeping the active slot,
 *   - the default slot, or
 *   - nothing when `untranslated` is `strict`,
 * - `rref:` stripping.
 *
 * The locale-slot strip follows the active locale. The landing page stays on `/`, so a cookie change does not
 * set the page up again. The other walks run once.
 *
 * @param code - Code to transform.
 * @param transformer - Transformer function to use. Defaults to `useAppConfig().dl.transformers.content.post`.
 * @template T - Code to be transformed, whether it is a content tree or its string representation.
 * @returns Transformed code object.
 */
export default function useContentTransformer<T extends Code>(
  code: T,
  transformer?: InitialAppConfig['dl']['transformers']['code'],
): ComputedRef<T> {
  const options = toValue(useModuleOptions());
  const appConfig = utilCastItem<DeepNonNullable<InitialAppConfig['dl']>>(useAppConfig().dl);
  const resolvedTransformer = transformer || appConfig.transformers.content.post;
  const locale = useLocale();
  const slotRules = localeSlotRules(utilCastItem<RuntimeConfig>(useRuntimeConfig()).public.locale);
  try {
    // `content.post` keeps its legacy string contract (e.g. default esc stripping).
    let data: ResolvedCollectionItem = JSON.parse(
      resolvedTransformer(typeof code === 'string' ? code : JSON.stringify(code)),
    );
    // Perform immutable transformations
    if (options.stripPrompts) data = resolveData(data, removeMinimarkTag(data.body, ['dl-prompter']));
    data = resolveData(
      data,
      transformStrings(data.body, (value) => value.replace(/rref:/g, '')),
    );
    return computed(
      () => resolveData(data, appHelpers.stripInactiveLocaleSlots(data.body, locale.code.value, slotRules)) as T,
    );
  } catch {
    return computed(() => code);
  }
}

/**
 * Resolves data prothesis to satisfy the Minimark node format.
 *
 * @param data - Data object.
 * @param body - Body to resolve.
 */
function resolveData(data: ResolvedCollectionItem, body: unknown): ResolvedCollectionItem {
  return {
    ...data,
    body,
  };
}
/**
 * Builds slot-strip rules from the locale object on runtime config.
 *
 * @param locale - `runtimeConfig.public.locale`.
 * @returns Rules for the shared slot walk. Missing config keeps English.
 */
function localeSlotRules(locale: RuntimeConfig['public']['locale']): LocaleSlotStrip {
  const codes = locale?.locales?.map((entry) => entry.code).filter((code) => code) ?? [];
  return {
    codes: codes.length ? codes : ['en'],
    defaultCode: locale?.default || 'en',
    untranslated: locale?.untranslated === 'strict' ? 'strict' : 'fallback',
  };
}
/**
 * Transforms every string leaf in a JSON-like tree.
 *
 * @param data - Tree node data.
 * @param map - String transformer.
 */
function transformStrings(data: unknown, map: (value: string) => string): unknown {
  if (typeof data === 'string') return map(data);
  if (Array.isArray(data)) return data.map((item) => transformStrings(item, map));

  if (data && typeof data === 'object') {
    const output: Record<string, unknown> = {};
    Object.entries(data as Record<string, unknown>).forEach(([key, child]) => {
      output[key] = transformStrings(child, map);
    });
    return output;
  }
  return data;
}
/**
 * Removes minimark nodes whose tag is in `tags` (e.g. `["dl-prompter", ...]`).
 *
 * Walks the parsed object tree instead of regex-rewriting stringified JSON,
 * so nested structures (e.g. `dl-section` - wrapper) cannot produce invalid JSON.
 *
 * @param value - Tree node.
 * @param tags - Minimark tag names to drop.
 */
// TODO [next]: fix
function removeMinimarkTag(value: unknown, tags: string[]): unknown {
  const tagSet = new Set(tags.map((tag) => tag.toLowerCase()));
  if (Array.isArray(value)) {
    if (typeof value.at(0) === 'string' && tagSet.has(value.at(0).toLowerCase())) return undefined;
    return value.map((item) => removeMinimarkTag(item, tags)).filter((item) => item !== undefined);
  }
  if (value && typeof value === 'object') {
    const output: Record<string, unknown> = {};
    Object.entries(value as Record<string, unknown>).forEach(([key, child]) => {
      output[key] = removeMinimarkTag(child, tags);
    });
    return output;
  }
  return value;
}
