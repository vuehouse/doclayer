import type { Plugin } from 'vite';

export default function initializeConfigPlugin(/* moduleOptions: ModuleOptions */): Plugin {
  return {
    name: '@vuehouse/vite:initialize-config',
    config(_config, { isSsrBuild: ssr }) {
      return {
        build: {
          chunkSizeWarningLimit: 10_000,
          cssCodeSplit: true,
          sourcemap: false,
          rollupOptions: {
            external: ssr ? ssrExternals : clientExternals,
          },
        },
        optimizeDeps: {
          exclude: ['chromium-bidi', '@nuxtjs/mdc'],
          include: ['@nuxt/content > micromark > debug', '@shikijs/engine-oniguruma', 'dexie', 'hast-util-to-html'],
        },
        resolve: {
          alias: {
            '@huggingface/transformers': process.env.DL_SEARCH_ASSISTANT_HFC || '@huggingface/transformers',
          },
        },
      };
    },
  };
}
// State-safe for browser builds.
const clientExternals = [/^:dl-virtual:\/\.nuxt\/doclayer\/[^/]+\.(mjs|js|json)$/, '@huggingface/transformers'];
// Shared with Nitro — package paths stay resolvable on the server.
export const sharedExternals = [
  ...clientExternals,
  '@vuehouse/dl',
  '@vuehouse/dl/exports',
  '@vuehouse/dl/exports/server',
];
const ssrExternals = [
  ...sharedExternals,
  '@sqlite.org/sqlite-wasm',
  'node:zlib',
  'node:path',
  'node:url',
  'node:fs',
  'node:fs/promises',
];
