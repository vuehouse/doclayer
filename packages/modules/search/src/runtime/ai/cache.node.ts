import { join } from 'node:path';
import { mkdir, rm, stat } from 'node:fs/promises';
import { paths } from '../static';

/** Server-only Hugging Face cache helper. */
export async function createNodeCache() {
  const cacheDir = join(process.cwd(), paths._cache);
  return {
    cacheDir,
    async ensureDir() {
      await mkdir(cacheDir, { recursive: true });
    },
    async isValid(modelId: string, requiredFiles: Record<string, number>) {
      let isCacheValid = true;
      const baseCachePath = join(cacheDir, modelId);
      await Promise.all(
        Object.entries(requiredFiles).map(async ([file, minSize]) => {
          try {
            const { size } = await stat(join(baseCachePath, file));
            if (size < minSize) isCacheValid = false;
          } catch {
            isCacheValid = false;
          }
        }),
      );
      return isCacheValid;
    },
    async clear(modelId: string) {
      await rm(join(cacheDir, modelId), { recursive: true, force: true });
    },
  };
}
