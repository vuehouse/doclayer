/**
 * `utilCodeToHTML` utility function
 *
 * Converts a Markdown string with inline code formatting (backticks) to HTML code tags.
 *
 * @param markdown - Markdown string to convert, which may contain inline code wrapped in backticks (e.g., `code`).
 * @returns HTML string with `<html>` tags.
 * @example
 * ```ts
 * const html = utilMDtoHTML('Hello **world**');
 * console.log(html); // <html>Hello <strong>world</strong></html>
 * ```
 */
export default function utilMDtoHTML(markdown: string): string {
  if (!markdown) return '';
  // If code already contains <code>, <strong>, <i>, or <em> tags, return as is.
  if (/(<code>.*?<\/code>|<strong>.*?<\/strong>|<i>.*?<\/i>|<em>.*?<\/em>)/i.test(markdown)) return markdown;
  // replace inline code: `code` -> <code>code</code>
  let html = markdown.replace(/`([^`]+)`/g, '<code>$1</code>');
  // replace bold: **text** or __text__ -> <strong>text</strong>
  html = html.replace(/(\*\*|__)(.*?)\1/g, '<strong>$2</strong>');
  // replace italic: *text* or _text_ -> <em>text</em>, avoid matching bold (** or __)
  // also allow _text_ and avoid matching when inside ** or __, or inside <strong>...<em> etc.
  html = html.replace(/(\*|_)([^*_]+?)\1/g, '<em>$2</em>');
  // replace strikethrough: ~~text~~ -> <s>text</s>
  html = html.replace(/~~(.*?)~~/g, '<s>$1</s>');

  return html;
}
