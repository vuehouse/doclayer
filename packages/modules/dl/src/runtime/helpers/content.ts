import { utilSlugGen } from '@vuehouse/dl-core/exports';

/**
 * Wraps each top-level H2/H3 block in `:{n}dl-section{id="..."}` for stable ToC intersection.
 *
 * Colon count is adaptive: one more than the deepest author MDC fence in the document.
 *
 * Flat model: every top-level `##` / `###` starts a new section that ends at the next top-level `##` / `###`.
 * Preamble before the first heading stays unwrapped. Headings inside fenced code or nested MDC are ignored.
 *
 * @param markdown - Raw Markdown string.
 */
export function wrapMarkdownSections(markdown: string): string {
  if (!markdown || resolveDlSection(markdown)) return markdown;

  const finalResult: string[] = [];
  const contentLines = markdown.split('\n');
  const sectionColon = resolveSectionDepth(contentLines);
  const idSet = new Map<string, number>();
  const componentStack: number[] = [];
  let fenceTicks = 0;
  let isSectionOpen = false;
  /**
   * Builds (pushes/adds lines to) the final result.
   *
   * @param line - The line to push.
   */
  function buildFinalResult(line: string): void {
    finalResult.push(isSectionOpen && line.length > 0 ? `${SECTION_INDENT}${line}` : line);
  }
  // Iterate over the content lines
  for (const line of contentLines) {
    const detectedTicks = resolveFenceTicks(line);
    if (detectedTicks > 0) {
      if (fenceTicks === 0) fenceTicks = detectedTicks;
      else if (fenceTicks === detectedTicks) fenceTicks = 0;
      buildFinalResult(line);
      continue;
    }
    // If the fence ticks are 0, enter a fenced code block.
    if (fenceTicks === 0) {
      const fenceOpening = resolveComponentOpening(line);
      if (fenceOpening) {
        componentStack.push(fenceOpening.colons);
        buildFinalResult(line);
        continue;
      }
      // If the line is an MDC close, close the MDC stack
      const closeColons = resolveComponentClosing(line);
      if (closeColons !== null) {
        resolveComponentStackClose(componentStack, closeColons);
        buildFinalResult(line);
        continue;
      }
      // If the line is a section heading, open a new section
      if (componentStack.length === 0 && checkSectionHeading(line)) {
        if (isSectionOpen) {
          if (finalResult.length > 0 && finalResult[finalResult.length - 1] !== '') finalResult.push('');
          // Add the section fence and a newline
          finalResult.push(sectionColon);
          finalResult.push('');
        } else if (finalResult.length > 0 && finalResult[finalResult.length - 1] !== '') {
          finalResult.push('');
        }
        finalResult.push(`${sectionColon}dl-section{id="${resolveSectionID(getSectionHeading(line), idSet)}"}`);
        isSectionOpen = true;
        buildFinalResult(line);
        continue;
      }
    }
    buildFinalResult(line);
  }
  if (isSectionOpen) {
    // If the section is open, close it
    if (finalResult.length > 0 && finalResult[finalResult.length - 1] !== '') finalResult.push('');
    finalResult.push(sectionColon);
  }
  return finalResult.join('\n');
}
/**
 * Picks the section fence as one colon past the deepest author MDC marker (minimum `:::`).
 *
 * @param contentLines - Markdown lines to scan (fence-aware).
 */
function resolveSectionDepth(contentLines: string[]): string {
  let fenceTicks = 0;
  let colonCount = 0;
  // Iterate over the content lines
  for (const line of contentLines) {
    const detectedTicks = resolveFenceTicks(line);
    if (detectedTicks > 0) {
      if (fenceTicks === 0) fenceTicks = detectedTicks;
      else if (fenceTicks === detectedTicks) fenceTicks = 0;
      continue;
    }
    if (fenceTicks !== 0) continue;
    // If the line is an MDC open, update the max colons
    const fenceOpening = resolveComponentOpening(line);
    if (fenceOpening) {
      colonCount = Math.max(colonCount, fenceOpening.colons);
      continue;
    }
    const closingColons = resolveComponentClosing(line);
    // If the line is an MDC close, update the max colons
    if (closingColons !== null) colonCount = Math.max(colonCount, closingColons);
  }
  // Finalize, close the MDC stack with desired depth of colons
  return ':'.repeat(Math.max(colonCount, 2) + 1);
}
/**
 * Returns the fence tick count for a line (` ``` ` / ` ```` ` / longer), or `0` if not a fence opener/closer.
 *
 * @param line - Markdown line to inspect.
 */
function resolveFenceTicks(line: string): number {
  return line.match(/^(`{3,})/)?.at(1)?.length ?? 0;
}
/**
 * Parses a Markdown component opening (`::name`, `:::name{...}`, ...).
 *
 * @param line - Markdown line to inspect.
 */
function resolveComponentOpening(line: string): { colons: number; name: string } | null {
  const match = line.match(/^(:{2,})([a-zA-Z][\w-]*)/);
  if (!match?.at(1) || !match.at(2)) return null;
  return { colons: match.at(1)?.length ?? 0, name: match.at(2) ?? '' };
}
/**
 * Parses a Markdown component closing (`::`, `:::`, ...). Returns the colon count, or `null`.
 *
 * @param line - Markdown line to inspect.
 */
function resolveComponentClosing(line: string): number | null {
  return line.match(/^(:{2,})\s*$/)?.at(1)?.length ?? null;
}
/**
 * Closes the matching Markdown component open (and anything nested inside it) on the colon stack.
 *
 * @param stack - Open Markdown component colon counts (outer → inner).
 * @param closingColons - Colon count of the closing fence.
 */
function resolveComponentStackClose(stack: number[], closingColons: number): void {
  const closingIndex = stack.lastIndexOf(closingColons);
  if (closingIndex !== -1) stack.length = closingIndex;
}
/**
 * Whether a line is a top-level H2/H3 ATX heading (`## ` / `### `, not `####+`).
 *
 * @param line - Markdown line to inspect.
 */
function checkSectionHeading(line: string): boolean {
  return /^#{2,3} /.test(line);
}
/**
 * Extracts plain heading text from an ATX H2/H3 line.
 *
 * @param line - Heading line (`## ...` / `### ...`).
 */
function getSectionHeading(line: string): string {
  return line.replace(/^#{2,3} /, '').trim();
}
/**
 * Builds a unique section `id` from heading text (slug + github-slugger-style `-N` suffix on collisions).
 *
 * @param heading - Visible heading text.
 * @param idSet - Counts of base slugs already emitted in this document.
 */
function resolveSectionID(heading: string, idSet: Map<string, number>): string {
  const baseId = utilSlugGen(heading.toLowerCase()) || 'section';
  const idCount = idSet.get(baseId) ?? 0;
  idSet.set(baseId, idCount + 1);
  return idCount === 0 ? baseId : `${baseId}-${idCount}`;
}
/**
 * Whether markdown already contains a section wrap (`dl-section`).
 * Used to keep the section wrap idempotent across re-transforms.
 *
 * @param markdown - Markdown body to scan.
 */
function resolveDlSection(markdown: string): boolean {
  let fenceTicks = 0;
  const contentLines = markdown.split('\n');
  // Iterate over the content lines
  for (const line of contentLines) {
    const detectedTicks = resolveFenceTicks(line);
    if (detectedTicks > 0) {
      if (fenceTicks === 0) fenceTicks = detectedTicks;
      else if (fenceTicks === detectedTicks) fenceTicks = 0;
      continue;
    }
    if (fenceTicks !== 0) continue;
    if (/^:{2,}dl-section(?:[{\s]|$)/.test(line)) return true;
  }
  return false;
}
// Set spaces used to nest section body under the section fence (MDC nesting / slot binding).
const SECTION_INDENT = '  ';
