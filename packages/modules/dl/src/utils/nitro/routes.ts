import type { NitroRouteRules } from 'nitropack';
import type { HTTPMethod, ModuleOptions } from 'nuxt-security';

// Rate limiter config; more strict for internal API routes.
const RATE_LIMITER_CONFIG = {
  tokensPerInterval: 120,
  interval: 60_000,
  throwError: true,
  headers: false,
};
// XSS validator config
const XSS_VALIDATOR_CONFIG = {
  methods: ['GET', 'POST', 'PUT', 'PATCH'] as HTTPMethod[],
  throwError: true,
};
const genericSecurityConfig: Pick<ModuleOptions, 'rateLimiter' | 'xssValidator'> = {
  rateLimiter: RATE_LIMITER_CONFIG,
  // Handlers sanitize their own bodies; XSS middleware rejects rich assistant context (cref/HTML/markdown).
  xssValidator: XSS_VALIDATOR_CONFIG,
};
const chatPromptSecurityConfig = {
  xssValidator: false,
  rateLimiter: RATE_LIMITER_CONFIG,
  requestSizeLimiter: {
    maxRequestSizeInBytes: 2_097_152, // 2 MB
    maxUploadFileRequestInBytes: 0,
    throwError: true,
  },
} satisfies Pick<ModuleOptions, 'rateLimiter' | 'xssValidator' | 'requestSizeLimiter'>;
const chatCapSecurityConfig = {
  xssValidator: false,
  rateLimiter: RATE_LIMITER_CONFIG,
  requestSizeLimiter: {
    maxRequestSizeInBytes: 8_192, // 8 KB
    maxUploadFileRequestInBytes: 0,
    throwError: true,
  },
} satisfies Pick<ModuleOptions, 'rateLimiter' | 'xssValidator' | 'requestSizeLimiter'>;
// Set the common content pages config, as the routes must be defined as the HTTP pathname pattern.
const contentPageConfig = {
  headers: {
    'cache-control': 'public, max-age=0, s-maxage=3600, stale-while-revalidate=3600, must-revalidate',
  },
} satisfies Record<string, NitroRouteRules>['security'];

/** Nitro routing: cache TTLs plus nuxt-security per-route knobs (middlewares merge with global `security`). */
export const routeRules = {
  '/favicon.ico': {
    headers: {
      'cache-control': 'public, max-age=31536000, immutable',
    },
  },
  '/_ipx/**': {
    headers: {
      'cache-control': 'public, max-age=31536000, immutable',
    },
  },
  '/': {
    headers: {
      'cache-control': 'public, max-age=0, s-maxage=600, stale-while-revalidate=60',
    },
  },
  '/docs/**': contentPageConfig,
  '/blog/**': contentPageConfig,
  '/articles/**': contentPageConfig,
  '/guides/**': contentPageConfig,
  '/specs/**': contentPageConfig,
  '/api/**': {
    headers: {
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
    },
    security: genericSecurityConfig,
  },
  // Custom remote chat endpoint (single path) — same limits as `/api/chat/prompt`.
  '/api/chat': {
    security: chatPromptSecurityConfig,
  },
  // Built-in assistant prompt.
  '/api/chat/prompt': {
    security: chatPromptSecurityConfig,
  },
  // Capability mint.
  '/api/chat/cap': {
    security: chatCapSecurityConfig,
  },
  '/api/adapter/**': {
    security: {
      ...genericSecurityConfig,
      requestSizeLimiter: {
        maxRequestSizeInBytes: 393_216, // 393.216 KB
        maxUploadFileRequestInBytes: 393_216, // 393.216 KB
        throwError: true,
      },
    },
  },
  '/npm/@huggingface/**': {
    security: {
      rateLimiter: false,
      xssValidator: false,
    },
    cache: {
      swr: true,
      maxAge: 31_536_000,
    },
    headers: {
      'cache-control': 'public, max-age=31536000, immutable',
    },
    proxy: {
      // forward to jsDelivr's @huggingface path
      to: 'https://cdn.jsdelivr.net/npm/@huggingface',
    },
  },
} satisfies Record<string, NitroRouteRules>;
