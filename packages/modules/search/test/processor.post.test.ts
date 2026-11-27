import { describe, expect, it } from 'vitest';
import { postProcessor, preProcessor, stripMetaTags } from '../src/runtime/utils/processor';

describe('postProcessor', () => {
  it('wraps inline code in code tags when code stripping is disabled', () => {
    expect(postProcessor('Use `build` script', { code: false })).toBe('Use <code>build</code> script.');
  });

  it('strips code tags by default for display output', () => {
    expect(postProcessor('Use `build` script')).toBe('Use build script.');
  });

  it('normalizes dashes, quotes, and package-like tokens', () => {
    expect(postProcessor('use @ nuxt/fonts and nuxt - layer-api')).toContain('@nuxt/fonts');
    expect(postProcessor('use @ nuxt/fonts and nuxt - layer-api')).toContain('nuxt-layer-api');
    expect(postProcessor('file—and you')).toBe('File - and you.');
  });

  it('fixes possessives and tightens punctuation spacing', () => {
    expect(postProcessor("nuxt ' s module")).toBe("Nuxt's module.");
    expect(postProcessor('Hello , world')).toBe('Hello, world.');
  });

  it('normalizes config file mentions', () => {
    expect(postProcessor('edit nuxt , config , ts')).toContain('nuxt.config.ts');
  });

  it('preserves camelCase identifiers and normalizes spaced sentence dots', () => {
    expect(postProcessor('first. second phrase')).toBe('First. second phrase.');
    expect(postProcessor('dl.someCode value')).toBe('Dl.someCode value.');
  });

  it('capitalizes output and ensures trailing punctuation', () => {
    expect(postProcessor('hello world')).toMatch(/^Hello world\.$/);
    expect(postProcessor('Already done.')).toBe('Already done.');
  });

  it('removes cref and code tags when configured', () => {
    expect(postProcessor('See <cref:abc> docs', { cref: true })).not.toContain('<cref');
    expect(postProcessor('Use <code>x</code> here', { code: true })).toBe('Use x here.');
    expect(postProcessor('Keep <code>x</code>', { code: false })).toContain('<code>x</code>');
  });

  it('inserts sentence breaks before common starters', () => {
    expect(postProcessor('done However it works')).toBe('Done. However it works.');
    expect(postProcessor('ready For example this works')).toBe('Ready. For example this works.');
  });

  it('does not insert spaces into dotted identifiers inside code', () => {
    expect(postProcessor('see `dl.header.somethinNew` option', { code: false })).toContain(
      '<code>dl.header.somethinNew</code>',
    );
    expect(postProcessor('see `dl.ui.header` option', { code: false })).toContain('<code>dl.ui.header</code>');
    expect(postProcessor('see `dl.header.somethinNew` option', { code: false })).not.toMatch(/dl\. header/);
    expect(postProcessor('see <code>dl. header. somethinNew</code> option', { code: false })).toContain(
      '<code>dl.header.somethinNew</code>',
    );
  });

  it('still separates sentences after inline code', () => {
    expect(postProcessor('use `dl.ui.header` Controls whether it shows', { code: false })).toContain(
      '</code>. Controls',
    );
    expect(postProcessor('use `dl.ui.header` Controls whether it shows')).toContain('dl.ui.header. Controls');
  });

  it('removes meta tags before punctuation rules and strips orphan quote openers', () => {
    expect(stripMetaTags('[meta:title="Code of Conduct"]" We\'re committed', { orphanQuote: true })).toBe(
      "We're committed",
    );
    expect(
      stripMetaTags(
        '[meta:title="What is DocLayer?":prompt="what\'s doclayer,what is doclayer for"] DocLayer is a smart framework',
      ),
    ).toBe('DocLayer is a smart framework');
    expect(postProcessor('[meta:title="Code of Conduct"]" We\'re committed')).toBe("We're committed.");
    expect(postProcessor('[meta:title="Using `style` instead of `class` for native components"] Sometimes')).toBe(
      'Sometimes.',
    );
  });

  it('strips AST bracket leaks after quoted union-type literals', () => {
    expect(postProcessor('"dark" | "light" | "system" ]')).toBe('"dark"|"light"|"system".');
    expect(postProcessor('"system" ]')).toBe('"system".');
    expect(postProcessor('" ]')).toBe('.');
    expect(preProcessor('"dark" | "light" | "system" ]')).not.toMatch(/"\s*\]/);
  });

  it('drops unpaired backticks before pairing inline code', () => {
    const out = postProcessor(
      '`app.config.ts is the main place to customize header and footer links and path markers for external URLs',
      { code: false },
    );
    expect(out).not.toContain('`');
    expect(out).not.toMatch(/<code>[^<]{40,}/);
    expect(out.toLowerCase()).toContain('app.config.ts');
  });

  it('splits bloated inline code when a lone closer swallowed prose', () => {
    const out = postProcessor(
      '`app.config.ts` is the main place to customize this app header and footer links, logo paths, UI options, and path markers for.Markers such as map to external URLs; markers such as resolve automatically to routes under` content',
      { code: false },
    );
    expect(out).toContain('<code>app.config.ts</code>');
    expect(out).not.toMatch(/<code>[^<]{56,}/);
  });

  it('does not leave stray backticks inside code tags', () => {
    expect(postProcessor('see `.env.example` docs', { code: false })).toBe('See <code>.env.example</code> docs.');
  });

  it('rejoins spaced underscores in prose and drops orphan underscores before punctuation', () => {
    const out = postProcessor('Node _ modules are the place where to put the content._', { code: false });
    expect(out).toMatch(/node_modules/i);
    expect(out).not.toMatch(/node\s+_\s+modules/i);
    expect(out).toMatch(/content\.$/);
    expect(out).not.toMatch(/content\._/);
  });

  it('removes spaces after dots inside dotted filenames in code spans', () => {
    const out = postProcessor('Put a `. navigation.yml` in each section folder.', { code: false });
    expect(out).toContain('<code>.navigation.yml</code>');
    expect(out).not.toMatch(/<code>\.\s+navigation/);
  });

  it('keeps file extensions and @theme, and repairs Details:. and app path', () => {
    const out = postProcessor(
      'app/assets/styles.css imports in @ theme. Details:. app/app.config.ts. path markers for.Markers such as map',
      { code: false },
    );
    expect(out).toContain('styles.css');
    expect(out).not.toMatch(/styles\.\s+css/);
    expect(out).toContain('@theme');
    expect(out).not.toMatch(/@\s+theme/);
    expect(out).not.toMatch(/Details:\./);
    expect(out).toMatch(/app\/app\.config\.ts/);
    expect(out).toContain('for Markers');
    expect(out).not.toMatch(/for\.\s+Markers/);
  });

  it('repairs spaced CSS custom properties and unwraps prose from inline code', () => {
    const mangled =
      'Binds its colors to the following CSS variables: `note - - dl-badge - note-border - - dl-badge - note-bg - - dl-badge - note-text` info `warning - - dl-badge - warning-border - - dl-badge - warning-bg - - dl-badge - warning-text` alert `Define or override them in your` style. css file.';
    const out = postProcessor(mangled, { code: false });
    expect(out).toContain('<code>--dl-badge-note-border</code>');
    expect(out).toContain('<code>--dl-badge-warning-text</code>');
    expect(out).not.toMatch(/ - - /);
    expect(out).toContain('style.css');
    expect(out).not.toMatch(/style\.\s+css/);
    expect(out).toMatch(/Define or override|them in your|style\.css file/);
    expect(out).not.toMatch(/<code>Define or override/);
  });

  it('rehydrates mangled custom properties left in prose between code spans', () => {
    const out = postProcessor(
      'variables: <code>--dl-badge-note-border</code> <code>--dl-badge-note-bg</code> <code>--dl-badge-note-text</code> info - - dl-badge - info-border - - dl-badge - info-bg - - dl-badge - info-text alert - - dl-badge - alert-border - - dl-badge - alert-bg - - dl-badge - alert-text your style. css file.',
      { code: false },
    );
    expect(out).toContain('<code>--dl-badge-info-border</code>');
    expect(out).toContain('<code>--dl-badge-alert-text</code>');
    expect(out).not.toMatch(/ - - /);
    expect(out).not.toContain('<code>your</code>');
    expect(out).toContain('your style.css');
  });

  it('splits glued custom properties and separates code from following prose', () => {
    const out = postProcessor(
      'vars <code>--dl-badge-info-text``--dl-badge-warning-border</code> <code>--dl-badge-warning-bg</code> alert <code>--dl-badge-alert-text</code>your style.css file.',
      { code: false },
    );
    expect(out).toContain('<code>--dl-badge-info-text</code>');
    expect(out).toContain('<code>--dl-badge-warning-border</code>');
    expect(out).not.toMatch(/``/);
    expect(out).toMatch(/<\/code> your style\.css/);
  });

  it('preserves CLI-style double-hyphen flags in prose and inline code', () => {
    expect(postProcessor('Run doclayer - - help', { code: false })).toBe('Run doclayer --help.');
    expect(postProcessor('Run doclayer --help', { code: false })).toBe('Run doclayer --help.');
    expect(postProcessor('Run doclayer--help', { code: false })).toBe('Run doclayer --help.');
    expect(postProcessor('Run <code>doclayer --help</code>', { code: false })).toBe('Run <code>doclayer --help</code>.');
    expect(postProcessor('Run `doclayer --help`', { code: false })).toBe('Run <code>doclayer --help</code>.');
    expect(postProcessor('Run `doclayer--help`', { code: false })).toBe('Run <code>doclayer --help</code>.');
  });

  it('splits custom properties glued without spaces or backticks', () => {
    const out = postProcessor(
      'vars <code>--dl-badge-info-text--dl-badge-warning-border</code>',
      { code: false },
    );
    expect(out).toContain('<code>--dl-badge-info-text</code>');
    expect(out).toContain('<code>--dl-badge-warning-border</code>');
    expect(out).not.toMatch(/info-text--dl-badge/);
  });
});