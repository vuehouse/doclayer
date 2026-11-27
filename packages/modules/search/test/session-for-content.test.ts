import { describe, expect, it } from 'vitest';
import { useAssistantSession } from '@vuehouse/dl-ai-kit/exports';
import { session } from './session-helpers';

describe('short clarification follow-ups', () => {
  const { buildRetrievalPrompt, detectTopicShift } = useAssistantSession();
  const prior = [
    'how to create a first content page?',
    "Isn't my changes will be overwritten by the app while starting it again, since the config file is automatically created?",
    'what if I will add my new collection config and it will be recreated?',
    'where to place my new content page?',
    'do I need to register the collection somehow?',
    "really, I don't need to register new custom collection?",
    'and where should I put this configuration?',
  ];

  it('anchors "for content?" to the configuration thread', () => {
    const followUp = 'for content?';
    const retrieval = buildRetrievalPrompt(followUp, session(prior));
    expect(detectTopicShift(followUp, prior)).toBe(false);
    expect(retrieval.trim()).not.toBe('for content?');
    expect(retrieval.toLowerCase()).toContain('configuration');
    expect(retrieval).toContain('for content?');
  });
});
