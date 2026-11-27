import { describe, expect, it } from 'vitest';
import { useAssistantSession } from '@vuehouse/dl-ai-kit/exports';
import { expectPromptCore, session } from './session-helpers';

const { buildRetrievalPrompt, buildGenerationPrompt, detectTopicShift, shouldMergePriorContext } =
  useAssistantSession();

describe('what for is doclayer → build on top of it', () => {
  const root = 'what for is doclayer?';
  const follow = 'what I can build on top of it?';

  it('anchors the anaphoric follow-up instead of treating it as a shift', () => {
    expect(detectTopicShift(follow, [root])).toBe(false);
    expect(buildGenerationPrompt(follow, session([root]))).toBe(`${root} ${follow}`);
    expectPromptCore(buildRetrievalPrompt(follow, session([root])), `${root} ${follow}`);
  });

  it('does not expand into "add top" / "make top" CSS-utility bait', () => {
    const retrieval = buildRetrievalPrompt(follow, session([root]));
    expect(retrieval).not.toMatch(/\b(add|make|create|implement)\s+top\b/);
  });

  it('merges prior context for the follow-up', () => {
    const context =
      'DocLayer is a documentation framework for Nuxt. Extend it with custom adapters, components, and content collections.';
    expect(shouldMergePriorContext({ priorContext: context, priorPrompts: [root] }, follow)).toBe(true);
    expect(buildGenerationPrompt(follow, session([root], context))).toBe(`${root} ${follow}`);
  });
});
