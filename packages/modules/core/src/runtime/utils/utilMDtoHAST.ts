import { utilAsyncMap, utilCastItem } from './';
import { parse as toComark } from 'comark';
import { fromMarkdown } from 'mdast-util-from-markdown';
import { toHast } from 'mdast-util-to-hast';
import { fromHast } from 'minimark/hast';

/** HAST (Hypertext Abstract Syntax Tree) nodes. */
export type HastNodes = ReturnType<typeof import('mdast-util-to-hast').toHast> & { children: any };
/** Minimark AST nodes. */
export type MinimarkNodes = ReturnType<typeof import('minimark/hast').fromHast>;
/** Minimark AST node, extracted from `value` object. */
export type MinimarkNode = MinimarkNodes['value'][number];
/** Minimark tree object shape, reads the argument type for the `fromHast`. */
export type MinimarkTree = Parameters<typeof import('minimark/hast').fromHast>[0];
/** Minimark tree node, extracted from `children` object. */
export type MinimarkTreeNode = MinimarkTree['children'][number];
/** Comark tree object shape, reads the argument type for the `parse` method. */
export type ComarkTree = Awaited<ReturnType<typeof import('comark').parse>>;
/** Comark tree nodes. */
export type ComarkNodes = ComarkTree['nodes'];
/** Comark tree `<pre>` node structure. */
export type ComarkPreNode = [
  Record<string, unknown>,
  [
    string,
    { language: string; className: string[]; code: string | undefined; meta: string | Record<string, string> },
    (string | undefined)[],
  ],
];

/**
 * `utilMDtoHast` utility function
 *
 * Converts a given Markdown string into a normalized HAST (Hypertext Abstract Syntax Tree),
 * and optionally further transforms it into a Minimark AST.
 *
 * @async
 * @param markdown - Markdown source to parse and convert.
 * @param config - Optional conversion configuration object.
 * @param config.toMinimark - If true, return in Minimark AST format, otherwise return normalized HAST.
 * @param config.withComponents - If true, return in Comark Tree format, otherwise return normalized HAST.
 * @returns Generated HAST, Minimark AST, or Comark Tree.
 */
export default async function utilMDtoHAST(
  markdown: string,
  config?: { toMinimark?: boolean; withComponents?: boolean },
): Promise<HastNodes | MinimarkNodes | ComarkNodes> {
  if (config?.withComponents) {
    // Comark auto-closes odd `$` counts as inline math; currency like `$199` must not participate.
    const comarkMarkdown = escapeDollars(markdown);
    if (config?.toMinimark) {
      return {
        type: 'minimark',
        value: await normalizeCodeBlocks((await toComark(comarkMarkdown)).nodes),
      } as MinimarkNodes;
    }
    return await normalizeCodeBlocks((await toComark(comarkMarkdown)).nodes);
  }
  const MDAST = fromMarkdown(markdown);
  const HAST = utilCastItem<HastNodes>(toHast(MDAST, { allowDangerousHtml: false }));
  const normalizedHAST = utilCastItem<MinimarkTree>({ ...HAST, children: await normalizeHast(HAST.children) });
  if (config?.toMinimark) return fromHast(normalizedHAST);

  return normalizedHAST;
}
/**
 * Escapes currency-style `$` amounts so Comark's math auto-close does not append a trailing `$`.
 *
 * Comark counts `$` delimiters and, when the count is odd, closes the span with `$` at the end of
 * the line (`$199 ... development.` → `...development.$`). Real math (`$x$`) stays untouched.
 *
 * @param markdown - Markdown that may contain currency amounts.
 * @returns Markdown with `$` before digits encoded as `&#36;`.
 *
 * @example
 * escapeCurrencyDollars('costs $199 annually.') → 'costs &#36;199 annually.'
 * escapeCurrencyDollars('use $x$ math') → 'use $x$ math'
 */
function escapeDollars(markdown: string): string {
  return markdown.replace(/\$(\d)/g, '&#36;$1');
}
/**
 * Normalizes HAST tree nodes for compatibility with Minimark.
 *
 * @async
 * @param HAST - Array of HAST nodes to normalize.
 * @returns Normalized array of nodes.
 */
async function normalizeHast(HAST: HastNodes[]): Promise<MinimarkTree['children']> {
  return await utilAsyncMap(HAST, async (node): Promise<MinimarkTreeNode> => {
    if (node?.type === 'element') {
      return {
        type: node.type,
        tag: node.tagName,
        props: node.properties ?? {},
        children: Array.isArray(node.children) ? await normalizeHast(node.children) : node.children,
      } satisfies MinimarkTreeNode;
    } else {
      return utilCastItem<MinimarkTreeNode>(node);
    }
  });
}
/**
 * Normalizes code blocks in the Comark tree.
 *
 * @async
 * @param nodes - Array of Comark (AST-like) nodes to normalize.
 * @returns Normalized array of nodes.
 */
async function normalizeCodeBlocks(nodes: ComarkNodes) {
  const normalizedNodes = nodes;
  if (!Array.isArray(normalizedNodes)) return normalizedNodes;

  await utilAsyncMap(normalizedNodes, async (node) => {
    if (!Array.isArray(node)) return node;

    normalizeHTMLProps(node);
    // Identify node by its tag
    const [tag, ...rest] = node;
    // Modify `dl-code` AST node
    if (tag === 'dl-code') {
      // Trust the structure
      const [_, preNode] = utilCastItem<ComarkPreNode>(rest);
      const [__, codeBucket, code] = preNode;
      if (code.length <= 2) return node;
      // Get the code block, as the AST node content, after the tag and id.
      const codeBlock = code.at(2);
      preNode[1] = {
        ...codeBucket,
        className: [`language-${codeBucket.language || 'text'}`],
        /**
         * To prevent incorrect AST parsing and misinterpretation of `dl-code` component examples,
         * the `dl-search` module (on the client, after cref resolution) transforms `::dl-code` blocks
         * into a special `{dl-code-start}{props}...{dl-code-end}` format. In this case,
         * we need to convert (rehydrate) those code blocks back into the canonical `::dl-code` notation.
         *
         * @see {@link utilMDtoHAST}
         * @private
         */
        code: codeBlock && rehydrateCodeBlock(codeBlock),
        meta: '',
      };
    }
    // Remove `::` leftovers from the AST
    if (tag === 'pre') {
      const codeNode = rest.at(1) as any[];
      if (codeNode.some((element) => typeof element === 'string' && /^(::|::\n.|.|\n.)$/.test(element))) {
        const index = nodes.indexOf(node);
        if (index > -1) nodes.splice(index, 1);
      }
    }
    // Look for nested code blocks; run the same normalization if found any.
    rest.forEach(async (node: ComarkNodes | unknown) => {
      if (Array.isArray(node)) {
        normalizeHTMLProps(node);
        return await normalizeCodeBlocks(node);
      }
      return node;
    });
    return node;
  });
  return normalizedNodes.filter((node) => Object.keys(node).length > 0);
}
/**
 * Normalizes HTML marker (`$: { html, block }`) from node props.
 *
 * Inline HTML such as `<code>` from assistant `postProcessor` is parsed with this metadata;
 * if left in place, `ContentRenderer` emits a literal `$="[object Object]"` on `<code>`.
 *
 * @param node - Comark AST tuple `[tag, props, ...children]`.
 */
function normalizeHTMLProps(node: unknown[]): void {
  const props = node.at(1);
  if (!props || typeof props !== 'object' || Array.isArray(props) || !('$' in props)) return;
  // Extract everything except the HTML marker
  const { $: _, ...restProps } = props as Record<string, unknown>;
  node[1] = restProps;
}
/**
 * Rehydrates escaped `dl-code` blocks into the canonical `DlCode` component notation.
 *
 * @param codeBlock - Raw code block string from the Comark AST.
 * @returns Rehydrated markdown string.
 *
 * @example
 * // Input (escaped for AST parsing)
 * `{dl-code-start}\nts\nconst text = 'text';\n{dl-code-end}`
 * // Output
 * `::dl-code\n\n\`\`\`ts\nconst text = 'text';\n\`\`\`\n\n::`
 *
 * @example
 * // Input with props on the start tag
 * `{dl-code-start}{tabs="index.ts"}\nts\nconst text = 'text';\n{dl-code-end}`
 * // Output
 * `::dl-code{tabs="index.ts"}\n\n\`\`\`ts\nconst text = 'text';\n\`\`\`\n\n::`
 */
function rehydrateCodeBlock(codeBlock: string): string {
  const rehydratedCodeBlock = codeBlock.replace(
    /\{dl-code-start\}(\{[^{}]*\})?\s*\n([\s\S]*?)\s*\{dl-code-end\}/g,
    (_, inlineProps: string | undefined, inner: string) => {
      const body = inner.trim();
      const newLineIndex = body.indexOf('\n');
      const language = newLineIndex === -1 ? 'text' : body.slice(0, newLineIndex).trim();
      const code = newLineIndex === -1 ? body : body.slice(newLineIndex + 1);
      const componentPrefix = inlineProps
        ? // Set timeout to properly render the code when used programmatically
          `::dl-code{${inlineProps.slice(1, -1)}}`
        : '::dl-code';
      return `${componentPrefix}\n\n\`\`\`${language}\n${code}\n\`\`\`\n\n::`;
    },
  );
  if (rehydratedCodeBlock !== codeBlock) return rehydratedCodeBlock;
  // Resolve partial failed notations (legacy `::dl-code` prefix without proper fences)
  if (/^::dl-code|^code/.test(codeBlock) && !/^(```|::)[ \t]*\n?$/.test(codeBlock.trim())) {
    return `${codeBlock}\n\`\`\`\n\n::`;
  }

  return codeBlock;
}
