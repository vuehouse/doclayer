import { PATTERNS } from '@vuehouse/dl-core/exports';

import type { Locale } from '@vuehouse/dl/types';

type LocaleRegistry = {
  /**
   * Default locale code. This locale is not prefixed in URLs.
   *
   * @default 'en'
   */
  default: string;
  /**
   * Allowlisted locale codes, including the default.
   *
   * @default ['en']
   */
  codes: string[];
  /**
   * Switcher labels keyed by locale code.
   *
   * @default { en: 'English' }
   */
  labels: Record<string, string>;
  /**
   * Defines behavior when the active locale has no translation slot.
   * `fallback` keeps the default slot. `strict` leaves that block empty.
   *
   * @default 'fallback'
   */
  untranslated: 'fallback' | 'strict';
  /** Cookie name for the locale. */
  cookie: string;
};

/** Locale config after invalid codes are removed, plus the `locale.json` payload. */
type ResolvedLocaleConfig = {
  /** Locale config that can be written into app config consumers. */
  config: Locale;
  /** Payload written to `.nuxt/doclayer/locale.json`. */
  registry: Pick<LocaleRegistry, 'codes' | 'labels'>;
  /** Problems found while checking the configured codes. */
  warnings: string[];
  /** Cookie name for the locale. */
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
 * falls back to `en`. `strict` leaves a missing non-default slot empty.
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
export function resolveLocaleConfig(input?: Partial<Locale> | undefined): ResolvedLocaleConfig {
  const warnings: string[] = [];
  const requestedDefault = typeof input?.default === 'string' && input.default ? input.default : omittedLocale.default;
  const resolvedDefaultCode = isLocaleCode(requestedDefault) ? requestedDefault : omittedLocale.default;
  if (resolvedDefaultCode !== requestedDefault) {
    warnings.push(
      `Default locale "${requestedDefault}" is not an ISO 639-1 code or a simple lang-REGION code. Using "${resolvedDefaultCode}".`,
    );
  }
  const resolvedCookieName = input?.cookie ?? omittedLocale.cookie;
  const resolveUntranslated: Locale['untranslated'] = input?.untranslated ?? omittedLocale.untranslated;
  const sourceLocales = getLocaleList(input?.locales, warnings) ?? [];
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
    localeMap.set(entry.code, entry.label || resolveLabel(entry.code));
  }
  if (!localeMap.has(resolvedDefaultCode)) {
    warnings.push(`Default locale code "${resolvedDefaultCode}" is not in the "locales" list. Using predefined label.`);
    localeMap.set(resolvedDefaultCode, resolveLabel(resolvedDefaultCode));
  }
  const codes = [resolvedDefaultCode, ...[...localeMap.keys()].filter((code) => code !== resolvedDefaultCode)];
  const locales = codes.map((code) => ({ code, label: localeMap.get(code) ?? resolveLabel(code) }));
  const labels = Object.fromEntries(locales.map(({ code, label }) => [code, label]));
  return {
    config: {
      locales,
      cookie: resolvedCookieName,
      default: resolvedDefaultCode,
      untranslated: resolveUntranslated ?? 'fallback',
    },
    registry: {
      codes,
      labels,
    },
    warnings,
  };
}
/**
 * Gets the locale list from the provided config.
 *
 * @param locales - `dl.locale.locales` from the app config passed into the resolver.
 * @param warnings - Warning list to append to.
 * @returns Locale entries to validate, or nothing when the list was omitted or invalid.
 */
function getLocaleList(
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
  if (!PATTERNS['LOCALE_CODE'].test(code)) return false;
  return iso6391Codes.has(code.slice(0, 2));
}
/**
 * Label for a locale code that has none in the provided config.
 *
 * @param code - Allowlisted locale code.
 * @returns Mapped endonym, or the language subtag endonym, or the code itself.
 */
function resolveLabel(code: string): string {
  return localeLabelMap.get(code) ?? localeLabelMap.get(code.slice(0, 2)) ?? code;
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
const localeLabelMap = new Map<string, string>([
  ['aa', 'Afar'],
  ['ab', 'Аҧсуа'],
  ['ae', 'Avestan'],
  ['af', 'Afrikaans'],
  ['ak', 'Akan'],
  ['am', 'አማርኛ'],
  ['an', 'Aragonés'],
  ['ar', 'العربية'],
  ['as', 'অসমীয়া'],
  ['av', 'Авар'],
  ['ay', 'Aymar'],
  ['az', 'Azərbaycan'],
  ['ba', 'Башҡортса'],
  ['be', 'Беларуская'],
  ['bg', 'Български'],
  ['bh', 'भोजपुरी'],
  ['bi', 'Bislama'],
  ['bm', 'Bamanankan'],
  ['bn', 'বাংলা'],
  ['bo', 'བོད་ཡིག'],
  ['br', 'Brezhoneg'],
  ['bs', 'Bosanski'],
  ['ca', 'Català'],
  ['ce', 'Нохчийн'],
  ['ch', 'Chamoru'],
  ['co', 'Corsu'],
  ['cr', 'ᓀᐦᐃᔭᐍᐏᐣ'],
  ['cs', 'Čeština'],
  ['cu', 'Словѣньскъ'],
  ['cv', 'Чӑвашла'],
  ['cy', 'Cymraeg'],
  ['da', 'Dansk'],
  ['de', 'Deutsch'],
  ['dv', 'ދިވެހި'],
  ['dz', 'ཇོང་ཁ'],
  ['ee', 'Eʋegbe'],
  ['el', 'Ελληνικά'],
  ['en', 'English'],
  ['eo', 'Esperanto'],
  ['es', 'Español'],
  ['et', 'Eesti'],
  ['eu', 'Euskara'],
  ['fa', 'فارسی'],
  ['ff', 'Fulfulde'],
  ['fi', 'Suomi'],
  ['fj', 'Na Vosa Vakaviti'],
  ['fo', 'Føroyskt'],
  ['fr', 'Français'],
  ['fy', 'Frysk'],
  ['ga', 'Gaeilge'],
  ['gd', 'Gàidhlig'],
  ['gl', 'Galego'],
  ['gn', "Avañe'ẽ"],
  ['gu', 'ગુજરાતી'],
  ['gv', 'Gaelg'],
  ['ha', 'Hausa'],
  ['he', 'עברית'],
  ['hi', 'हिन्दी'],
  ['ho', 'Hiri Motu'],
  ['hr', 'Hrvatski'],
  ['ht', 'Kreyòl ayisyen'],
  ['hu', 'Magyar'],
  ['hy', 'Հայերեն'],
  ['hz', 'Otjiherero'],
  ['ia', 'Interlingua'],
  ['id', 'Bahasa Indonesia'],
  ['ie', 'Interlingue'],
  ['ig', 'Igbo'],
  ['ii', 'ꆈꌠ꒿'],
  ['ik', 'Iñupiaq'],
  ['io', 'Ido'],
  ['is', 'Íslenska'],
  ['it', 'Italiano'],
  ['iu', 'ᐃᓄᒃᑎᑐᑦ'],
  ['ja', '日本語'],
  ['jv', 'Basa Jawa'],
  ['ka', 'ქართული'],
  ['kg', 'Kikongo'],
  ['ki', 'Gĩkũyũ'],
  ['kj', 'Kwanyama'],
  ['kk', 'Қазақша'],
  ['kl', 'Kalaallisut'],
  ['km', 'ភាសាខ្មែរ'],
  ['kn', 'ಕನ್ನಡ'],
  ['ko', '한국어'],
  ['kr', 'Kanuri'],
  ['ks', 'कॉशुर'],
  ['ku', 'Kurdî'],
  ['kv', 'Коми'],
  ['kw', 'Kernewek'],
  ['ky', 'Кыргызча'],
  ['la', 'Latina'],
  ['lb', 'Lëtzebuergesch'],
  ['lg', 'Luganda'],
  ['li', 'Limburgs'],
  ['ln', 'Lingála'],
  ['lo', 'ລາວ'],
  ['lt', 'Lietuvių'],
  ['lu', 'Tshiluba'],
  ['lv', 'Latviešu'],
  ['mg', 'Malagasy'],
  ['mh', 'Kajin M̧ajeļ'],
  ['mi', 'Māori'],
  ['mk', 'Македонски'],
  ['ml', 'മലയാളം'],
  ['mn', 'Монгол'],
  ['mr', 'मराठी'],
  ['ms', 'Bahasa Melayu'],
  ['mt', 'Malti'],
  ['my', 'မြန်မာ'],
  ['na', 'Dorerin Naoero'],
  ['nb', 'Norsk bokmål'],
  ['nd', 'isiNdebele'],
  ['ne', 'नेपाली'],
  ['ng', 'Owambo'],
  ['nl', 'Nederlands'],
  ['nn', 'Norsk nynorsk'],
  ['no', 'Norsk'],
  ['nr', 'isiNdebele'],
  ['nv', 'Diné bizaad'],
  ['ny', 'Chichewa'],
  ['oc', 'Occitan'],
  ['oj', 'Ojibwe'],
  ['om', 'Oromoo'],
  ['or', 'ଓଡ଼ିଆ'],
  ['os', 'Ирон'],
  ['pa', 'ਪੰਜਾਬੀ'],
  ['pi', 'पालि'],
  ['pl', 'Polski'],
  ['ps', 'پښتو'],
  ['pt', 'Português'],
  ['qu', 'Runa Simi'],
  ['rm', 'Rumantsch'],
  ['rn', 'Ikirundi'],
  ['ro', 'Română'],
  ['ru', 'Русский'],
  ['rw', 'Kinyarwanda'],
  ['sa', 'संस्कृतम्'],
  ['sc', 'Sardu'],
  ['sd', 'سنڌي'],
  ['se', 'Davvisámegiella'],
  ['sg', 'Sängö'],
  ['si', 'සිංහල'],
  ['sk', 'Slovenčina'],
  ['sl', 'Slovenščina'],
  ['sm', 'Gagana Samoa'],
  ['sn', 'chiShona'],
  ['so', 'Soomaali'],
  ['sq', 'Shqip'],
  ['sr', 'Српски'],
  ['ss', 'SiSwati'],
  ['st', 'Sesotho'],
  ['su', 'Basa Sunda'],
  ['sv', 'Svenska'],
  ['sw', 'Kiswahili'],
  ['ta', 'தமிழ்'],
  ['te', 'తెలుగు'],
  ['tg', 'Тоҷикӣ'],
  ['th', 'ไทย'],
  ['ti', 'ትግርኛ'],
  ['tk', 'Türkmençe'],
  ['tl', 'Tagalog'],
  ['tn', 'Setswana'],
  ['to', 'Lea faka-Tonga'],
  ['tr', 'Türkçe'],
  ['ts', 'Xitsonga'],
  ['tt', 'Татар'],
  ['tw', 'Twi'],
  ['ty', 'Reo Tahiti'],
  ['ug', 'ئۇيغۇرچە'],
  ['uk', 'Українська'],
  ['ur', 'اردو'],
  ['uz', 'Oʻzbekcha'],
  ['ve', 'Tshivenḓa'],
  ['vi', 'Tiếng Việt'],
  ['vo', 'Volapük'],
  ['wa', 'Walon'],
  ['wo', 'Wolof'],
  ['xh', 'isiXhosa'],
  ['yi', 'ייִדיש'],
  ['yo', 'Yorùbá'],
  ['za', 'Vahcuengh'],
  ['zh', '中文'],
  ['zu', 'isiZulu'],
]);
