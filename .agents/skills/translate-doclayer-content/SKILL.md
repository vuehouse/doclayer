---
name: translate-doclayer-content
description: >-
  Wraps selected Markdown in DlTranslate (`::dl-t`) with locale slots and
  machine-translated text. Use when the user adds a content fragment and asks to
  translate, localize, add language slots, or internationalize DocLayer Markdown.
---

# Translate DocLayer content with `DlTranslate`

Typical flow: the user **selects a fragment** in a Markdown file, adds it to the agent, and asks for **translation**. Produce an edit that wraps that fragment in `::dl-t` (alias: `::dl-translate`, `::dl-translation`) and fills **one slot per configured locale**.

Read first:

- `apps/docs/content/AGENTS.md` (or the target app’s `content/AGENTS.md`),
- [Translations](https://doclayer.dev/docs/guidelines/translations),
- [DlTranslate](https://doclayer.dev/docs/components/translate).

Component source (behavior): `packages/modules/dl/src/runtime/components/content/Translate.vue`.

## 1. Lock scope

- Edit **only** the fragment the user attached, unless they explicitly ask for the whole page or file.
- Note the **target file path** and whether the fragment is already inside `::dl-t`.
- If the selection is inside a fenced `DlCode` sample, **do not** translate the sample unless the user asked to change the example itself; translate **live** page content instead.

## 2. Read locale configuration

Resolve languages from the **consumer app** (for this monorepo, start at `apps/docs/app/app.config.ts`):

- `dl.locale.default` — default language code (body of `::dl-t`, **no** `#` slot line).
- `dl.locale.locales` — every `{ code, label }` entry.

Fallback when the app has not been dev-built: read `.nuxt/doclayer/locale.json` under that app (same codes Markdownlint rule **DL003** uses).

**Stop and report** if:

- `locale` is missing or `locales` has only one code (no second language to translate into).
- The user asked for a language that is **not** in `locales`.

**Slot codes:** use the exact `code` strings from config (e.g. `de`, `pt-BR`). Do not invent codes. `pt` and `pt-BR` can match the same slot when only one of them is configured (see DL003 allowlist rules in `packages/mdl-rules/src/rules/DL003.ts`).

## 3. Decide wrap vs extend

| Situation                     | Action                                                                   |
| ----------------------------- | ------------------------------------------------------------------------ |
| Plain Markdown, no `::dl-t`   | Wrap the fragment in a new `::dl-t` block.                               |
| Fragment already in `::dl-t`  | Keep the fence; add or update `#code` sections only.                     |
| Only some locales requested   | Add those slots; leave existing slots unchanged.                         |
| Default-language body missing | Put the current source language text in the default body (unnamed slot). |

## 4. Apply `::dl-t` markup

Template (replace codes and bodies):

```markdown
::dl-t

Default-locale content (same as before unless the user asked to rewrite it).

#de

Translated body for Deutsch.

#pt

Translated body for Portuguese.

::
```

Rules:

- Opening fence: `::dl-t` (or `::dl-translate`). Closing fence: `::` with the **same** colon count.
- **Default locale:** all content **before** the first `#code` line. Never add `#en` (or `#` + `default`) for the default code.
- **Other locales:** a line that is **only** `#` + code at the **same indent** as `::dl-t` (usually column 0). Blank line after the slot line, then translated content. This is **not** a Markdown heading.
- Preserve structure: headings, lists, tables, blank lines, and nested `::dl-*` blocks inside each slot when the source had them.
- Do **not** nest a second `::dl-t` around content that is already fully wrapped unless the source design requires it.

## 5. What to translate vs keep

Translate human-facing text:

- Paragraphs, list items, callout titles and bodies, table cells meant for readers, `DlLink` **labels** when they are prose.

Do **not** translate or alter:

- MDC component names and fences (`::dl-callout`, props in `{...}`).
- Path map markers (`$docs-...`, `$nuxt`, etc.), URLs, file paths, command names, env vars, TypeScript or shell **code** (inside `DlCode` or inline code backticks).
- `DlPrompter` phrases unless the user asked to localize prompters.
- Front matter keys (`title`, `description`) unless the user included them in the selection or asked to translate page metadata separately.

Match the tone of the existing docs (instructional, precise). Prefer domain-appropriate technical terms in each language.

## 6. Validate before finishing

- Every **non-default** code in `dl.locale.locales` has a `#code` slot (unless the user limited scope).
- No `#` slot lines use codes outside the locale allowlist (DL003).
- No fake slots like `#v1` (version slots belong on other components, not `dl-t`).
- Content outside `::dl-t` stays unchanged when only a fragment was selected.

Optional: `pnpm lint:markdown` on the edited file when the user wants verification.

## 7. Report back

Briefly state:

- Which locales you read from config (default + targets).
- Whether you wrapped or extended `::dl-t`.
- Any locale you skipped and why (user scope, missing config, or untranslated strict mode — `dl.locale.untranslated: 'strict'` leaves empty slots when translation is missing; still add slots if the user asked for full localization).

Do not run `pnpm build` or `pnpm docs:build` to verify.
