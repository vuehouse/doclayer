import { describe, expect, it } from 'vitest';
import { preProcessor } from '../src/runtime/utils/processor';

describe('preProcessor meta orphan quote', () => {
  const cases = [
    '[meta:title="Takeover"] Here\'s what stays yours regardless of the DocLayer preset:',
    '[meta:title="Takeover"] **Here\'s what stays yours regardless of the DocLayer preset:**',
    '[meta:title="Code of Conduct"] **We\'re committed to fostering a welcoming, open, and supportive environment for everyone**.',
    '[meta:title="Takeover"] /strong/ Here\'s what stays',
    '[meta:title="Takeover"]" Here\'s what stays',
  ];

  for (const input of cases) {
    it(`does not leave orphan quote after meta: ${input.slice(0, 55)}`, () => {
      const output = preProcessor(input);
      expect(output).not.toMatch(/\]"/);
      expect(output).not.toMatch(/\]\\"/);
    });
  }

  it('fixes code of conduct style sections without bold markers', () => {
    expect(preProcessor('[meta:title="Code of Conduct"] We\'re committed to fostering')).toBe(
      '[meta:title="Code of Conduct"] We\'re committed to fostering',
    );
  });
});
