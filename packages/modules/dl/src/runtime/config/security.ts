import { ASSISTANT_ENABLED } from './modules';
import { utilCastItem, utilBooleanString } from '#exports';
import { resolveMetaDomain } from '../nitro/handlers/origin';

import type { ModuleOptions as NuxtSecurityOptions } from 'nuxt-security';

/** DocLayer security headers. */
type DoclayerSecurityHeaders = NonNullable<Exclude<NuxtSecurityOptions['headers'], false>>;

/**
 * Sets CSP headers for the DocLayer-based application.
 *
 * CSP deltas merged depth-wise with nuxt-security defaults (remote markdown images, adapters, assistants, CDN, etc.).
 *
 * @returns CSP headers.
 */
function setSecurityHeaders(): DoclayerSecurityHeaders {
  const SRC = [
    "'self'",
    'https:',
    'wss:',
    'blob:',
    'data:',
    'https://api.iconify.design',
    'https://api.simplesvg.com',
    'https://cdn.jsdelivr.net',
    ...(process.env.NODE_ENV !== 'production'
      ? (['ws:', 'wss:', 'http://localhost:3000', 'http://127.0.0.1:3000'] as const)
      : []),
  ];
  const CSP = {
    'img-src': ["'self'", 'https:', 'data:', 'blob:'],
    'connect-src': SRC,
    'worker-src': ["'self'", 'blob:'],
    'font-src': ["'self'", 'https:', 'data:', 'https://fonts.gstatic.com'],
    /**
     * Keep `'unsafe-inline'`: Vue/Nuxt UI apply styles after hydration. Build-time `'sha256-*'`  
     * on this directive cancels `'unsafe-inline'` and blocks those client styles (styles look fine pre-hydration,
     * then disappear). Script hashes stay on `script-src` via `ssg.hashScripts`.
     *
     * @see {@link https://nuxt-security.vercel.app/headers/csp#static-site-generation-ssg}
     */
    'style-src': ["'self'", 'https:', "'unsafe-inline'", 'https://fonts.googleapis.com'],
    /**
     * Nuxt Image (on server) emits `onerror="this.setAttribute('data-error', 1)"`. The handler runs only when the
     * image fails, so the app stays quiet and a new instance (missing file or `/_ipx`) reports it on entry.
     * `'unsafe-hashes'` allows that source and the Beasties `media` swap. It does block other handlers.
     * Hashed values are static and do not change.
     *
     * @see {@link https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/script-src-attr}
     */
    'script-src-attr': [
      "'unsafe-hashes'",
      "'sha256-bwK6T5wZVTANitXbrTsel7kl/PyCjCd/Dq5Qoz3imjM='", // this.setAttribute('data-error', 1)
      "'sha256-MhtPZXr7+LpJUY5qtMutB+qWfQtMaPccfe7QXtCcEYc='", // this.media='all'
    ],
    'script-src': [
      "'self'",
      'https:',
      /**
       * `'nonce-{{nonce}}'` is replaced at SSR runtime (e.g. Vercel `__fallback`). During SSG prerender
       * the placeholder is stripped and `ssg.hashScripts` supplies `'sha256-*'` instead.
       *
       * @see {@link https://nuxt-security.vercel.app/headers/csp#static-site-generation-ssg}
       */
      "'nonce-{{nonce}}'",
      /**
       * WebAssembly compilation is checked against `script-src`. Chrome throws as a `'unsafe-eval'`,
       * but `'wasm-unsafe-eval'` is the token that allows `WebAssembly.instantiate` without allowing / blocking
       * `eval()` or `new Function()`.
       *
       * Always on: the assistant, SQLite, or a page-injected extension can compile a module.
       * A page policy cannot allow one extension and refuse another.
       *
       * @see {@link https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/script-src#unsafe_webassembly_execution}
       */
      "'wasm-unsafe-eval'",
      ...(ASSISTANT_ENABLED ? (['blob:'] as const) : []),
    ],
  };

  return {
    contentSecurityPolicy:
      process.env.NODE_ENV == 'production'
        ? utilCastItem<DoclayerSecurityHeaders['contentSecurityPolicy']>(CSP)
        : false,
  };
}
const appOrigin = resolveMetaDomain();
const corsOriginCandidates =
  typeof process.env.DL_SECURITY_CORS_ORIGIN === 'string' && process.env.DL_SECURITY_CORS_ORIGIN.length !== 0
    ? process.env.DL_SECURITY_CORS_ORIGIN.split(',')
        .map((origin) => origin.trim())
        .filter(Boolean)
    : [appOrigin];
/**
 * Defines the DocLayer security preset.
 *
 * DocLayer preset for `defineNuxtConfig` security options. App `security` options win on conflict.
 *
 * @returns DocLayer security preset.
 */
export function defineDoclayerSecurityPreset(): Partial<NuxtSecurityOptions> {
  return {
    // Strict mode is disabled to allow custom CSP policies
    strict: false,
    // Security is enabled
    enabled: true,
    // (Subresource Integrity) Ensure the integrity of the resources
    sri: true,
    // CSRF protection is disabled to allow custom CSP policies
    csrf: false,
    /**
     * Hybrid: SSR (`__fallback` / unknown routes) mints a per-request nonce for inline Nuxt scripts via
     * `'nonce-{{nonce}}'` in `script-src`. SSG prerender skips the nonce plugin and uses `ssg.hashScripts` meta
     * hashes instead (placeholder is stripped when no nonce exists).
     *
     * @see {@link https://nuxt-security.vercel.app/headers/csp#static-site-generation-ssg}
     */
    nonce: true,
    // Prevent basic authentication bypass
    basicAuth: false,
    // Prevent logging of sensitive information on production
    removeLoggers:
      process.env.NODE_ENV === 'production' && !(utilBooleanString(process.env.DL_SECURITY_PROD_LOG) ?? false),
    requestSizeLimiter: {
      maxRequestSizeInBytes: 1_048_576,
      maxUploadFileRequestInBytes: 2_097_152,
      throwError: true,
    },
    // Off in development: loopback IPs and proxies make `whiteList` matching flaky; limiting is enforced in production.
    rateLimiter:
      process.env.NODE_ENV !== 'production'
        ? false
        : ({
            tokensPerInterval: 250,
            interval: 300_000,
            headers: false,
            throwError: true,
            driver: { name: 'lruCache' },
            // Local preview / tunnels hit localhost as client IP (`getRequestIP`, not `:3000`),
            // sets as an env check failure fallback.
            whiteList: ['127.0.0.1', '::1', '::ffff:127.0.0.1'],
          } satisfies Exclude<NuxtSecurityOptions['rateLimiter'], false>),
    // Global setting has been disabled as internal Nitro per-route rules have been introduced.
    xssValidator: false,
    corsHandler:
      corsOriginCandidates.length === 1 && corsOriginCandidates.at(0) === '*'
        ? {
            origin: '*',
            methods: ['GET', 'HEAD', 'OPTIONS', 'POST', 'PUT', 'PATCH'],
            preflight: { statusCode: 204 },
          }
        : {
            origin: corsOriginCandidates.length === 1 ? corsOriginCandidates.at(0) : corsOriginCandidates,
            credentials: false,
            methods: ['GET', 'HEAD', 'OPTIONS', 'POST', 'PUT', 'PATCH'],
            preflight: { statusCode: 204 },
          },
    allowedMethodsRestricter: {
      methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'OPTIONS'],
      throwError: true,
    },
    headers: setSecurityHeaders(),
    ssg: {
      meta: true,
      hashScripts: true,
      hashStyles: false,
      nitroHeaders: false,
      exportToPresets: true,
    },
  };
}
