import { utilCastItem, utilLogMessage, utilStaticTransformers, utilUID } from '#exports';
import { dlConfig, utilSafeImport } from '#exports/server';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { composeModuleMeta } from '../../meta';
import { defineDoclayerModule } from '../macros';

import type { ContentFile } from '@nuxt/content';
import type { AppConfig, CodeOutlet, Module } from '@vuehouse/dl/types';

const meta = composeModuleMeta({
  name: 'md-transform',
});
/**
 * Markdown Transform Module
 *
 * Transforms Markdown file before parsing them as a content to AST.
 *
 * @license MIT
 * @author vue.house
 * @preserve
 */
export default defineDoclayerModule({
  meta,
  async setup(_, { nuxt, logger, resolvePath }) {
    // Indicate if there's a need to prepare the app before parsing.
    // let prepare = true;
    // Get the public path for the cref, auto-generated files
    const crefPublicPath = resolvePath(dlConfig.dirs.working, 'public', '.doclayer', 'cref');
    // Make the cref directory cleanup
    await rm(crefPublicPath, { recursive: true, force: true });
    await mkdir(crefPublicPath, { recursive: true });
    // Run the transformations before the content is parsed
    nuxt.hook('content:file:beforeParse', async ({ file }) => {
      // Try to transform Markdown content
      try {
        const fileName = file.id;
        if (fileName.endsWith('.md')) {
          /**
           * Performs Markdown content transformation.
           *
           * @see {@link AppConfig['dl']['transformers']['content']['pre']}
           * @see {@link utilStaticTransformers.transformMarkdown}
           */
          const { default: appConfig } = await utilSafeImport<Module<AppConfig>>(
            resolvePath(dlConfig.dirs.working, 'app', 'app.config.ts'),
            { source: meta.name, ts: true },
          );
          const resolvedTransformer =
            appConfig.dl?.transformers?.content?.pre || utilStaticTransformers.transformMarkdown;
          // Perform Markdown content transformation
          file.body = resolvedTransformer!(file.body);
          /**
           * Performs `dl-renderer` content transformation.
           *
           * The `rref:` prefix is added to differentiate these from the `dl-renderer[route]` directive,
           * which is specifically used for search indexing. All sharable Markdown component indicators are replaced
           * by the `dl-search` module Parser with the final content, ready to be indexed.
           *
           * Reference (prefix) will be removed before rendering along with the AST transformation,
           * done within the `dl` module.
           *
           * @see {@link ./src/runtime/components/content/Renderer.vue}
           */
          file.body = file.body.replace(
            // omit already prefixed/referenced components
            /dl-renderer\[(?!rref:)([^\]\n]+)\]/g,
            (_, fileName) => `dl-renderer[rref:${fileName}]`,
          );
          /**
           * Adds a `<cref:...>` tag at the end of each Markdown code block, before the closing ``` or ````.
           *
           * Quad-fence (````) blocks are always collected. Triple-fence (```) blocks are only collected
           * from directives that contain no quad fences — in directives with quad fences, triple-fence blocks
           * are part of the same usage example, and should not be extracted separately.
           *
           * Flow overview:
           * 1. The `mdTransform` internal module appends unique code reference tags to Markdown code blocks
           *    (e.g., `::dl-code`), then generates corresponding files for each reference in the `public` directory.
           * 2. The `utilTransformers.transformCodeRef` Shiki transformer strips reference tags from rendered output.
           * 3. The `dl-search` module:
           *    - while creating the search context, removes code blocks from the content but keeps their references,
           *    - leverages the generated files to link code references back in the AI Assistant results.
           *
           * @see {@link crefTransformerInit}
           * @see {@link ./src/runtime/utils/utilTransformers.ts}
           */
          // TODO [priority]: add initialization counter as it generates a lot of files for every revalidation
          await crefTransformerInit(file, crefPublicPath)();
        }
      } catch (error) {
        logger.warn(
          utilLogMessage([
            `Can not transform Markdown (beforeParse) | ${utilCastItem<Error>(error).message || 'Unknown error'}`,
            meta.name,
          ]),
        );
      }
    });
  },
});
/**
 * Adds a `<cref:...>` tag at the end of each Markdown code block, before the closing ``` or ````.
 * The tag is recycled from the Markdown before the final render, via a dedicated Shiki `transformCodeRef` transformer.
 *
 * @param file - File to transform.
 * @param crefPublicPath - Path to the public directory for the cref, auto-generated files.
 */
function crefTransformerInit(
  file: ContentFile,
  crefPublicPath: string,
): { (codeBlockPattern?: RegExp | string[]): Promise<void> } {
  /**
   * @param codeBlockPattern - Pattern to match the code blocks.
   * @returns Promise that resolves when the code blocks are transformed.
   */
  return async function (codeBlockPattern = resolveCodeBlockDefinitions(file)) {
    const codeBlocks = Array.isArray(codeBlockPattern) ? codeBlockPattern : file.body.match(codeBlockPattern) || [];
    // Iterate over the code blocks
    for (const block of codeBlocks) {
      // Exit if there's no code block
      if (!file.body.includes(block)) continue;
      // Exit if it's an escaped block
      // TODO [next]: make it configurable from module options
      if (block.includes('[[esc]]')) continue;
      // Generate a unique identifier for the code block
      const referenceNumber = utilUID();
      const lastLine = block.split('\n').at(-1) ?? '';
      const tickCount = /^\s*````/.test(lastLine) ? 4 : 3;
      const resolvedTicks = '`'.repeat(tickCount);
      const closeIndent = lastLine.match(/^(\s*)/)?.at(1) ?? '';
      const lexicalReplacement = `${block.slice(0, -(closeIndent.length + tickCount))}${closeIndent}"cref:${referenceNumber}"\n${closeIndent}${resolvedTicks}`;
      // Exit if there's no cref
      file.body = file.body.replace(block, lexicalReplacement);
      if (!file.body.includes(`"cref:${referenceNumber}"`)) continue;
      // Exit if there's already a properly formatted code block with cref
      const blockMatch = lexicalReplacement;
      if (!file.body.includes(blockMatch)) continue;
      // Exit if there's wrongly defined cref
      const assignedCref = blockMatch.match(/"cref:([^"]+)"/)?.at(1);
      if (!assignedCref) continue;
      // Compose the code block
      let resolvedBlock = blockMatch
        // Drop the cref tag through the closing fence (and any indent on that line)
        .replace(/\n?[^\S\n]*"cref:[^"]*"[\s\S]*$/, '')
        .replace(/rref:/g, '') // remove rref: prefix
        .replace(/"/g, '\"') // escape quotes
        .replace(/`/g, '\`') // escape backticks
        .replace(/;/g, '\;'); // escape semicolons
      // .replace(/</g, '&lt;')
      // .replace(/>/g, '&gt;');
      const tickPattern = (frame: string) => new RegExp('^\\s*' + '`'.repeat(tickCount) + frame);
      resolvedBlock = JSON.stringify({
        code: trimCrefCode(resolvedBlock.replace(tickPattern('[^\n]*\n'), '')),
        lang: (resolvedBlock.match(tickPattern('([^\n]*)'))?.at(1) as CodeOutlet['lang']) || 'text',
      } satisfies CodeOutlet);
      // Save the code block to the public directory
      await writeFile(`${crefPublicPath}/${assignedCref}.json`, resolvedBlock, 'utf8');
    }
  };
}
/**
 * Removes shared leading whitespace and trims trailing blank/indent-only lines
 * left over from section-wrapped Markdown bodies.
 *
 * @param code - Raw code extracted from a fenced block.
 * @returns Normalized code ready to persist as a cref asset.
 */
function trimCrefCode(code: string): string {
  const trimmedCode = code.replace(/\s+$/, '');
  const codeByLine = trimmedCode.split('\n');
  const codeIndents = codeByLine
    .filter((line) => line.trim().length > 0)
    .map((line) => line.match(/^\s*/)?.at(0)?.length ?? 0);
  if (codeIndents.length === 0) return trimmedCode;

  const resolvedIndent = Math.min(...codeIndents);
  return resolvedIndent > 0 ? codeByLine.map((line) => line.slice(resolvedIndent)).join('\n') : trimmedCode;
}
/**
 * Resolves the code block definitions (blocks with `::dl-code` directive) from the file.
 *
 * @param file - Markdown file (content) to resolve the code block definitions from.
 * @returns Resolved code block definitions.
 */
function resolveCodeBlockDefinitions(file: ContentFile): string[] {
  const codeBlockDefinitions: string[] = [];
  const contentByLine = file.body.split('\n');
  // Track the state of the code blocks
  let isInsideDlCode = false;
  let isInsideQuadFence = false;
  let isInsideTripleFence = false;
  let isQuadFenceBlock = false;
  let tripleFenceBlocks: string[] = [];
  let fenceBuffer: string[] = [];
  // Allow to use whitespaces at the beginning of the line, to match nested MDC / section-wrapped bodies,
  // (e.g. after `wrapMarkdownSections` indents section content).
  for (const line of contentByLine) {
    if (!isInsideDlCode && /^\s*::dl-code/.test(line)) {
      isInsideDlCode = true;
      isQuadFenceBlock = false;
      tripleFenceBlocks = [];
      continue;
    }
    if (isInsideDlCode) {
      if (/^\s*````/.test(line)) {
        if (!isInsideQuadFence) {
          isInsideQuadFence = true;
          isQuadFenceBlock = true;
          fenceBuffer = [line];
        } else {
          fenceBuffer.push(line);
          codeBlockDefinitions.push(fenceBuffer.join('\n'));
          fenceBuffer = [];
          isInsideQuadFence = false;
        }
        continue;
      }
      if (isInsideQuadFence) {
        fenceBuffer.push(line);
        continue;
      }
      if (/^\s*```(?!`)/.test(line)) {
        if (!isInsideTripleFence) {
          isInsideTripleFence = true;
          fenceBuffer = [line];
        } else {
          fenceBuffer.push(line);
          tripleFenceBlocks.push(fenceBuffer.join('\n'));
          fenceBuffer = [];
          isInsideTripleFence = false;
        }
        continue;
      }
      if (isInsideTripleFence) {
        fenceBuffer.push(line);
        continue;
      }
      if (/^\s*::\s*$/.test(line)) {
        if (!isQuadFenceBlock) codeBlockDefinitions.push(...tripleFenceBlocks);
        isInsideDlCode = false;
        continue;
      }
    }
  }
  return codeBlockDefinitions;
}
