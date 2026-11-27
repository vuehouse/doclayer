import { describe, expect, it } from 'vitest';
import { useAssistantSession } from '@vuehouse/dl-ai-kit/exports';
import { expectPromptCore, session } from './session-helpers';

const { buildRetrievalPrompt, buildGenerationPrompt, detectTopicShift, shouldMergePriorContext } =
  useAssistantSession();

describe('adapter → example → credential thread', () => {
  const p1 = 'how to build a new adapter';
  const p2 = 'how to build a new adapter? can you show me the example?';
  const p3 = 'what if I need to pass some secret credential inside?';
  const context =
    'To build a new adapter, use defineDoclayerAdapter. Never store sensitive data in app.config.ts. Create a dedicated server route and have your adapter interact with it instead.';

  it('does not treat the example clarification as a topic shift', () => {
    expect(detectTopicShift(p2, [p1])).toBe(false);
    expectPromptCore(
      buildRetrievalPrompt(p2, session([p1])),
      'how to build a new adapter can you show me the example?',
    );
    expect(buildGenerationPrompt(p2, session([p1]))).toBe('how to build a new adapter can you show me the example?');
  });

  it('keeps the adapter root on a what-if credential follow-up', () => {
    const prior = [p1, p2];
    expect(detectTopicShift(p3, prior)).toBe(false);
    expect(detectTopicShift(p3, prior, context)).toBe(false);
    expect(shouldMergePriorContext({ priorPrompts: prior, priorContext: context }, p3)).toBe(true);

    expectPromptCore(buildRetrievalPrompt(p3, session(prior, context)), `${p1} ${p3}`);
    expect(buildGenerationPrompt(p3, session(prior, context))).toBe(`${p1} ${p3}`);
    expectPromptCore(buildRetrievalPrompt(p3, session(prior)), `${p1} ${p3}`);
    expect(buildGenerationPrompt(p3, session(prior))).toBe(`${p1} ${p3}`);
  });

  it('keeps the adapter root when prior history is only the opener', () => {
    expect(detectTopicShift(p3, [p1], context)).toBe(false);
    expectPromptCore(buildRetrievalPrompt(p3, session([p1], context)), `${p1} ${p3}`);
    expect(buildGenerationPrompt(p3, session([p1], context))).toBe(`${p1} ${p3}`);
  });
});
