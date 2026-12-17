import { isRecord } from '../lang';

/** Rules for one pass over compiled `dl-t` nodes. */
export type LocaleSlotStrip = {
  /** Allowlisted locale codes, including the default. */
  codes: readonly string[];
  /** Locale kept when the active slot is missing. */
  defaultCode: string;
  /**
   * `fallback` keeps the default slot. `strict` drops it when a non-default locale has no template.
   *
   * @default 'fallback'
   */
  untranslated?: 'fallback' | 'strict';
};
/** Locale rules for one strip loop. */
type SlotStrip = {
  /** Allowlisted locale codes. */
  allowed: Set<string>;
  /** `fallback` keeps the default slot. `strict` drops it when the active slot is missing. */
  untranslated: NonNullable<LocaleSlotStrip['untranslated']>;
  /** Default locale code. */
  defaultCode: string;
};
/** One child of a translation node participates in locale stripping. */
type TranslationChild = { kind: 'default' } | { kind: 'slot'; name: string } | { kind: 'unknown' };

// Set compiled tags for the translation component.
const TRANSLATION_TAGS = new Set(['dl-t', 'dl-translate', 'dl-translation']);

/**
 * Drops inactive locale slots from compiled `dl-t` minimark nodes.
 *
 * Keeps the active locale template, or the default slot when that template is absent.
 * Strict mode keeps neither when a non-default locale has no template.
 * A node with a child that is not a slot or default content is left unchanged.
 *
 * @param value - Parsed content tree.
 * @param activeCode - Locale to keep. Search passes the default locale so the index stays on that language.
 * @param rules - Allowlist and fallback behavior. Callers supply these. This function does not read app config.
 * @returns Tree with one slot left inside each recognizable translation node, or none in strict mode.
 * @example
 * stripInactiveLocaleSlots(
 *   ['dl-t', {}, ['p', {}, 'English text.'], ['template', { 'v-slot:de': '' }, ['p', {}, 'Deutscher Text.']]],
 *   'de',
 *   { codes: ['en', 'de'], defaultCode: 'en', untranslated: 'fallback' },
 * )
 */
export function stripInactiveLocaleSlots(value: unknown, activeCode: string, rules: LocaleSlotStrip): unknown {
  return parseLocaleSlots(value, activeCode, {
    allowed: new Set(rules.codes),
    untranslated: rules.untranslated ?? 'fallback',
    defaultCode: rules.defaultCode || 'en',
  });
}
/**
 * Parses a JSON-like tree and strips recognizable translation nodes.
 *
 * @param value - Tree node.
 * @param activeCode - Locale to keep.
 * @param strip - Rules for this pass.
 */
function parseLocaleSlots(value: unknown, activeCode: string, strip: SlotStrip): unknown {
  if (Array.isArray(value)) {
    const nodeHead = value.at(0);
    const nodeTag = typeof nodeHead === 'string' ? nodeHead.toLowerCase() : '';
    const resolvedNodeData = TRANSLATION_TAGS.has(nodeTag)
      ? (stripTranslationSlot(value, activeCode, strip) ?? value)
      : value;
    return resolvedNodeData.map((item) => parseLocaleSlots(item, activeCode, strip));
  }
  if (isRecord(value)) {
    const output: Record<string, unknown> = {};
    Object.entries(value).forEach(([key, child]) => {
      output[key] = parseLocaleSlots(child, activeCode, strip);
    });
    return output;
  }
  return value;
}
/**
 * Keeps the active locale template, or the default slot when that template is absent.
 * Strict mode keeps neither when a non-default locale has no template.
 *
 * @param node - Minimark node whose tag is a translation component.
 * @param activeCode - Locale to keep.
 * @param strip - Rules for this pass.
 * @returns Stripped node, or `undefined` when a child shape is not a slot or default content.
 */
function stripTranslationSlot(node: unknown[], activeCode: string, strip: SlotStrip): unknown[] | undefined {
  // Detect if node has props
  if (!isRecord(node.at(1))) return undefined;
  // Remove node head and props
  const children = node.slice(2);
  const classifiedSlot = children.map(classifyTranslationNode);
  // Check if all slots are valid and nominated for parsing (stripping).
  if (classifiedSlot.some((item) => item.kind === 'unknown')) return undefined;

  const activeSlot = strip.allowed.has(activeCode)
    ? classifiedSlot.find((item) => {
        if (item.kind !== 'slot') return false;
        return item.name === activeCode;
      })
    : undefined;
  const activeSlotName = activeSlot?.kind === 'slot' ? activeSlot.name : undefined;
  // A configured non-default locale with no template has nothing to render in strict mode.
  const stripSlot =
    strip.untranslated === 'strict' &&
    !activeSlotName &&
    strip.allowed.has(activeCode) &&
    activeCode !== strip.defaultCode;
  const strippedNode = children.filter((_, index) => {
    const slot = classifiedSlot.at(index);
    if (!slot || slot.kind === 'unknown') return false;
    if (slot.kind === 'default') return !activeSlotName && !stripSlot;
    return slot.name === activeSlotName;
  });
  return [node.at(0), node.at(1), ...strippedNode];
}
/**
 * Classifies a translation node (child) as default content, a named slot, or an unknown shape.
 *
 * @param node - Child of a `dl-t` minimark node.
 * @returns Role of the child.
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
