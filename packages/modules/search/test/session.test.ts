import { describe, expect, it } from 'vitest';
import { useAssistantSession } from '@vuehouse/dl-ai-kit/exports';
import { expectPromptCore, session } from './session-helpers';

const { buildRetrievalPrompt, detectTopicShift, resolveContextDump, shouldMergePriorContext } = useAssistantSession();

/** Asserts the retrieval prompt starts with `core` (synonym expansions may follow). */
function expectRetrievalCore(actual: string, core: string) {
  expectPromptCore(actual, core);
}

describe('buildRetrievalPrompt', () => {
  it('returns the current prompt when there is no prior history', () => {
    expectRetrievalCore(buildRetrievalPrompt('How do I deploy?', session()), 'How do I deploy?');
  });

  it('combines related follow-ups with the session root for embedding retrieval', () => {
    expectRetrievalCore(
      buildRetrievalPrompt('What about Netlify?', session(['How do I deploy DocLayer?'])),
      'How do I deploy DocLayer? What about Netlify?',
    );
    expectRetrievalCore(
      buildRetrievalPrompt('and server-side?', session(['How do I configure the assistant?'])),
      'How do I configure the assistant? and server-side?',
    );
    expectRetrievalCore(
      buildRetrievalPrompt(
        'how to add new language tab icons?',
        session(['How to use code component?', 'and how to use it with tabs?']),
      ),
      'How to use code component? how to add new language tab icons?',
    );
  });

  it('does not change unrelated standalone follow-ups', () => {
    const latest = 'How do I configure assistant.model for remote inference?';
    expectRetrievalCore(buildRetrievalPrompt(latest, session(['How do I deploy?'])), latest);
  });

  it('does not change a new topic after a tabs thread', () => {
    const prior = session(['how to use code component?', 'and how to use it with tabs?']);
    const latest = 'how to build a new adapter?';
    expectRetrievalCore(buildRetrievalPrompt(latest, prior), latest);
  });

  it('uses only the last question when one message contains two unrelated topics', () => {
    const combined = 'how to use code component? how to build a new adapter?';
    expectRetrievalCore(buildRetrievalPrompt(combined, session()), 'how to build a new adapter?');
  });

  it('connects anaphoric follow-ups such as "how to build one?"', () => {
    const prior = ['how to add a new adapter?'];
    expectRetrievalCore(
      buildRetrievalPrompt('how to build one?', session(prior)),
      'how to add a new adapter? how to build one?',
    );
    expect(detectTopicShift('how to build one?', prior)).toBe(false);
    expect(shouldMergePriorContext({ priorContext: 'adapter chunk', priorPrompts: prior }, 'how to build one?')).toBe(
      true,
    );
  });

  it('anchors follow-ups to the active thread root after a topic shift', () => {
    const prior = ['how to use hero component?', 'where to deploy doclayer?'];
    expectRetrievalCore(
      buildRetrievalPrompt('where to deploy doclayer?', session(['how to use hero component?'])),
      'where to deploy doclayer?',
    );
    expectRetrievalCore(
      buildRetrievalPrompt('how to deploy it to vercel?', session(prior)),
      'where to deploy doclayer? how to deploy it to vercel?',
    );
    expectRetrievalCore(
      buildRetrievalPrompt('how to deploy it to vercel?', session(['how to use hero component?'])),
      'how to deploy it to vercel?',
    );
  });

  it('links follow-ups to prior context even when user prompts do not overlap', () => {
    const prior = ['should I store API keys in app.config.ts?'];
    const context =
      'Never store sensitive data in `app.config.ts`. Create a dedicated server route and have your adapter interact with it instead.';
    // Embed on the follow-up alone so root nouns (API keys / app.config) do not drown "server route".
    expectRetrievalCore(
      buildRetrievalPrompt('how to create this server route?', session(prior, context)),
      'how to create this server route?',
    );
    expect(detectTopicShift('how to create this server route?', prior, context)).toBe(false);
    expect(
      shouldMergePriorContext({ priorContext: context, priorPrompts: prior }, 'how to create this server route?'),
    ).toBe(true);
  });

  it('does not glue adapter root into server-route retrieval embeddings', () => {
    const prior = ['how to build a new adapter?'];
    const context =
      'Never store sensitive data in app.config.ts. Create a dedicated server route and have your adapter interact with it instead.';
    const followUp = 'how to create this server route?';
    const retrieval = buildRetrievalPrompt(followUp, session(prior, context));
    expectRetrievalCore(retrieval, followUp);
    expect(retrieval).not.toContain('adapter?');
    expect(detectTopicShift(followUp, prior, context)).toBe(false);
    expect(shouldMergePriorContext({ priorContext: context, priorPrompts: prior }, followUp)).toBe(true);
  });

  it('expands intent-verb synonyms for retrieval diversity', () => {
    const expanded = buildRetrievalPrompt('how to build an adapter?', session());
    expect(expanded.startsWith('how to build an adapter?')).toBe(true);
    const peerPhrases = [...expanded.matchAll(/\b(create|add|implement|make) adapter\b/g)].map((match) => match[0]);
    expect(peerPhrases.length).toBeGreaterThan(0);
    expect(peerPhrases.length).toBeLessThanOrEqual(3);
    // Synonym peers should not be treated as a topic shift against each other.
    expect(detectTopicShift('how to create an adapter?', ['how to build an adapter?'])).toBe(false);
  });

  it('splits support vs adapter topics in one message and across turns', () => {
    const combined = 'how to support doclayer? how to build a new adapter?';
    expectRetrievalCore(buildRetrievalPrompt(combined, session()), 'how to build a new adapter?');
    expectRetrievalCore(
      buildRetrievalPrompt('how to build a new adapter?', session(['how to support doclayer?'])),
      'how to build a new adapter?',
    );
  });

  it('splits install vs adapter dual-topic prompts and does not glue them as root', () => {
    const combined = 'how to install doclayer? how to build a new adapter?';
    expectRetrievalCore(buildRetrievalPrompt(combined, session()), 'how to build a new adapter?');
    expect(detectTopicShift(combined, [])).toBe(true);
    // Follow-ups anchor to the adapter intent only — never the full dual-topic string.
    expectRetrievalCore(
      buildRetrievalPrompt('how to build one?', session([combined])),
      'how to build a new adapter? how to build one?',
    );
    expectRetrievalCore(
      buildRetrievalPrompt('how to install via npm?', session([combined])),
      'how to install via npm?',
    );
  });
});

describe('detectTopicShift', () => {
  it('returns false for the first message in a session', () => {
    expect(detectTopicShift('How do I deploy?', [])).toBe(false);
  });

  it('returns true for unrelated standalone follow-ups', () => {
    expect(detectTopicShift('how to build a new adapter?', ['how to use code component?'])).toBe(true);
  });

  it('returns false for related clarifications', () => {
    expect(detectTopicShift('What about Netlify?', ['How do I deploy DocLayer?'])).toBe(false);
  });

  it('returns true for dual-topic single messages', () => {
    expect(
      detectTopicShift('how to use code component? how to build a new adapter?', ['how to use code component?']),
    ).toBe(true);
    expect(detectTopicShift('how to support doclayer? how to build a new adapter?', [])).toBe(true);
    expect(detectTopicShift('how to install doclayer? how to build a new adapter?', [])).toBe(true);
  });

  it('splits threads that only share a brand/product token', () => {
    const collections = 'some collections are predefined from doclayer?';
    const assistant = 'how the AI assistant works in doclayer?';
    expect(detectTopicShift(`${collections} ${assistant}`, [])).toBe(true);
    expect(detectTopicShift(assistant, [collections])).toBe(true);
    expectRetrievalCore(buildRetrievalPrompt(assistant, session([collections])), assistant);
  });

  it('does not shift when the follow-up is grounded in prior retrieved context', () => {
    const prior = ['how to build an adapter?'];
    const context =
      'To build a new adapter, use defineDoclayerAdapter. Initialize it in app.config.ts. For sensitive data create a dedicated server route.';
    const followUp = 'how do I initialize it in app.config?';
    expect(detectTopicShift(followUp, prior, context)).toBe(false);
    expect(shouldMergePriorContext({ priorContext: context, priorPrompts: prior }, followUp)).toBe(true);
    // Distinct subjects from root → embed follow-up only; prior context still merges for the model.
    expectRetrievalCore(buildRetrievalPrompt(followUp, session(prior, context)), followUp);
  });

  it('shifts from an adapter thread to content collections despite shared create/build verbs', () => {
    const prior = [
      'how to build a new adapter?',
      'and how to handle sensitive data with it?',
      'how to build this endpoint?',
    ];
    const context =
      'To build a new adapter, use defineDoclayerAdapter. For sensitive data create a dedicated server route and have your adapter interact with it instead.';
    const followUp = 'how to create a new content collection?';

    expect(detectTopicShift(followUp, prior, context)).toBe(true);
    expect(shouldMergePriorContext({ priorContext: context, priorPrompts: prior }, followUp)).toBe(false);
    expectRetrievalCore(buildRetrievalPrompt(followUp, session(prior, context)), followUp);
    expect(buildRetrievalPrompt(followUp, session(prior, context))).not.toContain('adapter');
  });
  it('shifts when a conjunction-led full question introduces a new topic', () => {
    const prior = ['how to change colors of the application?'];
    const followUp = 'and how to set global seo metadata?';
    const themeContext =
      'Change application background colors, borders, radius. CSS variables to change application global visual appearance.';

    expect(detectTopicShift(followUp, prior)).toBe(true);
    expect(detectTopicShift(followUp, prior, themeContext)).toBe(true);
    expect(detectTopicShift('how to set global seo metadata?', prior, themeContext)).toBe(true);
    expect(shouldMergePriorContext({ priorContext: themeContext, priorPrompts: prior }, followUp)).toBe(false);
    expectRetrievalCore(buildRetrievalPrompt(followUp, session(prior, themeContext)), followUp);

    const dual = 'how to change colors of the application? and how to set global seo metadata?';
    expect(detectTopicShift(dual, [])).toBe(true);
    expectRetrievalCore(buildRetrievalPrompt(dual, session()), 'and how to set global seo metadata?');
  });

  it('shifts from seo metadata to building an adapter without domain hardcoding', () => {
    const prior = ['how to set global seo metadata?'];
    const followUp = 'and how to build a new adapter?';
    const seoContext =
      'Configure SEO metadata in app.config. Set global title, description, and Open Graph tags for the application.';

    expect(detectTopicShift(followUp, prior, seoContext)).toBe(true);
    expect(detectTopicShift('how to build a new adapter?', prior, seoContext)).toBe(true);
    expect(shouldMergePriorContext({ priorContext: seoContext, priorPrompts: prior }, followUp)).toBe(false);
    expectRetrievalCore(buildRetrievalPrompt(followUp, session(prior, seoContext)), followUp);
    expect(buildRetrievalPrompt(followUp, session(prior, seoContext))).not.toContain('seo');
  });

  it('still continues anaphoric "and ..." follow-ups on the same thread', () => {
    expect(detectTopicShift('and how to use it with tabs?', ['How to use code component?'])).toBe(false);
    expectRetrievalCore(
      buildRetrievalPrompt('and how to use it with tabs?', session(['How to use code component?'])),
      'How to use code component? and how to use it with tabs?',
    );
  });
});

describe('priorContext', () => {
  it('returns false without prior context', () => {
    expect(shouldMergePriorContext(undefined)).toBe(false);
  });

  it('carries prior context for related follow-ups without path overlap', () => {
    expect(
      shouldMergePriorContext(
        {
          priorContext: 'chunk-a',
          priorPaths: ['docs/deploy'],
          priorConfidence: 'high',
          priorPrompts: ['How do I deploy DocLayer?'],
        },
        'What about Netlify?',
      ),
    ).toBe(true);
  });

  it('carries prior context when paths overlap', () => {
    expect(
      shouldMergePriorContext(
        {
          priorContext: 'chunk-a',
          priorPaths: ['docs/deploy'],
          priorConfidence: 'medium',
          priorPrompts: ['How do I deploy?'],
        },
        'What about Netlify?',
      ),
    ).toBe(true);
  });

  it('skips prior context on topic shift', () => {
    expect(
      shouldMergePriorContext(
        {
          priorContext: 'chunk-a',
          priorPaths: ['docs/deploy'],
          priorConfidence: 'high',
          priorPrompts: ['How do I deploy?'],
        },
        'How do I authenticate API routes?',
      ),
    ).toBe(false);
  });

  it('skips prior context when the user shifts topic even after a low-confidence answer', () => {
    expect(
      shouldMergePriorContext(
        {
          priorContext: 'code component chunk',
          priorPaths: ['docs/code'],
          priorConfidence: 'low',
          priorPrompts: ['how to use code component?', 'and how to use it with tabs?'],
        },
        'how to build a new adapter?',
      ),
    ).toBe(false);
  });
});

describe('resolveContextDump', () => {
  it('dedupes repeated chunks without capping', () => {
    expect(resolveContextDump('chunk-a\n\nchunk-b', ['chunk-b', 'chunk-c'])).toBe('chunk-a\n\nchunk-b\n\nchunk-c');
    expect(resolveContextDump('chunk-a\n\nchunk-b', ['chunk-b', 'chunk-c', 'chunk-d'])).toBe(
      'chunk-a\n\nchunk-b\n\nchunk-c\n\nchunk-d',
    );
  });

  it('strips meta records and normalizes whitespace', () => {
    expect(resolveContextDump('', ['[meta:path="docs/deploy"] Deploy guide'])).toBe('Deploy guide');
    expect(resolveContextDump('Deploy guide', ['[meta:path="docs/deploy"] Deploy   guide'])).toBe('Deploy guide');
    expect(
      resolveContextDump('', [
        '[meta:title="What is DocLayer?":prompt="what\'s doclayer,what is doclayer for"] DocLayer is smart',
      ]),
    ).toBe('DocLayer is smart');
  });

  it('drops chunks subsumed by a longer kept chunk', () => {
    expect(resolveContextDump('Deploy guide for Netlify', ['Deploy guide'])).toBe('Deploy guide for Netlify');
    expect(resolveContextDump('Deploy guide', ['Deploy guide for Netlify'])).toBe('Deploy guide for Netlify');
  });
});
