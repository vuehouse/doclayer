import { describe, expect, it } from 'vitest';
import { useAssistantSession } from '@vuehouse/dl-ai-kit/exports';
import { expectPromptCore, session } from './session-helpers';

const { buildRetrievalPrompt, detectTopicShift, shouldMergePriorContext } = useAssistantSession();

describe('defineDoclayerComponentUi → this macro', () => {
  const root = 'how to use defineDoclayerComponentUi?';

  it('anchors "show me the example on how to use this macro" to the root', () => {
    const follow = 'show me the example on how to use this macro';
    const retrieval = buildRetrievalPrompt(follow, session([root]));
    expectPromptCore(retrieval, `${root} ${follow}`);
    expect(retrieval).not.toMatch(/\bthi\b/);
    expect(detectTopicShift(follow, [root])).toBe(false);
    expect(shouldMergePriorContext({ priorContext: 'chunk', priorPrompts: [root] }, follow)).toBe(true);
  });

  it('anchors standalone "how to use this macro?" instead of embedding alone', () => {
    const follow = 'how to use this macro?';
    expectPromptCore(buildRetrievalPrompt(follow, session([root])), `${root} ${follow}`);
    expect(detectTopicShift(follow, [root])).toBe(false);
  });

  it('keeps the root even when prior context does not mention "macro"', () => {
    const follow = 'show me the example on how to use this macro';
    const context = 'Use defineDoclayerComponentUi to declare UI props for a DocLayer component.';
    expectPromptCore(buildRetrievalPrompt(follow, session([root], context)), `${root} ${follow}`);
  });

  it('embeds alone only when prior prompts are missing (session wiring gap)', () => {
    const follow = 'show me the example on how to use this macro';
    expectPromptCore(buildRetrievalPrompt(follow, session()), follow);
  });
});
