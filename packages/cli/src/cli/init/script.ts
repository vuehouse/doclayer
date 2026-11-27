import { spawn } from 'node:child_process';
import { access, mkdir, readdir, rm } from 'node:fs/promises';
import { join, relative, resolve, sep } from 'node:path';
import { STATIC } from '../../static';
import { promptAction, useLogger, withLoader } from '../../utils';

import type { CommandMeta } from 'citty';
import type { SpawnOptions } from 'node:child_process';
import type { InitArgs } from '../../types';

/** Result of preparing the project directory. */
type PrepareDirectoryResult = {
  /** The command created the directory. */
  created: boolean;
  /** The command emptied an existing directory after confirmation. */
  cleared: boolean;
};

/**
 * Creates a new project from the DocLayer Boilerplate template.
 *
 * Usage with global installation:
 *   - `doclayer init`
 *   - `doclayer init my-docs`
 *   - `doclayer init my-docs --https`
 *
 * Usage with pnpx:
 *   - `pnpx "@vuehouse/doclayer" init`
 *
 * @param args - Arguments for the command.
 * @param args.dir - Project directory.
 * @param args.https - Use HTTPS instead of SSH for the boilerplate repository.
 * @param meta [internal] - Meta data for the command.
 * @preserve
 */
export async function init(args: InitArgs, meta?: CommandMeta) {
  // const processID = `${STATIC.PACKAGE_NAME}:${meta.name}`;
  const projectPath = resolve(process.cwd(), args.dir?.trim() || STATIC.NEW_PROJECT_DIRECTORY);
  const bpRepository = args.https ? STATIC.BOILERPLATE_REPOSITORY_HTTPS : STATIC.BOILERPLATE_REPOSITORY;
  // Try to check if git is installed
  try {
    await runCommand('git', ['--version'], { stdio: 'ignore' });
  } catch {
    useLogger.error(`Git is required to clone the DocLayer boilerplate`);
    process.exit(1);
  }
  const directoryState = await prepareDirectory(projectPath);
  const cloneActionArgs = ['clone', '--quiet', '--depth', '1', bpRepository, projectPath];
  // Try to clone the repository
  try {
    await withLoader(
      `Cloning ${bpRepository}`,
      async () => await runCommand('git', cloneActionArgs, { stdio: 'ignore' }).then(() => undefined),
    );
  } catch (error: any) {
    await undoFailedClone(projectPath, directoryState);
    useLogger.error(`Failed to clone the DocLayer boilerplate`);
    if (!args.https) useLogger.error(`If SSH is unavailable, retry with --https`);
    useLogger.error(`  ${error?.message || error}`);
    process.exit(1);
  }
  // Verify the repository is not empty
  const projectFiles = (await readdir(projectPath)).filter((entry) => entry !== '.git');
  if (projectFiles.length === 0) {
    if (directoryState.created && !directoryState.cleared) {
      await rm(projectPath, { recursive: true, force: true });
    } else {
      await rm(join(projectPath, '.git'), { recursive: true, force: true });
    }
    useLogger.error(`The DocLayer boilerplate repository is empty`);
    process.exit(1);
  }
  await withLoader('Preparing repository', () => createFreshRepository(projectPath));
  // Display the path to the new project
  const newProjectPath = displayPath(projectPath);
  useLogger.success(`DocLayer Boilerplate is ready in folder: ${newProjectPath}`);
  useLogger.next(`Next: cd ${newProjectPath} && pnpm i`);
}
/**
 * Runs a command and resolves when it exits with code 0.
 *
 * @param command - Executable name.
 * @param args - Arguments passed without a shell.
 * @param options - Spawn options.
 */
function runCommand(command: string, args: string[], options: SpawnOptions & { capture?: boolean }) {
  const { capture, ...spawnOptions } = options;
  if (capture) spawnOptions.stdio = ['ignore', 'pipe', 'pipe'];
  return new Promise<string>((resolve, reject) => {
    const $command = spawn(command, args, spawnOptions);
    let stdout: string = '';
    if (capture) $command.stdout?.on('data', (chunk) => (stdout += String(chunk)));
    $command.on('error', reject);
    $command.on('close', (code) => {
      if (code === 0) return resolve(stdout);
      reject(new Error(`${command} ${args.join(' ')} exited with code ${code ?? 'unknown'}`));
    });
  });
}
/**
 * Replaces the cloned boilerplate repository with an empty Git repository.
 *
 * @param directory - Absolute project path.
 * @param name - Log prefix.
 */
async function createFreshRepository(directory: string) {
  const gitDir = join(directory, '.git');
  // Remove the .git directory
  await rm(gitDir, { recursive: true, force: true });
  // Try to check if the .git directory still exists
  try {
    await access(gitDir);
    useLogger.error(`Could not remove the boilerplate Git history`);
    process.exit(1);
  } catch {
    // The cloned .git directory is gone.
  }
  // Create a new Git repository
  await runCommand('git', ['init', '-b', 'main'], { cwd: directory, stdio: 'ignore' });
  // Remove the .git directory if it still exists
  const bpRemotes = (await runCommand('git', ['remote'], { cwd: directory, capture: true })).trim();
  const bpCommits = (
    await runCommand('git', ['rev-list', '--all', '--count'], { cwd: directory, capture: true })
  ).trim();
  if (bpRemotes || bpCommits !== '0') {
    await rm(gitDir, { recursive: true, force: true });
    useLogger.error(`The new project still contains boilerplate Git history`);
    return process.exit(1);
  }
}
/**
 * Ensures the target path can receive a clone.
 * Returns whether this command created the directory.
 *
 * @param directory - Absolute path to clone into.
 * @param name - Log prefix.
 */
async function prepareDirectory(directory: string): Promise<PrepareDirectoryResult> {
  try {
    await access(directory);
  } catch {
    await mkdir(directory, { recursive: true });
    return { created: true, cleared: false };
  }
  let entries: string[];
  try {
    entries = await readdir(directory);
  } catch {
    useLogger.error(`Target is not a directory: ${directory}`);
    process.exit(1);
  }
  if (entries.length === 0) return { created: false, cleared: false };
  // Handle the case where the directory is not empty, by the CLI.
  const path = displayPath(directory);
  if (!process.stdin.isTTY) {
    useLogger.error(`Directory "${path}" is not empty. Use an empty directory or run in a terminal.`);
    process.exit(1);
  }
  await promptAction({
    message: `Directory "${path}" is not empty. Remove its contents and continue?`,
    defaultYes: true,
    action: async () => {
      await rm(directory, { recursive: true, force: true });
      await mkdir(directory, { recursive: true });
    },
    onDecline: () => {
      useLogger.warn('Init cancelled');
      process.exit(0);
    },
  });
  return { created: false, cleared: true };
}
/**
 * Removes a failed clone without deleting a pre-existing parent directory.
 *
 * @param projectPath - Absolute project path.
 * @param state - How the directory was prepared.
 */
async function undoFailedClone(projectPath: string, state: PrepareDirectoryResult) {
  if (state.created && !state.cleared) await rm(projectPath, { recursive: true, force: true });
  else {
    for (const entry of await readdir(projectPath)) {
      await rm(join(projectPath, entry), { recursive: true, force: true });
    }
  }
}
/**
 * Returns a path relative to the current directory when it stays inside it.
 *
 * @param directory - Absolute target path.
 */
function displayPath(directory: string) {
  const path = relative(process.cwd(), directory);
  if (!path) return '.';
  if (path === '..' || path.startsWith(`..${sep}`)) return directory;
  return path;
}
