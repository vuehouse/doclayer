import { expect } from 'vitest';

import type { AssistantSession } from '@vuehouse/dl-ai-kit';

/** Minimal session fixture for retrieval / generation tests. */
export function session(priorPrompts: string[] = [], priorContext = ''): AssistantSession {
  return { priorPrompts, priorContext };
}

/** Asserts a retrieval/generation prompt starts with `core` (synonym expansions may follow). */
export function expectPromptCore(actual: string, core: string) {
  expect(actual === core || actual.startsWith(`${core} `)).toBe(true);
}
