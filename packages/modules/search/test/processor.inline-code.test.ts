import { describe, expect, it } from 'vitest';
import { preProcessor } from '../src/runtime/utils/processor';

describe('preProcessor inline code spans', () => {
  it('keeps glued NumberRange type/default cells in one span', () => {
    const input = 'type default required `NumberRange<1, 5>`3` no';
    expect(preProcessor(input)).toBe('type default required `NumberRange<1, 5>3` no');
  });

  it('wraps orphan backtick NumberRange table cells without splitting the default', () => {
    expect(preProcessor('type default required` NumberRange<1, 5>1` no')).toBe(
      'type default required `NumberRange<1, 5>1` no',
    );
    expect(preProcessor('type default required` NumberRange<1, 5>3` no')).toBe(
      'type default required `NumberRange<1, 5>3` no',
    );
  });

  it('keeps NumberRange type and default glued inside one span', () => {
    expect(preProcessor('type default required `NumberRange<1, 5>1` no')).toBe(
      'type default required `NumberRange<1, 5>1` no',
    );
  });

  it('fixes answerCount excerpt from _content.json', () => {
    const input =
      '`assistant.model.config.answerCount` local model configuration, applicable only for local models Option controls the number of answers to return from the assistant. type default required` NumberRange<1, 5>1` no';
    const output = preProcessor(input);
    expect(output).toContain('required `NumberRange<1, 5>1`');
    expect(output).toContain('`assistant.model.config.answerCount`');
  });

  it('splits glued table object type/default cells', () => {
    const input = 'type default required `{ current number, total number }`{ current: 0, total: 1 }` no';
    expect(preProcessor(input)).toBe(
      'type default required `{ current number, total number }` `{ current: 0, total: 1 }` no',
    );
  });

  it('separates prose between glued env var spans', () => {
    const input = 'properly set : ` `DL_SEARCH_ASSISTANT` and `DL_HUGGINGFACE_CDN`.';
    expect(preProcessor(input)).toBe('properly set : `DL_SEARCH_ASSISTANT` and `DL_HUGGINGFACE_CDN`.');
  });

  it('preserves comma-separated inline code list', () => {
    expect(preProcessor('`01`, `02`')).toBe('`01`, `02`');
  });

  it('separates prose glued before inline code', () => {
    const input = 'The`current` value is used internally';
    expect(preProcessor(input)).toBe('The `current` value is used internally');
  });

  it('separates prose glued after inline code', () => {
    const input = 'If you set the` `total`value to a higher number';
    expect(preProcessor(input)).toBe('If you set the `total` value to a higher number');
  });

  it('splits glued union type and default table cells', () => {
    const input = "type default required`'local'|'remote'|'custom'`'local'` no";
    expect(preProcessor(input)).toBe("type default required `'local'|'remote'|'custom'` `'local'` no");
  });

  it('splits glued table cells when required header is glued to type', () => {
    const input = 'type default required`{ current number, total number }`{ current: 0, total: 1 }` no';
    expect(preProcessor(input)).toContain('`{ current number, total number }` `{ current: 0, total: 1 }`');
  });

  it('fixes iterations section table glue', () => {
    const input =
      '`iterations` Specifies how many times the parser should process the content. type default required`{ current number, total number }`{ current: 0, total: 1 }` no By default, the parser will iterate over the content once. If you set the ``total` value to a higher number, the parser will process the content multiple times. The`current` value is used internally.';
    const output = preProcessor(input);
    expect(output).toContain('`{ current number, total number }` `{ current: 0, total: 1 }`');
    expect(output).not.toMatch(/\}`\{ current: 0/);
  });

  it('separates table header word glued before type code', () => {
    expect(preProcessor('type default required`Record<string, unknown>` depends on the model type no')).toBe(
      'type default required `Record<string, unknown>` depends on the model type no',
    );
    expect(preProcessor('type default required`Model` see below no')).toBe(
      'type default required `Model` see below no',
    );
    expect(preProcessor('type default required`Exclusions` check here no')).toBe(
      'type default required `Exclusions` check here no',
    );
  });

  it('separates prose glued after dotted config keys', () => {
    expect(preProcessor('`assistant.preciseContext`Option controls whether')).toBe(
      '`assistant.preciseContext` Option controls whether',
    );
    expect(preProcessor('`assistant.contextTopK`Option controls the number')).toBe(
      '`assistant.contextTopK` Option controls the number',
    );
  });

  it('separates preposition between code spans', () => {
    expect(preProcessor('`assistant.extractCodeFrom`to` context`')).toBe('`assistant.extractCodeFrom` to `context`');
  });

  it('separates recommended set extractCodeFrom prose glue', () => {
    const input = 'it is recommended to set` assistant.extractCodeFrom`to` context`, since it is unlikely';
    const output = preProcessor(input);
    expect(output).toContain('set `assistant.extractCodeFrom` to `context`');
    expect(output).not.toMatch(/set` assistant/);
    expect(output).not.toMatch(/extractCodeFrom`to`/);
  });

  it('separates table header glue in full assistant.model.config excerpt', () => {
    const input =
      '`assistant.model.config` General object to control the configuration of the model used by the AI Assistant. type default required`Record<string, unknown>` depends on the model type no';
    const output = preProcessor(input);
    expect(output).toContain('required `Record<string, unknown>`');
    expect(output).not.toMatch(/required`Record/);
  });

  it('trims leading and trailing spaces inside inline code spans', () => {
    expect(preProcessor('Use ` code` for this')).toBe('Use `code` for this');
    expect(preProcessor('Use `code ` for this')).toBe('Use `code` for this');
    expect(preProcessor('Use ` code ` for this')).toBe('Use `code` for this');
    expect(preProcessor('Set ` assistant.extractCodeFrom` to ` context`')).toBe(
      'Set `assistant.extractCodeFrom` to `context`',
    );
  });

  it('separates prose glued directly after component names', () => {
    expect(preProcessor('`DlLink`for internal')).toBe('`DlLink` for internal');
    expect(preProcessor('use`doclayer`for code')).toBe('use `doclayer` for code');
    const input = 'always use `DlLink`for internal routing, use`doclayer`for code references';
    const output = preProcessor(input);
    expect(output).toContain('`DlLink` for internal routing');
    expect(output).toContain('use `doclayer` for code references');
    expect(output).not.toMatch(/`DlLink`for/);
    expect(output).not.toMatch(/use`doclayer`for/);
  });

  it('separates table description words glued after config keys', () => {
    expect(preProcessor('`assistant.model.config.token`Input to specify')).toBe(
      '`assistant.model.config.token` Input to specify',
    );
    expect(preProcessor('`embedding`Object to control the')).toBe('`embedding` Object to control the');
    const tokenInput =
      '`assistant.model.config.token`Input to specify the token of the remote API. type default required`string` yes';
    expect(preProcessor(tokenInput)).toContain('`assistant.model.config.token` Input to specify');
    expect(preProcessor(tokenInput)).not.toMatch(/\.token`Input/);
  });

  it('separates prose glued before config keys in sentences', () => {
    expect(preProcessor('If`answerCount` is set to 1')).toBe('If `answerCount` is set to 1');
    const input =
      'If the`answerCount`option is set to a value greater than 1. If`answerCount` is set to 1, this option is ignored.';
    const output = preProcessor(input);
    expect(output).toContain('If `answerCount` is set to 1');
    expect(output).not.toMatch(/If`answerCount`/);
  });

  it('separates prose glued after commands and paths', () => {
    expect(preProcessor('use the `pnpm build`command instead')).toBe('use the `pnpm build` command instead');
    expect(preProcessor('Add it to the `.github/workflows`folder in the root')).toBe(
      'Add it to the `.github/workflows` folder in the root',
    );
    expect(preProcessor('You will need a`VERCEL_TOKEN`, which you can generate')).toContain('need a `VERCEL_TOKEN`');
  });
});
