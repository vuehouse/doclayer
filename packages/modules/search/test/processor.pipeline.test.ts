import { describe, expect, it } from 'vitest';
import { postProcessor, preProcessor } from '../src/runtime/utils/processor';

describe('processor pipeline', () => {
  it('chains pre and post processing for search output', () => {
    const indexed = preProcessor('`docs:build`Builds using Turborepo\'s`build`pipeline.');
    const displayed = postProcessor(indexed, { code: true });

    expect(indexed).toBe("`docs:build` Builds using Turborepo's `build` pipeline.");
    expect(displayed).toBe("docs:build Builds using Turborepo's build pipeline.");
    expect(displayed).not.toContain('`');
  });
});
