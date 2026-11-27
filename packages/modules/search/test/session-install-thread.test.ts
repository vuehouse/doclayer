import { describe, expect, it } from 'vitest';
import { useAssistantSession } from '@vuehouse/dl-ai-kit/exports';
import { expectPromptCore, session } from './session-helpers';

const { buildRetrievalPrompt, buildGenerationPrompt, detectTopicShift } = useAssistantSession();

describe('doclayer → use it → install it', () => {
  const p1 = 'what for is doclayer?';
  const p2 = 'what for I can use it?';
  const p3 = 'how to install it?';

  it('keeps the session opener as root for install follow-up', () => {
    expect(detectTopicShift(p2, [p1])).toBe(false);
    expect(detectTopicShift(p3, [p1, p2])).toBe(false);

    expectPromptCore(buildGenerationPrompt(p2, session([p1])), `${p1} ${p2}`);
    expectPromptCore(buildGenerationPrompt(p3, session([p1, p2])), `${p1} ${p3}`);
    expectPromptCore(buildRetrievalPrompt(p3, session([p1, p2])), `${p1} ${p3}`);

    expect(buildGenerationPrompt(p3, session([p1, p2]))).not.toContain(p2);
  });
});
