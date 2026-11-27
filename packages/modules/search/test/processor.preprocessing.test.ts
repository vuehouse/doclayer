import { describe, expect, it } from 'vitest';
import { preProcessor } from '../src/runtime/utils/processor';

describe('preProcessor text normalization', () => {
  it('normalizes custom tag slashes and duplicate words', () => {
    expect(preProcessor('{/dl-link}')).toBe('{dl-link}');
    expect(preProcessor('word word test')).toBe('word test');
  });

  it('collapses escaped control sequences and line breaks', () => {
    expect(preProcessor('line\\none\\ttwo')).toBe('line one two');
    expect(preProcessor('a\r\nb')).toBe('a b');
  });

  it('reconstructs STEM split words', () => {
    expect(preProcessor('i cluding all packages')).toContain('including all packages');
    expect(preProcessor('i stall dependencies')).toContain('install dependencies');
  });

  it('normalizes Tailwind row-span utilities for search', () => {
    expect(preProcessor('uses lg:row-span-4-1 in layout')).toBe('uses lg row span 4-1 in layout');
  });

  it('fixes contractions and CSS variable spacing', () => {
    expect(preProcessor("you'l need")).toContain('you\u2019ll');
    expect(preProcessor('color--app-primary')).toBe('color --app-primary');
  });

  it('preserves hyphenated and compound words before slash separators', () => {
    expect(preProcessor('prebuilt / built-in / builtin / internal / pre-installed')).toBe(
      'prebuilt / built-in / builtin / internal / pre-installed',
    );
  });

  it('still removes standalone stray n before slash or bracket', () => {
    expect(preProcessor('foo n / bar')).toBe('foo / bar');
    expect(preProcessor('foo n (bar)')).toBe('foo (bar)');
  });

  it('removes newline n leftovers and duplicate periods', () => {
    expect(preProcessor('`markdownlint` rules.nAdditionally, please follow')).toBe(
      '`markdownlint` rules. Additionally, please follow',
    );
    expect(preProcessor('open source.nnIt\'s still early')).toBe('open source. It\'s still early');
    expect(preProcessor('building this codebase.n TypeScript first')).toBe(
      'building this codebase. TypeScript first',
    );
    expect(preProcessor('established standards:n maintain SFC structure')).toBe(
      'established standards: maintain SFC structure',
    );
    expect(preProcessor('navigation menus Note nThese names are reserved')).toBe(
      'navigation menus Note These names are reserved',
    );
    expect(preProcessor('respond as quickly as possible.. Behind DocLayer')).toBe(
      'respond as quickly as possible. Behind DocLayer',
    );
    expect(preProcessor('lock in this price up to 3 years.n')).toBe('lock in this price up to 3 years.');
    expect(preProcessor('see `catalog:nuxt` and `lint:eslint` modules')).toBe(
      'see `catalog:nuxt` and `lint:eslint` modules',
    );
    expect(preProcessor('path `.nuxt` and `.npmrc` files')).toBe('path `.nuxt` and `.npmrc` files');
  });

  it('separates glued sentences after closing punctuation', () => {
    expect(preProcessor('(check other variants below).how to use the resend adapter')).toBe(
      '(check other variants below). how to use the resend adapter',
    );
    expect(preProcessor('Done.Now continue')).toBe('Done. Now continue');
    expect(preProcessor('such as `app.vue`. If you have custom versions')).toBe(
      'such as `app.vue`. If you have custom versions',
    );
    expect(preProcessor('see app.config.ts and nuxt.config.ts files')).toBe(
      'see app.config.ts and nuxt.config.ts files',
    );
  });

  it('is idempotent for stable prose', () => {
    const input = "Use `build` and `dev` scripts with Turborepo's `lint:eslint` pipeline.";
    const once = preProcessor(input);
    expect(preProcessor(once)).toBe(once);
  });
});
