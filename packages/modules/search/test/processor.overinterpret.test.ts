import { describe, expect, it } from 'vitest';
import { preProcessor } from '../src/runtime/utils/processor';

describe('processor overinterpretation probes', () => {
  const cases: Array<{ label: string; input: string; mustContain?: string; mustNotContain?: string }> = [
    { label: 'CLI flag', input: 'detect the "CLI" flag', mustContain: '"CLI" flag', mustNotContain: 'CLIflag' },
    { label: 'API key', input: 'provide an "API" key', mustContain: '"API" key', mustNotContain: 'APIkey' },
    {
      label: 'JSON in config',
      input: 'parse "JSON" in the config',
      mustContain: '"JSON" in',
      mustNotContain: 'JSONin',
    },
    {
      label: 'convention in',
      input: 'follows "convention" in our docs',
      mustContain: '"convention" in',
      mustNotContain: 'conventionin',
    },
    { label: 'HTML at start', input: 'render "HTML" at the top', mustContain: '"HTML" at', mustNotContain: 'HTMLat' },
    {
      label: 'side effect quoted',
      input: 'a "side effect" of the change',
      mustContain: '"side effect"',
      mustNotContain: 'sideeffect',
    },
    { label: 'UUID in path', input: 'valid "UUID" in the path', mustContain: '"UUID" in', mustNotContain: 'UUIDin' },
    { label: 'we are not contraction', input: 'options we are using', mustNotContain: "we're" },
    { label: 'in side not inside', input: 'place it in side panels', mustNotContain: 'inside panels' },
  ];

  for (const { label, input, mustContain, mustNotContain } of cases) {
    it(`preserves: ${label}`, () => {
      const out = preProcessor(input);
      if (mustContain) expect(out).toContain(mustContain);
      if (mustNotContain) expect(out).not.toContain(mustNotContain);
    });
  }
});
