import type { Locale, LocaleRegistry } from '@vuehouse/dl/types';

/** Locale config after invalid codes are removed, plus the `locale.json` payload. */
export type ResolvedLocaleConfig = {
  /** Locale config that can be written into app config consumers. */
  locale: Locale;
  /** Payload written to `.nuxt/doclayer/locale.json`. */
  registry: LocaleRegistry;
  /** Problems found while checking the configured codes. */
  warnings: string[];
};

// Set default values for locale config when it is omitted from the app config.
const omittedLocale = {
  default: 'en',
  label: 'English',
  cookie: 'dl-locale',
  untranslated: 'fallback',
} as const satisfies Pick<Locale, 'default' | 'cookie' | 'untranslated'> & { label: string };

/**
 * Checks the `dl.locale` object passed in from `app.config` and drops codes that fail the ISO check.
 *
 * Invalid codes are omitted from `locale.json` and reported in `warnings`. An invalid default
 * falls back to `en`. `strict` is kept on `untranslated` for a later pass.
 *
 * @param input - `dl.locale` from the app config loaded by the module.
 * @returns Sanitized locale config, the `locale.json` payload, and warning messages.
 * @example
 * ```ts
 * const { registry } = resolveLocaleConfig({
 *   default: 'en',
 *   locales: [
 *     { code: 'en', label: 'English' },
 *     { code: 'de', label: 'Deutsch' },
 *   ],
 *   cookie: 'dl-locale',
 *   untranslated: 'fallback',
 * });
 * ```
 */
export function resolveLocaleConfig(input?: Partial<Locale> | null): ResolvedLocaleConfig {
  const warnings: string[] = [];
  const requestedDefault = typeof input?.default === 'string' && input.default ? input.default : omittedLocale.default;
  const defaultCode = isLocaleCode(requestedDefault) ? requestedDefault : omittedLocale.default;
  if (defaultCode !== requestedDefault) {
    warnings.push(
      `Default locale "${requestedDefault}" is not an ISO 639-1 code or a simple lang-REGION code. Using "${defaultCode}".`,
    );
  }
  const localeCookie = input?.cookie ?? omittedLocale.cookie;
  const resolveUntranslated: Locale['untranslated'] = input?.untranslated ?? omittedLocale.untranslated;
  const sourceLocales = readLocaleList(input?.locales, warnings) ?? [];
  const localeMap = new Map<string, string>();
  for (const entry of sourceLocales) {
    if (!isLocaleCode(entry.code)) {
      warnings.push(
        `Locale code "${entry.code || '(empty)'}" is not an ISO 639-1 code or a simple lang-REGION code. It was left out of locale.json.`,
      );
      continue;
    }
    if (localeMap.has(entry.code)) {
      warnings.push(`Locale code "${entry.code}" is duplicated. Keeping the first label.`);
      continue;
    }
    localeMap.set(entry.code, entry.label || labelFor(entry.code));
  }
  if (!localeMap.has(defaultCode)) localeMap.set(defaultCode, labelFor(defaultCode));
  const codes = [defaultCode, ...[...localeMap.keys()].filter((code) => code !== defaultCode)];
  const locales = codes.map((code) => ({ code, label: localeMap.get(code) ?? labelFor(code) }));
  const labels = Object.fromEntries(locales.map(({ code, label }) => [code, label]));
  return {
    locale: { default: defaultCode, locales, cookie: localeCookie, untranslated: resolveUntranslated },
    registry: { default: defaultCode, codes, labels },
    warnings,
  };
}
/**
 * Reads the locale list from the provided config.
 *
 * @param locales - `dl.locale.locales` from the app config passed into the resolver.
 * @param warnings - Warning list to append to.
 * @returns Locale entries to validate, or nothing when the list was omitted or invalid.
 */
function readLocaleList(
  locales: Partial<Locale>['locales'] | undefined,
  warnings: string[],
): { code: string; label: string }[] | undefined {
  if (locales === undefined) return undefined;
  if (!Array.isArray(locales)) {
    warnings.push('dl.locale.locales must be a list of code and label pairs. Using the default locale.');
    return undefined;
  }
  return locales.map((entry) => ({
    code: entry && typeof entry.code === 'string' ? entry.code : '',
    label: entry && typeof entry.label === 'string' ? entry.label : '',
  }));
}
/**
 * Whether `code` is an ISO 639-1 language or that language plus a short region.
 *
 * @param code - Locale code to check.
 * @returns `true` when the code is allowlisted.
 * @example
 * ```ts
 * isLocaleCode('pt-BR');
 * isLocaleCode('zz');
 * ```
 */
export function isLocaleCode(code: string): boolean {
  if (!localeCodePattern.test(code)) return false;
  return iso6391Codes.has(code.slice(0, 2));
}
/**
 * Label for a locale code that has none in the provided config.
 *
 * @param code - Allowlisted locale code.
 * @returns `English` for `en`, otherwise the code itself.
 */
function labelFor(code: string): string {
  return code === omittedLocale.default ? omittedLocale.label : code;
}

// Set of ISO 639-1 alpha-2 codes.
// A locale code is one of these languages, or that language plus a short region (`pt-BR`).
const iso6391Codes = new Set(
  `aa ab ae af ak am an ar as av ay az
ba be bg bh bi bm bn bo br bs
ca ce ch co cr cs cu cv cy
da de dv dz
ee el en eo es et eu
fa ff fi fj fo fr fy
ga gd gl gn gu gv
ha he hi ho hr ht hu hy hz
ia id ie ig ii ik io is it iu
ja jv
ka kg ki kj kk kl km kn ko kr ks ku kv kw ky
la lb lg li ln lo lt lu lv
mg mh mi mk ml mn mr ms mt my
na nb nd ne ng nl nn no nr nv ny
oc oj om or os
pa pi pl ps pt
qu
rm rn ro ru rw
sa sc sd se sg si sk sl sm sn so sq sr ss st su sv sw
ta te tg th ti tk tl tn to tr ts tt tw ty
ug uk ur uz
ve vi vo
wa wo
xh
yi yo
za zh zu`.split(/\s+/),
);
// ISO 639-1 language, optionally followed by a short region.
// The language subtag is lowercase. The region subtag keeps the case the author wrote.
export const localeCodePattern = /^[a-z]{2}(-[A-Za-z0-9]{2,8})?$/;
