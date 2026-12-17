// @ts-ignore :: TODO: get rid of dependency cycle
import { defineDoclayerAppConfig, utilTransformers, modulesMeta } from '#imports';
import { config } from './app.client';
// @ts-ignore :: Using in-app path
import pkg from '../package.json';
// @ts-ignore :: TODO: get rid of dependency cycle
import pathMap from '#build/doclayer/path-map.json';

import type { AppConfig as InitialAppConfig, PathMap } from '@vuehouse/dl/types';

/**
 * App Config
 *
 * @see https://nuxt.com/docs/getting-started/configuration#app-configuration
 * @param config
 */
export default defineDoclayerAppConfig<
  InitialAppConfig<'adapters' | 'inDocData' | 'headerIcons' | 'footerNav' | 'meta', false, false>
>({
  dl: {
    _meta: {
      tag: 'doclayer',
      domain: 'doclayer.dev',
      version: pkg.version || '0.1.0',
      nuxt: {
        version: pkg?.dependencies?.nuxt || pkg?.peerDependencies?.nuxt || '4.x',
        compatibility: '4.x',
      },
    },
    _flags: {
      footerClaim: true,
    },
    pathMap: Object.keys(pathMap) as PathMap,
    locale: config.locale,
    transformers: {
      code: (code: string) => utilTransformers.transformCode(code),
      content: {
        pre: (code: string) => utilTransformers.transformMarkdown(code),
        post: (code: string) => utilTransformers.transformAST(code),
      },
    },
    components: {
      DlCode: {
        lazy: false,
        extensionIcons: {
          default: 'shell', // required
          example: 'dotenv', // for .env.example file
          mjs: 'js-official',
          cjs: 'js-official',
          ts: 'typescript-official',
          sh: 'shell',
          terminal: 'shell',
          md: 'markdown',
          yaml: 'light-yaml',
          yml: 'light-yaml',
          env: 'dotenv',
        },
        highlighter: {
          langs: [
            'sh',
            'bash',
            'html',
            'xml',
            'md',
            'mdc',
            'markdown',
            'vue',
            'yml',
            'ts',
            'typescript',
            'js',
            'json',
            'css',
            'scss',
            'php',
          ],
          themes: { dark: 'github-dark', light: 'github-light' },
        },
      },
    },
    ui: {
      colorMode: 'system',
      header: true,
      headerLogoPath: '/logo.webp',
      headerLogoWidth: '9rem',
      headerLogoHeight: 'auto',
      headerIconSize: '1.5rem',
      navPreview: true,
      truncatePageNavigationTitle: true,
      truncatePageNavigationDescription: true,
    },
    headerNav: {
      links: [
        {
          label: 'Docs',
          url: '/docs/getting-started',
        },
        {
          label: 'Blog',
          url: '/blog',
        },
      ],
    },
    schemaOrg: config.schemaOrg,
    llms: config.llms,
  },
  icon: modulesMeta['@nuxt/icon'].defaults,
  // Nuxt UI config (visuals)
  ui: {
    colors: {
      primary: 'neutral',
    },
    container: {
      base: 'grid grid-cols-12 md:gap-10 w-full relative m-0 lg:mx-auto',
    },
    toast: {
      variants: {
        color: {
          success: {
            icon: 'text-green-600',
            progress: 'bg-green-600',
          },
        },
      },
    },
  },
});
