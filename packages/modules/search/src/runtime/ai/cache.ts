import { loggerTag, paths } from '../static';

import type { ProgressInfo } from '@huggingface/transformers';
import type { ConsolaInstance } from 'consola';

/**
 * Node.js cache instance.
 *
 * @knipignore
 */
export type NodeCache = Awaited<ReturnType<typeof import('./cache.node').createNodeCache>>;

// Set a warning for the transformers.js Content-Length warning
const TRANSFORMERS_CONTENT_LENGTH_WARNING =
  'Unable to determine content-length from response headers. Will expand buffer when needed.';

/**
 * Creates a Hugging Face model cache rooted in the module `.nuxt` directory.
 * It dynamically imports the File System promises module to avoid accidental client injection.
 *
 * @returns Cache API for path resolution, validation, and transformers.js env setup.
 */
export async function createCache() {
  if (typeof globalThis.window !== 'undefined') return { cacheDir: paths._cache };
  return (await import('./cache.node')).createNodeCache();
}
/**
 * Detects ONNX/protobuf load failures caused by truncated or corrupted cache files.
 *
 * @param error - Caught pipeline or model load error.
 * @knipignore
 */
export function isCorruptedModelError(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  // Detects the default ONNX/protobuf load failure messages
  return /protobuf parsing failed|load model from/i.test(message);
}
/**
 * Builds a transformers.js `progress_callback` that logs aggregate part-based download status.
 *
 * @param logger - Module logger instance.
 * @knipignore
 */
export function createModelProgressLogger(logger: ConsolaInstance): (progressInfo: ProgressInfo) => void {
  const parts = new Set<string>();
  const partsLogged = new Set<string>();
  const partsCompleted = new Set<string>();
  let fetchingStatus = '';
  // Initialize closure for logging the status of the model download
  return (progressInfo: ProgressInfo) => {
    if (progressInfo.status === 'ready') return;
    parts.add(progressInfo.file);
    if (progressInfo.status === 'initiate' || progressInfo.status === 'download') {
      // Exit if the part has already been logged
      if (partsLogged.has(progressInfo.file)) return;
      partsLogged.add(progressInfo.file);
      logger.info(`${loggerTag}Loading summarization model: fetching ${progressInfo.file}`);
      // Exit after logging the initialized part
      return;
    }
    if (progressInfo.status === 'done') {
      partsCompleted.add(progressInfo.file);
      const partsSize = parts.size;
      // Exit if there are no parts to log
      if (!partsSize) return;
      const partsDoneSize = partsCompleted.size;
      const fetchingProgress = Math.floor((partsDoneSize / partsSize) * 100);
      const fetchingCurrentStatus = `${fetchingProgress}% (${partsDoneSize}/${partsSize} parts)`;
      // Exit if the progress has already been logged
      if (fetchingCurrentStatus === fetchingStatus) return;
      fetchingStatus = fetchingCurrentStatus;
      logger.info(`${loggerTag}Loading summarization model: ${fetchingCurrentStatus}`);
    }
  };
}
/**
 * Runs a pipeline loader while muting the benign transformers.js Content-Length warning.
 *
 * @param load - Async factory that creates the pipeline instance.
 * @knipignore
 */
export async function loadPipeline<T>(load: () => Promise<T>) {
  const warn = console.warn;
  console.warn = (...args: unknown[]) => {
    const firstArg = args.at(0);
    if (firstArg && typeof firstArg === 'string' && firstArg.includes(TRANSFORMERS_CONTENT_LENGTH_WARNING)) return;
    warn(...args);
  };
  try {
    return await load();
  } finally {
    console.warn = warn;
  }
}
