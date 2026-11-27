import { describe, expect, it } from 'vitest';
import { preProcessor } from '../src/runtime/utils/processor';

describe('preProcessor empty parentheses', () => {
  it('removes empty prose parentheses', () => {
    expect(preProcessor('several `og` () tags for you')).toBe('several `og` tags for you');
    expect(preProcessor('text () text')).toBe('text text');
    expect(preProcessor('use the modern `rgb()` CSS function')).toBe('use the modern `rgb()` CSS function');
  });

  it('removes AST comma-only parentheses', () => {
    expect(preProcessor('follow conventions (,,), avoid repetitive code')).toBe(
      'follow conventions, avoid repetitive code',
    );
    expect(preProcessor('text (,,) text')).toBe('text text');
    expect(preProcessor('text (,) text')).toBe('text text');
  });

  it('preserves function calls and arrow-function definitions', () => {
    expect(preProcessor('via the internal `useDynamicHead()` composable')).toBe(
      'via the internal `useDynamicHead()` composable',
    );
    expect(preProcessor('If you provide a () => string[] callback, it overrides defaults')).toContain(
      '() => string[]',
    );
    expect(preProcessor('return () => value')).toBe('return () => value');
    expect(preProcessor('invoke foo() then bar()')).toBe('invoke foo() then bar()');
  });
});
