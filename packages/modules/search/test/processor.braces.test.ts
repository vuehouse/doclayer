import { describe, expect, it } from 'vitest';
import { preProcessor } from '../src/runtime/utils/processor';

describe('preProcessor orphan brace cleanup', () => {
  it('removes stray closing braces from stripped MDC attributes', () => {
    expect(preProcessor('Block Go to page }')).toBe('Block Go to page');
    expect(preProcessor('Block Go to page } `DlCallout` Easily display')).toContain('Block Go to page `DlCallout`');
    expect(preProcessor('Props } Here are the properties you can use with the binding component.')).toBe(
      'Props Here are the properties you can use with the binding component.',
    );
    expect(preProcessor('CSS Variables } Here is a set of CSS variables')).toBe(
      'CSS Variables Here is a set of CSS variables',
    );
    expect(preProcessor('CSS Utilities } Below are the CSS utility classes')).toBe(
      'CSS Utilities Below are the CSS utility classes',
    );
    expect(preProcessor('parse : } More about binding, you can read here.')).toBe(
      'parse . More about binding, you can read here.',
    );
    expect(preProcessor('More about this setup } More about binding, you can read here.')).toBe(
      'More about this setup More about binding, you can read here.',
    );
    expect(preProcessor('`SchemaOrg` no } More about binding')).toBe('`SchemaOrg` no More about binding');
  });

  it('preserves braces inside inline code and balanced type fragments', () => {
    expect(
      preProcessor('type default required `{ current number, total number }` `{ current: 0, total: 1 }` no'),
    ).toContain('`{ current number, total number }` `{ current: 0, total: 1 }`');
    expect(preProcessor('{ links NavLinks } no')).toBe('{ links NavLinks } no');
  });
});
