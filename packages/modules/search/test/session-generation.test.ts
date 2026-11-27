import { describe, expect, it } from 'vitest';
import { useAssistantSession } from '@vuehouse/dl-ai-kit/exports';
import { session } from './session-helpers';

const { buildGenerationPrompt, buildRetrievalPrompt } = useAssistantSession();

describe('buildGenerationPrompt', () => {
  const root = 'how to use defineDoclayerComponentUi?';
  const follow = 'show me the example on how to use this macro';

  it('anchors the follow-up to the root without synonym expansion', () => {
    const generation = buildGenerationPrompt(follow, session([root]));
    expect(generation).toBe(`${root} ${follow}`);
    expect(generation).not.toMatch(/\b(leverage|render|display|list|apply)\b/);
  });

  it('still anchors when retrieval aspect-narrows alone', () => {
    const prior = ['should I store API keys in app.config.ts?'];
    const context =
      'Never store sensitive data in `app.config.ts`. Create a dedicated server route and have your adapter interact with it instead.';
    const followUp = 'how to create this server route?';
    // Retrieval may embed follow-up alone; generation must keep the root for the model.
    expect(buildRetrievalPrompt(followUp, session(prior, context)).startsWith(followUp)).toBe(true);
    expect(buildGenerationPrompt(followUp, session(prior, context))).toBe(`${prior[0]} ${followUp}`);
  });
});
