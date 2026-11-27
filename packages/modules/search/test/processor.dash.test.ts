import { describe, expect, it } from 'vitest';
import { preProcessor } from '../src/runtime/utils/processor';

describe('preProcessor dash punctuation', () => {
  it('preserves clause-separator dashes', () => {
    expect(preProcessor('content app - documentation, a blog')).toContain('app - documentation');
    expect(preProcessor('your project - whether using the Vercel')).toContain('project - whether');
    expect(preProcessor('read more here. - A high-performance build')).toContain('here. - A');
    expect(preProcessor('repository - not just within applications')).toContain('repository - not');
    expect(preProcessor('trigger a deployment - either as a preview')).toContain('deployment - either');
    expect(preProcessor('`catalog:global` - Used for dependencies')).toContain('`catalog:global` - Used');
  });

  it('preserves dashes in monorepo excerpt fragments', () => {
    const input =
      "we're building a content app - documentation, a blog. read more here. - A high-performance build system. shared across the entire repository - not just within applications";
    const output = preProcessor(input);
    expect(output).toContain('app - documentation');
    expect(output).toContain('here. - A');
    expect(output).toContain('repository - not');
    expect(output).not.toMatch(/app-documentation/);
    expect(output).not.toMatch(/here\.-A/);
    expect(output).not.toMatch(/repository-ot/);
  });
});
