import { stripInactiveLocaleSlots } from '@vuehouse/dl-core/exports';

import {
  asyncGZIP,
  codeProcessor,
  injectCref,
  preProcessor,
  resolveError,
  scanBracketArrayClosing,
  splitPhrases,
  tagProcessor,
  translateCodeBlocks,
} from '.';
import { fileNames, loggerTag, paths } from '../static';

import type {
  AST,
  Block,
  ContentBlock,
  Exclusions,
  Expression,
  ModuleDependencyGraph,
  ModuleOptions,
  ParserInput,
} from '@vuehouse/dl-search/types';
import type { RuntimeConfig } from 'nuxt/schema';

/** Heading pattern. */
type Heading = `h${number}`;

/**
 * AST Parser
 *
 * Parses the raw AST and returns an array of search-ready content objects.
 * Reference to the generated raw AST from the `_ast.json` file(s), if recorded.
 *
 * @async
 * @param data - Data to work with.
 * @param rest [deps] - Module dependencies.
 * @returns An array of search-ready (searchable) content, writing to the `_content.json` file.
 */
export async function generateContentFromParsedAST(
  data: ParserInput,
  ...rest: [
    Pick<
      ModuleDependencyGraph,
      'nuxt' | 'logger' | 'resolvePath' | 'parse' | 'stringify' | 'jsonrepair' | 'appendFile' | 'gzip'
    >,
  ]
): Promise<ContentBlock[]> {
  // Get deps and data
  const [deps] = rest;
  const { nuxt, logger, resolvePath, stringify, appendFile, gzip } = deps;
  const { exclusions: defaultExclusions, debug } = nuxt.options.runtimeConfig.dlSearch as Pick<
    ModuleOptions,
    'exclusions' | 'debug'
  >;
  const { ast, collection, sharedContent }: ParserInput = data;
  const defaultLocale = getDefaultLocale(nuxt.options.runtimeConfig);
  const parseSharedContent = typeof sharedContent === 'boolean' && !sharedContent;
  // Extract code exclusions
  const exclusions = typeof defaultExclusions === 'function' ? defaultExclusions() : defaultExclusions || {};
  // Initialize the final result storage
  const sections: ContentBlock[] = [];
  // Try to write parsed AST and write to the final content file
  try {
    logger.info(`${loggerTag}Processing Collection: "${collection}"`);
    // Synchronously iterate over the AST items
    await Promise.all(
      ast.map(async (item: AST[number]) => {
        // Set content block initial state
        const contentBlock: ContentBlock = {
          toc: null,
          meta: null,
          content: { '#top': '' },
        };
        // Check if AST data (groups/expressions) is available
        const [group] = item;
        if (!group) return;
        const [expression] = Array.isArray(group.values) ? group.values : group.values.values || [];
        if (!expression) return;
        // Get exclusions from the module options
        const headings: Heading[] = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'];
        const tagExclusions = exclusions.tag;
        const defExclusions = exclusions.def;
        let sharedComponentName: string | undefined = undefined;
        // Get the document path (object) from the AST expressions
        const [path] = await Promise.all(expression.value.filter(({ value }: Expression) => value?.startsWith('/')));
        // Iterate over the AST expressions
        await Promise.all(
          expression.value.map(async ({ type, value }: Expression, expressionIndex: number) => {
            if (type && type === 'single_quote_string' && value && value.length !== 0) {
              // TODO: report issue to Nuxt Content team
              if (value.startsWith('{') && !value.endsWith('}')) {
                debug?.parser &&
                  logger.warn(
                    `${loggerTag}Unable to fully parse the AST for page "${path?.value}" may be missing data because its content is too large to be parsed completely.`,
                  );
              }
              if (value.startsWith('{') && value !== '{}') {
                // Try to parse the AST node string
                try {
                  // TODO [docs]: write that SQL might cut the data if there's to much content,
                  // (Shiki adds tremendous amount of content)
                  const [rawASTBlock] = (await parseASTString(value, path?.value || 'unknown', deps)) || [];
                  if (typeof rawASTBlock === 'object' && Object.keys(rawASTBlock).length !== 0) {
                    const astBlock = rawASTBlock.body || rawASTBlock;
                    // Add table of contents data to the content block
                    if ('toc' in astBlock) contentBlock['toc'] = astBlock.toc;
                    // TODO [docs/next]: add a check for the `title` and `description` properties,
                    // page and description must be added to the app content (Nuxt) schema
                    if (contentBlock.meta && 'title' in astBlock && 'description' in astBlock) {
                      contentBlock['meta'] = { ...contentBlock.meta, ...astBlock };
                    }
                    if ('type' in astBlock && astBlock.type === 'minimark') {
                      let pageHeadingLevel: keyof ContentBlock['content'] = '#top';
                      /**
                       * Parses content AST block (recursively).
                       *
                       * @param astBlock - Minimark node, or a `<cref:*>` string leaf after `translateCodeBlocks`.
                       */
                      const parseASTBlock = (astBlock: Block['value'][number]) => {
                        // Handle top-level blocks that contains the `cref` tags
                        if (typeof astBlock === 'string') {
                          const crefLeaf = astBlock.trim();
                          if (/^<cref:[^>]+>$/.test(crefLeaf)) {
                            contentBlock['content'][pageHeadingLevel] =
                              (contentBlock['content'][pageHeadingLevel] || '') + `${crefLeaf} `;
                          }
                          return;
                        }
                        if (!astBlock || !Array.isArray(astBlock)) return;
                        // Run the object-based block parsing
                        const [blockType, blockID] = astBlock;
                        // Headings with inline nodes (`code`, links, ...) might arrive as several children. Flatten
                        // them into a single title so it's not emitted as multiple [meta:title] per text fragment.
                        if (typeof blockType === 'string' && headings.includes(<Heading>blockType)) {
                          if (typeof blockID === 'object' && blockID && 'id' in blockID) {
                            pageHeadingLevel = `#${blockID.id}`;
                          }
                          if (!defExclusions?.includes(blockType)) {
                            if (!Array.isArray(astBlock)) return '';
                            // Drop the tag name and the heading props object (`{ id }`)
                            const title = flattenASTBlock(
                              astBlock
                                .slice(1)
                                // Drop the heading props object (`{ id }`)
                                .filter((node) => !(node && typeof node === 'object' && !Array.isArray(node))),
                            )
                              .replace(/\s+/g, ' ')
                              .trim();
                            if (title) {
                              contentBlock['content'][pageHeadingLevel] =
                                (contentBlock['content'][pageHeadingLevel] || '') + `[meta:title="${title}"] `;
                            }
                          }
                          return;
                        }
                        // Block `::dl-prompter` holds nested minimark (`p`, lists, ...);
                        // inline `:dl-prompter[...]` is a single string child, which stands as easier to parse.
                        if (blockType === 'dl-prompter') {
                          collectMetaPrompts(astBlock, pageHeadingLevel, contentBlock);
                          return;
                        }
                        // `dl-tooltip` exposes trigger text via `label` or default slot; `#props` templates must not be indexed.
                        if (blockType === 'dl-tooltip') {
                          collectTooltips(astBlock, pageHeadingLevel, contentBlock, defExclusions);
                          return;
                        }
                        if (blockType === 'dl-renderer') {
                          collectRenderer(astBlock, pageHeadingLevel, contentBlock, sharedContent, defExclusions);
                          return;
                        }
                        astBlock.forEach((insert, insertIndex) => {
                          if (insertIndex === 0) return;
                          // Skip props object so the tag such as `code` is never treated as content.
                          // Allow only exceptions (`dl-link`, `dl-tooltip`).
                          if (insertIndex === 1 && insert && typeof insert === 'object' && !Array.isArray(insert)) {
                            // Resolve visible `dl-link` `label` as it can be defined on the props object.
                            const label = (insert as Record<string, unknown>).label;
                            if (
                              typeof label === 'string' &&
                              label.trim() &&
                              !defExclusions?.includes(<string>blockType)
                            ) {
                              contentBlock['content'][pageHeadingLevel] =
                                (contentBlock['content'][pageHeadingLevel] || '') + `${label.trim()} `;
                            }
                            return;
                          }
                          // Initialize the transformed insert
                          let transformedInsert: typeof insert = insert;
                          // Resolve special cases based on the object notation
                          if (typeof insert === 'object') {
                            // Resolve label properties, e.g. in the `dl-link` component.
                            if ('label' in insert) transformedInsert = insert.label;
                            // Resolve title properties, e.g. in the `dl-callout` component; omit "boolean" values.
                            if ('title' in insert && !/true|false/.test(insert.title)) {
                              transformedInsert = insert.title;
                            }
                            // Get object keys for the further resolutions
                            const objectKeys = Object.keys(insert);
                            // Resolve slot names with extended titles e.g. `v-slot:name|Title`
                            if (
                              objectKeys.length !== 0 &&
                              objectKeys.some((key) => key.includes('v-slot') && key.includes('|'))
                            ) {
                              // Clean the insert from the object
                              transformedInsert = '';
                              objectKeys.forEach((key) => {
                                const slotContent = key.split('|').at(1);
                                // Omit URLs and assign title from the slot name definition
                                if (slotContent && !slotContent.startsWith('/')) {
                                  transformedInsert = `${transformedInsert} ${slotContent}`;
                                }
                              });
                            }
                          }
                          // Skip `::dl-link` path markers ($docs-search) — not currency like $149
                          if (
                            (typeof insert === 'object' && Object.keys(insert).length === 0) ||
                            (tagExclusions?.includes(<string>transformedInsert) && blockType !== 'code') ||
                            (typeof transformedInsert === 'string' && /^\$[a-zA-Z]/.test(transformedInsert.trim()))
                          ) {
                            return;
                          }
                          // If insert is an array, iterate over it and call the content block parser.
                          if (Array.isArray(transformedInsert)) return parseASTBlock(transformedInsert);
                          // Exist if the insert can't be parsed further (as a string)
                          if (typeof transformedInsert !== 'string') return;
                          // If insert is not an excluded content type, add it to the content block.
                          // TODO: add similar checkup for the custom links `pathMap` labels, these are not exist in the final render
                          if (!defExclusions?.includes(<string>blockType)) {
                            // Collect content for the dedicated page section (block) by heading ID
                            contentBlock['content'][pageHeadingLevel] =
                              (contentBlock['content'][pageHeadingLevel] || '') +
                              // Preserve inline code inserts (keep literals like `::dl-code`)
                              (blockType === 'code' ? `\`${transformedInsert}\`` : transformedInsert).trim() +
                              ' '; // separate paragraphs;
                          }
                        });
                      };
                      // Keep the default translation and drop every other locale slot
                      const resolvedValue = stripInactiveLocaleSlots(astBlock.value, defaultLocale, {
                        codes: [defaultLocale],
                        defaultCode: defaultLocale,
                        untranslated: 'fallback',
                      });
                      const indexedNodes = Array.isArray(resolvedValue) ? resolvedValue : astBlock.value;
                      indexedNodes.forEach((data: Block['value'][number]) => parseASTBlock(data));
                    }
                  }
                } catch (error) {
                  logger.warn(`${loggerTag}Error parsing AST value |`, resolveError(error));
                }
              }
              // Add shared content metadata (rref) to the content block
              if (parseSharedContent && (value.includes('rref:') || value.startsWith('shared/'))) {
                sharedComponentName = `${value.replace(/^(rref:|shared\/)/g, '').replace(/\.md$/, '')}`;
                contentBlock.meta = { ...contentBlock.meta, rref: sharedComponentName };
              }
              // Check if the node value starts with a `/` (check for the URL notation)
              if (value.startsWith('/')) contentBlock['meta'] = { ...contentBlock.meta, url: value };
              // Push only the first valid content block, to avoid duplicates
              expressionIndex === 0 && sections.push(contentBlock);
              // Resolve item
              return;
            }
          }),
        );
        // console.log(prompts);
      }),
    );

    const flattenedContent: Record<string, string> = {};
    // Iterate over the parsed Collection content blocks
    await Promise.all(
      sections.map(({ meta, content: pageSectionContent }) => {
        if (!meta) return;
        const rref = meta.rref;
        const pageURL = meta.url;
        Object.entries(pageSectionContent).forEach(([heading, text]) => {
          let sectionText = text;
          if (!flattenedContent[`${pageURL}/#top`]?.startsWith('[meta:')) {
            flattenedContent[`${pageURL}/#top`] = `[meta:] ${flattenedContent[`${pageURL}/#top`]}`;
          }
          // Inject authored `dl-prompter` phrases into the same string used for both `_content.json`
          // and the first phase of embedding generation (`ContentBlock.content`).
          if (meta.prompts?.[heading]?.length) {
            const prompts =
              meta.prompts[heading]
                .flatMap((entry) => splitPhrases(entry))
                .join(';')
                .replace(/\//g, '') || '';
            if (sectionText.startsWith('[meta:title="')) {
              sectionText = sectionText.replace(
                /\[meta:title="((?:\\.|[^"\\])*)"\]/g,
                `[meta:title="$1":prompt="${prompts}"]`,
              );
            } else if (sectionText.startsWith('[meta:')) {
              sectionText = sectionText.replace(/\[meta:/g, `[meta:prompt="${prompts}"`);
            } else {
              sectionText = `[meta:prompt="${prompts}"] ${sectionText}`;
            }
          }
          const processedContent = preProcessor(
            sectionText
              // removes in-content custom tags
              .replace(new RegExp(exclusions.custom?.tag?.join('|') || '', 'g'), '')
              // removes in-content custom tags, with inserts
              .replace(
                new RegExp(
                  `\\{(${exclusions.custom?.content?.join('|') || ''})\\}[\\s\\S]*?\\{\\1\\}`, // \1 is the back/close-reference
                  'g',
                ),
                '',
              ),
          );
          flattenedContent[rref ?? `${pageURL}/${heading}`] = processedContent;
          // Keep aligned with the flattened index so `generateContentEmbeddings` embeds prompt-enriched text.
          pageSectionContent[heading as keyof typeof pageSectionContent] = processedContent;
        });
      }),
    );
    // Return flattened shared content if should be used for further processing
    if (parseSharedContent) return flattenedContent as any;
    // Write flattened content to the Nuxt app public destination
    const contentFilePath = resolvePath(
      process.cwd(),
      paths.publicData,
      fileNames[debug?.compression ? 'content' : 'contentCompressed'],
    );
    const contentString = stringify(flattenedContent, { space: 0, quote: '"' }).replace(/\s*,\s*}$/, '}');
    // Compress assents if compression debug is disabled
    // TODO: enable compression for production by default
    await appendFile(contentFilePath, debug?.compression ? contentString : await asyncGZIP(contentString, gzip));
    logger.success(`${loggerTag}Flattened content saved for Collection: "${collection}"`);
  } catch (error: any) {
    logger.warn(`${loggerTag}Error saving flattened content |`, resolveError(error));
    throw new Error();
  }
  // Return the search collection
  return sections as ContentBlock[];
}
/**
 * Parses the raw AST string.
 *
 * @param astString - Raw AST string to parse.
 * @param path - Path to the source document.
 * @param rest [deps] - Module dependencies.
 * @returns An array of parsed [Block] objects; fully functional [Block]s.
 */
async function parseASTString(
  astString: string,
  path: string,
  ...rest: [Pick<ModuleDependencyGraph, 'nuxt' | 'logger' | 'parse' | 'jsonrepair'>]
): Promise<[Block] | void> {
  // Get dependencies and options
  const [deps] = rest;
  const { logger } = deps;
  // Try to fully clean AST string
  try {
    let cleanedBlock = tagProcessor(astString)
      // Remove orphaned line breaks
      .trim()
      .replace(/\r\n/g, '\n');
    // Improve the AST block syntax
    if (cleanedBlock.startsWith(',')) cleanedBlock = cleanedBlock.slice(1);
    if (!cleanedBlock.startsWith('[')) cleanedBlock = '[' + cleanedBlock;
    if (!cleanedBlock.endsWith(']')) cleanedBlock = cleanedBlock + ']';
    // Recover the AST block
    return await recoverASTBlock(cleanedBlock, path, 0, deps);
  } catch (error) {
    return logger.warn(`${loggerTag}Error parsing AST string |`, resolveError(error));
  }
}
/**
 * Parses the raw AST string, fixes/recovers syntax issues and errors, finally returning a valid [Block] object.
 *
 * @async
 * @param astString - Raw AST string to parse.
 * @param path - Path to the source document.
 * @param iterator - Current iteration count (for recursion).
 * @param rest [deps] - Module dependencies.
 * @returns A valid [Block] or undefined if parsing fails.
 */
async function recoverASTBlock(
  astString: string,
  path: string,
  iterator: number = 0,
  ...rest: [Pick<ModuleDependencyGraph, 'nuxt' | 'logger' | 'parse' | 'jsonrepair'>]
): Promise<[Block] | undefined> {
  // Get dependencies and options
  const [deps] = rest;
  const { nuxt, logger, parse, jsonrepair } = deps;
  const { debug } = nuxt.options.runtimeConfig.dlSearch as Pick<ModuleOptions, 'debug'>;
  // Set recovery iteration limit
  const iterationLimit = 10;
  // Try to parse the AST string
  try {
    const finalObject: [Block] = await parse(jsonrepair(translateCodeBlocks(astString)));
    return finalObject;
  } catch (error: any) {
    const errorLogHeader = 'Content data parsing issue 👇';
    const contentErrorPosition = error.pos || error.message.match(/\d+/)?.[0];
    // TODO: provide option to change affected chunk siz
    const brokenCodeChunk = astString.slice(contentErrorPosition - 100, Number(contentErrorPosition) + 100);
    // Log the error with position and the chunk snippet
    debug?.parser &&
      logger.warn(
        `${loggerTag}${errorLogHeader}`,
        `\n📄 Document path: ${path}\n❌ Parse error: ${error.message}\n♻️ This invalid chunk of JSON will be recovered, or removed\n👉 Broken chunk: ${brokenCodeChunk}`,
      );
    // Fix the broken chunk from popular, wll-known issues
    const fixedChunk = codeProcessor(brokenCodeChunk);
    const brokenChunkRegex = new RegExp(
      // Remove all of the code blocks, code snippets, and other code-like inserts.
      brokenCodeChunk.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&').replace(/\s+/g, '\\s*'),
      'g',
    );
    let recoveredAstString = astString.replace(brokenChunkRegex, fixedChunk);
    // Check the iteration count to make radical cuts
    // Process is initialized only if the iteration limit is reached and the content processor can't handle the issue.
    if (iterator === iterationLimit) {
      // Often the content blocks defined within the Nuxt Content (Markdown) are badly parsed and presented as SQL inserts.
      // It creates further issues with proper AST parsing. So after failed, regular string healing,
      // these problematic code blocks are removed.
      recoveredAstString = removeInfectedBlocks(recoveredAstString);
      if (!debug?.parser && debug?.mint) return recoverASTBlock(recoveredAstString, path, ++iterator, deps);
      if (!debug?.parser) debug!.mint = true;
      logger.warn(
        `${loggerTag}${errorLogHeader}`,
        `\n🗑️ Broken code blocks were removed after ${iterationLimit} attempts to fix each one\n${!debug?.parser ? '🐞 Turn on debug.parser mode to see more information about content recovery' : ''}`,
      );
    }
    // Return recovered AST Block as a valid JSON object
    return recoverASTBlock(recoveredAstString, path, ++iterator, deps);
  }
}
/**
 * Recursively joins inline nodes from an AST block (strings, `code`, labelled components) into readable text.
 *
 * @param block - Array of inline AST block nodes.
 * @param parentNodeType - Type of the parent node.
 * @example
 * ['span', {}, 'Hello, ', ['dl-link', { href: '/docs/getting-started' }, 'getting started']]
 * equals 'Hello, [getting started](/docs/getting-started)'
 */
function flattenASTBlock(block: unknown[], parentNodeType?: string): string {
  return block
    .map((node) => {
      if (typeof node === 'string') {
        // Skip dl-link path markers (`$nuxt`) outside code spans
        if (parentNodeType !== 'code' && /^\$[a-zA-Z]/.test(node.trim())) return '';
        return node;
      }
      if (node && typeof node === 'object' && !Array.isArray(node)) {
        const record = node as Record<string, unknown>;
        if (typeof record.label === 'string') return record.label;
        if (typeof record.title === 'string' && !/true|false/.test(record.title)) return record.title;
        return '';
      }
      if (!Array.isArray(node)) return '';

      const [nodeType, nodeProps, ...nodeChildren] = node;
      const inner = flattenASTBlock(
        nodeProps && typeof nodeProps === 'object' && !Array.isArray(nodeProps) ? [nodeProps] : nodeChildren,
        String(nodeType),
      );
      if (nodeType === 'code') return inner ? `\`${inner}\`` : '';
      return inner;
    })
    .join('');
}

/**
 * Reads the default translation locale from runtime config.
 *
 * Locale resolve writes `public.locale`. Search keeps that code and drops every other slot.
 *
 * @param runtimeConfig - Nuxt runtime config.
 * @returns Default locale code, or `en` when the config has none.
 */
function getDefaultLocale(runtimeConfig: RuntimeConfig): string {
  const code = runtimeConfig.public?.locale?.default;
  return typeof code === 'string' && code ? code : 'en';
}
/**
 * Indexes visible tooltip trigger text (`label` or default slot) and skips `#props` template bodies.
 *
 * @param astBlock - Potential `dl-tooltip` node.
 * @param pageHeadingLevel - Active heading bucket for content.
 * @param contentBlock - Mutable content block receiving searchable text.
 * @param defExclusions - Definition exclusions from module options.
 */
function collectTooltips(
  astBlock: Block['value'],
  pageHeadingLevel: keyof ContentBlock['content'],
  contentBlock: ContentBlock,
  defExclusions: Exclusions['def'],
): void {
  if (defExclusions?.includes('dl-tooltip')) return;

  const props = astBlock.at(1);
  let trigger: string = '';
  if (
    props &&
    typeof props === 'object' &&
    !Array.isArray(props) &&
    typeof (props as Record<string, unknown>).label === 'string'
  ) {
    trigger = (props as Record<string, string>).label!;
  } else {
    astBlock.forEach((insert, insertIndex: number) => {
      if (insertIndex < 2) return;
      if (Array.isArray(insert) && insert.at(0) === 'template') return;
      if (typeof insert === 'string' && insert !== 'n') {
        trigger += insert;
      } else if (Array.isArray(insert)) {
        trigger += flattenASTBlock(insert);
      }
    });
  }
  trigger = trigger.replace(/\s+/g, ' ').trim();
  if (!trigger) return;
  contentBlock['content'][pageHeadingLevel] = (contentBlock['content'][pageHeadingLevel] || '') + `${trigger} `;
}
/**
 * Injects indexed text from shared `_shared` snippets; never emits raw `rref:*` slot names.
 *
 * @param astBlock - `dl-renderer` node.
 * @param pageHeadingLevel - Active heading bucket for content.
 * @param contentBlock - Mutable content block receiving searchable text.
 * @param sharedContent - Flattened shared collection from the first parser pass.
 * @param defExclusions - Definition exclusions from module options.
 */
function collectRenderer(
  astBlock: Block['value'],
  pageHeadingLevel: keyof ContentBlock['content'],
  contentBlock: ContentBlock,
  sharedContent: ParserInput['sharedContent'],
  defExclusions: Exclusions['def'],
): void {
  if (defExclusions?.includes('dl-renderer')) return;
  if (!sharedContent || typeof sharedContent !== 'object' || Array.isArray(sharedContent)) return;
  if (Object.keys(sharedContent).length === 0) return;

  astBlock.forEach((insert, insertIndex) => {
    if (insertIndex < 2 || typeof insert !== 'string' || !insert.startsWith('rref:')) return;
    const resolvedComponent = sharedContent[insert.slice('rref:'.length)]?.trim();
    if (!resolvedComponent) return;

    contentBlock['content'][pageHeadingLevel] =
      (contentBlock['content'][pageHeadingLevel] || '') + `${resolvedComponent} `;
  });
}
/**
 * Collects prompts from `dl-prompter` nodes into section meta prompts without adding body content.
 *
 * @param astBlock - `dl-prompter` node.
 * @param pageHeadingLevel - Active heading bucket for prompts.
 * @param contentBlock - Mutable content block receiving `meta.prompts`.
 */
function collectMetaPrompts(
  astBlock: Block['value'],
  pageHeadingLevel: keyof ContentBlock['content'],
  contentBlock: ContentBlock,
): void {
  // Get current prompts meta set
  contentBlock.meta ??= {};
  contentBlock.meta.prompts ??= {};
  contentBlock.meta.prompts[pageHeadingLevel] ??= [];
  const prompts = contentBlock.meta.prompts[pageHeadingLevel]!;
  // Iterate over the AST block nodes to extract the content prompts
  astBlock.forEach((insert, insertIndex) => {
    if (insertIndex === 0) return;

    if (insertIndex === 1 && insert && typeof insert === 'object' && !Array.isArray(insert)) {
      const content = (insert as Record<string, unknown>).content;
      if (typeof content === 'string') prompts.push(...splitPhrases(content));
      return;
    }
    if (typeof insert === 'string') {
      // Drop the `n` character as is, it should be not used/replaced.
      if (insert === 'n') return;
      prompts.push(...splitPhrases(insert));
      return;
    }
    if (Array.isArray(insert)) {
      const nodes = insert
        .slice(1)
        .filter((node) => !(node && typeof node === 'object' && !Array.isArray(node)))
        .map((node) => (typeof node === 'string' && node === 'n' ? '\n' : node));
      prompts.push(...splitPhrases(flattenASTBlock(nodes)));
    }
  });
}

// Set opening pattern for a `dl-code` components (plain or escaped quotes in SQL/JSON fragments)
const dlCodeComponentPattern = /^\[(?:\\"|")dl-code(?:\\"|")/;
// Set opening pattern for any `dl-*` content components, excluding: `dl-link`, `dl-tooltip`.
// TODO: add the setting to control what's stripped
const dlComponentPattern = /^\[(?:\\"|")dl-(?!link(?:\\"|")|tooltip(?:\\"|"))/;
/**
 * Strips broken `['dl-*', ...]` component arrays using the same bracket scan as the parser has used.
 * Additionally, if not handled, replaces `dl-code` blocks with cref placeholder node(s).
 *
 * @param astString - Input string containing AST-like data.
 * @returns String with non–dl-code `dl-*` arrays removed and `dl-code` (if any left) replaced by cref placeholders.
 */
function removeInfectedBlocks(astString: string): string {
  let output = '';
  let iterator = 0;
  // Iterate over the astString tokens
  while (iterator < astString.length) {
    if (dlComponentPattern.test(astString.slice(iterator))) {
      const blockEnd = scanBracketArrayClosing(astString, iterator);
      // Exit if the block end is before the block start
      if (blockEnd <= iterator) break;
      const segment = astString.slice(iterator, blockEnd);
      // Replace the code block with cref if the segment is a code block; drop the segment entirely
      // (and its preceding separator) when it carries no cref.
      if (dlCodeComponentPattern.test(segment)) {
        const crefInjected = injectCref(segment);
        if (crefInjected === null) {
          output = output.replace(/,\s*$/, '');
        } else {
          output += crefInjected;
        }
      }
      iterator = blockEnd;
      if (astString[iterator] === ',') iterator++;
    } else {
      output += astString[iterator];
      iterator++;
    }
  }
  return output;
}
