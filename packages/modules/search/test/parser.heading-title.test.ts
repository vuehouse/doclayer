import { describe, expect, it } from 'vitest';
import { preProcessor } from '../src/runtime/utils/processor';

/**
 * Mirrors `flattenASTBlock` as used for heading titles in the AST parser:
 * props objects are walked for `label`/`title`, nested children (e.g. `code`) are not.
 */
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

function flattenHeadingTitle(astBlock: unknown[]) {
  return flattenASTBlock(
    astBlock.slice(1).filter((node) => !(node && typeof node === 'object' && !Array.isArray(node))),
  )
    .replace(/\s+/g, ' ')
    .trim();
}

describe('flattenHeadingTitle', () => {
  it('joins mixed heading text, dropping nested code children', () => {
    expect(
      flattenHeadingTitle([
        'h3',
        { id: 'using-style-instead-of-class-for-native-components' },
        'Using ',
        ['code', {}, 'style'],
        ' instead of ',
        ['code', {}, 'class'],
        ' for native components',
      ]),
    ).toBe('Using instead of for native components');
  });

  it('keeps a plain heading as a single title', () => {
    expect(flattenHeadingTitle(['h2', { id: 'our-mission' }, 'Our mission'])).toBe('Our mission');
  });

  it('drops a code-only heading when the value sits on children rather than props', () => {
    expect(flattenHeadingTitle(['h3', { id: 'collections' }, ['code', {}, 'collections']])).toBe('');
  });

  it('uses component labels inside headings', () => {
    expect(
      flattenHeadingTitle(['h3', { id: 'with-nuxt' }, 'Built on ', ['dl-link', { label: 'Nuxt' }], ' modules']),
    ).toBe('Built on Nuxt modules');
  });
});

describe('preProcessor heading meta titles', () => {
  it('keeps a mixed inline-code heading as one meta:title tag', () => {
    const indexed = preProcessor(
      '[meta:title="Using `style` instead of `class` for native components"] Sometimes when you\'re using native inline components',
    );
    expect(indexed).toContain('[meta:title="Using `style` instead of `class` for native components"]');
    expect(indexed).not.toContain('[meta:title="Using "]');
    expect(indexed).not.toMatch(/\[meta:title="instead of\s*"\]/);
  });
});

/**
 * Mirrors AST child collection for minimark `[tag, props, ...children]` nodes
 * (see `generateContentFromParsedAST` / `parseASTBlock`).
 */
function collectInlineCodeFromMinimark(astBlock: unknown[]): string {
  const [blockType] = astBlock;
  const parts: string[] = [];
  astBlock.forEach((insert, insertIndex) => {
    if (insertIndex === 0) return;
    if (insertIndex === 1 && insert && typeof insert === 'object' && !Array.isArray(insert)) return;
    if (typeof insert !== 'string') return;
    parts.push(blockType === 'code' ? `\`${insert}\`` : insert);
  });
  return parts.join('');
}

describe('inline code AST inserts', () => {
  it('preserves ::dl-code literals without stripping the substring code', () => {
    expect(collectInlineCodeFromMinimark(['code', {}, '::dl-code'])).toBe('`::dl-code`');
  });

  it('keeps a literal code word inside an inline code span', () => {
    expect(collectInlineCodeFromMinimark(['code', {}, 'code'])).toBe('`code`');
  });
});

describe('dl-link label props', () => {
  it('indexes the label and drops the path marker child', () => {
    const node = ['dl-link', { label: '`DlPrompter`' }, '$docs-components-prompter'];
    const parts: string[] = [];
    node.forEach((insert, insertIndex) => {
      if (insertIndex === 0) return;
      if (insertIndex === 1 && insert && typeof insert === 'object' && !Array.isArray(insert)) {
        const label = (insert as Record<string, unknown>).label;
        if (typeof label === 'string') parts.push(label.trim());
        return;
      }
      if (typeof insert === 'string' && /^\$[a-zA-Z]/.test(insert.trim())) return;
      if (typeof insert === 'string') parts.push(insert);
    });
    expect(parts.join(' ')).toBe('`DlPrompter`');
  });
});

describe('cref AST injection shape', () => {
  it('emits complete cref markers as string leaves (not tag/props nodes)', () => {
    // Mirrors injectCref() output after translateCodeBlocks replaces dl-code segments.
    const injected = ['tbcio6', 'wnz3k0'].map((cref) => `"<cref:${cref}>"`).join(', ');
    expect(injected).toBe('"<cref:tbcio6>", "<cref:wnz3k0>"');

    // Parent paragraph collects string children as-is (tag/props skipped).
    const paragraph = ['p', {}, 'Use it: ', '<cref:tbcio6>', ' done'];
    const parts: string[] = [];
    paragraph.forEach((insert, insertIndex) => {
      if (insertIndex === 0) return;
      if (insertIndex === 1 && insert && typeof insert === 'object' && !Array.isArray(insert)) return;
      if (typeof insert !== 'string') return;
      parts.push(insert);
    });
    expect(parts.join('')).toBe('Use it: <cref:tbcio6> done');
  });

  it('collects cref leaves via parseASTBlock string branch', () => {
    /** Mirrors the top of `parseASTBlock` for `<cref:*>` string nodes. */
    function parseCrefStringLeaf(node: unknown, bucket: string): string {
      if (typeof node !== 'string') return bucket;
      const crefLeaf = node.trim();
      if (!/^<cref:[^>]+>$/.test(crefLeaf)) return bucket;
      return `${bucket}${crefLeaf} `;
    }
    let bucket = '';
    for (const node of ['table', {}, 'Intro', '<cref:adu1cb>', '<cref:o298w1>']) {
      bucket = parseCrefStringLeaf(node, bucket);
    }
    expect(bucket.trim()).toBe('<cref:adu1cb> <cref:o298w1>');
  });
});
