import { describe, expect, it } from 'vitest';
import { preProcessor } from '../src/runtime/utils/processor';

describe('preProcessor quotation and AST artifacts', () => {
  it('unescapes JSON quotes without breaking contractions', () => {
    expect(preProcessor('structure we\\"re unique')).toBe("structure we're unique");
  });

  it('removes orphan opening quote wrappers before prose', () => {
    expect(preProcessor('"structure we\u2019re')).toBe('structure we\u2019re');
  });

  it('cleans broken inline-code attribute fragments from AST stripping', () => {
    expect(preProcessor('`cta-type=\\"button` `]` `.')).toBe('`cta-type=button.');
  });
});
