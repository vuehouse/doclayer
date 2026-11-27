/**
 * CAUTION: CLIENT SIDE ONLY
 * This file resolves client-side logic, it's not a part of the backend module generation.
 * It will be injected into the final statically generated app.
 * @preserve
 */
import { resolveError } from '.';
import { fileNames, loggerTag, paths, type CacheName } from '../static';

/**
 * Measures download speed by timing how long it takes to download a small file.
 *
 * Local first-load TTFB (time to first byte) (dev middleware, TLS, DNS) will skew the result if included.
 * Transfer is timed from the first body byte. Use Network Throttling to simulate slow links.
 *
 * @see {@link https://web.dev/web-vitals/#ttfb}
 * @param fileUrl - URL of a small file to download for speed testing.
 * @returns Download speed in Mbps.
 */
export async function resolveNetworkSpeed(fileUrl: string = `${paths.data}/${fileNames.test}`): Promise<number> {
  // Check if the Performance API is available
  if (!globalThis.performance) {
    console.warn(`${loggerTag}Performance API is not available`);
    return 0;
  }

  try {
    // Fetch the tester (.txt) file. Bust the cache so the probe always hits the network.
    const response = await fetch(`${fileUrl}?t=${Date.now()}`, { cache: 'reload' });
    if (!response.ok) {
      if (response.status === 404) {
        console.warn(`${loggerTag}Can not fetch model assets, looks like Search Assistant is disabled from the module`);
      }
      return 0;
    }
    const testerDataReader = response.body?.getReader();
    if (!testerDataReader) {
      console.warn(`${loggerTag}Failed to get response reader, can not initialize the speed test`);
      return 0;
    }
    let testerSize = 0;
    let transferStartTime: number | undefined;
    // Count only the bytes actually received (not Content-Length on top).
    while (true) {
      const { done, value } = await testerDataReader.read();
      if (done) break;
      if (transferStartTime === undefined) transferStartTime = globalThis.performance.now();
      testerSize += value.byteLength;
    }
    if (!testerSize || transferStartTime === undefined) return 0;
    const fetchEndTime = globalThis.performance.now();
    // Floor at 1ms so a single-chunk 50KB response cannot divide by ~0.
    const fetchDurationInSeconds = Math.max(fetchEndTime - transferStartTime, 1) / 1_000;
    const speedInMbps = (testerSize * 8) / fetchDurationInSeconds / 1_000_000;
    return Number(speedInMbps.toFixed(2));
  } catch (error) {
    console.warn(`${loggerTag}Error measuring download speed |`, resolveError(error));
    return 0;
  }
}
/**
 * Validates if a resource is complete by checking content-length header.
 *
 * @param response - Response object to validate.
 * @returns True if the resource is complete, false otherwise.
 */
async function resolveResourceSize(response: Response): Promise<boolean> {
  const resourceInitialSize = response.headers.get('Content-Length');
  if (!resourceInitialSize) return true;

  const resourceDataReader = response.body?.getReader();
  if (!resourceDataReader) {
    console.warn(`${loggerTag}Failed to get response reader, re-fetching resource`);
    return false;
  }

  let resourceFetchedSize = 0;
  while (true) {
    const { done, value } = await resourceDataReader.read();
    if (done) break;
    resourceFetchedSize += value.length;
  }
  // Return true if the received resource size is equal to its declared content length.
  return resourceFetchedSize === parseInt(resourceInitialSize);
}
/**
 * Fetches a file and stores it in cache with validation and progress tracking.
 *
 * @param url - URL to fetch to/not cache.
 * @param cacheName - Name of the cache to use (from `CACHE_STORE`). Use `undefined` to fetch the resource directly.
 * @param options - Options for the fetch request.
 * @returns Response object.
 */
export async function resolveFetch<T = Response>(
  url: string,
  cacheName: CacheName | undefined = undefined,
  options: RequestInit = { cache: 'no-cache' },
): Promise<T | Response | undefined> {
  try {
    // If caches are not available, fetch the resource directly
    if (!('caches' in globalThis) || !cacheName) {
      !('caches' in globalThis) && console.warn(`${loggerTag}Cache API is not available, fetching resource`);
      return resolveResponse(await fetch(url, options));
    }
    // Initialize browser Cache Storage
    const $cache = await caches.open(cacheName);
    // Get data from the cache if available
    const cachedResponse = await $cache.match(url);
    if (cachedResponse) {
      const isSizeValid = await resolveResourceSize(cachedResponse.clone());
      if (isSizeValid) return resolveResponse(cachedResponse);
      await $cache.delete(url);
    }
    // Since cache is not available or resource size is invalid, fetch data regularly.
    const response = await fetch(url, options);
    await $cache.put(url, response.clone());
    return resolveResponse(response);
  } catch (error) {
    console.warn(`${loggerTag}Error fetching resource |`, resolveError(error));
  }
}
/**
 * Decodes a gzip body when the server served raw `.gz` bytes (no `Content-Encoding`).
 *
 * @param response - Fetch response, possibly gzip-compressed.
 * @returns Response whose body is plain JSON when gzip was detected.
 */
async function resolveResponse(response: Response): Promise<Response> {
  const buffer = await response.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  // Detect if the response is gzip-compressed
  const isGzip = bytes.length >= 2 && bytes[0] === 0x1f && bytes[1] === 0x8b;
  if (!isGzip) return new Response(buffer, response);

  const stream = new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(stream, {
    ...response,
    headers: { 'Content-Type': 'application/json' },
  });
}
