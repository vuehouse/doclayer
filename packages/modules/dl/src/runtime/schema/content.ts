import { defineCollection } from '@nuxt/content';

import type * as zod from 'zod';

/**
 * Type representing the Zod schema library instance.
 * Used for dependency injection and generic schema definition.
 */
type Zod = typeof zod;
/**
 * Default DocLayer Content Collections Schema.
 */
export type CollectionSchema = typeof pageCollectionSchema;

const optionalString = (z: Zod) => z.string().optional();
const optionalArray = (z: Zod) => z.array(z.string()).optional();
export const pageCollectionSchema = (z: Zod) =>
  z
    .object({
      title: z.string(),
      description: z.string(),
      ignore: optionalArray(z),
      navigation: z
        .object({
          badge: z
            .union([
              z.string(),
              z.object({
                label: z.string(),
                type: z.enum(['note', 'alert', 'success', 'warning', 'error']).optional(),
                glow: z.boolean().optional(),
              }),
            ])
            .optional(),
          label: optionalString(z),
          position: z.number().optional(),
        })
        .optional(),
      _local: z.record(z.string(), z.record(z.string(), z.string())),
      _seo: z
        .object({
          keywords: optionalString(z),
          author: optionalString(z),
          robots: optionalString(z),
          canonical: optionalString(z),
          locale: optionalString(z),
          image: optionalString(z),
          'og:title': optionalString(z),
          'og:description': optionalString(z),
          'og:url': optionalString(z),
          'og:image': optionalString(z),
          'og:image:alt': optionalString(z),
          'og:video': optionalString(z),
          'og:locale': optionalString(z),
          'og:type': optionalString(z),
        })
        .optional(),
      // not handled yet
      _llmSection: z
        .object({
          title: z.string(),
          description: z.string(),
        })
        .optional(),
      _schemaOrg: z
        .object({
          url: optionalString(z),
          name: optionalString(z),
          description: optionalString(z),
          inLanguage: optionalString(z),
        })
        .optional(),
      // Required by @nuxtjs/sitemap Content v3 — collections without this field are skipped.
      sitemap: z
        .object({
          loc: optionalString(z),
          lastmod: optionalString(z),
          changefreq: z.enum(['always', 'hourly', 'daily', 'weekly', 'monthly', 'yearly', 'never']).optional(),
          priority: z.number().optional(),
        })
        .optional(),
    })
    .required({
      title: true,
      description: true,
    });
// Collections
const ladingCollection = (z: Zod) =>
  defineCollection({
    type: 'page',
    source: 'landing/index.md',
    schema: pageCollectionSchema(z),
  });
const docsCollection = (z: Zod, source: string = 'docs/**') =>
  defineCollection({
    type: 'page',
    source,
    schema: pageCollectionSchema(z),
  });
const blogCollection = (z: Zod, source: string = 'blog/**') =>
  defineCollection({
    type: 'page',
    source,
    schema: pageCollectionSchema(z),
  });
const sharedCollection = (z: Zod) =>
  defineCollection({
    type: 'data',
    source: {
      cwd: process.cwd() + '/content/_shared',
      include: '**/*.md',
    },
    schema: z.object({
      data: z.record(z.string(), z.string()).optional(),
    }),
  });

export const collectionsInit = (z: Zod) => ({
  landing: ladingCollection(z),
  docs: docsCollection(z),
  blog: blogCollection(z),
  articles: blogCollection(z, 'articles/**'),
  guides: docsCollection(z, 'guides/**'),
  tutorials: docsCollection(z, 'tutorials/**'),
  shared: sharedCollection(z),
});
