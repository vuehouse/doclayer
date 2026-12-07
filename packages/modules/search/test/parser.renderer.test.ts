import { describe, expect, it } from 'vitest';

/**
 * Mirrors `collectRenderer` in the AST parser.
 */
function collectRenderer(
  astBlock: unknown[],
  sharedContent: Record<string, string> | undefined,
): string {
  if (!sharedContent || Object.keys(sharedContent).length === 0) return '';
  let output = '';
  astBlock.forEach((insert, insertIndex) => {
    if (insertIndex < 2 || typeof insert !== 'string' || !insert.startsWith('rref:')) return;
    const resolved = sharedContent[insert.slice('rref:'.length)]?.trim();
    if (!resolved) return;
    output += `${resolved} `;
  });
  return output.trim();
}

describe('collectRenderer', () => {
  it('replaces rref slots with shared searchable text', () => {
    const node = ['dl-renderer', { inline: 'true' }, 'rref:tooltip-app-config-path'];
    const map = { 'tooltip-app-config-path': '`app.config.ts`' };
    expect(collectRenderer(node, map)).toBe('`app.config.ts`');
  });

  it('does not index the raw shared component name when the map is missing', () => {
    const node = ['dl-renderer', { inline: 'true' }, 'rref:tooltip-app-config-path'];
    expect(collectRenderer(node, undefined)).toBe('');
    expect(collectRenderer(node, {})).toBe('');
  });
});