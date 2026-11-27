import { describe, expect, it } from 'vitest';
import { preProcessor } from '../src/runtime/utils/processor';

/** Mangled dl-link #props excerpt from search index (_content.json). */
const MANGLED =
  `name type default description \`lazy\` boolean \`Whether to lazy load the component. \` label \`string\` Human-readable link text. Required when using a registry marker. \`marker\` keyof pathMapRegistry\`Path marker key used to resolve the URL. Usually provided via slot:\`:dl-link[marker].path\`string\`Optional URL path to append to the resolved URL. \`hash string\`Optional hash to append to the resolved URL (define without\`#). \` local \`boolean false\`Whether to use a locally defined URL. \`suffix\` string \`Additional character(s) to display together with the link label. Works as a suffix. \` target \`'blank'|'self''self'\` Browser target for the link. \`iui\` Record<string, string>\` Special property dedicated to inline components, can be used to add TW classes for certain component markup elements.`;

describe('preProcessor component props table', () => {
  it('preserves adjacent primitive type and default cells', () => {
    expect(preProcessor('`lazy` `boolean` `undefined` Whether to lazy load the component.')).toBe(
      '`lazy` `boolean` `undefined` Whether to lazy load the component.',
    );
  });

  it('unwraps description prose wrongly wrapped as code', () => {
    expect(preProcessor('`lazy` boolean `Whether to lazy load the component. `')).toBe(
      '`lazy` `boolean` Whether to lazy load the component.',
    );
  });

  it('splits union type and quoted default cells', () => {
    const out = preProcessor(" ` target `'blank'|'self''self'` Browser target for the link.");
    expect(out).toContain("'blank'|'self'");
    expect(out).toContain("'self'");
    expect(out).not.toMatch(/'self''self'/);
  });

  it('separates keyof and Record types from descriptions', () => {
    expect(preProcessor('`marker` keyof pathMapRegistry`Path marker key used to resolve the URL.')).toContain(
      '`marker` `keyof pathMapRegistry` Path marker',
    );
    expect(preProcessor('`iui` Record<string, string>` Special property dedicated to inline components.')).toBe(
      '`iui` `Record<string, string>` Special property dedicated to inline components.',
    );
  });

  it('fixes prop name, primitive type, and default glue', () => {
    expect(preProcessor(' ` local `boolean false`Whether to use a locally defined URL.')).toBe(
      '`local` `boolean` false` Whether to use a locally defined URL.',
    );
    expect(preProcessor('`hash string`Optional hash to append to the resolved URL (define without`#).')).toBe(
      '`hash` `string` Optional hash to append to the resolved URL (define without `#`).',
    );
  });

  it('fixes the full mangled dl-link props excerpt', () => {
    const out = preProcessor(MANGLED);

    expect(out).toContain('`lazy` `boolean`');
    expect(out).toContain('Whether to lazy load the component.');
    expect(out).not.toMatch(/`Whether to lazy/);
    expect(out).toContain('`marker` `keyof pathMapRegistry` Path marker');
    expect(out).toContain('`hash string`Optional hash');
    expect(out).toContain('define without`#`');
    expect(out).toContain('`local boolean false`Whether');
    expect(out).toContain("'blank'|'self'");
    expect(out).toContain("'self'");
    expect(out).not.toMatch(/'self''self'/);
    expect(out).toContain('`iui Record<string, string>` Special property');
    expect(out).not.toMatch(/boolean\s+`Whether/);
  });
});
