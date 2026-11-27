import { utilCastItem, useModuleOptions } from '#imports';

import { toValue, type Ref } from 'vue';

/**
 * `utilSafeHTML` utility function
 *
 * Sanitizes potentially vulnerable HTML.
 *
 * @param uglyHTML - HTML to sanitize, can be reactive as (Ref).
 * @param localDisable - Disables local (per-usage) sanitization.
 * @returns Sanitized (safe) HTML.
 * @example
 * ```ts
 * const html = utilSafeHTML('<script>alert("Hello, world!")</script>');
 * console.log(html); // <html>Hello, world!</html>
 * ```
 */
export default function utilSafeHTML(uglyHTML: string | Ref<string>, localDisable: boolean = false): string {
  // Resolve initial HTML markup, either it's reactive or not.
  const $uglyHTML = utilCastItem<string>(toValue(uglyHTML) || uglyHTML);
  // Exit igf empty
  if (!$uglyHTML) return '';
  // Exit on server, assume safe HTML
  if (typeof window === 'undefined' || typeof DOMParser === 'undefined') return $uglyHTML;
  // Exit if disabled from config
  if (!useModuleOptions().value!.sanitizeHTML || localDisable) return $uglyHTML;

  const parser = new DOMParser();
  const doc = parser.parseFromString($uglyHTML, 'text/html');
  const temp = document.createElement('template');
  temp.appendChild(doc.body);
  sanitizeNode(temp);
  return (temp.childNodes[0] as HTMLElement)?.innerHTML || $uglyHTML;
}
/**
 * Recursively sanitizes a DOM node and its children.
 * Removes not allowed tags, attributes, protocols, etc.
 *
 * @param node - The DOM Node to sanitize.
 */
function sanitizeNode(node: Node) {
  if (node.nodeType === Node.ELEMENT_NODE) {
    const element = node as HTMLElement;
    // Remove disallowed tags
    if (!element.tagName || !allowedInsert['TAGS'].has(element.tagName.toLowerCase())) {
      element.remove();
      return;
    }
    // Strip dangerous attributes, iterating in reverse to avoid issues when attributes are removed.
    for (let iterator = element.attributes.length - 1; iterator >= 0; iterator--) {
      const attr = element.attributes[iterator];
      if (!attr) continue;
      const name = attr.name.toLowerCase();
      // Remove inline event handlers: on*, @*, v-on:*, etc.
      if (name.startsWith('on') || name.startsWith('@') || name.startsWith('v-on:')) {
        element.removeAttribute(attr.name);
        continue;
      }
      // Remove everything that's not whitelisted as an attribute
      if (!allowedInsert['ATTRS'].has(name)) {
        element.removeAttribute(attr.name);
        continue;
      }
      // Test attributes
      if (allowedInsert['URL_ATTRS'].has(name)) {
        try {
          const url = new URL(attr.value, window.location.origin);
          if (!allowedInsert['PROTOCOLS'].has(url.protocol)) {
            element.removeAttribute(attr.name);
          }
        } catch {
          // Remove invalid URLs
          element.removeAttribute(attr.name);
        }
      }
    }
  }
  // Walk children (use a static copy because we may remove nodes)
  const children = Array.from(node.childNodes) || [];
  for (const child of children) {
    sanitizeNode(child);
  }
}
// Define allowed HTML inserts dictionary
const allowedInsert = {
  TAGS: new Set([
    'b',
    'i',
    'em',
    'u',
    'p',
    'br',
    'strong',
    'span',
    'a',
    'ul',
    'ol',
    'li',
    'h1',
    'h2',
    'h3',
    'h4',
    'h5',
    'h6',
    'code',
    'pre',
    'body',
    'template',
    'blockquote',
  ]),
  ATTRS: new Set(['href', 'title', 'alt', 'target', 'rel', 'class']),
  URL_ATTRS: new Set(['href', 'src']),
  PROTOCOLS: new Set(['http:', 'https:', 'mailto:']),
};
