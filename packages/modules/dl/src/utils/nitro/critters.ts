import { utilAsyncMap } from '#exports';
import { readFile, writeFile } from 'node:fs/promises';
import { collectFiles } from '../fs';

/**
 * Beasties `preload: 'js'` keeps Nuxt's `crossorigin` on the style preload, then inserts the real stylesheet
 * without it. Chrome drops that preload because the credentials mode does not match.
 *
 * @see https://github.com/danielroe/beasties/blob/main/src/index.ts
 */
const BEASTIES_STYLESHEET_LOADER = "(l=document.createElement('link')).rel='stylesheet';l.href=u;";
const BEASTIES_STYLESHEET_LOADER_CORS =
  "(l=document.createElement('link')).rel='stylesheet';l.crossOrigin='';l.href=u;";
/**
 * Inline event-handler attributes (`onload`, `onerror`, `onclick`, ...).
 * `on` plus at least three letters skips the `once` attribute.
 */
const INLINE_EVENT_HANDLER = /\son[a-z]{3,}=(?:"[^"]*"|'[^']*')/gi;

/**
 * Rewrites prerendered HTML after Beasties runs on `nitro:build:public-assets`.
 *
 * @param publicDir - Nitro public output directory.
 */
export async function alignStylesheetCredentials(publicDir: string): Promise<void> {
  await utilAsyncMap(
    (await collectFiles(publicDir)).filter((file) => file.endsWith('.html')),
    async (appendStyleSources) => {
      const html = await readFile(appendStyleSources, 'utf8');
      const alignedHTML = stripInlineHandlers(injectAnonymousCORS(html));
      if (alignedHTML !== html) await writeFile(appendStyleSources, alignedHTML);
    },
  );
}
/**
 * Sets anonymous CORS on Beasties' runtime stylesheet loader so it matches
 * `<link rel="preload" as="style" crossorigin>`.
 *
 * @param html - Rendered document, before or after Beasties.
 */
function injectAnonymousCORS(html: string): string {
  if (!html.includes(BEASTIES_STYLESHEET_LOADER)) return html;
  return html.replaceAll(BEASTIES_STYLESHEET_LOADER, BEASTIES_STYLESHEET_LOADER_CORS);
}
/**
 * Removes inline event-handler attributes that `script-src-attr 'none'` blocks.
 *
 * A nonce or hash does not allow these. Beasties' print/`onload` swap runs on every stylesheet load, and dropping
 * only `onload` would leave `media="print"`, so that sheet would never apply. Nuxt Image's SSR `onerror` is the same
 * class of attribute.
 *
 * @param html - Rendered document, after Beasties.
 */
export function stripInlineHandlers(html: string): string {
  const inlineHandlerPattern = /\son[a-z]{3,}=/i;
  if (!inlineHandlerPattern.test(html)) return html;

  return html.replace(/<[a-z][^>]*>/gi, (tag) => {
    if (!inlineHandlerPattern.test(tag)) return tag;
    INLINE_EVENT_HANDLER.lastIndex = 0;
    const strippedTag = tag.replace(INLINE_EVENT_HANDLER, '');
    return /^<link\b/i.test(tag) && /\sonload=/i.test(tag) ? strippedTag.replace(/\smedia="print"/i, '') : strippedTag;
  });
}
/**
 * Strips inline handlers from every string chunk of a Nitro `render:html` context.
 *
 * @param html - Chunks Nuxt is about to serialize (`head`, `body`, and the rest).

function stripRenderedHTML(html: object): void {
  for (const parts of Object.values(html)) {
    if (!Array.isArray(parts)) continue;
    parts.forEach((part, index) => typeof part === 'string' && (parts[index] = stripInlineHandlers(part)));
  }
}
*/
