import type { AppConfig as InitialAppConfig, Locale } from '@vuehouse/dl/types';

export const config = {
  meta: {
    tag: process.env.DL_META_TAG || 'DocLayer',
    title: process.env.DL_META_TITLE || 'The Smart Content Framework powered by Nuxt',
    description: process.env.DL_META_DESCRIPTION || 'Write Markdown. DocLayer turns it into a stunning knowledge base.',
    keywords:
      process.env.DL_META_KEYWORDS ||
      'vue, nuxt, docs, documentation, content, template, module, framework, layer, typescript, javascript',
    author: process.env.DL_META_AUTHOR || 'vue.house',
    robots: process.env.DL_META_ROBOTS || 'noindex, nofollow',
    locale: 'en_US',
  },
  locale: {
    default: 'en',
    locales: [{ code: 'en', label: 'English' }],
    cookie: 'dl-locale',
    untranslated: 'fallback',
  } satisfies Locale,
  schemaOrg: {
    inLanguage: 'en',
    publisher: {
      '@type': 'Organization',
      name: 'vue.house',
      url: 'https://vue.house',
    },
  },
  llms: {
    domain: process.env.DL_META_DOMAIN || 'https://doclayer.dev',
    title:
      process.env.DL_LLMS_TITLE ||
      process.env.DL_META_TITLE ||
      'DocLayer.dev | The Smart Content Framework powered by Nuxt',
    description:
      process.env.DL_LLMS_DESCRIPTION ||
      process.env.DL_META_DESCRIPTION ||
      'Write Markdown. DocLayer turns it into a stunning knowledge base.',
    sections: undefined,
  },
} as InitialAppConfig<
  | '_meta'
  | '_flags'
  | 'transformers'
  | 'adapters'
  | 'inDocData'
  | 'headerIcons'
  | 'footerNav'
  | 'components'
  | 'headerNav'
  | 'pathMap'
  | 'ui',
  false,
  false
>['dl'];
