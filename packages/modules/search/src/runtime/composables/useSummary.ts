import { toValue } from 'vue';
import { createCache, createModelProgressLogger, isCorruptedModelError, loadPipeline } from '../ai/cache';
import { initializePipeline } from '../ai/pipeline';
import { loggerTag } from '../static';
import { resolveError } from '../utils';
import { useLogger } from '../utils/logger';
import { useOptions } from './useOptions';

import type { SummarizationOutput, pipeline } from '@huggingface/transformers';
import type { NodeCache } from '../ai/cache';

/** Type for the pipeline options. */
type PipelineOptions = Parameters<typeof pipeline>[2];

// Hugging Face model ID for the summarization pipeline
const SUMMARIZATION_MODEL_ID = 'Xenova/distilbart-cnn-6-6';
const SUMMARIZATION_MODEL = 'Distilbart (CNN-6.6)';
// Minimum ONNX sizes for q8 distilbart (complete downloads are ~129 MB / ~155 MB).
const REQUIRED_MODEL_FILES = {
  'onnx/encoder_model_quantized.onnx': 120_000_000,
  'onnx/decoder_model_merged_quantized.onnx': 150_000_000,
} as const;

/**
 * Initializes the AI-based summarizer.
 *
 * It uses the remote model to handle the summarization. Models are not added to the module.
 *
 * @async
 * @param moduleOptions - Module options (optional, if within the server runtime and context).
 * @returns Summarization HuggingFace pipeline.
 */
export async function useDlSearchSummary(): Promise<((text: string) => Promise<string | undefined>) | undefined> {
  const moduleOptions = toValue(useOptions().value) ?? {};
  const assistantConfig = moduleOptions.assistant;
  const logger = useLogger();
  // Try to summarize text
  try {
    // Initialize and validate cache
    const cache = (await createCache()) as NodeCache;
    await cache.ensureDir();
    const isCacheValid = await cache.isValid(SUMMARIZATION_MODEL_ID, REQUIRED_MODEL_FILES);
    if (isCacheValid) {
      logger.info(`${loggerTag}Using cached summarization model.`);
      logger.info(`${loggerTag}Summarization model cache directory: ${cache.cacheDir}.`);
    } else {
      logger.info(`${loggerTag}Fetching summarization model...`);
      await cache.clear(SUMMARIZATION_MODEL_ID);
    }
    // Initialize summarization pipeline
    const pipelineConfig = {
      dtype: 'q8' as const,
      cache_dir: cache.cacheDir,
      local_files_only: false,
      ...(isCacheValid ? {} : { progress_callback: createModelProgressLogger(logger) }),
    } satisfies PipelineOptions;
    const pipeline = initializePipeline(assistantConfig, { remoteModel: true });
    let generator;
    try {
      generator = await loadPipeline(() => pipeline.summarizer(pipelineConfig));
    } catch (error) {
      if (!isCorruptedModelError(error)) throw error;
      logger.warn(`${loggerTag}Cached summarization model appears corrupted, clearing cache and retrying...`);
      await cache.clear(SUMMARIZATION_MODEL_ID);
      generator = await loadPipeline(() =>
        pipeline.summarizer({
          ...pipelineConfig,
          progress_callback: createModelProgressLogger(logger),
        }),
      );
    }
    logger.success(`${loggerTag}Summarization model ${SUMMARIZATION_MODEL} loaded successfully.`);
    // Transformers.js queues session.run() in the browser only. In Node a shared DistilBAR session throws
    // "Session already started" when generations overlap, which takes down unrelated prerender routes
    // in the same process.
    const enqueue = createInferenceQueue();
    /**
     * Summarizes the given text using the AI-based summarizer.
     *
     * @param text - Content to summarize.
     * @returns Summarized content.
     */
    return (text: string) =>
      enqueue(async () => {
        // TODO [next]: fix types
        const output = await generator(text, {
          max_length: 30,
          min_length: 10,
          min_new_tokens: 10,
          repetition_penalty: 1.2,
          do_sample: false,
          temperature: 0.5,
        } as any);
        return output.length !== 0 ? (output as SummarizationOutput).at(0)?.summary_text : undefined;
      });
  } catch (error) {
    logger.error(`${loggerTag}Error summarizing text |`, resolveError(error));
    return undefined;
  }
}
/**
 * Runs tasks one at a time. A rejected task does not block the rest of the queue. Creates an closure
 * with an isolated Promise that is fulfilled sequentially and independently, not blocking each other.
 */
// TODO[next]: make it global
function createInferenceQueue() {
  let pending: Promise<unknown> = Promise.resolve();
  return function <T>(asyncTask: () => Promise<T>): Promise<T> {
    const result = pending.then(asyncTask, asyncTask);
    pending = result.then(
      () => undefined,
      () => undefined,
    );
    return result;
  };
}
