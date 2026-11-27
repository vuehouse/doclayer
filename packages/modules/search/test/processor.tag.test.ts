import { describe, expect, it } from 'vitest';
import { tagProcessor } from '../src/runtime/utils/processor';

describe('tagProcessor', () => {
  it('removes escaped content blocks', () => {
    const input = 'Before [[esc]]hidden[[/esc]] after [[ESC]]also hidden[[/ESC]] end';
    expect(tagProcessor(input)).toBe('Before  after  end');
  });

  it('leaves regular content unchanged', () => {
    expect(tagProcessor('plain docs text')).toBe('plain docs text');
  });
});
