import { describe, expect, it } from 'vitest';
import { preProcessor } from '../src/runtime/utils/processor';

describe('preProcessor comma punctuation', () => {
  it('removes space before comma after inline code spans', () => {
    expect(preProcessor('Components like `DlRender`, `DlLink`, and `DlCode` utilize caching')).toBe(
      'Components like `DlRender`, `DlLink`, and `DlCode` utilize caching',
    );
    expect(preProcessor('Components like `DlRender` , `DlLink`, and `DlCode` utilize caching')).toBe(
      'Components like `DlRender`, `DlLink`, and `DlCode` utilize caching',
    );
    expect(preProcessor('type is `feat` , `fix` , `docs`, etc')).toBe('type is `feat`, `fix`, `docs`, etc');
  });

  it('preserves comma-separated inline code list from inline-code tests', () => {
    expect(preProcessor('`01`, `02`')).toBe('`01`, `02`');
  });

  it('collapses duplicate commas left by AST stripping', () => {
    expect(preProcessor('text ,,, text')).toBe('text, text');
    expect(preProcessor('must contain the,,, sections, in that order')).toBe(
      'must contain the, sections, in that order',
    );
  });
});
