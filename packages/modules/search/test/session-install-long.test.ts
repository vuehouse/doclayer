import { describe, expect, it } from 'vitest';
import { useAssistantSession } from '@vuehouse/dl-ai-kit/exports';
import { session } from './session-helpers';

const { buildGenerationPrompt, buildRetrievalPrompt, detectTopicShift } = useAssistantSession();

describe('doclayer install follow-ups (short and long)', () => {
  const p1 = 'what for is doclayer?';
  const p2 = 'what for I can use it?';

  const cases = [
    'how to install it?',
    'how to install it in my project?',
    'how do I install it properly with npm?',
    'can you show me how to install it step by step?',
  ];

  for (const p3 of cases) {
    it(`anchors "${p3}" to the session opener, not the use-turn`, () => {
      expect(detectTopicShift(p3, [p1, p2])).toBe(false);
      const s = session([p1, p2]);
      const gen = buildGenerationPrompt(p3, s);
      const ret = buildRetrievalPrompt(p3, s);
      expect(gen.startsWith(`${p1} `) || gen === `${p1} ${p3}`).toBe(true);
      expect(gen).toContain(p3);
      expect(gen).not.toContain(p2);
      expect(ret).not.toContain(p2);
      // Synonym expand must not invent "upgrade step" bait from "step by step"
      expect(ret).not.toMatch(/\b(upgrade|update|download|list)\s+step\b/);
    });
  }
});
