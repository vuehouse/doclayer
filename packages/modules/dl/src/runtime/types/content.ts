// Package is used across the modules; they interpret them as local context, which not has this asset.
// @ts-ignore :: TODO: get rid of dependency cycle
import type { collections } from '#build/doclayer/content.config';
import type { CollectionQueryBuilder, ContentNavigationItem, PageCollectionItemBase } from '@nuxt/content';
import type { CollectionSchema } from '../schema/content';

export type Collections = Record<
  keyof typeof collections,
  PageCollectionItemBase & ReturnType<CollectionSchema>['_zod']['output']
>;
export type CollectionName = keyof Collections;
export type QueryCollection<T extends keyof Collections> = (collection: T) => CollectionQueryBuilder<Collections[T]>;
export type QueryCollectionNavigation = <T extends keyof Collections>(
  collection: T,
  fields?: Array<Collections[T]>,
) => Promise<ContentNavigationItem[]>;
