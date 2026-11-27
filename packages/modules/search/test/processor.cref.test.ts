import { describe, expect, it } from 'vitest';
import { preProcessor } from '../src/runtime/utils/processor';

describe('preProcessor cref tags', () => {
  it('normalizes cref tag formatting', () => {
    expect(preProcessor('text.<cref: abc123>')).toBe('text. <cref:abc123>');
    expect(preProcessor('<cref abc123>')).toBe('<cref:abc123>');
    expect(preProcessor('<cref: abc123 >')).toBe('<cref:abc123 >');
  });

  it('removes lone punctuation between cref tags', () => {
    expect(preProcessor('<cref:abc12> <cref:def34> . <cref:ghi56>')).toBe('<cref:abc12> <cref:def34> <cref:ghi56>');
    expect(preProcessor('<cref:abc12> , <cref:def34>')).toBe('<cref:abc12> <cref:def34>');
    expect(preProcessor('text. <cref:abc12>')).toBe('text. <cref:abc12>');
  });
});
