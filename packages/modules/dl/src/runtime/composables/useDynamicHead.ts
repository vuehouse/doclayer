import {
  appHelpers,
  defineWebPage,
  useAppConfig,
  useHead,
  useLocale,
  useRoute,
  useRuntimeConfig,
  useSchemaOrg,
  utilCastItem,
} from '#imports';

import type { PageCollectionItemBase } from '@nuxt/content';
import type { CollectionName, Collections, InitialAppConfig, RuntimeConfig } from '@vuehouse/dl/types';

/** Extended page metadata type. */
type MetaExtend = Pick<PageCollectionItemBase, 'title' | 'description'> & {
  seo?: Collections[CollectionName]['_seo'];
  schemaOrg?: Collections[CollectionName]['_schemaOrg'];
};
/** Page Open Graph data type. */
type MetaTagInsert = {
  property: string;
  content: string;
};
/**
 * `useDynamicHead` composable
 *
 * Generates the app dynamic head and schema.org meta tags based on the app.config and the page metadata.
 *
 * @param pageMetadata - Page metadata.
 * @returns App dynamically generated head as `useHead` composable return value.
 */
export default function useDynamicHead<Meta extends MetaExtend>(pageMetadata: Meta) {
  const route = useRoute();
  const locale = useLocale();
  const runtimeConfig = utilCastItem<RuntimeConfig>(useRuntimeConfig());
  const appDomain =
    process.env.DL_META_DOMAIN ||
    (runtimeConfig?.public?.baseUrl as string) ||
    `http://localhost:${process.env.PORT || 3000}`;
  const {
    dl: { meta: appMetadata, schemaOrg: appSchemaOrg },
  } = utilCastItem<InitialAppConfig>(useAppConfig());
  const { seo: pageSeoMetaTags, schemaOrg: pageSchemaOrg } = pageMetadata;
  const resolvedMetadata = {
    ...runtimeConfig.public.meta,
    ...(appMetadata || {}),
    ...pageSeoMetaTags,
  };
  const isLandingPage = ['landing', 'index-page', 'index'].includes(route.name as string);
  const resolvedTitle = `${pageMetadata?.title || resolvedMetadata?.title}${resolvedMetadata?.tag && !isLandingPage ? ` | ${resolvedMetadata?.tag}` : ''}`;
  const resolvedDescription = `${pageMetadata?.description || resolvedMetadata.description}`;
  const resolvedAppDomain = appDomain.endsWith('/') || appDomain === '/' ? appDomain.slice(0, -1) : `${appDomain}`;
  const resolvedPageURL = (pageSchemaOrg?.url || `${resolvedAppDomain}${route.fullPath}` || `${appDomain}`).replace(
    /\/$/,
    '',
  );
  const resolvedCanonical = resolvedMetadata.canonical || resolvedPageURL;
  const openGraphLocale = appHelpers.resolveOpenGraphLocale(locale.code.value, resolvedMetadata.locale);
  const alternateLinks = appHelpers.listLocaleAlternates(locale.path.value).flatMap((alternate) => {
    if (!alternate.href.startsWith('/') || alternate.href.startsWith('//')) return [];
    const path = alternate.href === '/' ? '' : alternate.href;
    return [{ rel: 'alternate' as const, hreflang: alternate.hreflang, href: `${resolvedAppDomain}${path}` }];
  });
  const defaultOGData = [
    {
      property: 'og:title',
      content: resolvedTitle,
    },
    {
      property: 'og:description',
      content: resolvedDescription,
    },
    {
      property: 'og:locale',
      content: openGraphLocale,
    },
    {
      property: 'og:type',
      content: 'website',
    },
    {
      property: 'og:url',
      content: resolvedCanonical,
    },
    {
      property: 'og:image',
      content: `${resolvedAppDomain}/og-promo.jpg`,
    },
    {
      property: 'og:image:type',
      content: 'image/jpeg',
    },
    {
      property: 'og:image:alt',
      content: resolvedTitle,
    },
    {
      property: 'og:image:width',
      content: '1200',
    },
    {
      property: 'og:image:height',
      content: '630',
    },
    {
      property: 'twitter:card',
      content: 'summary_large_image',
    },
    {
      property: 'twitter:image',
      content: `${resolvedAppDomain}/og-promo.jpg`,
    },
  ];
  const pageOGData =
    (pageSeoMetaTags &&
      Object.entries(pageSeoMetaTags)
        .map(([key, value]) => ({
          property: key,
          content: value,
        }))
        .filter((tag): tag is MetaTagInsert => tag.property.includes('og:'))) ||
    [];
  /**
   * Sets SEO Meta Tags for dynamic docs page.
   *
   * @see https://nuxt.com/docs/api/composables/use-head
   */
  useHead({
    title: resolvedTitle,
    link: [{ rel: 'canonical', href: resolvedCanonical }, ...alternateLinks],
    meta: [
      {
        name: 'description',
        content: resolvedDescription,
      },
      {
        name: 'keywords',
        content: resolvedMetadata.keywords,
      },
      {
        name: 'robots',
        content: resolvedMetadata.robots,
      },
      {
        name: 'author',
        content: resolvedMetadata.author,
      },
      {
        name: 'locale',
        content: resolvedMetadata.locale || 'en_US',
      },
      ...(pageOGData && pageOGData.length !== 0
        ? defaultOGData
            .map((defaultTag) => pageOGData.find(({ property }) => property === defaultTag.property) ?? defaultTag)
            .filter((tag): tag is MetaTagInsert => tag.property.includes('og:'))
        : defaultOGData),
      ...pageOGData,
      {
        property: 'og:engine',
        content: 'doclayer.dev',
      },
    ],
  });
  /**
   * Sets Schema.org Meta Tags for dynamic docs page.
   *
   * @see https://nuxtseo.com/docs/schema-org/guides/default-schema-org
   */
  useSchemaOrg(
    defineWebPage({
      name: resolvedTitle,
      url: resolvedCanonical,
      // TODO [next]: handle further i18n support
      inLanguage: appSchemaOrg?.inLanguage || 'en',
      publisher: {
        '@type': 'Organization',
        name: 'vue.house',
        url: 'https://vue.house',
        ...(appSchemaOrg?.publisher || {}),
      },
      ...(pageSchemaOrg || {}),
    }),
  );
}
