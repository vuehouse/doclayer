import { useRuntimeConfig } from '#imports';
import { eventHandler, setHeader } from 'h3';

import type { ModuleOptions } from '../module';

export default eventHandler(async (event) => {
  const options = useRuntimeConfig(event).dlVercel as ModuleOptions;
  setHeader(event, 'Content-Type', 'text/plain; charset=utf-8');
  // Build Vercel config file
  return JSON.stringify({
    $schema: 'https://openapi.vercel.sh/vercel.json',
    version: options.version,
    framework: null,
    buildCommand: null,
    installCommand: null,
    routes: [
      {
        handle: 'filesystem',
      },
      {
        src: '/(.*)',
        dest: '/__fallback',
      },
      {
        headers: {
          'cache-control': 'public, max-age=31536000, immutable',
        },
        src: '/_nuxt/(.*)',
      },
      {
        headers: {
          'cache-control': 'public, max-age=0, s-maxage=600, stale-while-revalidate60',
        },
        src: '/',
        dest: '/index.html',
      },
      {
        headers: {
          'cache-control': 'public, max-age=0, s-maxage=600, stale-while-revalidate=60',
        },
        src: '/(docs|blog|articles)/(.*)',
      },
    ],
  });
});
