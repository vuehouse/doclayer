/** Resolved message variants. */
type ResolvedMessage = `[${string}: ${string}] ${string}` | `[${string}${string}] ${string}`;
/** Tag type. */
type Tag = { tag: string };
/** App config type. */
type AppConfig = { dl: { _meta?: Tag; meta?: Tag } };
/**
 * `utilLogMessage` utility function
 *
 * Displays error messages with the application tag and source meta.
 *
 * Provide `undefined` for the `source` to omit it, provide `undefined` for the `tag` to omit it.
 *
 * @param params - An array: [message, source, tag?].
 *                `message` is the message to display.
 *                `source` is the optional source of the error.
 *                `tag` is an optional tag or false to omit.
 * @param appConfig - Optional App Config to use.
 * @returns Custom error message.
 * @example
 * ```ts
 * const message = utilLogMessage(['Hello, world!', 'test', 'test']);
 * console.log(message); // [test: test] Hello, world!
 * ```
 * @example
 * ```ts
 * const message = utilLogMessage(['Hello, world!', 'test']);
 * console.log(message); // [test] Hello, world!
 * ```
 * @example
 * ```ts
 * const message = utilLogMessage(['Hello, world!']);
 * console.log(message); // Hello, world!
 * ```
 */
// TODO [next]: check if there's an option to get source from the "instance" instead of passing it manually
// TODO [next]: use global types for AppConfig
export default function utilLogMessage(
  [message, source, tag]: [Message: string, Source?: string, Tag?: string],
  appConfig?: AppConfig,
): ResolvedMessage {
  const $tag =
    typeof tag === 'undefined' ? tag : tag || appConfig?.dl.meta?.tag || appConfig?.dl._meta?.tag || 'doclayer';
  return $tag || source
    ? `[${$tag ? `${$tag.toLowerCase()}` : ''}${source ? `${$tag ? ': ' : ''}${source}` : ''}] ${message}`
    : (message as ResolvedMessage);
}
