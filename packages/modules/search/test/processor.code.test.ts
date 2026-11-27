import { describe, expect, it } from 'vitest';
import { codeProcessor } from '../src/runtime/utils/processor';

describe('codeProcessor', () => {
  it('fixes common JSON AST serialization glitches', () => {
    expect(codeProcessor('":""value')).toContain('":{"');
    expect(codeProcessor('}n","next"')).toContain('},{"');
    expect(codeProcessor('{n"key"')).toContain('{"key"');
    expect(codeProcessor('""')).toBe('"');
  });

  it('tightens JSON-like spacing and removes comments', () => {
    const input = '{ "key" : "value" , // comment\n "other" : true }';
    const out = codeProcessor(input);
    expect(out).not.toContain('// comment');
    expect(out).toContain('"key":');
    expect(out).not.toMatch(/:\s+"value"/);
  });

  it('normalizes single-quoted code spans', () => {
    expect(codeProcessor("''hello''")).toBe("'hello'");
  });
});
