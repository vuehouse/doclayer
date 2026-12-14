import type { LocaleRegistry } from '@vuehouse/dl/types';

/** Stand-in for `.nuxt/doclayer/locale.json` while Vitest has no Nuxt `#build` alias. */
const localeRegistry = {
  codes: ['en', 'de', 'pt-BR'],
  labels: { en: 'English', de: 'Deutsch', 'pt-BR': 'Português' },
  config: {
    default: 'en',
    locales: [
      { code: 'en', label: 'English' },
      { code: 'de', label: 'Deutsch' },
      { code: 'pt-BR', label: 'Português' },
    ],
    cookie: 'dl-locale',
    untranslated: 'fallback',
  },
} satisfies LocaleRegistry;

export default localeRegistry;
