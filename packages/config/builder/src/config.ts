import type { MinifyOptions, FormatOptions } from 'terser';

/**
 * Formats comments for Terser.
 *
 * @param _ - Token object (unused).
 * @param comments - Comments object.
 */
const comments: FormatOptions['comments'] = (_, comments) =>
  (comments.type === 'comment1' || comments.type === 'comment2') && /@vite-ignore/.test(comments.value);

const commonConfig = {
  toplevel: true,
  module: true,
};
const moduleTemplate = {
  ...commonConfig,
  compress: false,
  mangle: false,
  format: {
    comments,
    beautify: true,
    indent_level: 2,
    indent_start: 0,
    quote_style: 1,
  },
} satisfies MinifyOptions;
const build = {
  ...commonConfig,
  compress: true,
  mangle: {
    keep_fnames: true,
    properties: false,
    toplevel: false,
  },
  format: {
    comments,
    beautify: false,
  },
} satisfies MinifyOptions;
/**
 * Vue SFC `<script>` minification — compress only, no mangling.
 *
 * Terser sees the script block in isolation; the sibling `<template>` is invisible.
 * Names must stay readable so template bindings (`chatMetadata`, `handleUserPrompt`, ...),
 * keep resolving at compile time in the consuming app.
 */
const vueScript = {
  module: true,
  mangle: false,
  compress: {
    unused: false, // Do not drop bindings that appear unused in script but are used in `<template>`.
    toplevel: false, // Do not apply compress transforms at module top level (same visibility issue as `unused`).
    collapse_vars: false, // Do not merge `const a = x; const b = y` into fewer declarations (can drop template-only bindings).
    reduce_vars: false, // Do not substitute variable references with their initializer values (can bypass template-visible bindings).
    inline: false, // Do not inline functions or constants (inlining can remove names the template still references).
    dead_code: true, // Remove unreachable code after `return`, `throw`, `break`, etc.
    sequences: true, // Join consecutive statements with the comma operator where safe (`a(); b()` -> `(a(), b())`).
    conditionals: true, // Simplify `if`/`else` chains and remove redundant branches.
    comparisons: true, // Reduce comparison expressions (`a === true` -> `a`, constant folding on comparisons).
    evaluate: true, // Evaluate constant expressions at compile time (`2 + 2` -> `4`).
    booleans: true, // Optimize boolean contexts (`!!a` -> `a`, short-circuit simplification).
    loops: true, // Optimize loops (e.g. remove empty or side-effect-free loop bodies).
    if_return: true, // Convert `if (x) return y` into `return x ? y : ...` where shorter.
    join_vars: true, // Merge consecutive `var`/`let`/`const` declarations in the same scope.
  },
} satisfies MinifyOptions;

export const config = {
  moduleTemplate,
  vueScript,
  build,
};
