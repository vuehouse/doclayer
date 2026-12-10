import { describe, expect, it } from 'vitest';
import { stripInactiveLocaleSlots } from '../src/runtime/helpers/locale';

const codes = ['en', 'de', 'pt-BR'];

const english = ['p', {}, 'English text.'];
const german = ['template', { 'v-slot:de': '' }, ['p', {}, 'Deutscher Text.']];
const portuguese = ['template', { 'v-slot:pt-BR': '' }, ['p', {}, 'Texto.']];

describe('stripInactiveLocaleSlots', () => {
  it('keeps the active locale template and drops the default slot and other locales', () => {
    const tree = ['dl-t', {}, english, german, portuguese];
    expect(stripInactiveLocaleSlots(tree, 'de', codes)).toEqual(['dl-t', {}, german]);
  });

  it('keeps the default slot when the active locale has no template', () => {
    const tree = ['dl-translation', { class: 'note' }, english, portuguese];
    expect(stripInactiveLocaleSlots(tree, 'de', codes)).toEqual(['dl-translation', { class: 'note' }, english]);
  });

  it('drops named slots for the default locale, including codes that are not locales', () => {
    const tree = ['dl-t', {}, english, ['template', { 'v-slot:v1': '' }, ['p', {}, 'Version']], german];
    expect(stripInactiveLocaleSlots(tree, 'en', codes)).toEqual(['dl-t', {}, english]);
  });

  it('keeps an explicit default-locale slot when that template exists', () => {
    const englishSlot = ['template', { 'v-slot:en': '' }, ['p', {}, 'Named English']];
    const tree = ['dl-t', {}, english, englishSlot, german];
    expect(stripInactiveLocaleSlots(tree, 'en', codes)).toEqual(['dl-t', {}, englishSlot]);
  });

  it('reads a slot code before a title suffix', () => {
    const titled = ['template', { 'v-slot:de|Deutsch': '' }, ['p', {}, 'Deutscher Text.']];
    expect(stripInactiveLocaleSlots(['dl-translate', {}, english, titled], 'de', codes)).toEqual([
      'dl-translate',
      {},
      titled,
    ]);
  });

  it('strips a nested translation inside the slot that stays', () => {
    const nested = [
      'dl-t',
      {},
      ['p', {}, 'Inner English'],
      ['template', { 'v-slot:de': '' }, ['p', {}, 'Inner Deutsch']],
    ];
    const tree = ['dl-t', {}, nested, german];
    expect(stripInactiveLocaleSlots(tree, 'en', codes)).toEqual(['dl-t', {}, ['dl-t', {}, ['p', {}, 'Inner English']]]);
  });

  it('leaves a version slot outside dl-t and still strips the translation inside it', () => {
    const tree = [
      'dl-version',
      {},
      ['p', {}, 'Current'],
      ['template', { 'v-slot:v1': '' }, ['dl-t', {}, english, german]],
    ];
    expect(stripInactiveLocaleSlots(tree, 'de', codes)).toEqual([
      'dl-version',
      {},
      ['p', {}, 'Current'],
      ['template', { 'v-slot:v1': '' }, ['dl-t', {}, german]],
    ]);
  });

  it('walks a content document and leaves an unrecognizable translation node unchanged', () => {
    const unsafe = ['dl-t', {}, english, { raw: true }, german];
    const document = { body: { type: 'minimark', value: [unsafe, ['dl-t', {}, english, german]] } };
    expect(stripInactiveLocaleSlots(document, 'de', codes)).toEqual({
      body: {
        type: 'minimark',
        value: [unsafe, ['dl-t', {}, german]],
      },
    });
  });

  it('keeps the default slot when the active code is not allowlisted', () => {
    expect(stripInactiveLocaleSlots(['dl-t', {}, english, german], 'de', ['en'])).toEqual(['dl-t', {}, english]);
  });
});
