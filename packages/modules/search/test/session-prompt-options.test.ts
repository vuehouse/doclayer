import { describe, expect, it } from 'vitest';
import { useAssistantSession } from '@vuehouse/dl-ai-kit/exports';
import { session } from './session-helpers';

const { buildRetrievalPrompt, buildGenerationPrompt } = useAssistantSession();

describe('SessionPromptOptions', () => {
  it('disables synonym expansion when expandSynonyms is false', () => {
    const prompt = 'how to build an adapter?';
    const withSynonyms = buildRetrievalPrompt(prompt, session(), { expandSynonyms: true });
    const withoutSynonyms = buildRetrievalPrompt(prompt, session(), { expandSynonyms: false });

    expect(withoutSynonyms).toBe(prompt);
    expect(withSynonyms.startsWith(prompt)).toBe(true);
    expect(withSynonyms.length).toBeGreaterThan(prompt.length);
  });

  it('keeps generation defaults off for synonyms even when retrieval expands', () => {
    const root = 'how to use defineDoclayerComponentUi?';
    const follow = 'show me the example on how to use this macro';
    const generation = buildGenerationPrompt(follow, session([root]));
    const generationForced = buildGenerationPrompt(follow, session([root]), { expandSynonyms: true });

    expect(generation).toBe(`${root} ${follow}`);
    expect(generationForced.startsWith(`${root} ${follow}`)).toBe(true);
    expect(generationForced.length).toBeGreaterThan(generation.length);
  });

  it('can disable aspect narrowing on retrieval', () => {
    const prior = ['should I store API keys in app.config.ts?'];
    const context =
      'Never store sensitive data in `app.config.ts`. Create a dedicated server route and have your adapter interact with it instead.';
    const followUp = 'how to create this server route?';
    const s = session(prior, context);

    const narrowed = buildRetrievalPrompt(followUp, s, {
      aspectNarrow: true,
      expandSynonyms: false,
    });
    const anchored = buildRetrievalPrompt(followUp, s, {
      aspectNarrow: false,
      expandSynonyms: false,
    });

    expect(narrowed).toBe(followUp);
    expect(anchored).toBe(`${prior[0]} ${followUp}`);
  });
});
