import { describe, expect, it } from 'vitest';
import { preProcessor } from '../src/runtime/utils/processor';

describe('preProcessor refs and colon handling', () => {
  it('removes dl-link slot refs but preserves dollar signs inside code spans', () => {
    expect(preProcessor('see $nuxt and $doclayer-repo-issues for details')).not.toContain('$nuxt');
    expect(preProcessor("use `$doc['key']` syntax")).toContain('$doc');
  });

  it('converts hyphenated $ markers to spaced words', () => {
    expect(preProcessor('based on $nuxt-layer-api')).toContain('nuxt layer api');
  });

  it('removes accidental colon splitters but keeps catalog:nuxt', () => {
    expect(preProcessor('word: value here')).toBe('word value here');
    expect(preProcessor('`catalog:nuxt` - Contains Nuxt')).toContain('`catalog:nuxt`');
    expect(preProcessor('`catalog:nuxt` - Contains')).not.toContain('catalog uxt');
  });
});
