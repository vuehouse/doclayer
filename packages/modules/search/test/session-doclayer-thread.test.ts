import { describe, expect, it } from 'vitest';
import { useAssistantSession } from '@vuehouse/dl-ai-kit/exports';
import { session } from './session-helpers';

describe('doclayer onboarding thread', () => {
  const { buildRetrievalPrompt, detectTopicShift } = useAssistantSession();
  const prior = [
    "what's doclayer?",
    'and I can use it as a normal Nuxt module?',
    'And how to initialize it?',
    'How to initialize doclayer?',
  ];
  const followUp = 'and how to add it to the current nuxt application?';

  it('anchors same-thread follow-ups to the session opener, not an intermediate turn', () => {
    expect(detectTopicShift(followUp, prior)).toBe(false);
    const retrieval = buildRetrievalPrompt(followUp, session(prior));
    expect(retrieval.toLowerCase()).toContain("what's doclayer?");
    expect(retrieval).toContain(followUp.replace(/^and\s+/i, '').trim());
    expect(retrieval.toLowerCase()).not.toMatch(/^how to initialize it\?/);
  });
});
