import { useAppConfig, utilCastItem, useModuleOptions } from '#imports';
import { toValue } from 'vue';

import type { PageCollectionItemBase } from '@nuxt/content';
import type { DeepNonNullable, InitialAppConfig } from '@vuehouse/dl/types';

/** Casts an item to a specific type, either string or object. */
type Code = string | PageCollectionItemBase;

/**
 * `useContentTransformer` composable
 *
 * Transforms content using `dl.transformers.content.post`, then applies safe tree walks:
 * - `dl-prompter` removal when `stripPrompts` is on,
 * - `rref:` stripping.
 *
 * @param code - Code to transform.
 * @param transformer - Transformer function to use. Defaults to `useAppConfig().dl.transformers.content.post`.
 * @template T - Type of the code to be transformed.
 * @returns Transformed code object.
 */
export default function useContentTransformer<T extends Code>(
  code: T,
  transformer?: InitialAppConfig['dl']['transformers']['code'],
): T {
  try {
    const options = toValue(useModuleOptions());
    const resolvedTransformer =
      transformer || utilCastItem<DeepNonNullable<InitialAppConfig['dl']>>(useAppConfig().dl).transformers.content.post;
    // `content.post` keeps its legacy string contract (e.g. default esc stripping).
    let data: unknown = JSON.parse(resolvedTransformer(typeof code === 'string' ? code : JSON.stringify(code)));
    // Perform immutable transformations
    if (options.stripPrompts) data = removeMinimarkTag(data, ['dl-prompter']);
    data = transformStrings(data, (value) => value.replace(/rref:/g, ''));
    return data as T;
  } catch {
    return code;
  }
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
