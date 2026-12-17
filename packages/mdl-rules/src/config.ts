import DL001 from './rules/DL001';
import DL002 from './rules/DL002';
import DL003 from './rules/DL003';

import type { Configuration } from 'markdownlint';

const customRules = [DL001, DL002, DL003];

/**
 * Markdownlint configuration for the DocLayer-based application.
 *
 * @see https://github.com/DavidAnson/markdownlint/blob/main/doc/Rules.md
 * @see https://raw.githubusercontent.com/DavidAnson/markdownlint/main/schema/.markdownlint.jsonc
 * @preserve
 */
export default {
  /**
   * Enable markdownlint's default rules.
   * @see https://github.com/DavidAnson/markdownlint
   */
  default: true,
  /**
   * MD001 - Heading levels should only increment by one level at a time (e.g., H1 to H2, not H1 to H3).
   *
   * @see https://github.com/DavidAnson/markdownlint/blob/v0.40.0/doc/md001.md
   */
  MD001: true,
  /**
   * MD003 - Sets heading style ("atx" = # style).
   *
   * @see https://github.com/DavidAnson/markdownlint/blob/v0.40.0/doc/md003.md
   */
  MD003: {
    style: 'atx',
  },
  /**
   * MD024 - Multiple headings with the same content are allowed as long as they are not siblings.
   *
   * @see https://github.com/DavidAnson/markdownlint/blob/v0.40.0/doc/md024.md
   */
  MD024: {
    siblings_only: true,
  },
  /**
   * MD025 - Only allow at most one top-level heading per document.
   * Set level 1 to disallow all content before first heading of level 1 (H1).
   *
   * Note: H1 controlled via frontmatter.
   *
   * @see https://github.com/DavidAnson/markdownlint/blob/v0.40.0/doc/md025.md
   */
  MD025: {
    level: 1,
  },
  /**
   * MD028 - Blank line inside blockquote (disabled to allow multiple consecutive blockquotes).
   *
   * @see https://github.com/DavidAnson/markdownlint/blob/v0.40.0/doc/md028.m
   */
  MD028: false,
  /**
   * MD029 - Ordered list item prefix should be numbers (disabled, allows inline tabbing with code blocks).
   *
   * @see https://github.com/DavidAnson/markdownlint/blob/v0.40.0/doc/md029.md
   */
  // MD029: false,
  /**
   * MD013 - Line length (enables long text lines in both regular text and code blocks).
   * - stern: disables "strict" line length checking.
   * - tables: disables line length checking in tables.
   * - line_length: sets the maximum line length for regular text.
   * - code_block_line_length: sets the maximum line length for code blocks.
   *
   * @see https://github.com/DavidAnson/markdownlint/blob/v0.40.0/doc/md013.md
   */
  MD013: {
    stern: false,
    tables: false,
    line_length: 10_000,
    code_block_line_length: 10_000,
  },
  /**
   * MD018 - No space after hash on atx style heading (disabled, since we use "#step-1|Title" style syntax in docs).
   *
   * @see https://github.com/DavidAnson/markdownlint/blob/v0.40.0/doc/md018.md
   */
  MD018: false,
  /**
   * MD022 - Headings should be surrounded by blank lines (disabled, to accommodate doc styles).
   *
   * @see https://github.com/DavidAnson/markdownlint/blob/v0.40.0/doc/md022.md
   */
  MD022: false,
  /**
   * MD031 - Blank lines at start of lists, blockquotes, etc. (disabled, allows flexible spacing).
   *
   * @see https://github.com/DavidAnson/markdownlint/blob/v0.40.0/doc/md031.md
   */
  MD031: false,
  /**
   * MD033 - Inline HTML (disabled, HTML allowed in docs).
   *
   * @see https://github.com/DavidAnson/markdownlint/blob/v0.40.0/doc/md033.md
   */
  MD033: false,
  /**
   * MD036 - Emphasis used instead of a heading (disabled, allows *text* as heading).
   *
   * @see https://github.com/DavidAnson/markdownlint/blob/v0.40.0/doc/md036.md
   */
  MD036: false,
  /**
   * MD041 - First line in file should be a top-level heading (disabled, handled by frontmatter).
   *
   * @see https://github.com/DavidAnson/markdownlint/blob/v0.40.0/doc/md041.md
   */
  MD041: false,
  /**
   * MD046 - Code block style ("fenced" = prefer triple backticks).
   *
   * @see https://github.com/DavidAnson/markdownlint/blob/v0.40.0/doc/md046.md
   */
  MD046: {
    style: 'fenced',
  },
  /**
   * Enable custom DocLayer markdownlint rules.
   */
  customRules,
  /**
   * DL001 - Checks if the DlLink component uses the correct syntax (:dl-link marker is properly defined).
   * @see ./rules/DL001
   */
  DL001: true,
  /**
   * DL002 - Checks if the DlRenderer component uses the correct syntax (:dl-renderer component name is properly defined).
   * @see ./rules/DL002
   */
  DL002: true,
  /**
   * DL003 - Checks that slot lines inside `dl-t` and `dl-translation` are locale codes from `.nuxt/doclayer/locale.json`.
   * @see ./rules/DL003
   */
  DL003: true,
} as Configuration;
