/** Chunk embeddings structure. */
export type ChunkEmbeddings = { text: string; embedding: number[]; sourceKey: string }[];

/**
 * Expands ranked section hits into full-page context dump.
 *
 * Section keys stay the ranking signal (precision). For each winning page (up to `contextTopK`),
 * all flattened sections of that page are gathered in source order and joined. Light compression
 * strips `[meta: ...]`, drops empties, and removes exact / subsumed duplicates (shared stubs).
 *
 * @param content - Flattened content map from `_content.json`.
 * @param rankedSection - Section keys ordered by retrieval score (best first).
 * @param contextTopK - Max distinct pages to expand (typically {@link AssistantOptions['contextTopK']}).
 */
export function buildPageContextDump(
  content: Record<string, string>,
  rankedSection: string[],
): { contextDump: string; pagePaths?: string[] } {
  const pagePaths: string[] = [];
  // Collect page paths from ranked section keys
  rankedSection.forEach((sectionKey) => {
    const pagePath = getPagePath(sectionKey);
    if (!pagePath || pagePaths.includes(pagePath)) return;
    pagePaths.push(pagePath);
  });
  // Collect page sections on top of gathered paths, build page context dump.
  const pageBody: string[] = [];
  for (const pagePath of pagePaths) {
    const pageSectionKeys = Object.keys(content).filter((key) => getPagePath(key) === pagePath);
    for (const sectionKey of pageSectionKeys) {
      const sectionBody = compressPageSection(content[sectionKey] ?? '');
      if (!sectionBody) continue;
      // Exact duplicate (shared slot/ui stubs across sections)
      if (pageBody.some((keptSection) => keptSection === sectionBody)) continue;
      // Drop if fully contained in a longer kept chunk
      if (pageBody.some((kept) => kept.length > sectionBody.length && kept.includes(sectionBody))) continue;
      // Prefer longer chunk when a shorter kept one is subsumed
      const subsumedIndex = pageBody.findIndex(
        (kept) => sectionBody.length > kept.length && sectionBody.includes(kept),
      );
      if (subsumedIndex >= 0) {
        pageBody[subsumedIndex] = sectionBody;
        continue;
      }
      pageBody.push(sectionBody);
    }
  }

  return {
    pagePaths,
    contextDump: pageBody.join('\n\n'),
  };
}
/**
 * Deduplicates and limits deliverable context chunks from embedding entries.
 *
 * @param embeddings - Array of chunk embeddings, each containing a text field.
 * @param limiter - Maximum number of unique context chunks to return.
 * @returns An array of unique, non-empty context chunk strings, up to the limiter provided.
 */
export function extractContext(embeddings: ChunkEmbeddings, limiter: number): string[] {
  const resolvedEmbedding: string[] = [];
  const contentSet = new Set<string>();
  for (const { text } of embeddings) {
    if (!text || contentSet.has(text)) continue;
    contentSet.add(text);
    resolvedEmbedding.push(text);
    if (resolvedEmbedding.length >= limiter) break;
  }
  return resolvedEmbedding;
}
/**
 * Strips the `/#section` (or `#section`) suffix from a flattened content key.
 *
 * @param sectionKey - Flattened content key.
 * @example getSectionPath('/docs/components/building/#slots') = '/docs/components/building'
 * @returns Page path without the section hash.
 */
export function getPagePath(sectionKey: string): string {
  const sectionMark = sectionKey.indexOf('/#');
  if (sectionMark >= 0) return sectionKey.slice(0, sectionMark);

  const sectionPathHash = sectionKey.indexOf('#');
  return sectionPathHash >= 0 ? sectionKey.slice(0, sectionPathHash) : sectionKey;
}
/**
 * Strip meta markers and collapse whitespace for page-section delivery.
 *
 * @param text - Text to compress.
 */
function compressPageSection(text: string): string {
  return text
    .replace(/\[meta:[^\]]*\]/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
