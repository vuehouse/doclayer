import { describe, expect, it } from 'vitest';
import { preProcessor } from '../src/runtime/utils/processor';

const EXPECTED =
  'mentioning "how to deploy" inside a section about "running in development" could cause the Assist';

describe('preProcessor quotation spacing', () => {
  it('repairs glued closing quotes and missing closing quote before prose', () => {
    expect(
      preProcessor(
        'mentioning \\"how to deploy\\"inside a section about \\"running in developmentcould cause the Assist',
      ),
    ).toBe(EXPECTED);
    expect(preProcessor('context is \\"limited\\"to the content')).toBe('context is "limited" to the content');
  });

  it('preserves legitimate paired quotes already spaced', () => {
    expect(preProcessor('mentioning "how to deploy" inside a section')).toBe(
      'mentioning "how to deploy" inside a section',
    );
    expect(preProcessor('follows the "convention over configuration" principle')).toBe(
      'follows the "convention over configuration" principle',
    );
    expect(preProcessor('its context is "limited" to the content that has been indexed')).toBe(
      'its context is "limited" to the content that has been indexed',
    );
    expect(
      preProcessor(
        'updated as a "side effect". With the ssrOnly option, you can restrict the check to only run on the server',
      ),
    ).toBe(
      'updated as a "side effect". With the ssrOnly option, you can restrict the check to only run on the server',
    );
  });

  it('repairs opening quote glued to preceding prose', () => {
    expect(preProcessor('For example, entioning\\"how to deploy\\" inside a section')).toBe(
      'For example, entioning "how to deploy" inside a section',
    );
  });

  it('repairs mid-word quote leaks from AST stripping', () => {
    expect(preProcessor('has been inde" xed for search')).toBe('has been indexed for search');
    expect(preProcessor('you can rest" rict the check')).toBe('you can restrict the check');
  });
});
