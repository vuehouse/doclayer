import { readFile, writeFile } from 'node:fs/promises';
import { minify } from './';
import { config as terserConfig } from './config';

const scriptBlock = /(<script(?:\s[^>]*)?>)([\s\S]*?)(<\/script>)/gi;
const styleBlock = /<style\b[^>]*>[\s\S]*?<\/style>/g;
/**
 * Prepares a built Vue SFC.
 * Minifies `<script>` and `<style>` blocks.
 *
 * @async
 * @param file - Built file path written by mkdist.
 */
export async function minifySFC(file: string): Promise<void> {
  if (!file.endsWith('.vue')) return;
  const source = await readFile(file, 'utf-8');
  const matches = Array.from(source.matchAll(scriptBlock));
  const minified = await Promise.all(
    matches.map(async (match) => {
      const { code } = await minify(match.at(2) ?? '', terserConfig.vueScript);
      return code ?? match[2];
    }),
  );
  let result = '';
  let lastIndex = 0;
  matches.forEach((match, index) => {
    const [full, open, , close] = match;
    result += source.slice(lastIndex, match.index);
    result += `${open}${minified[index]}${close}`;
    lastIndex = (match.index ?? 0) + full.length;
  });
  result = spaceGluedApply(result + source.slice(lastIndex));
  if (result !== source) await writeFile(file, result, 'utf-8');
}
/**
 * Separates `@apply` utilities from the surrounding braces inside `<style>` blocks.
 *
 * @param source - Vue SFC source.
 * @returns The source with each utility kept whole, spaced from `{` and `}`.
 */
function spaceGluedApply(source: string): string {
  return source.replace(styleBlock, (block) =>
    block.replace(/\{@apply\b/g, '{ @apply').replace(/@apply\b[^}]*\}/g, (rule) => rule.replace(/(\S)\}/, '$1 }')),
  );
}
