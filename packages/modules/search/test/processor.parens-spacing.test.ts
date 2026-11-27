import { describe, expect, it } from 'vitest';
import { preProcessor } from '../src/runtime/utils/processor';

describe('preProcessor paren/backtick repairs', () => {
  it('repairs orphan close-backtick inside parens', () => {
    expect(preProcessor('The global instance ( globalThis.__DL__`) will expose')).toContain(
      '(`globalThis.__DL__`)',
    );
    expect(preProcessor('runs both ESLint ( lint:eslint`) and TypeScript')).toContain('(`lint:eslint`)');
    expect(preProcessor('Globally, ( `og`) tags such as `og:title`')).toBe(
      'Globally, (`og`) tags such as `og:title`',
    );
  });

  it('repairs paren code trapped inside one span', () => {
    expect(preProcessor('access `registry ( myToken`, `other`')).toContain('`registry` (`myToken`');
    expect(
      preProcessor(
        'client: `appConfig`, `adapterData`, `utils ( utilCastItem`, `utilLogger`, `utilWarnPatternCheck`',
      ),
    ).toContain('`utils` (`utilCastItem`');
  });

  it('repairs prose colon glued to inline code', () => {
    expect(preProcessor('on the server or client:`appConfig`, `adapterData`')).toContain('client: `appConfig`');
  });

  it('repairs combined AST glues from a full excerpt', () => {
    const tail =
      'for you to access from anywhere in your application - whether on the server or client:`appConfig`, `adapterData`,`utils ( utilCastItem`, `utilLogger`, `utilLogMessage`, `utilWarnPatternCheck`).';
    expect(preProcessor(tail)).toContain('client: `appConfig`');
    expect(preProcessor(tail)).toContain('`utils` (`utilCastItem`');

    const input =
      'The global instance ( globalThis.__DL__`) will expose the following properties ' + tail;
    const output = preProcessor(input);
    expect(output).toContain('(`globalThis.__DL__`)');
    expect(output).toContain('client: `appConfig`');
    expect(output).toContain('`utils` (`utilCastItem`');
    expect(output).not.toMatch(/\( global/);
    expect(output).not.toMatch(/\( `/);
  });

  it('is idempotent once repairs are applied', () => {
    const once = preProcessor('use `Alt` ( `Option` on Mac) + `Z`');
    expect(preProcessor(once)).toBe(once);
  });
});
