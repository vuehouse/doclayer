import { paths } from '../static';
import { resolveFetch } from '../utils';

import type { ContextMeta, PromptApiResponseSuccess } from '@vuehouse/dl-search/types';

/** Code output structure. */
type CodeOutput = { code: string; lang: string };

/**
 * Resolves code reference (`<cref:...>`) tags found in AI-generated answers,
 * fetching and embedding related code snippets from external sources.
 *
 * @param contextMeta - Context metadata object, mutated to keep track of discovered code references and code blocks.
 * @param metaCodeSet - Set to accumulate unique stringified code outputs.
 * @returns Functions to resolve code references from either remote or local sources.
 */
export function resolveCrefs(contextMeta: ContextMeta, metaCodeSet: Set<string>) {
  return {
    /**
     * Scans the answer for code references, fetches corresponding code assets,
     * escapes problematic Markdown constructs, and injects properly formatted code blocks.
     * Cleans up any remaining code reference tags after replacement.
     *
     * @param data - AI-generated data, containing the answer to scan and mutate.
     */
    async fromRemoteModel(data: PromptApiResponseSuccess['data']) {
      // Consider using HTML code as an open/close tag (&lt;/&gt;)
      contextMeta.cref = extractCrefs(data.answer);
      if (contextMeta.cref.length === 0) return;
      // Resolve code refs from the answer
      await Promise.all(
        contextMeta.cref.map(async (cref: string | undefined) => {
          const response = await resolveFetch(`${paths.cref}/${cref}.json`, undefined);
          if (!response?.ok) return;
          const resolvedCode: CodeOutput | undefined = await response
            .json()
            .then((code: CodeOutput) => code)
            .catch(() => undefined);
          if (resolvedCode) {
            const { code, lang } = resolvedCode;
            /**
             * Escape all Markdown code block notations (`::dl-code`) to prevent AST parsing issues.
             *
             * Parsers like Comark may misinterpret `::dl-code` as a component usage example,
             * which corrupts the output tree. Replacing this pattern enables `utilMDtoHAST`
             * to rehydrate the intended structure for the downstream processor.
             *
             * Special tags were used: `{dl-code-start}{props}\n...\n{dl-code-end}`
             *
             * @see {@link useMDtoHAST} utility from `@vuehouse/dl`
             */
            let escapedCodeBlocks = code.replace(
              /::dl-code(\{[^{}]*\})?\s*\n*([\s\S]*?)\n*::/g,
              (_, props: string | undefined, codeBlock: string) =>
                `{dl-code-start}${props ?? ''}\n${codeBlock.trim()}{dl-code-end}`,
            );
            escapedCodeBlocks = escapedCodeBlocks.replace(/```/g, '');
            data.answer = data.answer.replace(
              new RegExp(`[ \\t]*(?:<|&lt;)[ \\t]*cref:?[ \\t]*${cref}[ \\t]*(?:,)?[ \\t]*(?:>|&gt;)[ \\t]*`, 'gi'),
              // Lazy loading applied to properly calculate/resolve component internals while rendering.
              `\n::dl-code{lazy=true render-timeout="100"}\n\`\`\`${lang || 'text'}\n${escapedCodeBlocks}\n\`\`\`\n::\n`,
            );
            /**
             * Removes rref: prefix from the code.
             *
             * The `rref` has been used to distinguish the sharable components to be indexed by the module.
             *
             * @see {@link ./utils/utilContentTransformer.ts} utility from `@vuehouse/dl`
             */
            // data.answer = data.answer.replace(/rref:/g, '');
            // Finalize metadata set
            metaCodeSet.add(JSON.stringify(resolvedCode));
          }
        }),
      );
      // Remove any leftovers of <cref:...> or &lt;cref:...&gt; inserts,
      // including possible trailing commas and whitespace.
      data.answer = data.answer.replace(
        /[ \t]*(?:<|&lt;)[ \t]*cref:?[ \t]*([^>\s,]+)[ \t]*(?:>|&gt;)[ \t]*[, \t]*/gi,
        '',
      );
    },
    /**
     * Resolves code references for local models by fetching the required code assets
     * and storing them in the context metadata.
     */
    async fromLocalModel() {
      const codeRefs = contextMeta.cref;
      if (metaCodeSet.size === 0) {
        await Promise.allSettled(
          codeRefs.map(async (cref) => await resolveFetch(`${paths.cref}/${cref}.json`, undefined)),
        ).then(async (results) => {
          for (const result of results) {
            if (result.status === 'fulfilled' && result.value && result.value.status !== 500) {
              const data = (await result.value.json()) as CodeOutput;
              metaCodeSet.add(JSON.stringify(data));
            }
          }
        });
      }
      if (metaCodeSet.size !== 0) contextMeta.code = Array.from(metaCodeSet).map((code) => JSON.parse(code));
    },
  };
}
/**
 * Extracts unique code references (`<cref:...>`) tags from the text.
 *
 * @param text - Text to extract code references from.
 * @returns An array of unique code reference strings.
 */
export function extractCrefs(text: string): (string | undefined)[] {
  return Array.from(
    new Set(
      text
        .matchAll(/(?:<|&lt;)\s*cref:?\s*([^>\s]+)\s*(?:>|&gt;)/gi)
        .map((match) => match.at(1))
        .filter(Boolean),
    ),
  );
}
