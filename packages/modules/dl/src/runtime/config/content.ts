// @ts-ignore :: points the path from the #build folder
import { collectionsInit, pageCollectionSchema } from './schema';
import * as zod from 'zod';

import type { defineContentConfig } from '@nuxt/content';

type ContentConfigInput = Parameters<typeof defineContentConfig>[0];
type Collections = NonNullable<ContentConfigInput['collections']>;

export const collections = collectionsInit(zod) as Collections;
export const collectionSchema = pageCollectionSchema(zod);
