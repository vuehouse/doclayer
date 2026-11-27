import { describe, expect, it } from 'vitest';
import { preProcessor } from '../src/runtime/utils/processor';

describe('preProcessor indexed content excerpts', () => {
  it('repairs configuration convention quote mangling', () => {
    const corrupted = 'build a product that follows the "conventi" on over configuration" principle, we also provide';
    expect(preProcessor(corrupted)).toContain('"convention over configuration"');
    expect(preProcessor(corrupted)).not.toContain('conventi" on');
  });

  it('repairs AI assistant usage excerpt quote mangling', () => {
    const input =
      'its context is \\"limited\\"to the content that has been inde\\" xed. For example, entioning\\"how to deploy\\"inside a section about \\"running in developmentcould cause the Assist';
    const out = preProcessor(input);
    expect(out).toContain('"limited" to the content that has been indexed');
    expect(out).toContain('entioning "how to deploy" inside');
    expect(out).toContain('"running in development" could cause the Assist');
  });

  it('repairs utilities side effect and restrict quote mangling', () => {
    const input =
      'updated as a \\"side effect\\". With the `ssrOnly` option, you can rest\\" rict the check to only run on the server';
    const out = preProcessor(input);
    expect(out).toContain('"side effect"');
    expect(out).toContain('you can restrict the check');
  });

  it('repairs _content.json glued quote patterns', () => {
    expect(preProcessor('essential \\"componentsyou\'ll need')).toBe('essential "components" you’ll need');
    expect(preProcessor('experience \\"similarto what the TypeScript')).toBe(
      'experience "similar" to what the TypeScript',
    );
    expect(preProcessor('them as \\"boxesthat in most cases')).toBe('them as "boxes" that in most cases');
    expect(preProcessor('displays \\"breadcrumbsat the top')).toBe('displays "breadcrumbs" at the top');
    expect(preProcessor('for \\"agentic\\"systems that may')).toBe('for "agentic" systems that may');
    expect(preProcessor('Markdown \\"tagsinto HTML')).toBe('Markdown "tags" into HTML');
    expect(preProcessor('also for \\"agentic\\"systems that may')).toBe('also for "agentic" systems that may');
  });

  it('repairs additional _content.json quote patterns', () => {
    expect(preProcessor('When we say \\"structure we\'re referring to all')).toContain('"structure" we');
    expect(preProcessor('When we say \\"structure,\\" we\'re referring to all')).toContain('"structure," we');
    expect(preProcessor('using a dedicated \\"preparemode that runs in the background')).toContain('"prepare" mode');
    expect(preProcessor('In this case richest\\" means the selected answer')).toContain('"richest" means');
    expect(preProcessor('it may not detect the \\"CLI\\" flag')).toContain('"CLI" flag');
    expect(preProcessor('it may not detect the \\"CLI\\" flag')).not.toContain('CLIflag');
    expect(preProcessor('commitment at **$149 annually**, allowing')).toContain('$149 annually');
  });

  it('does not split complete SHORTS words inside quotes', () => {
    // `at` / `that` / `on` are SHORTS suffixes; they must not slice complete words
    expect(preProcessor('[meta:prompt="what is doclayer"]')).toBe('[meta:prompt="what is doclayer"]');
    expect(preProcessor('[meta:prompt="what is doclayer for"]')).toBe('[meta:prompt="what is doclayer for"]');
    expect(preProcessor('[meta:prompt="what doclayer does"]')).toBe('[meta:prompt="what doclayer does"]');
    expect(preProcessor('[meta:prompt="what for I can use doclayer"]')).toBe(
      '[meta:prompt="what for I can use doclayer"]',
    );
    expect(preProcessor('[meta:prompt="what\'s doclayer"]')).toBe('[meta:prompt="what\'s doclayer"]');
    expect(preProcessor('ask "what is" next')).toBe('ask "what is" next');
    expect(preProcessor('ask "that is" next')).toBe('ask "that is" next');
    expect(preProcessor('follows the "convention over configuration" principle')).toBe(
      'follows the "convention over configuration" principle',
    );
    expect(preProcessor('ask "what is doclayer"')).not.toContain('"wh" at');
    expect(preProcessor('ask "what is doclayer"')).not.toContain('wh" at');
  });
});
