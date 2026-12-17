import { stripInactiveLocaleSlots } from '@vuehouse/dl-core/exports';
import { describe, expect, it } from 'vitest';

import type { LocaleSlotStrip } from '@vuehouse/dl-core/exports';

/** Rules the AST parser passes so the index stays on the default locale. */
const searchRules = {
  codes: ['en'],
  defaultCode: 'en',
  untranslated: 'fallback',
} satisfies LocaleSlotStrip;

const english = ['p', {}, 'English text.'];
const german = ['template', { 'v-slot:de': '' }, ['p', {}, 'Deutscher Text.']];
const portuguese = ['template', { 'v-slot:pt-BR': '' }, ['p', {}, 'Texto.']];

/**
 * Strips a translation node the way the search parser does before indexing.
 *
 * @param value - Compiled minimark node.
 * @returns Node with named locale slots removed.
 */
function stripForSearch(value: unknown) {
  return stripInactiveLocaleSlots(value, searchRules.defaultCode, searchRules);
}

describe('search translation slots', () => {
  it('keeps the default slot and drops named locale slots', () => {
    expect(stripForSearch(['dl-t', {}, english, german, portuguese])).toEqual(['dl-t', {}, english]);
  });

  it('treats dl-translation the same way', () => {
    expect(stripForSearch(['dl-translation', { class: 'note' }, english, portuguese])).toEqual([
      'dl-translation',
      { class: 'note' },
      english,
    ]);
  });

  it('drops a named slot when the slot line carries a title suffix', () => {
    const titled = ['template', { 'v-slot:de|Deutsch': '' }, ['p', {}, 'Deutscher Text.']];
    expect(stripForSearch(['dl-translate', {}, english, titled])).toEqual(['dl-translate', {}, english]);
  });

  it('keeps an explicit default template and a text child', () => {
    const fallback = ['template', { 'v-slot:default': '' }, ['p', {}, 'Fallback English']];
    expect(stripForSearch(['dl-t', {}, 'English text.', fallback, german])).toEqual([
      'dl-t',
      {},
      'English text.',
      fallback,
    ]);
  });

  it('drops slot names that are not locales, such as a version slot nested in dl-t', () => {
    const version = ['template', { 'v-slot:v1': '' }, ['p', {}, 'Version']];
    expect(stripForSearch(['dl-t', {}, english, version, german])).toEqual(['dl-t', {}, english]);
  });

  it('strips a nested translation inside the default slot that stays', () => {
    const nested = [
      'dl-t',
      {},
      ['p', {}, 'Inner English'],
      ['template', { 'v-slot:de': '' }, ['p', {}, 'Inner Deutsch']],
    ];
    expect(stripForSearch(['dl-t', {}, nested, german])).toEqual(['dl-t', {}, ['dl-t', {}, ['p', {}, 'Inner English']]]);
    expect(stripForSearch(nested)).toEqual(['dl-t', {}, ['p', {}, 'Inner English']]);
  });

  it('leaves the node unchanged when the props object is missing', () => {
    const node = ['dl-t', 'English text.', german];
    expect(stripForSearch(node)).toEqual(node);
  });
});
