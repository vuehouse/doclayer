import { describe, expect, it } from 'vitest';
import {
  buildLocaleAlternates,
  buildLocalePath,
  listLocale,
  resolveLocaleCookie,
  resolveLocalePath,
  resolveLocaleRedirect,
  resolveLocaleRoute,
  resolveOpenGraphLocale,
} from '../src/runtime/helpers/locale/route';
import stubbedLocaleRegistry from './stubs/locale';

describe('resolveLocalePath', () => {
  it('strips a non-default locale prefix', () => {
    expect(resolveLocalePath('/de/docs/guide')).toEqual({ code: 'de', path: '/docs/guide' });
  });

  it('keeps the default locale unprefixed', () => {
    expect(resolveLocalePath('/en/docs/guide')).toEqual({ code: 'en', path: '/en/docs/guide' });
    expect(resolveLocalePath('/docs/guide')).toEqual({ code: 'en', path: '/docs/guide' });
  });
});

describe('resolveLocaleRoute', () => {
  it('reads the locale cookie on the landing path', () => {
    expect(resolveLocaleRoute('/')).toEqual({ code: 'en', path: '/' });
    expect(resolveLocaleRoute('/', 'de')).toEqual({ code: 'de', path: '/' });
    expect(resolveLocaleRoute('/', 'en')).toEqual({ code: 'en', path: '/' });
    expect(resolveLocaleRoute('/', 'fr')).toEqual({ code: 'en', path: '/' });
  });

  it('keeps a prefixed locale from the URL on document paths', () => {
    expect(resolveLocaleRoute('/de/docs/guide', 'pt-BR')).toEqual({ code: 'de', path: '/docs/guide' });
    expect(resolveLocaleRoute('/docs/guide', 'de')).toEqual({ code: 'en', path: '/docs/guide' });
  });

  it('uses a prefixed landing segment before the cookie', () => {
    expect(resolveLocaleRoute('/de', 'pt-BR')).toEqual({ code: 'de', path: '/' });
  });
});

describe('buildLocalePath', () => {
  it('prefixes allowlisted locales and leaves the default unprefixed', () => {
    expect(buildLocalePath('/docs/guide', 'de')).toBe('/de/docs/guide');
    expect(buildLocalePath('/docs/guide', 'pt-BR')).toBe('/pt-BR/docs/guide');
    expect(buildLocalePath('/docs/guide', 'en')).toBe('/docs/guide');
    expect(buildLocalePath('/', 'de')).toBe('/');
    expect(buildLocalePath('tutorials/my-page', 'de')).toBe('/de/tutorials/my-page');
    expect(resolveLocalePath('/')).toEqual({ code: 'en', path: '/' });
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
  it('sends a non-default locale landing path back to /', () => {
    expect(resolveLocaleRedirect({ path: '/' })).toBeUndefined();
    expect(resolveLocaleRedirect({ path: '/de' })).toBe('/');
    expect(resolveLocaleRedirect({ path: '/pt-BR', search: '?q=1' })).toBe('/?q=1');
    expect(resolveLocaleRedirect({ path: '/de', search: '?\r\nLocation:https://evil.example' })).toBe('/');
  });

  it('prefixes an unprefixed document when the cookie names another locale', () => {
    expect(resolveLocaleRedirect({ path: '/docs/guide', cookie: 'de' })).toBe('/de/docs/guide');
    expect(resolveLocaleRedirect({ path: '/docs/guide', search: '?q=1', hash: '#top', cookie: 'pt-BR' })).toBe(
      '/pt-BR/docs/guide?q=1#top',
    );
    expect(resolveLocaleRedirect({ path: '/de', hash: '#section' })).toBe('/#section');
    expect(resolveLocaleRedirect({ path: '/', cookie: 'de' })).toBeUndefined();
  });

  it('ignores the default locale, prefixed urls, search queries, and non-document paths', () => {
    expect(resolveLocaleRedirect({ path: '/docs/guide' })).toBeUndefined();
    expect(resolveLocaleRedirect({ path: '/docs/guide', cookie: 'en' })).toBeUndefined();
    expect(resolveLocaleRedirect({ path: '/de/docs/guide', cookie: 'de' })).toBeUndefined();
    expect(resolveLocaleRedirect({ path: '/docs/guide', search: '?q=1' })).toBeUndefined();
    expect(resolveLocaleRedirect({ path: '/_nuxt/entry.js', search: '?q=1' })).toBeUndefined();
    expect(resolveLocaleRedirect({ path: '/api/adapter/resend', search: '?q=1' })).toBeUndefined();
    expect(resolveLocaleRedirect({ path: '//evil.example', search: '?q=1' })).toBeUndefined();
    expect(resolveLocaleRedirect({ path: '/docs/../secret', search: '?q=1' })).toBeUndefined();
  });
});

describe('resolveLocaleCookie', () => {
  it('stores a prefixed locale so the next unprefixed link does not fall back to the default', () => {
    expect(resolveLocaleCookie('/de/docs/guide')).toBe('de');
    expect(resolveLocaleCookie('/de/docs/guide', 'en')).toBe('de');
    expect(resolveLocaleCookie('/de/docs/guide', null)).toBe('de');
    expect(resolveLocaleCookie('/pt-BR/docs/guide', 'de')).toBe('pt-BR');
    expect(resolveLocaleCookie('/de', 'en')).toBe('de');
  });

  it('leaves the cookie when it already matches, or the url has no locale prefix', () => {
    expect(resolveLocaleCookie('/de/docs/guide', 'de')).toBeUndefined();
    expect(resolveLocaleCookie('/docs/guide')).toBeUndefined();
    expect(resolveLocaleCookie('/docs/guide', 'en')).toBeUndefined();
    expect(resolveLocaleCookie('/', 'de')).toBeUndefined();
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
