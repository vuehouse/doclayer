import { dlConfig } from '#exports/server';
import { utilLogger } from '#exports';
import { useRuntimeConfig } from '@nuxt/kit';
import { readFile, writeFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { gzip } from 'node:zlib';

import type { PrerenderRoute } from 'nitropack';

/**
 * prerender:route hook
 *
 * Generates compressed assets for the Nuxt statically generated Content.
 *
 * @param route - Route to compress.
 * @param outputDir - Nuxt static app output final directory.
 * @abstract `outputDir` stands as an additional/extending parameter to be used
 *            in case of defining custom output directory, e.g. by the module.
 *            Don't change arguments structure as it can be intercepted by the module.
 */
export async function prerenderRoute(route: PrerenderRoute, outputDir?: string): Promise<void> {
  const moduleOptions = useRuntimeConfig().dl;
  const fileName = route.fileName || '';
  // Get payload and final static HTML files
  const isPayloadFile = /(_payload|\.html)$/.test(fileName) && !fileName.includes('?');
  if (isPayloadFile) {
    // Get the output directory, defaulting to '.output/public' if not provided
    const _outputDir = join(dlConfig.dirs.working, '/', outputDir || '.output/public');
    const fileExtension = extname(route.fileName!);
    const gzipFileName = route.fileName!.replace(`${fileExtension}`, `${fileExtension}.gz`);
    // Write the compressed file to the output directory
    await writeFile(join(_outputDir, gzipFileName), await asyncGZIP(await readFile(join(_outputDir, route.fileName!))));
  }
  // Check if file is potentially cached
  if (fileName.includes('?') && moduleOptions.debug) {
    utilLogger.warn(`Route ${route.fileName} was not compressed, looks like it's cached resource.`);
  }
}
/**
 * Async GZIP function
 *
 * @param input - Input to compress.
 * @returns Compressed buffer.
 */
// TODO [next]: make it global and universal from one core package
async function asyncGZIP(input: Buffer | string) {
  return new Promise<Buffer>((resolve, reject) => {
    gzip(input, (err, result) => {
      if (err) return reject(err);
      resolve(result!);
    });
  });
}
