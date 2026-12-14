import { describe, expect, it } from 'vitest';
import {
  buildLocaleAlternates,
  buildLocalePath,
  listLocale,
  resolveLocalePath,
  resolveLocaleRedirect,
  resolveOpenGraphLocale,
} from '../src/runtime/helpers/locale/route';
import stubbedLocaleRegistry from './stubs/locale';

const registry = stubbedLocaleRegistry;

describe('resolveLocalePath', () => {
  it('strips a non-default locale prefix', () => {
    expect(resolveLocalePath('/de/docs/guide')).toEqual({ code: 'de', path: '/docs/guide' });
  });

  it('keeps the default locale unprefixed', () => {
    expect(resolveLocalePath('/en/docs/guide')).toEqual({ code: 'en', path: '/en/docs/guide' });
    expect(resolveLocalePath('/docs/guide')).toEqual({ code: 'en', path: '/docs/guide' });
  });
});

describe('buildLocalePath', () => {
  it('prefixes allowlisted locales and leaves the default unprefixed', () => {
    expect(buildLocalePath('/docs/guide', 'de')).toBe('/de/docs/guide');
    expect(buildLocalePath('/docs/guide', 'pt-BR')).toBe('/pt-BR/docs/guide');
    expect(buildLocalePath('/docs/guide', 'en')).toBe('/docs/guide');
    expect(buildLocalePath('/', 'de')).toBe('/');
    expect(resolveLocalePath('/', 'de')).toEqual({ code: 'de', path: '/' });
  });

  it('rejects codes that are not in dl.locale', () => {
    expect(buildLocalePath('/docs/guide', 'v1')).toBeUndefined();
    expect(buildLocalePath('/docs/guide', 'fr')).toBeUndefined();
    expect(buildLocalePath('//evil.example', 'de')).toBeUndefined();
  });
});

describe('listLocale', () => {
  it('stays empty while only the default locale is configured', () => {
    const codes = [...stubbedLocaleRegistry.codes];
    stubbedLocaleRegistry.codes.splice(1);
    try {
      expect(listLocale('/docs/guide')).toEqual([]);
    } finally {
      stubbedLocaleRegistry.codes.splice(0, stubbedLocaleRegistry.codes.length, ...codes);
    }
  });

  it('links every configured locale, including the unprefixed default', () => {
    expect(listLocale('/docs/guide')).toEqual([
      { code: 'en', label: 'English', href: '/docs/guide' },
      { code: 'de', label: 'Deutsch', href: '/de/docs/guide' },
      { code: 'pt-BR', label: 'Português', href: '/pt-BR/docs/guide' },
    ]);
  });
});

describe('resolveLocaleRedirect', () => {
  it('prefixes an unprefixed document path from an allowlisted cookie', () => {
    expect(resolveLocaleRedirect({ path: '/docs/guide', cookie: 'de', registry })).toBe('/de/docs/guide');
    expect(
      resolveLocaleRedirect({
        path: '/docs/guide',
        search: '?q=1',
        cookie: 'pt-BR',
        registry,
      }),
    ).toBe('/pt-BR/docs/guide?q=1');
    expect(resolveLocaleRedirect({ path: '/', cookie: 'de', registry })).toBeUndefined();
    expect(resolveLocaleRedirect({ path: '/de', cookie: 'en', registry })).toBe('/');
    expect(resolveLocaleRedirect({ path: '/pt-BR', search: '?q=1', registry })).toBe('/?q=1');
    expect(
      resolveLocaleRedirect({
        path: '/docs/guide',
        search: '?\r\nLocation:https://evil.example',
        cookie: 'de',
        registry,
      }),
    ).toBe('/de/docs/guide');
  });

  it('ignores the default locale, prefixed urls, unknown cookies, and non-document paths', () => {
    expect(resolveLocaleRedirect({ path: '/docs/guide', cookie: 'en', registry })).toBeUndefined();
    expect(resolveLocaleRedirect({ path: '/de/docs/guide', cookie: 'de', registry })).toBeUndefined();
    expect(resolveLocaleRedirect({ path: '/docs/guide', cookie: 'v1', registry })).toBeUndefined();
    expect(resolveLocaleRedirect({ path: '/docs/guide', cookie: 'fr', registry })).toBeUndefined();
    expect(resolveLocaleRedirect({ path: '/_nuxt/entry.js', cookie: 'de', registry })).toBeUndefined();
    expect(resolveLocaleRedirect({ path: '/api/adapter/resend', cookie: 'de', registry })).toBeUndefined();
    expect(resolveLocaleRedirect({ path: '//evil.example', cookie: 'de', registry })).toBeUndefined();
    expect(resolveLocaleRedirect({ path: '/docs/../secret', cookie: 'de', registry })).toBeUndefined();
  });
});

describe('resolveOpenGraphLocale', () => {
  it('keeps a regional default and rewrites other active codes', () => {
    expect(resolveOpenGraphLocale('en', 'en_US')).toBe('en_US');
    expect(resolveOpenGraphLocale('de', 'en_US')).toBe('de');
    expect(resolveOpenGraphLocale('pt-BR', 'en_US')).toBe('pt_BR');
    expect(resolveOpenGraphLocale('en', undefined)).toBe('en');
  });
});

describe('buildLocaleAlternates', () => {
  it('lists the default url, each locale, and x-default', () => {
    expect(
      buildLocaleAlternates(
        [
          { code: 'en', label: 'English', href: '/docs/guide' },
          { code: 'de', label: 'Deutsch', href: '/de/docs/guide' },
          { code: 'pt-BR', label: 'Português', href: '/pt-BR/docs/guide' },
        ],
        'en',
      ),
    ).toEqual([
      { hreflang: 'en', href: '/docs/guide' },
      { hreflang: 'de', href: '/de/docs/guide' },
      { hreflang: 'pt-BR', href: '/pt-BR/docs/guide' },
      { hreflang: 'x-default', href: '/docs/guide' },
    ]);
  });

  it('stays empty when every locale resolves to the same path', () => {
    expect(
      buildLocaleAlternates(
        [
          { code: 'en', label: 'English', href: '/' },
          { code: 'de', label: 'Deutsch', href: '/' },
        ],
        'en',
      ),
    ).toEqual([]);
  });
});
