import { createInterface } from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import { formatLogLine } from './logger';

/** Options for a yes/no confirmation prompt. */
export type PromptConfirmOptions = {
  /** Question text shown before `[Y/n]`. */
  message: string;
  /** Default answer when the user presses Enter. */
  defaultYes?: boolean;
};
/** Options for a confirm-then-run prompt. */
export type PromptActionOptions = {
  /** Question text shown before `[Y/n]`. */
  message: string;
  /** Default answer when the user presses Enter. */
  defaultYes?: boolean;
  /** Runs when the user confirms. */
  action: () => void | Promise<void>;
  /** Runs when the user declines; omit to resolve without running `action`. */
  onDecline?: () => void | Promise<void>;
};

/**
 * Asks a `[Y/n]` question on a TTY.
 *
 * @param options - Prompt options.
 * @example
 * if (await promptConfirm({ message: 'Continue?' })) await doWork();
 */
async function promptConfirm(options: PromptConfirmOptions): Promise<boolean> {
  const { message, defaultYes = true } = options;
  if (!input.isTTY) return defaultYes;
  const promptHint = defaultYes ? 'Y/n' : 'y/N';
  const promptReadline = createInterface({ input, output });
  try {
    const answer = (await promptReadline.question(`${formatLogLine('action', `${message} [${promptHint}]`)}`))
      .replace(/\n/g, '')
      .toLowerCase()
      .trim();
    if (!answer) return defaultYes;
    return answer === 'y' || answer === 'yes';
  } finally {
    promptReadline.close();
  }
}
/**
 * Asks for confirmation, then runs `action` or `onDecline`.
 *
 * @param options - Question and handlers.
 * @returns Whether `action` ran.
 * @example
 * await promptAction({
 *   message: 'Remove files and continue?',
 *   action: () => rm(dir, { recursive: true }),
 *   onDecline: () => process.exit(0),
 * });
 */
export async function promptAction(options: PromptActionOptions): Promise<boolean> {
  const confirmed = await promptConfirm(options);
  if (confirmed) {
    await options.action();
    return true;
  }
  if (options.onDecline) await options.onDecline();
  return false;
}
