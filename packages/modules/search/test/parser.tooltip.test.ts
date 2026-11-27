import { describe, expect, it } from 'vitest';

/**
 * Mirrors `collectTooltipSearchText` in the AST parser.
 */
function collectTooltipSearchText(astBlock: unknown[]): string {
  const props = astBlock[1];
  let trigger = '';
  if (props && typeof props === 'object' && !Array.isArray(props) && typeof (props as Record<string, unknown>).label === 'string') {
    trigger = (props as Record<string, string>).label;
  } else {
    astBlock.forEach((insert, insertIndex) => {
      if (insertIndex < 2) return;
      if (Array.isArray(insert) && insert[0] === 'template') return;
      if (typeof insert === 'string' && insert !== 'n') trigger += insert;
    });
  }
  return trigger.replace(/\s+/g, ' ').trim();
}

describe('collectTooltipSearchText', () => {
  it('uses the label prop for shared tooltip-app-config-path AST', () => {
    const astBlock = [
      'dl-tooltip',
      { label: '`app.config.ts`', tooltip: 'In-app file path: app/app.config.ts' },
      [
        'template',
        { 'v-slot:props': '' },
        [
          'p',
          {},
          '{"tooltip": "In-app file path: ',
          ['binding', { defaultValue: 'app/app.config.ts', value: '$doc.tooltip' }],
          '", "label": "',
          ['binding', { defaultValue: '`app.config.ts`', value: '$doc.label' }],
          '"}',
        ],
      ],
    ];
    expect(collectTooltipSearchText(astBlock)).toBe('`app.config.ts`');
  });

  it('uses default slot text when label is absent', () => {
    expect(collectTooltipSearchText(['dl-tooltip', { tooltip: 'Details' }, 'Read more'])).toBe('Read more');
  });
});