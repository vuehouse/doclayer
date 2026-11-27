/**
 * Tokenizes the text.
 *
 * @param text - Text to tokenize.
 * @returns Set of tokens.
 */
export function tokenize(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, ' ')
      .split(/\s+/)
      .filter((t) => t.length >= 3),
  );
}
/** Configuration for the cleaning process. */
export interface CleanConfig {
  specialCharacters?: boolean;
  codeLikeCharacters?: boolean;
}
/**
 * Cleans a text by removing whitespace and normalizing it.
 *
 * @param text - Text to clean.
 * @param config - Configuration for the cleaning process.
 */
// TODO: make if global, reuse across the packages
export function clean(text: string, config?: CleanConfig): string {
  const $config = { specialCharacters: true, codeLikeCharacters: true, ...config };
  return (
    text
      .trim()
      // replace all whitespace with a single space
      .replace(/\s+/g, ' ')
      // remove all the special characters
      .replace(!$config.specialCharacters ? /[^a-zA-Z0-9\s?!\-]/g : '', '')
      // remove code-like characters e.g. `/`
      .replace(!$config.codeLikeCharacters ? /[`*_~`]/g : '', '')
  );
}
