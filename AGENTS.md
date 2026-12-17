# Intro

DocLayer is a modular toolkit/framework for building, styling, and managing technical documentation sites and blogs. This repository is the **DocLayer monorepo**: publishable Nuxt modules under `packages/modules/` and the reference docs app at `apps/docs` (`@vuehouse/dl-docs`).

## Documented source

This site writes about code that may not live in the docs app. Read that source before stating an API, a prop, or a behavior. Do not invent it from the docs page or from memory. Do not paste the source into the prompt; open the files the task needs.

- Docs app: `apps/docs`
- Documented source: `packages/modules/dl/` for `@vuehouse/dl`. When a page is about another module, use its folder under `packages/modules/` (`core`, `search`, `ai-kit`, `vercel`, etc.).

## Agent rules

- Treat `packages/modules/dl/` as the source of truth for theme, schema, utilities, and content components shipped as `@vuehouse/dl`.
- Use `apps/docs` as the reference consumer: how a DocLayer site wires workspace packages together.
- Configure the module before duplicating functionality locally in apps.
- Keep local overrides minimal and intentional.
- Prefer existing content components over custom markup.
- Avoid broad global style overrides unless necessary.
- Keep changes scoped. Inspect nearby files before editing.
- Start from the files named in the task, then search and follow imports. Do not explore unrelated packages or apps.
- Patch, do not rewrite, unless a rewrite is requested.
- If requirements are unclear, ask or stop instead of inventing behavior.
- Ask before creating new files or directories.
- Don't travel outside the repository unless asked.
- Do not add one-off hardcoded workarounds, `node_modules` patches, or commented-out hacks.
- Do not perform destructive git operations.
- Always respect user changes, after the task is complete, and before the new one; never reuse provided code from the previous run if changed.

## Where to look first

- Monorepo overview: `apps/docs/content/docs/09.advanced/02.monorepo.md`
- Docs app content: `apps/docs/content/`
- Content contract: `apps/docs/content/AGENTS.md`
- Docs app config: `apps/docs/nuxt.config.ts`, `apps/docs/app/app.config.ts`, `apps/docs/content.config.ts`
- Docs app local components: `apps/docs/app/components/`
- Core module source: `packages/modules/dl/`
- Related modules:
  - Core: `packages/modules/core/`
  - Search: `packages/modules/search/`
  - AI Kit: `packages/modules/ai-kit/`
  - Vercel: `packages/modules/vercel/`
- Content component sources: `packages/modules/dl/src/runtime/components/content/`
- Internal modules: `packages/modules/dl/src/utils/modules/`
- Shared ESLint: `packages/config/eslint/`
- Shared build config: `packages/config/builder/`
- MDL rules: `packages/mdl-rules/`
- CLI: `packages/cli/`
- Writing guide: `apps/docs/content/docs/02.guidelines/04.writing-content.md`
- Components index: `apps/docs/content/docs/03.components/01.index.md`
- Utilities index: `apps/docs/content/docs/04.utils/01.index.md`
- Package manager: `pnpm`
- Content agent rules: `apps/docs/content/AGENTS.md`
- On-demand skills: `.agents/skills/` (see #Skills for details).

### Optimize for

- Keep packages and the docs app building cleanly together
- Reuse module primitives before adding local abstractions
- Keep edits easy to review

## Skills

Read the matching `SKILL.md` from `.agents/skills/` when the task fits. Do not paste skill bodies into chat.

- `write-doclayer-content-page` — create or edit Markdown in `apps/docs/content/`
- `reuse-doclayer-content-component` — prefer existing `Dl*` components before custom markup
- `create-doclayer-content-component` — new Vue content components in `apps/docs/app/components/content/` or module sources when extending `@vuehouse/dl`
- `translate-doclayer-content` — wrap a Markdown fragment in `::dl-t`, read `dl.locale`, and fill locale slots with translations

## Commands

- Prepare modules for development: `pnpm module:stub`
- Docs dev (from repo root): `pnpm docs:dev`
- Docs dev (from `apps/docs`): `pnpm dev:app`
- Lint (from repo root): `pnpm lint` or narrower `pnpm lint:eslint`, `pnpm lint:typecheck`, `pnpm lint:markdown`, `pnpm lint:knip`
- Docs preview: `pnpm docs:preview`
- Do not run `pnpm build` or `pnpm docs:build` to verify routine work.
- When running tests, use a single Node process. Close it before starting another.

## Code conventions

Match the nearest file of the same type. Prefer reuse over new code.

- Aim for modularity and reusability (DRY).
- Do not add new layers or abstractions unless asked (KISS).
- Use design and architecture patterns when they fit the context.
- Always try to reuse existing types, utilities (utils, composables, macros, etc.), and components before adding new ones; especially within the package context.
- Keep code compact and aligned with nearby files; apply discoverable style; use one-liners for simple logic when they stay readable; never use one-liners for if/else statements; never drop brackets for if/else statements.
- Create a variable only when it is reused or when the expression is otherwise unclear; variables should be named in a way that is easy to understand and predict the value; don't use single word names unless they are truly self-explanatory.
- Prefer native array methods over native loops if not necessary.
- Always seek for natural, most performant platform (browser, Node.js, etc.) APIs.
- Prefer for hoisted functions.
- Keep types outside the mine implementation unless locality is required or more fittable.
- Use `//` comments for non-obvious variables and intent; do not comment self-explanatory names.
- Always follow the comments conventions along the files you edit; look siblings for examples.
- Avoid splitting code with unnecessary empty lines; prefer compact code and place line breaks after early returns.
- Document all functions and types with JSDoc. Do not repeat TypeScript types in JSDoc (no `{string}`).
- JSDoc shape:
  - description first, then a blank line,
  - `@async` when applicable, then `@param`, `@template` (with a description),
  - always add `@example` when applicable,
  - use `@returns` only when there is a meaningful return; always omit it for `void`(s).
- Use internal aliases for local types and utilities; follow the repository conventions (with package.imports) for aliases.
- Imports: libraries/dependencies first, then types, with a blank line between groups.
- Vue SFCs:
  - `<script setup lang="ts">` then `<template>`,
  - types on the top of the file, just after the imports,
  - then define `props`, `emits`, and `slots`,
  - initialization of composables or external instances just after,
  - always prefer the reactivity and the composition API,
  - try to separate code by logical blocks (corresponding variables along with the functions),
  - use computation for complex logic and memory storage.
- CSS:
  - styles live in `packages/modules/dl/src/runtime/assets/styles/`,
  - always use Tailwind CSS classes,
  - prefer utility classes over custom styles,
  - use native CSS if TW classes are not available / certain definitions are not possible to achieve with TW classes,
  - utility classes should be defined with `u-` prefix,
  - components utilities should be defined with `uc-` prefix,
  - use `@apply` for utility classes.
- Never use:
  - `~` or `@` characters for relative paths (aliases),
  - HTML like characters like: →, …, etc. (not allowed in comments, use native characters instead).
