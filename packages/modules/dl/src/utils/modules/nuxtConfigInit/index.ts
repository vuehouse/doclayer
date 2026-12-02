import { utilCastItem, utilLogMessage } from '#exports';
import { ASSISTANT_ENABLED, defineDoclayerSecurityPreset, modules } from '#exports/server';
import { defu } from 'defu';
import { composeModuleMeta } from '../../meta';
import { defineDoclayerModule } from '../macros';

import type { NuxtCrittersOptions, NuxtFontsOptions, NuxtSecurityOptions } from '#exports/server';

/* Nuxt Security Options */
type Security = { security: NuxtSecurityOptions };
/* Nuxt Critters Options */
type Critters = { critters: NuxtCrittersOptions };
/* Nuxt Fonts Options */
type Fonts = { fonts: Omit<NuxtFontsOptions, 'assets'> };
/* Nuxt SchemaOrg */
type SchemaOrg = { site: { url: string } };

const meta = composeModuleMeta({
  name: 'nuxt-config-init',
});
/**
 * Nuxt Config Init Module
 *
 * Initializes module-necessary app configuration.
 *
 * @license MIT
 * @author vue.house
 * @preserve
 */
export default defineDoclayerModule({
  meta,
  async setup(_, { nuxt, logger }) {
    // Try to set initial Nuxt config
    try {
      const nuxtConfig = nuxt.options;
      const resolvedBaseURL = (nuxtConfig.runtimeConfig.public.baseUrl ||
        process.env.NUXT_PUBLIC_BASE_URL ||
        process.env.DL_META_DOMAIN ||
        '') as string;
      // Originate the Nuxt app configuration
      // nuxtConfig.alias ??= {};
      nuxtConfig.app ??= {} as NonNullable<typeof nuxtConfig.app>;
      nuxtConfig.app.baseURL ??= resolvedBaseURL;
      nuxtConfig.app.head ??= {};
      nuxtConfig.app.head.htmlAttrs ??= {};
      nuxtConfig.app.head.htmlAttrs.lang ??= 'en';
      if (ASSISTANT_ENABLED) {
        nuxtConfig.app.head.script ??= [];
        // Check if importmap is already present to avoid import map duplication, preserve CSP policy.
        if (
          !nuxtConfig.app.head.script.some(
            (entry: unknown) =>
              typeof entry === 'object' &&
              entry !== null &&
              'type' in entry &&
              (entry as { type?: string })?.type === 'importmap',
          )
        ) {
          nuxtConfig.app.head.script.push({
            innerHTML: JSON.stringify({
              imports: {
                '@huggingface/transformers': process.env.DL_SEARCH_ASSISTANT_HFC,
              },
            }),
            type: 'importmap',
            // @ts misses the "Booleanable" type :: TODO: fix this
            defer: true as unknown as undefined,
          });
        }
      }
      nuxtConfig.css ??= [];
      nuxtConfig.css.push('~/assets/styles.css');
      nuxtConfig.devtools ??= { enabled: false };
      nuxtConfig.telemetry = false;
      // @ts-ignore
      nuxtConfig.experimental ??= {};
      // Prevent prefetching on visibility change to avoid unnecessary network requests.
      nuxtConfig.experimental.defaults.nuxtLink ??= {
        prefetchOn: { interaction: true, visibility: false },
        ...((nuxtConfig.experimental.defaults.nuxtLink as object) || {}),
      };
      // Per-route `#entry` import maps emit hashed files that are never written to `/_nuxt`.
      nuxtConfig.experimental.entryImportMap = false;
      nuxtConfig.typescript.shim ??= true;
      nuxtConfig.typescript.typeCheck ??= true;
      // External modules config(s)
      // Used as an external module setup does not work as expected, or not applicable.
      utilCastItem<Fonts>(nuxtConfig).fonts = modules['@nuxt/fonts'].defaults;
      utilCastItem<Critters>(nuxtConfig).critters = defu(
        utilCastItem<Critters>(nuxtConfig).critters ?? {},
        modules['@nuxtjs/critters'].defaults,
      );
      utilCastItem<Security>(nuxtConfig).security = defu(
        utilCastItem<Security>(nuxtConfig).security ?? {},
        defineDoclayerSecurityPreset(),
      );
      utilCastItem<SchemaOrg>(nuxtConfig).site = {
        url: (process.env.DL_META_DOMAIN || process.env.NUXT_PUBLIC_SITE_URL || '')
          .replace('www.', '')
          .replace(/^https?:\/\//, 'www.'),
      };
      // utilCastItem<{ icon: NuxtIconOptions }>(nuxtConfig).icon = externalModules['@nuxt/icon'].defaults;
      return logger.success(utilLogMessage([`Nuxt config initialized`]));
    } catch (error) {
      logger.warn(
        utilLogMessage([
          `Unable to initialize Nuxt config | ${utilCastItem<Error>(error).message || 'Unknown error'}`,
          meta.name,
        ]),
      );
    }
  },
});
