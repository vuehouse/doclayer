import { readdir, stat } from 'node:fs/promises';
import { join } from 'node:path';

import type { Dirent } from 'node:fs';

/**
 * Walks through a directory and its subdirectories to find and collect all files.
 *
 * @param dirPath Path to the directory to walk through.
 * @param filter Optional RegExp to filter out files.
 * @returns Files found in the directory and its subdirectories.
 */
export async function collectFiles(dirPath: string, filter?: RegExp): Promise<string[]> {
  const results: string[] = [];
  const source: Dirent[] = await readdir(dirPath, { withFileTypes: true });
  // Iterate over each content directory
  await Promise.all(
    source.map(async (dir: Dirent) => {
      const fullPath: string = join(dirPath, dir.name);
      if (dir.isDirectory()) {
        // Recurse into subdirectory
        const nestedFiles: string[] = await collectFiles(fullPath);
        results.push(...nestedFiles);
      } else if (dir.isFile()) {
        results.push(fullPath);
      }
    }),
  );
  return results.filter((item) => (filter ? !filter.test(item) : true));
}

/**
 * Checks if a file or directory exists.
 *
 * @param path Path to the file to check.
 * @param directory Optional boolean to check if the path is a directory.
 * @returns True if the file or directory exists, false otherwise.
 * @knipignore
 */
export async function fileCheck(path: string, directory?: boolean): Promise<boolean> {
  return await stat(path)
    .then((stats) => (directory ? stats.isDirectory() : stats.isFile()))
    .catch(() => false);
}
