import { describe, expect, it } from 'vitest';
import { preProcessor } from '../src/runtime/utils/processor';

const SOURCE =
  "Include remarks (`@remarks`) or notes about any unexpected behavior. Don't use type references, the code is already typed, and properly inferred by the TypeScript compiler. Check for existing code first - Before writing any new line of code, check if a solution already exists. Often, a small tweak may be all that's needed to fit your requirements. If unsure, suggest or discuss your ideas first. Keep Vue components clean and well-structured - Please follow these rules we've used to build our internal components. When creating new ones, stick to them to maintain consistency, as we've followed established standards: maintain SFC structure in this order: `script` → `template` → `style`, always use [`<script setup lang=\"ts\">` syntax](https://vuejs.org/api/sfc-script-setup.html#script-setup), define `props` first, then add initializations like composables or global variables; import types separately, use [`reactivity`](https://vuejs.org/api/reactivity-core.html) wisely (e.g., `shallowRef` for primitive values),";

const MANGLED =
  "Include remarks ( @remarks`) or notes about any unexpected behavior. Don't use type references, the code is already typed, and properly inferred by the TypeScript compiler. Check for existing code first - Before writing any new line of code, check if a solution already exists. Often, a small tweak may be all that's needed to fit your requirements. If unsure, suggest or discuss your ideas first. Keep Vue components clean and well-structured - Please follow these rules we've used to build our internal components. When creating new ones, stick to them to maintain consistency, as we've followed established standards:n maintain SFC structure in this order:`script `→ →, always use`<script setup lang=\\\"ts\\\">`syntax, define`props`first, then add initializations like composables or global variables; import types separately, use`reactivity`wisely (e.g.,` `shallowRef`";

describe('preProcessor contribution conventions', () => {
  it('preserves JSDoc tags and Vue SFC inline code after @remarks', () => {
    const out = preProcessor('(`@remarks`) or notes. `script` → `template` → `style`, define `props` first,');
    expect(out).toContain('(`@remarks`)');
    expect(out).toContain('`script` → `template` → `style`');
    expect(out).toContain('define `props` first');
  });

  it('preserves the full contribution conventions excerpt', () => {
    const out = preProcessor(SOURCE);
    expect(out).toContain('(`@remarks`)');
    expect(out).toContain('`script` → `template` → `style`');
    expect(out).toContain('define `props` first');
    expect(out).toContain('`shallowRef`');
    expect(out).toContain('standards: maintain');
    expect(out).not.toMatch(/notes\.maintain/);
  });

  it('repairs AST empty-pair artifacts before real spans (`` `code` → `code`)', () => {
    expect(preProcessor('integrated `` `commitlint` and conventional commits')).toBe(
      'integrated `commitlint` and conventional commits',
    );
    expect(
      preProcessor(
        'order: `` `script` → `` `template` → `` `style`, always use `` `<script setup lang="ts">` syntax, define `` `props` first',
      ),
    ).toBe(
      'order: `script` → `template` → `style`, always use `<script setup lang="ts">` syntax, define `props` first',
    );
    expect(
      preProcessor('put code into the `` `DlCode` component; use the `` `note` type for internal tips'),
    ).toBe('put code into the `DlCode` component; use the `note` type for internal tips');
  });

  it('repairs mangled contribution excerpt', () => {
    const out = preProcessor(MANGLED);
    expect(out).toContain('(`@remarks`)');
    expect(out).toContain('`script `');
    expect(out).toContain('`props`');
    expect(out).toContain('`shallowRef`');
  });
});
