import { describe, expect, it } from 'vitest';
import { preProcessor } from '../src/runtime/utils/processor';

describe('preProcessor scripts table', () => {
  it('preserves command column spacing and pipeline references', () => {
    expect(
      preProcessor(
        "`docs:build` Builds the DocLayer documentation app for production using Turborepo's `build` pipeline.",
      ),
    ).toBe("`docs:build` Builds the DocLayer documentation app for production using Turborepo's `build` pipeline.");
    expect(preProcessor('`docs:build`Builds the DocLayer documentation app')).toBe(
      '`docs:build` Builds the DocLayer documentation app',
    );
    expect(preProcessor('`dev:package`Starts development servers only for selected packages')).toBe(
      '`dev:package` Starts development servers only for selected packages',
    );
    expect(preProcessor("Turborepo's `lint:typecheck` pipeline. `cleanup` Removes Turborepo cache")).toBe(
      "Turborepo's `lint:typecheck` pipeline. `cleanup` Removes Turborepo cache",
    );
    expect(preProcessor('`cleanup`Removes Turborepo cache')).toBe('`cleanup` Removes Turborepo cache');
  });

  it('fixes monorepo scripts table excerpt patterns', () => {
    const input =
      "Command Description `build` Runs Turborepo `build` pipeline. `lint:typecheck` Runs TypeScript type checking across all packages and apps using Turborepo's `lint:typecheck` pipeline. `cleanup` Removes Turborepo cache and all `node_modules` directories. `docs:build` Builds the DocLayer documentation app for production using Turborepo's `build` pipeline.";
    const output = preProcessor(input);
    expect(output).toContain('`docs:build` Builds');
    expect(output).toContain('`lint:typecheck` Runs');
    expect(output).toContain('`lint:typecheck` pipeline.');
    expect(output).toContain('`cleanup` Removes');
    expect(output).not.toMatch(/`docs:build`Builds/);
    expect(output).not.toMatch(/`lint:typecheck`Runs/);
    expect(output).not.toMatch(/pipeline\.`cleanup`/);
    expect(output).not.toMatch(/`lint:typecheck`pipeline/);
  });

  it('preserves possessive before script names', () => {
    expect(preProcessor("Turborepo's`lint:eslint` pipeline")).toContain("Turborepo's `lint:eslint`");
    expect(preProcessor('using the `--dldev` flag when running')).toContain('`--dldev`');
  });

  it('fixes mangled cleanup:deep comma lists and publish rows', () => {
    const cleanup = 'deletes all`node_modules`,`lib`,`.nuxt`,`.data`,`.output`, and`.turbo directories.';
    expect(preProcessor(cleanup)).toContain('`node_modules`, `lib`, `.nuxt`, `.data`, `.output`');
    expect(preProcessor(cleanup)).toContain('and `.turbo` directories');
    expect(preProcessor(cleanup)).not.toMatch(/`node_modules`,`lib`/);

    expect(preProcessor('packaging. publish:all`Publishes all packages in the`packages`directory')).toContain(
      'packaging. `publish:all` Publishes',
    );
    expect(preProcessor('packaging. publish:all`Publishes all packages in the`packages`directory')).toContain(
      '`packages` directory',
    );
  });

  it('fixes pipeline and dl:predev row boundary glue', () => {
    expect(preProcessor("repo's `build` `pipeline.` dl:predev`Runs the predev")).toContain(
      '`build` pipeline. `dl:predev` Runs',
    );
  });

  it('fixes mangled possessive, pipeline, cleanup, and comma-list patterns from #scripts', () => {
    expect(preProcessor("Turborepo's`build`pipeline. dl:predev`Runs")).toBe(
      "Turborepo's `build` pipeline. `dl:predev` Runs",
    );
    expect(preProcessor("Turborepo's`lint:typecheck`pipeline. cleanup`Removes")).toBe(
      "Turborepo's `lint:typecheck` pipeline. `cleanup` Removes",
    );
    expect(
      preProcessor(
        "lint:typecheck`Runs TypeScript type checking across all packages and apps using Turborepo's`lint:typecheck`pipeline.",
      ),
    ).toBe(
      "`lint:typecheck` Runs TypeScript type checking across all packages and apps using Turborepo's `lint:typecheck` pipeline.",
    );
    expect(
      preProcessor('cleanup`Removes Turborepo cache and all node_modules`directories throughout the monorepo.'),
    ).toBe('`cleanup` Removes Turborepo cache and all `node_modules` directories throughout the monorepo.');
    expect(preProcessor('monorepo.` `cleanup:cache` Removes')).toBe('monorepo. `cleanup:cache` Removes');
    expect(
      preProcessor("docs:build`Builds the DocLayer documentation app for production using Turborepo's`build`pipeline."),
    ).toBe("`docs:build` Builds the DocLayer documentation app for production using Turborepo's `build` pipeline.");
    expect(
      preProcessor('deletes all `node_modules`,`lib`,`.nuxt`,`.data`,`.output`, and`.turbo` directories.'),
    ).toContain('`node_modules`, `lib`, `.nuxt`, `.data`, `.output`');
  });
});
