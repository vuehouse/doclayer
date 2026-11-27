import { describe, expect, it } from 'vitest';
import { preProcessor } from '../src/runtime/utils/processor';

const EXPECTED =
  'This process automatically adds essential application entry points such as `app.vue`. If you have custom versions of these files, you can disable the automatic addition by setting this option to `false`. `boolean` `true` no';

/** Mangled #rootPrep excerpt from search index (_content.json). */
const MANGLED =
  'This process automatically adds essential application entry points such as `app.vue. If you have custom versions of these files, you can disable the automatic addition by setting this option to` false.boolean`true` no';

describe('preProcessor module option rows', () => {
  it('preserves sentence periods between inline code and table cells', () => {
    expect(preProcessor('such as `app.vue`. If you have custom versions')).toBe(
      'such as `app.vue`. If you have custom versions',
    );
    expect(preProcessor('setting this option to `false`. `boolean` `true` no')).toBe(
      'setting this option to `false`. `boolean` `true` no',
    );
  });

  it('fixes the mangled rootPrep excerpt from the search index', () => {
    expect(preProcessor(MANGLED)).toBe(EXPECTED);
  });

  it('preserves already-correct rootPrep excerpt', () => {
    expect(preProcessor(EXPECTED)).toBe(EXPECTED);
  });
});
