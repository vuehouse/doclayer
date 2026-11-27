import { defineWebPage, useAppConfig, useHead, useRoute, useRuntimeConfig, useSchemaOrg, utilCastItem } from '#imports';

import type { CollectionName, Collections, InitialAppConfig } from '@vuehouse/dl/types';
import type { PageCollectionItemBase } from '@nuxt/content';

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
  const runtimeConfig = useRuntimeConfig();
  const appDomain =
    process.env.DL_META_DOMAIN ||
    (runtimeConfig?.public?.baseUrl as string) ||
    `http://localhost:${process.env.PORT || 3000}`;
  const {
    dl: { meta: appMetadata, schemaOrg: appSchemaOrg },
  } = utilCastItem<InitialAppConfig>(useAppConfig());
  const { seo: pageSeoMetaTags, schemaOrg: pageSchemaOrg } = pageMetadata;
  const resolvedTitle = `${appMetadata?.tag ? `${appMetadata?.tag} | ` : ''}${pageMetadata?.title || appMetadata?.title}`;
  const resolvedDescription = `${pageMetadata.description || appMetadata.description}`;
  const resolvedAppDomain = appDomain.endsWith('/') || appDomain === '/' ? appDomain.slice(0, -1) : `${appDomain}`;
  const resolvedPageURL = (pageSchemaOrg?.url || `${resolvedAppDomain}${route.fullPath}` || `${appDomain}`).replace(
    /\/$/,
    '',
  );
  const resolvedCanonical = pageSeoMetaTags?.canonical || resolvedPageURL;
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
      content: pageSeoMetaTags?.locale || appMetadata.locale || 'en_US',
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
      content: `${resolvedAppDomain}/og.jpg`,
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
      content: `${resolvedAppDomain}/og.jpg`,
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
    link: [{ rel: 'canonical', href: resolvedCanonical }],
    meta: [
      {
        name: 'description',
        content: resolvedDescription,
      },
      {
        name: 'keywords',
        content: pageSeoMetaTags?.keywords || appMetadata.keywords,
      },
      {
        name: 'robots',
        content: pageSeoMetaTags?.robots || appMetadata.robots,
      },
      {
        name: 'author',
        content: pageSeoMetaTags?.author || appMetadata.author,
      },
      {
        name: 'locale',
        content: pageSeoMetaTags?.locale || appMetadata.locale || 'en_US',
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
