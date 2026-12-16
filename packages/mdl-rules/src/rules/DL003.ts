import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { findAppRootPath } from './utils';

import type { Rule, RuleOnError } from 'markdownlint';

/** Markdown component tags while a file is scanned. */
type Component = {
  /** Colon count on the opening fence. */
  colons: number;
  /** Leading spaces on the opening fence. Slot lines must use the same indent. */
  indent: number;
  /** Whether this component is `dl-t`, `dl-translation`, or `dl-translate`. */
  translation: boolean;
  /** Locale codes already opened in this component. */
  slots: Set<string>;
};
/** Fenced code block that must not be read as Markdown component. */
type Fence = {
  /** Fence character, backtick or tilde. */
  marker: '`' | '~';
  /** Marker length. A closer must be at least this long. */
  size: number;
};
/** Locale allowlist loaded from `.nuxt/doclayer/locale.json`. */
type LocaleRegistry =
  | {
      /** Codes from `locale.json`. */
      ok: true;
      codes: ReadonlySet<string>;
    }
  | {
      /** `locale.json` is missing or unreadable. */
      ok: false;
      detail: string;
    };

/**
 * DL003 Markdownlint Rule
 *
 * Ensures `dl-t` slot lines are locale codes from `.nuxt/doclayer/locale.json`.
 *
 * @license MIT
 * @author vue.house
 * @preserve
 */
export default {
  names: ['DL003', 'dl-translation-slot-check'],
  description: 'Ensure dl-t slot names are locale codes from .nuxt/doclayer/locale.json',
  tags: ['doclayer', 'custom', 'content', 'component', 'dl-t', 'locale', 'rule'],
  parser: 'micromark',
  function: (params, onError) => {
    const components: Component[] = [];
    let fence: Fence | undefined;
    let reportedMissingRegistry = false;
    let localeRegistry: LocaleRegistry | undefined;
    params.lines.forEach((line, index) => {
      const fenceLine = readFence(line);
      if (fence) {
        if (fenceLine?.closer && fenceLine.marker === fence.marker && fenceLine.size >= fence.size) fence = undefined;
        return;
      }
      if (fenceLine) {
        fence = { marker: fenceLine.marker, size: fenceLine.size };
        return;
      }
      const component = components.at(-1);
      const componentClosing = resolveComponentClosing(line);
      if (componentClosing !== undefined && component?.colons === componentClosing) {
        components.pop();
        return;
      }
      const componentOpening = resolveComponentOpening(line);
      if (componentOpening) {
        components.push(componentOpening);
        if (!componentOpening.translation) return;
        localeRegistry = resolveLocaleRegistry(params.name, localeRegistry);
        if (!localeRegistry.ok) {
          const cleanFence = line.trim();
          reportedMissingRegistry = reportMissingRegistry(
            onError,
            reportedMissingRegistry,
            index + 1,
            line.indexOf(cleanFence) + 1,
            cleanFence.length,
            localeRegistry.detail,
          );
        }
        return;
      }
      if (!component?.translation) return;
      const slot = readSlotCode(line, component.indent);
      if (!slot) return;
      localeRegistry = resolveLocaleRegistry(params.name, localeRegistry);
      if (!localeRegistry.ok) return;
      reportSlot(onError, index + 1, slot, localeRegistry.codes, component.slots);
    });
  },
} as Rule;

/**
 * Loads `codes` from `.nuxt/doclayer/locale.json` under the app that owns `filePath`.
 *
 * @param filePath - Markdown file being linted (by markdownlint).
 * @returns Allowlisted locale codes, or a single setup error when the file is missing.
 * @example
 * ```ts
 * const localeRegistry = readLocaleRegistry('/app/content/docs/guide.md');
 * ```
 */
function getLocaleRegistry(filePath: string): LocaleRegistry {
  const appRoot = findAppRootPath(filePath);
  const cacheKey = appRoot ?? '';
  const cachedLocaleRegistry = localeRegistryCache.get(cacheKey);
  if (cachedLocaleRegistry) return cachedLocaleRegistry;

  const localeRegistry = loadLocaleRegistry(appRoot);
  localeRegistryCache.set(cacheKey, localeRegistry);
  return localeRegistry;
}
/**
 * Reads and checks `.nuxt/doclayer/locale.json` once for an app root.
 *
 * @param appRoot - Directory that contains `package.json`, or `null` when none was found.
 * @returns Allowlisted codes, or a setup error.
 */
function loadLocaleRegistry(appRoot: string | null): LocaleRegistry {
  if (!appRoot) return { ok: false, detail: MISSING_LOCALE_REGISTRY };

  const localeRegistryPath = join(appRoot, '.nuxt/doclayer/locale.json');
  if (!existsSync(localeRegistryPath)) return { ok: false, detail: MISSING_LOCALE_REGISTRY };

  try {
    const parsedLocaleRegistry: unknown = JSON.parse(readFileSync(localeRegistryPath, 'utf8'));
    const codes = readLocaleCodes(parsedLocaleRegistry);
    if (!codes) return { ok: false, detail: MISSING_LOCALE_REGISTRY };
    return { ok: true, codes: codes };
  } catch {
    return { ok: false, detail: MISSING_LOCALE_REGISTRY };
  }
}
/**
 * Reads allowlisted codes from a `locale.json` payload.
 *
 * Uses `codes` and `config.locales[].code` from the same file written by the locale-resolve module.
 *
 * @param localeRegistry - Parsed `.nuxt/doclayer/locale.json`.
 * @returns The code set, or `undefined` when no codes were found.
 */
function readLocaleCodes(localeRegistry: unknown): ReadonlySet<string> | undefined {
  if (!localeRegistry || typeof localeRegistry !== 'object') return undefined;

  const codes = new Set<string>();
  if ('codes' in localeRegistry && Array.isArray(localeRegistry.codes)) {
    for (const code of localeRegistry.codes) {
      if (typeof code === 'string' && code) codes.add(code);
    }
  }
  const config = 'config' in localeRegistry ? localeRegistry.config : undefined;
  if (config && typeof config === 'object' && 'locales' in config && Array.isArray(config.locales)) {
    for (const locale of config.locales) {
      if (!locale || typeof locale !== 'object' || !('code' in locale)) continue;
      const code = locale.code;
      if (typeof code === 'string' && code) codes.add(code);
    }
  }
  if (!codes.size) return undefined;
  return codes;
}
/**
 * Reads the locale code from a Markdown component slot line.
 *
 * A slot is one `#`, then a letter, at the translation fence indent.
 * `{attrs}` and a `|title` suffix are not part of the code.
 *
 * @param line - Source line, without the trailing newline.
 * @param indent - Leading spaces required to match the open translation fence.
 * @returns Code and the column range of `#code`, or `undefined` when the line is not a slot.
 * @example
 * ```ts
 * readSlotCode('#de|Deutsch', 0);
 * ```
 */
function readSlotCode(line: string, indent: number): { code: string; column: number; length: number } | undefined {
  if (indent > 0 && line.slice(0, indent) !== ' '.repeat(indent)) return undefined;

  const slotBody = line.slice(indent);
  const codeMatch = /^#([A-Za-z][\w-]*)(?:\|[^\s{]+)?(?:\{[^}]*\})?\s*$/.exec(slotBody);
  const code = codeMatch?.at(1)?.trim();
  if (!code) return undefined;

  return {
    code,
    column: indent + 1,
    length: code.length + 1,
  };
}
/**
 * Resolves whether `code` is an allowlisted locale.
 *
 * The language-only form and the `lang-REGION` form match each other: `pt` and `pt-BR` are the same slot
 * when either one is configured. A different region, such as `pt-PT`, does not match `pt-BR`.
 *
 * @param code - Slot code from a `#` line.
 * @param codes - Allowlist from `.nuxt/doclayer/locale.json`.
 * @returns Whether the slot names a configured locale.
 * @example
 * ```ts
 * resolveAllowlistedLocale('pt-BR', new Set(['pt']));
 * resolveAllowlistedLocale('pt', new Set(['pt-BR']));
 * ```
 */
function resolveAllowlistedLocale(code: string, codes: ReadonlySet<string>): boolean {
  if (codes.has(code)) return true;

  const language = code.split('-').at(0) ?? '';
  if (!language) return false;
  if (code !== language && codes.has(language)) return true;
  if (code !== language) return false;

  for (const code of codes) {
    if (code.startsWith(`${language}-`)) return true;
  }
  return false;
}
/**
 * Loads the locale allowlist the first time a translation fence appears in this file.
 *
 * @param filePath - Markdown file being linted.
 * @param cachedLocale - Registry already loaded for this file.
 * @returns Cached registry for the file's app.
 */
function resolveLocaleRegistry(filePath: string, cachedLocale: LocaleRegistry | undefined): LocaleRegistry {
  return cachedLocale ?? getLocaleRegistry(filePath);
}
/**
 * Opens a Markdown component fence (`::name`, with optional label and attributes/props).
 *
 * @param line - Source line.
 * @returns The component to push, or `undefined` when the line is not a component open.
 */
// TODO: unify with markdown tooling from the `dl` package
function resolveComponentOpening(line: string): Component | undefined {
  const componentOpener = /^( *)(:{2,})([A-Za-z][\w-]*)(\[[^\]]*\])?(\{[^}]*\})?\s*$/.exec(line);
  if (!componentOpener?.at(2) || !componentOpener.at(3)) return undefined;

  return {
    colons: componentOpener.at(2)?.length ?? 0,
    indent: componentOpener.at(1)?.length ?? 0,
    translation: TRANSLATION_TAGS.has(componentOpener.at(3)?.toLowerCase() ?? ''),
    slots: new Set(),
  };
}
/**
 * Reads the colon count of a Markdown component closer (`::` alone on the line).
 *
 * @param line - Source line.
 * @returns Colon count, or `undefined` when the line is not a closer.
 */
function resolveComponentClosing(line: string): number | undefined {
  const componentClosing = /^ *(:{2,})\s*$/.exec(line);
  if (!componentClosing?.at(1)) return undefined;
  return componentClosing.at(1)?.length;
}
/**
 * Detects a Markdown component fence marker at the start of a line.
 *
 * @param line - Source line.
 * @returns Marker character, length, and whether the rest of the line is empty (a closer).
 */
function readFence(line: string): { marker: '`' | '~'; size: number; closer: boolean } | undefined {
  const codeOpener = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
  const token = codeOpener?.at(1);
  if (!token) return undefined;

  const marker = token.startsWith('~') ? '~' : '`';
  return {
    marker,
    size: token.length,
    closer: (codeOpener?.[2] ?? '').trim() === '',
  };
}
/**
 * Reports one setup error when `locale.json` is missing. Later fences in the file stay quiet.
 *
 * @param onError - Markdownlint error callback.
 * @param reported - Whether this file already reported a missing registry.
 * @param lineNumber - 1-based line of the translation fence.
 * @param column - 1-based column of the fence.
 * @param length - Fence length, including the component name.
 * @param detail - Setup message from the failed registry load.
 * @returns `true` once this file has reported the missing registry.
 */
function reportMissingRegistry(
  onError: RuleOnError,
  reported: boolean,
  lineNumber: number,
  column: number,
  length: number,
  detail: string,
): boolean {
  if (reported) return true;
  onError({
    lineNumber,
    range: [column, length],
    detail,
  });
  return true;
}
/**
 * Flags a slot that is not an allowlisted locale code, or that repeats one in the same fence.
 *
 * @param onError - Markdownlint error callback.
 * @param lineNumber - 1-based slot line.
 * @param slot - Code and source range.
 * @param codes - Allowlist from `locale.json`.
 * @param codeSet - Codes already opened in this translation fence.
 */
function reportSlot(
  onError: RuleOnError,
  lineNumber: number,
  slot: { code: string; column: number; length: number },
  codes: ReadonlySet<string>,
  codeSet: Set<string>,
): void {
  const duplicate = codeSet.has(slot.code);
  if (!resolveAllowlistedLocale(slot.code, codes)) {
    onError({
      lineNumber,
      range: [slot.column, slot.length],
      detail: `"${slot.code} ${codes}" is not a locale code in .nuxt/doclayer/locale.json`,
    });
    return;
  }
  if (!duplicate) return;

  onError({
    lineNumber,
    range: [slot.column, slot.length],
    detail: `"${slot.code}" locale slot is duplicated`,
  });
}
// Define the translation component tags
const TRANSLATION_TAGS = new Set(['dl-t', 'dl-translation', 'dl-translate']);
// Define the missing locale registry error message
const MISSING_LOCALE_REGISTRY = 'Module setup has not generated .nuxt/doclayer/locale.json';
const localeRegistryCache = new Map<string, LocaleRegistry>();
