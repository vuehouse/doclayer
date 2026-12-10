import { isRecord } from '@vuehouse/dl-core/exports';

import type { Locale } from '@vuehouse/dl/types';

/** One child of a translation node participates in locale stripping. */
type TranslationChild = { kind: 'default' } | { kind: 'slot'; name: string } | { kind: 'unknown' };

// Set compiled tags for Translate component
const TRANSLATION_TAGS = new Set(['dl-t', 'dl-translate', 'dl-translation']);

/**
 * Drops inactive locale slots from compiled `dl-t` minimark nodes.
 *
 * Nuxt Content stores the body as minimark tuples `[tag, props, ...children]`.
 * remark-mdc leaves the default slot as those children, and each `#de` slot as a `template` node whose props include
 * `v-slot:de`. A node is left unchanged when a child is not one of those shapes, so slot rendering still
 * picks the language.
 *
 * When the active code is allowlisted and that slot exists, only that slot stays.
 * Otherwise the default slot stays and every named slot is removed.
 *
 * @param value - Parsed content tree.
 * @param activeCode - Locale taken from the URL.
 * @param localeCodes - Codes from `dl.locale.locales`.
 * @returns Tree with one slot left inside each recognizable translation node.
 * @example
 * ```ts
 * stripInactiveLocaleSlots(
 *   ['dl-t', {}, ['p', {}, 'English'], ['template', { 'v-slot:de': '' }, ['p', {}, 'Deutsch']]],
 *   'de',
 *   ['en', 'de'],
 * );
 * ```
 */
export function stripInactiveLocaleSlots(value: unknown, activeCode: string, localeCodes: readonly string[]) {
  return parseLocaleSlots(value, activeCode, new Set(localeCodes));
}
/**
 * Collects locale codes configured on `dl.locale`.
 *
 * @param locale - `dl.locale` from the app config.
 * @returns Configured locale codes. Empty when `locales` is missing.
 */
export function getLocaleCodes(locale: Locale | undefined): string[] {
  if (!Array.isArray(locale?.locales)) return [];

  return locale.locales.flatMap((entry) => (typeof entry?.code === 'string' && entry.code ? [entry.code] : []));
}
/**
 * Parses a JSON-like tree and strips recognizable translation nodes.
 *
 * @param value - Tree node.
 * @param activeCode - Locale taken from the URL.
 * @param allowed - Allowlisted locale codes.
 */
function parseLocaleSlots(value: unknown, activeCode: string, allowed: Set<string>): unknown {
  if (Array.isArray(value)) {
    const nodeHead = value.at(0);
    const nodeTag = typeof nodeHead === 'string' ? nodeHead.toLowerCase() : '';
    const resolvedNodeData = TRANSLATION_TAGS.has(nodeTag)
      ? (stripTranslationSlot(value, activeCode, allowed) ?? value)
      : value;
    return resolvedNodeData.map((item) => parseLocaleSlots(item, activeCode, allowed));
  }
  if (isRecord(value)) {
    const output: Record<string, unknown> = {};
    Object.entries(value).forEach(([key, child]) => {
      output[key] = parseLocaleSlots(child, activeCode, allowed);
    });
    return output;
  }
  return value;
}
/**
 * Keeps the active locale template, or the default slot when that template is absent.
 *
 * @param node - Minimark node whose tag is a translation component.
 * @param activeCode - Locale taken from the URL.
 * @param allowed - Allowlisted locale codes.
 * @returns The stripped node, or `undefined` when a child shape is not a slot or default content.
 */
function stripTranslationSlot(node: unknown[], activeCode: string, allowed: Set<string>): unknown[] | undefined {
  // Detect if node has props
  if (!isRecord(node.at(1))) return undefined;
  // Remove node head and props
  const children = node.slice(2);
  const classifiedSlot = children.map(classifyTranslationNode);
  // Check if all slots are valid and nominated for parsing (stripping).
  if (classifiedSlot.some((item) => item.kind === 'unknown')) return undefined;

  const activeSlot = allowed.has(activeCode)
    ? classifiedSlot.find((item) => {
        if (item.kind !== 'slot') return false;
        return item.name === activeCode;
      })
    : undefined;
  const activeSlotName = activeSlot?.kind === 'slot' ? activeSlot.name : undefined;
  const strippedNode = children.filter((_, index) => {
    const slot = classifiedSlot.at(index);
    if (!slot || slot.kind === 'unknown') return false;
    if (slot.kind === 'default') return !activeSlotName;
    return slot.name === activeSlotName;
  });
  return [node.at(0), node.at(1), ...strippedNode];
}
/**
 * Classifies a translation node (child) as default content, a named slot, or an unknown shape.
 *
 * @param node - Child  of a `dl-t` minimark node.
 * @returns The role of that child.
 */
function classifyTranslationNode(node: unknown): TranslationChild {
  if (typeof node === 'string') return { kind: 'default' };
  if (!isMinimarkElement(node)) return { kind: 'unknown' };

  const [tag, props] = node;
  if (tag.toLowerCase() !== 'template') return { kind: 'default' };

  const name = getSlotNameFromProps(props);
  if (!name) return { kind: 'unknown' };

  if (name === 'default') return { kind: 'default' };
  return { kind: 'slot', name };
}
/**
 * Reads the slot code from a `v-slot:<code>` prop. A `|title` suffix is not part of the code.
 *
 * @param props - Props object on a `template` minimark node.
 * @returns The slot code, or `undefined` when the template is not a slot.
 */
function getSlotNameFromProps(props: Record<string, unknown>): string | undefined {
  const key = Object.keys(props).find((prop) => prop.startsWith('v-slot:'));
  if (!key) return undefined;

  const name = key.slice('v-slot:'.length).split('|').at(0);
  return name || undefined;
}
/**
 * Detects a minimark element tuple `[tag, props, ...children]`.
 *
 * @param value - Candidate node.
 * @returns Whether `value` is a minimark element.
 */
function isMinimarkElement(value: unknown): value is [string, Record<string, unknown>, ...unknown[]] {
  return Array.isArray(value) && typeof value.at(0) === 'string' && isRecord(value.at(1));
}
