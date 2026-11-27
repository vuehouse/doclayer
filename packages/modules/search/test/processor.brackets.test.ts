import { describe, expect, it } from 'vitest';
import { preProcessor } from '../src/runtime/utils/processor';

describe('preProcessor MDC slot brackets', () => {
  it('preserves closing brackets in inline MDC slot notation', () => {
    expect(preProcessor('use `:dl-renderer[shared-component]` in content')).toBe(
      'use `:dl-renderer[shared-component]` in content',
    );
    expect(preProcessor('link `:dl-link[marker]` example')).toBe('link `:dl-link[marker]` example');
  });

  it('repairs unclosed MDC slot brackets before a closing backtick', () => {
    expect(preProcessor('use `:dl-renderer[shared-component` notation')).toBe(
      'use `:dl-renderer[shared-component]` notation',
    );
  });

  it('still strips orphan trailing brackets from broken attribute fragments', () => {
    expect(preProcessor('attr `cta-type="button]` value')).toBe('attr `cta-type=button` value');
  });
});

describe('preProcessor TypeScript array type spans', () => {
  it('preserves trailing [] in callback type signatures', () => {
    const input =
      "`` `string[] | () => string[]` `` `[''docs'']` no By default, it is an array of strings set to `` `[''docs'']` .";
    expect(preProcessor(input)).toBe(
      "`string[] | () => string[]` `['docs']` no By default, it is an array of strings set to `['docs']`.",
    );
  });

  it('keeps table type and default cells separate', () => {
    expect(preProcessor("parsed. `string[] | () => string[]` `['docs']` no By default")).toBe(
      "parsed. `string[] | () => string[]` `['docs']` no By default",
    );
  });
});
