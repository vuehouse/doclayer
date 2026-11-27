/** Log levels supported by the CLI logger. */
type LogLevel = 'log' | 'info' | 'warn' | 'error' | 'success' | 'next' | 'action';

// Define default tag badge shown on the right of each line.
const $tag = 'doclayer';

/**
 * Returns the icon and output stream for a log level.
 *
 * @param level - Log level.
 */
const useLevel = (level: LogLevel): { icon: string; stream: NodeJS.WriteStream } => {
  const stream = process.stdout;
  const levelIcons = {
    log: '\u006C',
    info: '\u2139',
    warn: '\u26a0',
    error: '\u2716',
    success: '\u2714',
    next: '\u2192',
    action: '\u2192',
  };
  return { icon: levelIcons[level], stream };
};
/**
 * Whether ANSI styling is allowed for a stream.
 *
 * @param stream - Stream used for output.
 */
function isColorSupported(stream: NodeJS.WriteStream): boolean {
  return Boolean(stream.isTTY && !process.env.NO_COLOR);
}
/**
 * Sets the color for a tag.
 *
 * @param tag - Tag to color.
 * @param enabled - Whether color is enabled.
 * @returns Colored tag.
 */
function setTagColor(tag: string, enabled: boolean): string {
  return enabled ? `\u001b[90m${tag}\u001b[39m` : tag;
}
/**
 * Applies a level color to the log icon.
 *
 * @param level - Log level.
 * @param text - Icon character(s).
 * @param enabled - Whether color is enabled.
 */
function applyLogColor(level: LogLevel, text: string, enabled: boolean): string {
  if (!enabled) return text;
  const palette: Partial<Record<LogLevel, string>> = {
    info: '\u001b[36m',
    warn: '\u001b[33m',
    error: '\u001b[31m',
    success: '\u001b[32m',
    next: '\u001b[34m',
    action: '\u001b[35m',
  };
  const messageOpener = palette[level];
  return messageOpener ? `${messageOpener}${text}\u001b[39m` : text;
}
/**
 * Builds a consola-style line: level icon, message, tag aligned to the right.
 *
 * @param level - Log level.
 * @param message - Main log text.
 */
export function formatLogLine(level: LogLevel, message: string): string {
  const { icon, stream } = useLevel(level);
  const resolvedMessage = icon === ' ' ? '  ' : `${applyLogColor(level, icon, isColorSupported(stream))} `;
  const log = `${icon === ' ' ? '  ' : `${icon} `}${message}`;
  const tag = ` ${$tag}`;
  const logPad = Math.max(1, (stream.columns || 80) - log.length - tag.length);
  return `${resolvedMessage}${message}${' '.repeat(logPad)}${setTagColor(tag, isColorSupported(stream))}`;
}
/**
 * Prints a formatted log line.
 *
 * @param level - Log level.
 * @param message - Main log text.
 */
function printLogMessage(level: LogLevel, message: string) {
  const { stream } = useLevel(level);
  return stream.write(`${formatLogLine(level, message)}\n`);
}
// Set functions to print log messages with different levels
const useLogger = {
  log: (message: string) => printLogMessage('log', message),
  info: (message: string) => printLogMessage('info', message),
  warn: (message: string) => printLogMessage('warn', message),
  error: (message: string) => printLogMessage('error', message),
  success: (message: string) => printLogMessage('success', message),
  next: (message: string) => printLogMessage('next', message),
  action: (message: string) => printLogMessage('action', message),
};

export default useLogger;
