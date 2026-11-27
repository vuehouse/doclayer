const crefPattern = /cref:([a-zA-Z0-9_-]+)/g;

/**
 * Injects cref ids found inside a raw `dl-code` segment.
 *
 * @param segment - Raw `dl-code` segment to inject cref ids into.
 * @returns String with each `dl-code` block replaced by `cref` placeholder node(s),
 *          or `null` when the segment carries no cref — signalling the caller to drop the
 *          whole `dl-code` block (and its separator) from the output instead of emitting
 *          stale `<cref:null>` placeholder.
 */
export function injectCref(segment: string): string | null {
  const crefSet = new Set<string>();
  let match: RegExpExecArray | null;
  crefPattern.lastIndex = 0;
  while ((match = crefPattern.exec(segment)) !== null) {
    const cref = match.at(1);
    if (cref) crefSet.add(cref);
  }
  if (crefSet.size === 0) return null;
  // Return the cref placeholder node(s)
  return Array.from(crefSet)
    .map((cref) => `"<cref:${cref}>"`)
    .join(', ');
}
/**
 * Scans the bracket array ending (closing).
 *
 * @param input - Input string to scan.
 * @param start - Start index to scan from.
 * @see {@link removeInfectedBlocks}
 * @returns The end index (exclusive) of the `[...]` array that starts at `start` (`start` must point at `[`).
 */
export function scanBracketArrayClosing(input: string, start: number): number {
  // Exit if the start index is out of bounds or the input does not start with a `[` (broken array).
  if (start >= input.length || input[start] !== '[') return start;

  let iterator = start;
  let depth = 0;
  do {
    if (input[iterator] === '[') depth++;
    if (input[iterator] === ']') depth--;
    iterator++;
  } while (iterator < input.length && depth > 0);
  // Return the end index of the bracket array
  return iterator;
}
/**
 * Replaces every `['dl-code', ...]` array with cref placeholder node(s).
 *
 * @param astString - Raw AST string that may contain `['dl-code', ...]` arrays.
 * @abstract Works with `mdTransform` module cref tags from `@vuehouse/dl`.
 * @see {@link removeInfectedBlocks}
 * @see {@link scanBracketArrayClosing}
 * @returns String with each `dl-code` block replaced by `cref` placeholder node(s).
 */
export function translateCodeBlocks(astString: string): string {
  let output = '';
  let iterator = 0;
  const codeBlockPattern = /\[(?:\\"|")dl-code(?:\\"|")/g;
  // Iterate over the astString tokens
  while (iterator < astString.length) {
    codeBlockPattern.lastIndex = iterator;
    const codeBlockMatch = codeBlockPattern.exec(astString);
    // Exit if no code block match is found
    if (!codeBlockMatch || typeof codeBlockMatch.index !== 'number') {
      output += astString.slice(iterator);
      break;
    }
    output += astString.slice(iterator, codeBlockMatch.index);
    const codeBlockStart = codeBlockMatch.index;
    const codeBlockEnd = scanBracketArrayClosing(astString, codeBlockStart);
    // Exit if the code block end is before the code block start
    if (codeBlockEnd <= codeBlockStart) {
      output += astString.slice(codeBlockStart);
      break;
    }
    const segment = astString.slice(codeBlockStart, codeBlockEnd);
    const crefInjected = injectCref(segment);
    if (crefInjected === null) {
      // Drop the whole `dl-code` segment; also swallow the following separator comma
      // so we don't leave a dangling `, ,` in the resulting array.
      iterator = codeBlockEnd;
      if (astString[iterator] === ',') iterator++;
      // Trim any trailing separator the preceding slice may have contributed
      // (e.g. `..prev], ` immediately before the dropped segment).
      output = output.replace(/,\s*$/, '');
    } else {
      output += crefInjected;
      iterator = codeBlockEnd;
    }
  }
  return output;
}
