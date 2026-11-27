import { describe, expect, it } from 'vitest';
import { preProcessor } from '../src/runtime/utils/processor';

describe('full scripts section', () => {
  it('fixes the mangled #scripts excerpt from _content.json', () => {
    const input =
      "lint:typecheck`Runs TypeScript type checking across all packages and apps using Turborepo's`lint:typecheck`pipeline. cleanup`Removes Turborepo cache and all node_modules`directories throughout the monorepo.` `cleanup:cache` Removes Turborepo cache and all `.output` directories (build artifacts) from the monorepo.`cleanup:deep` Performs a deep cleanup removes Turborepo cache, prunes PNPM store, and deletes all `node_modules`,`lib`,`.nuxt`,`.data`,`.output`, and`.turbo` directories. docs:build`Builds the DocLayer documentation app for production using Turborepo's`build`pipeline. dl:predev` Runs the predev";
    const output = preProcessor(input);
    expect(output).toContain('`lint:typecheck` Runs');
    expect(output).toContain("Turborepo's `lint:typecheck` pipeline.");
    expect(output).toContain('`cleanup` Removes');
    expect(output).toContain('`node_modules` directories');
    expect(output).toContain('`cleanup:cache` Removes');
    expect(output).toContain('`docs:build` Builds');
    expect(output).toContain("Turborepo's `buildpipeline.dl:predev` Runs");
    expect(output).toContain('`node_modules`, `lib`, `.nuxt`');
    expect(output).not.toMatch(/pipeline\.cleanup/);
    expect(output).not.toMatch(/`node_modules`,`lib`/);
  });
});
