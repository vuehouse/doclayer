import type { Locale } from '@vuehouse/dl/types';

// Define locale default configuration
const defaultConfig = {
  default: 'en',
  locales: [{ code: 'en', label: 'English' }],
  cookie: 'dl-locale',
  untranslated: 'fallback',
} satisfies Locale;
// Define locale cookie options
const cookieOptions = {
  path: '/',
  sameSite: 'lax' as const,
  httpOnly: false,
  maxAge: 60 * 60 * 24 * 365, // 1 year
};

export default {
  defaultConfig,
  cookieOptions,
};
