import { describe, expect, it } from 'vitest';
import { preProcessor, splitPhrases } from '../src/runtime/utils/processor';

/** Mirrors {@link flattenASTBlock} from the search AST parser. */
function flattenASTBlock(block: unknown[], parentNodeType?: string): string {
  return block
    .map((node) => {
      if (typeof node === 'string') {
        if (parentNodeType !== 'code' && /^\$[a-zA-Z]/.test(node.trim())) return '';
        return node;
      }
      if (node && typeof node === 'object' && !Array.isArray(node)) {
        const record = node as Record<string, unknown>;
        if (typeof record.label === 'string') return record.label;
        if (typeof record.title === 'string' && !/true|false/.test(record.title)) return record.title;
        return '';
      }
      if (!Array.isArray(node)) return '';

      const [nodeType, nodeProps, ...nodeChildren] = node;
      const inner = flattenASTBlock(
        nodeProps && typeof nodeProps === 'object' && !Array.isArray(nodeProps) ? [nodeProps] : nodeChildren,
        String(nodeType),
      );
      if (nodeType === 'code') return inner ? `\`${inner}\`` : '';
      return inner;
    })
    .join('');
}

type PromptBucket = Record<string, string[]>;

/** Mirrors {@link collectPrompts} from the search AST parser. */
function collectPrompts(astBlock: unknown[], heading: string, prompts: PromptBucket): void {
  prompts[heading] ??= [];
  const bucket = prompts[heading]!;
  astBlock.forEach((insert, insertIndex) => {
    if (insertIndex === 0) return;
    if (insertIndex === 1 && insert && typeof insert === 'object' && !Array.isArray(insert)) {
      const content = (insert as Record<string, unknown>).content;
      if (typeof content === 'string') bucket.push(...splitPhrases(content));
      return;
    }
    if (typeof insert === 'string') {
      if (insert === 'n') return;
      bucket.push(...splitPhrases(insert));
      return;
    }
    if (Array.isArray(insert)) {
      const nodes = insert
        .slice(1)
        .filter((node) => !(node && typeof node === 'object' && !Array.isArray(node)))
        .map((node) => (typeof node === 'string' && node === 'n' ? '\n' : node));
      bucket.push(...splitPhrases(flattenASTBlock(nodes)));
    }
  });
}

function joinSectionPrompts(entries: string[]): string {
  return entries.flatMap((entry) => splitPhrases(entry)).join(';');
}

describe('collectPrompts', () => {
  it('collects inline single-string prompter', () => {
    const prompts: PromptBucket = {};
    collectPrompts(['dl-prompter', {}, 'what is doclayer'], '#top', prompts);
    expect(prompts['#top']).toEqual(['what is doclayer']);
  });

  it('collects each line from block prompter as separate prompts', () => {
    const astBlock = [
      'dl-prompter',
      {},
      ['p', {}, 'how to install and run the DocLayer boilerplate'],
      ['p', {}, 'pnpm dev localhost 3000'],
      ['p', {}, 'where to edit docs navigation app config and styles'],
      ['p', {}, 'copy the env example file'],
    ];
    const prompts: PromptBucket = {};
    collectPrompts(astBlock, '#tooling', prompts);
    expect(prompts['#tooling']).toEqual([
      'how to install and run the DocLayer boilerplate',
      'pnpm dev localhost 3000',
      'where to edit docs navigation app config and styles',
      'copy the env example file',
    ]);
    expect(joinSectionPrompts(prompts['#tooling']!)).toBe(
      'how to install and run the DocLayer boilerplate;pnpm dev localhost 3000;where to edit docs navigation app config and styles;copy the env example file',
    );
  });

  it('splits glued AST newline n into separate prompts', () => {
    const glued =
      'how to install and run the DocLayer boilerplatenpnpm dev localhost 3000nwhere to edit docs navigation app config and stylesncopy the env example file';
    expect(splitPhrases(glued)).toEqual([
      'how to install and run the DocLayer boilerplate',
      'pnpm dev localhost 3000',
      'where to edit docs navigation app config and styles',
      'copy the env example file',
    ]);
  });
});

describe('preProcessor prompter newline leaks', () => {
  it('unwraps glued prompt phrases inside meta markers for readability', () => {
    const glued =
      '[meta:title="What is DocLayer?":prompt="how to install and run the DocLayer boilerplatenpnpm dev localhost 3000nwhere to edit docs navigation app config and stylesncopy the env example file"] intro';
    const indexed = preProcessor(glued);
    expect(indexed).toContain('boilerplate pnpm dev localhost 3000');
    expect(indexed).not.toMatch(/boilerplatenpnpm/);
  });
});
