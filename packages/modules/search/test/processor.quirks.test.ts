import { describe, expect, it } from 'vitest';
import { preProcessor } from '../src/runtime/utils/processor';

describe('preProcessor remaining quirks', () => {
  it('fixes pipeline.`cleanup`Removes glue', () => {
    expect(preProcessor("Turborepo's`lint:typecheck`pipeline.`cleanup`Removes Turborepo cache")).toBe(
      "Turborepo's `lint:typecheck` pipeline. `cleanup` Removes Turborepo cache",
    );
  });

  it('collapses extra spaces before table description', () => {
    expect(preProcessor("using Turborepo's`build`pipeline. `dl:predev`   Runs the predev")).toBe(
      "using Turborepo's `build` pipeline. `dl:predev` Runs the predev",
    );
  });

  it('fixes pipeline.`cleanup`Removes without space after period', () => {
    expect(preProcessor("using Turborepo's`lint:typecheck`pipeline.`cleanup`Removes Turborepo cache")).toBe(
      "using Turborepo's `lint:typecheck` pipeline. `cleanup` Removes Turborepo cache",
    );
  });

  it('preserves Nuxt in catalog spans and fixes hyphen glue', () => {
    expect(preProcessor('`catalog:nuxt`- Contains Nuxt-specific dependencies (Prettier).')).toContain(
      '`catalog:nuxt` - Contains Nuxt-specific',
    );
    expect(preProcessor('(Prettier). `catalog:nuxt`- Contains')).toContain('`catalog:nuxt` - Contains');
    expect(preProcessor('`catalog nuxt`- Contains')).not.toContain('catalog uxt');
  });

  it('fixes exact #scripts and #dependency-catalogs glue from index', () => {
    expect(
      preProcessor("Turborepo's`lint:typecheck`pipeline.`cleanup`Removes cache and all`node_modules`directories"),
    ).toBe("Turborepo's `lint:typecheck` pipeline. `cleanup` Removes cache and all `node_modules` directories");
    expect(preProcessor("docs:build`Builds using Turborepo's`build`pipeline. `dl:predev`   Runs the predev")).toBe(
      "`docs:build` Builds using Turborepo's `build` pipeline. `dl:predev` Runs the predev",
    );
    expect(
      preProcessor('(ESLint, Commitlint, Prettier). `catalog:nuxt`- Contains all dependencies related to Nuxt'),
    ).toContain('`catalog:nuxt` - Contains all dependencies related to Nuxt');
  });

  it('separates a connector word glued directly to an opening code span (in`DlCode`)', () => {
    expect(preProcessor('displaying file extensions in`DlCode` component.')).toBe(
      'displaying file extensions in `DlCode` component.',
    );
    expect(preProcessor('switch between `dark` and`light` color schemes')).toBe(
      'switch between `dark` and `light` color schemes',
    );
  });

  it('splits prose glued on both sides of a code span (the`note`type)', () => {
    expect(preProcessor('the`note`type')).toBe('the `note` type');
    expect(preProcessor('the`DlCode`component,')).toBe('the `DlCode` component,');
  });

  it('separates a span heading from its following capitalized prose (`@nuxt/icon`This)', () => {
    expect(preProcessor('`@nuxt/icon`This Nuxt Module is included')).toBe(
      '`@nuxt/icon` This Nuxt Module is included',
    );
  });

  it('keeps hyphenated identifiers intact (dl-state-name, not dl-state-ame)', () => {
    expect(preProcessor('(e.g., `dl-data-type="button"`, `dl-state-name`, `dl-tabs-index`),')).toBe(
      '(e.g., `dl-data-type="button"`, `dl-state-name`, `dl-tabs-index`),',
    );
    expect(preProcessor('the `dl-state-name` attribute')).toContain('`dl-state-name`');
  });

  it('restores parity when a dotted-path span lost its opener mid-sentence', () => {
    expect(preProcessor('You can read more about`app.config.ts`in the Nuxt documentation.')).toBe(
      'You can read more about `app.config.ts` in the Nuxt documentation.',
    );
    expect(preProcessor('defined via the`CustomAppConfig`type.')).toBe('defined via the `CustomAppConfig` type.');
  });

  it('dedupes a heading token repeated into the body without an opener', () => {
    expect(preProcessor('`app.config.ts` app.config.ts`is a relatively new feature')).toBe(
      '`app.config.ts` is a relatively new feature',
    );
  });

  it('does not treat a path segment as a table-header word (`.github/workflows` folder)', () => {
    expect(preProcessor('Add it to the `.github/workflows`folder in the root')).toBe(
      'Add it to the `.github/workflows` folder in the root',
    );
    expect(preProcessor('place it in the `server/api`folder')).toBe('place it in the `server/api` folder');
  });

  it('collapses an identical span duplicated verbatim (heading echoed into the body)', () => {
    expect(preProcessor('`app.config.ts` `app.config.ts` is a relatively new feature.')).toBe(
      '`app.config.ts` is a relatively new feature.',
    );
    expect(preProcessor('the `nuxt/llms` `nuxt/llms` tooling note')).toBe('the `nuxt/llms` tooling note');
  });

  it('keeps the real configuration paragraph fully spaced (verbatim heading duplicate)', () => {
    const input =
      'For this, we use `app.config.ts` `app.config.ts` is a relatively new feature. You can read more about `app.config.ts` in the Nuxt documentation. To ensure type-safe configuration, we provided a macro function called `defineDoclayerAppConfig`. This wraps your App Config, defined via the `CustomAppConfig` type. You can treat `app.config.ts` just like a regular file.';
    expect(preProcessor(input)).toBe(
      'For this, we use `app.config.ts` is a relatively new feature. You can read more about `app.config.ts` in the Nuxt documentation. To ensure type-safe configuration, we provided a macro function called `defineDoclayerAppConfig`. This wraps your App Config, defined via the `CustomAppConfig` type. You can treat `app.config.ts` just like a regular file.',
    );
  });

  it('does not glue a slash-path span to the next span via its inner segment (`nuxt/llms`, `server/api`)', () => {
    expect(preProcessor('why the `nuxt/llms` Large Language Models. Like `robots.txt` here.')).toBe(
      'why the `nuxt/llms` Large Language Models. Like `robots.txt` here.',
    );
    expect(
      preProcessor('it inside the `server/api` folder. Notice the use of the `useAdapterData` composable'),
    ).toBe('it inside the `server/api` folder. Notice the use of the `useAdapterData` composable');
    expect(preProcessor('a `.github/workflows` folder and a `VERCEL_TOKEN` secret.')).toBe(
      'a `.github/workflows` folder and a `VERCEL_TOKEN` secret.',
    );
  });

  it('keeps multi-word code phrases intact (does not split their inner tokens)', () => {
    expect(preProcessor('an `as const` equivalent of the configuration.')).toBe(
      'an `as const` equivalent of the configuration.',
    );
    expect(preProcessor('you can run the `pnpm build` command to build.')).toBe(
      'you can run the `pnpm build` command to build.',
    );
    expect(preProcessor('maintain the `script setup` block first.')).toBe('maintain the `script setup` block first.');
    expect(preProcessor("Since Vue's `useSlots` has an internal flag.")).toBe(
      "Since Vue's `useSlots` has an internal flag.",
    );
  });

  it('keeps primitive default glued after a typed span (`boolean false`)', () => {
    expect(preProcessor(' ` local `boolean false`Whether to use a locally defined URL.')).toBe(
      '`local` `boolean` false` Whether to use a locally defined URL.',
    );
  });

  it('does not re-split a header word that is itself span content (`@type`)', () => {
    expect(preProcessor('Its `@type` is set to `WebSite`, which is the default.')).toBe(
      'Its `@type` is set to `WebSite`, which is the default.',
    );
  });

  it('does not treat the tail of a $-prefixed span as a prose opener (`$doc`)', () => {
    expect(preProcessor('pass it using `$doc` handler and let the component use the `local` link.')).toBe(
      'pass it using `$doc` handler and let the component use the `local` link.',
    );
    expect(preProcessor('accessed using the special data binding `$doc` handler.')).toBe(
      'accessed using the special data binding `$doc` handler.',
    );
  });

  it('keeps a whole config paragraph spaced once parity is restored', () => {
    const input =
      "You can read more about`app.config.ts`in the Nuxt documentation. We've provided a macro function called`defineDoclayerAppConfig`. This is defined via the`CustomAppConfig`type. You can treat`app.config.ts`just like a regular file.";
    expect(preProcessor(input)).toBe(
      "You can read more about `app.config.ts` in the Nuxt documentation. We've provided a macro function called `defineDoclayerAppConfig`. This is defined via the `CustomAppConfig` type. You can treat `app.config.ts` just like a regular file.",
    );
  });
});
