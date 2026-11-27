import { wrapMarkdownSections } from './../helpers/content';

/**
 * Transforms markdown content.
 *
 * @param code - The raw Markdown string to transform.
 * @returns The transformed Markdown.
 */
function transformMarkdown<T extends string>(code: T): T {
  const transformed = wrapMarkdownSections(code);
  return transformed as T;
}
/**
 * Transforms content AST before being rendered.
 *
 * @param code - The raw AST string to transform.
 * @returns The transformed AST.
 * @ignore Currently not functional.
 */
function transformAST<T extends string>(code: string): string {
  const transformed = code.replace(/&?\[\[esc\]\]([\s\S]*?)\[\[\/esc\]\]/g, '$1');
  // Return final code
  return transformed as T;
}
/**
 * Applies code transformations. Can perform multiple transforms depending on implementation.
 *
 * @param code - The code or content to transform.
 * @template T - The input type, typically string.
 * @returns The transformed code, of the same type as input.
 */
function transformCode<T extends string>(code: T): T {
  const transformed = code
    .replace(/&?\[\[esc\]\]([\s\S]*?)\[\[\/esc\]\]/g, '$1')
    .replace(/^\s*\[\[esc\]\]\s*([\s\S]*?)\s*\[\[\/esc\]\]\s*$/gm, '$1');
  // Return final code
  return transformed as T;
}
/**
 * Transforms wrapped code with unnecessary <pre> tags.
 * Removes only the outermost <pre> tags, if present.
 *
 * @param code - The code string potentially wrapped in <pre> tags.
 * @returns The code string without the outermost <pre> tags.
 */
function transformOverwrappedPreformat(code: string, extend?: string): string {
  return code.replace(/^<pre.*?>/, '').replace(/<\/pre>$/, extend || '');
}
/**
 * Transforms the code to be used as a reference for AI agents.
 *
 * @param code - Code to be transformed.
 * @returns Transformed (compressed) code.
 */
function transformCodeRef(code: string): string {
  return (
    code
      // remove block comments
      .replace(/\/\*[\s\S]*?\*\//g, '')
      // remove line comments
      .replace(/\/\/.*$/gm, '')
      // remove html comments
      .replace(/<!--[\s\S]*?-->/g, '')
      // remove newlines
      .replace(/\n/g, '')
      // collapse whitespace
      .replace(/\s+/g, ' ')
  );
}
/**
 * Transforms URLs/paths.
 *
 * @param path - Path to be transformed.
 * @returns Transformed (compressed) path.
 */
function transformURL(path: string, options: { stripTrailingSlash: boolean }): string {
  if (options.stripTrailingSlash) return path.replace(/\/$/, '');
  return path;
}

const staticTransformers = {
  transformAST,
  transformMarkdown,
  transformCode,
  transformCodeRef,
  transformURL,
  transformOverwrappedPreformat,
};

export default staticTransformers as typeof staticTransformers;
