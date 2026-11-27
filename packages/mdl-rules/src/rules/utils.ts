import { existsSync } from 'node:fs'; // TODO: replace with fs/promises and stat
import { dirname, join } from 'node:path';

/**
 * Parses a TypeScript array literal string into a JavaScript array/object.
 *
 * @param input - The TypeScript array literal as a string. Should be valid JavaScript/JSON array/object format.
 * @returns The resulting JavaScript value (usually an array or object).
 */
export function parseTSLiteral(input: string): any[] {
  // Fix the input (Array literal)
  const code = input.trim();
  // ⚠️ This is effectively eval. Don't use it on/with user input, network input, or anything remotely hostile.
  return new Function(`"use strict"; return (${code});`)();
}

/**
 * Finds the nearest app root by walking up from `filePath` until a package.json is found.
 *
 * Sync so custom rules work with markdownlint-cli (which uses markdownlint/sync).
 *
 * @param filePath - Absolute path of the file to start searching from.
 * @returns Absolute path to the directory containing package.json, or null if not found.
 */
export function findAppRootPath(filePath: string): string | null {
  let dir = dirname(filePath);
  while (true) {
    if (existsSync(join(dir, 'package.json'))) {
      return dir;
    }
    const parent = dirname(dir);
    if (parent === dir) {
      return null;
    }
    dir = parent;
  }
}
