/**
 * CJS entry for markdownlint-cli (`--rules`), which loads custom rules via require().
 * Re-exports the default rules array from the built bundle.
 */
module.exports = require('./lib/index.cjs').default;
