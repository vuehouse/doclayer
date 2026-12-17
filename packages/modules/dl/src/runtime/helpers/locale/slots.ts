import { stripInactiveLocaleSlots as stripLocaleSlots } from '@vuehouse/dl-core/exports';

import type { LocaleSlotStrip } from '@vuehouse/dl-core/exports';

/** Rules used when a caller does not pass a locale config. */
const fallbackRules = {
  codes: ['en'],
  defaultCode: 'en',
  untranslated: 'fallback',
} as const satisfies LocaleSlotStrip;

/**
 * Drops inactive locale slots from compiled `dl-t` minimark nodes.
 *
 * The walk lives in `@vuehouse/dl-core`. Callers pass the locale rules from runtime config.
 * When `rules` is omitted, only the default English slot is kept.
 *
 * @param value - Parsed content tree.
 * @param activeCode - Locale to keep.
 * @param rules - Allowlist and fallback behavior from `runtimeConfig.public.locale`.
 * @returns Tree with one slot left inside each recognizable translation node, or none in strict mode.
 */
export function stripInactiveLocaleSlots(value: unknown, activeCode: string, rules?: LocaleSlotStrip) {
  return stripLocaleSlots(value, activeCode, rules ?? fallbackRules);
}
