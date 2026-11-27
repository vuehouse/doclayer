import { describe, expect, it } from 'vitest';
import { preProcessor } from '../src/runtime/utils/processor';

/** Flattened props table text reconstructed from tooltip AST (08.tooltip.md). */
const TOOLTIP_PROPS_RAW =
  "name type default description `lazy` `boolean` `undefined` Whether to lazy load the component. `label` `string` `undefined` Inline content to render as the trigger. Ignored when `default` slot is provided. `tooltip` `string` `undefined` Tooltip text to display. `side` `'top'` `'bottom'` `'left]` `'right'` `top` Position of the tooltip `lockWidth` `boolean` `false` Whether to lock the tooltip width to the trigger width. `iui` Record<string, string> `undefined` Special property dedicated to inline components, can be used to add TW classes for certain component markup elements.";

describe('preProcessor tooltip props table', () => {
  it('preserves union type literals and following prop rows', () => {
    const out = preProcessor(TOOLTIP_PROPS_RAW);

    expect(out).toContain("`side` `'top'` `'bottom'` `'left'` `'right'`");
    expect(out).toContain('`top` Position of the tooltip');
    expect(out).toContain('`lockWidth` `boolean` `false` Whether to lock the tooltip width');
    expect(out).toContain('`iui` `Record<string, string>` `undefined` Special property');
    expect(out).not.toMatch(/'left`'right'/);
    expect(out).not.toMatch(/tooltip`lockWidth/);
  });

  it('repairs unclosed quoted literal cells; space is inserted only when a trailing ] is stripped', () => {
    expect(preProcessor("`'left` `'right'`")).toBe("`'left'`'right'`");
    expect(preProcessor("`'left]` `'right'`")).toBe("`'left'` `'right'`");
  });
});
