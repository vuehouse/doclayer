# Content author rules

DocLayer is a content framework on top of Vue, Nuxt, Nuxt Content, and Nuxt UI. Pages are Markdown rendered by `@vuehouse/dl`.
Write for people who are installing the module and authoring Markdown, not for people reading Vue source.

## Voice

- Be precise and instructional. Prefer examples over theory.
- Do not invent APIs, props, or components. Read the writing guide and an existing page first.

For step-by-step page work, use the `write-doclayer-page` skill in `.agents/skills/` or `.cursor/skills/` (see root `AGENTS.md`).

## Where to look first

- Before writing or editing a page, read:
  - `content/docs/02.guidelines/04.writing-content.md`
  - `content/docs/03.components/01.index.md`
- One existing page in the same collection.
- The source this site documents, from the repository root: `packages/modules/dl/` (or the matching folder under `packages/modules/` when the page is about another module). Read it before stating an API, a prop, or a behavior. See root `AGENTS.md`.
- For step-by-step page work, use the `write-doclayer-content-page` skill in `.agents/skills/` (see root `AGENTS.md`).

## Hard rules

- Required frontmatter: `title`, `description`.
- Put a `.navigation.yml` (`title`, `icon`) in each collection section (e.g. `content/docs/<section>/<page>.md`).
- Always follow the `.markdownlint.json` rules.
- Nest at most two levels: `content/docs/section/page.md` (never do this: `apps/docs/content/docs/section/page.md`).
- Order files and folders with numeric prefixes (`01.`, `02.`).
- Start in-page headings at `H2`. Keep hierarchy consecutive.
- Always use `DlLink` for internal links (path map markers from `app/app.config.ts` and `.nuxt/doclayer/path-map.json`); verify its markers.
- Always wrap code samples in `DlCode`; never within the standalone backticks (```).
- Use `DlCallout` for notes (`note` for internal tips, `info` for general knowledge, `warning` for risk).
- Use `DlTooltip` for short inline definitions.
- Use `DlRenderer` for repeated Markdown snippets, located within the `content/_shared` directory; prefer using/creating them; verify names.
- Use `DlPrompter` for hidden synonyms and assistant recall. Do not put secrets there.
- Do not use the `path` frontmatter field.
- Do not use `_llmSection` yet; it is not handled.
- Use `pnpm` to define commands.

## Optional rules

- If a DocLayer component already covers the need, use it. Do not drop to raw HTML or ad-hoc Markdown layouts.
- Verify in the running app (`pnpm docs:dev` from the repo root, or `pnpm dev:app` from `apps/docs`).
- Check heading hierarchy, sidebar order, links and its structure, callout types, and that no required component was replaced with raw markup. Do not run `pnpm build` or `pnpm docs:build` to verify.
