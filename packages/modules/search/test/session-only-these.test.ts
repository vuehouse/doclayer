import { describe, expect, it } from 'vitest';
import { useAssistantSession } from '@vuehouse/dl-ai-kit/exports';
import { session } from './session-helpers';

describe('anaphoric short follow-ups', () => {
  const { buildRetrievalPrompt, detectTopicShift, shouldMergePriorContext } = useAssistantSession();

  it('anchors "only these?" to the built-in components thread', () => {
    const prior = ["what's doclayer?", 'what built-in components it has?'];
    const followUp = 'only these?';
    const context = 'DocLayer ships built-in content components: DlCode, DlCallout, DlHero, DlImage, DlLink, and more.';

    expect(detectTopicShift(followUp, prior, context)).toBe(false);
    expect(shouldMergePriorContext({ priorContext: context, priorPrompts: prior }, followUp)).toBe(true);

    const retrieval = buildRetrievalPrompt(followUp, session(prior, context));
    expect(retrieval).toContain('built-in components');
    expect(retrieval).toContain('only these?');
    expect(retrieval.trim()).not.toBe('only these?');
  });

  it('anchors "only these?" even without prior context dump', () => {
    const prior = ["what's doclayer?", 'what built-in components it has?'];
    const retrieval = buildRetrievalPrompt('only these?', session(prior));
    expect(retrieval).toContain('built-in components');
    expect(retrieval).toContain('only these?');
  });
});
