import { defineDoclayerCrittersPreset } from './critters';

import type { ModuleOptions as NuxtContentOptions } from '@nuxt/content';
import type { ModuleOptions as NuxtEslintModuleOptions } from '@nuxt/eslint';
import type { ModuleOptions as NuxtFontsOptions } from '@nuxt/fonts';
import type { ModuleOptions as NuxtIconOptions } from '@nuxt/icon';
import type { ModuleOptions as NuxtImageOptions } from '@nuxt/image';
import type { ModuleOptions as NuxtUiOptions } from '@nuxt/ui';
import type { ModuleOptions as NuxtColorModeOptions } from '@nuxtjs/color-mode';
import type { ModuleOptions as NuxtCrittersOptions } from '@nuxtjs/critters';
import type { ModuleOptions as NuxtSitemapOptions } from '@nuxtjs/sitemap';
import type { ModuleOptions as SearchModuleOptions } from '@vuehouse/dl-search';
import type { ModuleOptions as NuxtLLMsOptions } from 'nuxt-llms';
import type { ModuleOptions as NuxtSchemaOrgOptions } from 'nuxt-schema-org';
import type { ModuleOptions as NuxtSecurityOptions } from 'nuxt-security';

type ModuleDependencyMeta<T = Record<string, unknown>> = Partial<{
  version: string;
  overrides: Partial<T>;
  defaults: Partial<T>;
  optional: boolean;
}>;
type ModuleDependencies = Record<string, ModuleDependencyMeta>;

export const ASSISTANT_ENABLED =
  process.env.DL_SEARCH_ASSISTANT === 'true' && process.env.DL_SEARCH_ASSISTANT_HFC?.length !== 0;

export const modules = {
  '@nuxt/content': {
    overrides: {
      build: {
        markdown: {
          highlight: false,
        },
      },
    },
    defaults: {
      build: {
        markdown: {
          toc: {
            depth: 2,
          },
        },
      },
    },
  } satisfies ModuleDependencyMeta<NuxtContentOptions>,
  // CAUTION: Don't switch the order as the Sitemap module can run for already installed Content module.
  '@nuxtjs/sitemap': {
    defaults: {
      urls: ['/'],
      zeroRuntime: true,
      defaultSitemapsChunkSize: false,
    },
  } satisfies ModuleDependencyMeta<NuxtSitemapOptions>,
  '@nuxt/ui': {
    defaults: {
      prefix: 'Nuxt',
    },
  } satisfies ModuleDependencyMeta<NuxtUiOptions>,
  '@nuxt/fonts': {
    defaults: {
      provider: 'google',
      priority: ['google', 'adobe'],
      families: [{ name: 'Montserrat', global: true }],
      defaults: {
        weights: [400, 700, 900],
        styles: ['normal', 'italic'],
      },
    },
  } satisfies ModuleDependencyMeta<NuxtFontsOptions>,
  '@nuxt/icon': {
    defaults: {
      mode: 'css',
      cssLayer: 'base',
      provider: 'iconify',
      clientBundle: {
        scan: true,
        sizeLimitKb: 256,
      },
      serverBundle: {
        remote: 'jsdelivr',
        collections: ['lucide', 'vscode-icons', 'bi'],
      },
    },
  } satisfies ModuleDependencyMeta<NuxtIconOptions>,
  '@nuxt/image': {
    defaults: {
      provider: 'ipx',
      format: ['avif', 'webp', 'png', 'jpg', 'jpeg', 'gif'],
      quality: 60,
    },
  } satisfies ModuleDependencyMeta<NuxtImageOptions>,
  'nuxt-llms': {
    defaults: {
      // @ts-ignore :: TODO [next/feature]: option not provided within the interface
      contentRawMarkdown: false,
      domain: process.env.DL_META_DOMAIN || 'https://doclayer.dev',
      sections: undefined,
    },
  } satisfies ModuleDependencyMeta<NuxtLLMsOptions>,
  'nuxt-schema-org': {} satisfies ModuleDependencyMeta<NuxtSchemaOrgOptions>,
  '@nuxtjs/color-mode': {
    defaults: {
      preference: 'system',
    },
  } satisfies ModuleDependencyMeta<NuxtColorModeOptions>,
  '@nuxtjs/critters': {
    overrides: {
      config: {
        preload: 'body',
      },
    },
    defaults: defineDoclayerCrittersPreset(),
  } satisfies ModuleDependencyMeta<NuxtCrittersOptions>,
  'nuxt-security': {} satisfies ModuleDependencyMeta<NuxtSecurityOptions>,
  '@nuxt/eslint': {} satisfies ModuleDependencyMeta<NuxtEslintModuleOptions>,
  '@vuehouse/dl-core': {}, // core not exposes options as for now
  '@vuehouse/dl-search': {
    defaults: {
      assistant: {
        enabled: ASSISTANT_ENABLED,
      },
    },
  } satisfies ModuleDependencyMeta<SearchModuleOptions>,
} satisfies ModuleDependencies;

export type {
  ModuleDependencies,
  ModuleDependencyMeta,
  NuxtContentOptions,
  NuxtCrittersOptions,
  NuxtEslintModuleOptions,
  NuxtFontsOptions,
  NuxtIconOptions,
  NuxtImageOptions,
  NuxtLLMsOptions,
  NuxtSchemaOrgOptions,
  NuxtSecurityOptions,
  NuxtSitemapOptions,
  NuxtUiOptions,
};
