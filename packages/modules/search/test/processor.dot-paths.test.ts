import { describe, expect, it } from 'vitest';
import { preProcessor } from '../src/runtime/utils/processor';

describe('preProcessor dot paths and identifiers', () => {
  it('rejoins spaced dot-notated identifiers', () => {
    expect(preProcessor('see content . config . ts for details')).toContain('content.config.ts');
    expect(preProcessor('dl . ui . header')).toContain('dl.ui.header');
  });

  it('preserves known file extensions and config names', () => {
    expect(preProcessor('Vue. js framework')).toContain('Vue.js');
    expect(preProcessor('App. json file')).toContain('App.json');
    expect(preProcessor('nuxt. config. ts')).toContain('nuxt.config.ts');
  });

  it('preserves dotted config keys in inline code', () => {
    expect(preProcessor('`assistant.preciseContext`Option controls')).toBe(
      '`assistant.preciseContext` Option controls',
    );
  });
});
