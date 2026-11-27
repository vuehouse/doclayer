import { models, paths } from '../static';
import { createCache } from './cache';

import type { HuggingFacePipelineOptions, ModuleOptions } from '@vuehouse/dl-search/types';

/** Pipeline environment configuration. */
type PipelineEnvironmentConfig = {
  /** Cache directory. */
  cacheDir: string;
  /** Whether to use the filesystem cache. */
  useFSCache: boolean;
  /** Path to the local models. */
  localModelPath: string;
  /** Whether to allow remote models. */
  allowRemoteModels: boolean;
  /** Whether to allow local models. */
  allowLocalModels: boolean;
  /** Whether to use the browser cache. */
  useBrowserCache: boolean;
};
/** Pipeline environment configuration for the Transformers.js. */
export type PipelineEnvConfig = Partial<{ remoteModel: boolean; localModelPath: string; cacheDir: string }> | undefined;

/**
 * Initializes the HuggingFace question-answering, feature-extraction and summarization pipelines
 * for local embedding generation and answer generation, according to the provided module options.
 *
 * - Configures the environment to use only local models (no remote model downloads).
 * - Enables browser cache if running in a browser context.
 * - Loads the question-answering, embedding and summarization models, using pipeline-specific options,
 *   with support for a custom model configuration.
 *
 * @param assistantConfig - Optional configuration for assistants, such as which model(s) to use for embeddings or Q&A.
 * @param config - Configuration for the pipeline.
 * @param config.remoteModel - Whether to use remote models.
 * @param config.localModelPath - Path to the local models.
 * @returns Object containing HuggingFace pipelines.
 */
export function initializePipeline(
  assistantConfig: ModuleOptions['assistant'],
  config: PipelineEnvConfig = { remoteModel: false, localModelPath: paths.models },
) {
  const initialConfig = {
    dtype: 'q8',
    local_files_only: true,
    // model_file_name: 'model',
  } satisfies HuggingFacePipelineOptions;
  return {
    generator: async ($config: HuggingFacePipelineOptions = initialConfig) => {
      const { pipeline } = await loadTransformers(config);
      return await pipeline('question-answering', models.search, {
        ...$config,
        ...(assistantConfig?.model?.type === 'custom' ? assistantConfig?.model?.config : {}),
      });
    },
    extractor: async ($config: HuggingFacePipelineOptions = initialConfig) => {
      const { pipeline } = await loadTransformers(config);
      return await pipeline(
        'feature-extraction',
        models[assistantConfig?.embedding?.model ?? 'e5'] || models['embed'],
        $config,
      );
    },
    summarizer: async ($config: HuggingFacePipelineOptions = initialConfig) => {
      const { pipeline } = await loadTransformers(config);
      return await pipeline('summarization', 'Xenova/distilbart-cnn-6-6', {
        ...$config,
      });
    },
  };
}
// Set Transformers.js environment lazily to avoid client overloading.
let transformersPromise: Promise<typeof import('@huggingface/transformers')> | undefined;
let envConfigured = false;
/**
 * Loads the Transformers.js environment and returns the Transformers.js module.
 *
 * @param config - Configuration object.
 * @param config.remoteModel - Whether to use remote models.
 * @param config.localModelPath - Path to the local models.
 * @param config.cacheDir - Path to the cache directory.
 * @returns Transformers.js module.
 */
async function loadTransformers(config: PipelineEnvConfig) {
  if (!transformersPromise) transformersPromise = import('@huggingface/transformers');
  const module = await transformersPromise;
  if (!envConfigured) {
    const cache = await createCache();
    configureEnv(module.env, { ...config, cacheDir: cache.cacheDir });
    envConfigured = true;
  }
  return module;
}
/**
 * Configures the Transformers.js environment for the pipeline.
 *
 * @param [env=PipelineEnvironmentConfig] - Transformers.js environment object.
 * @param config - Configuration object.
 * @param config.remoteModel - Whether to use remote models.
 * @param config.localModelPath - Path to the local models.
 * @param config.cacheDir - Path to the cache directory.
 */
export function configureEnv(
  env: PipelineEnvironmentConfig,
  config: PipelineEnvConfig = { remoteModel: false, localModelPath: paths.models, cacheDir: undefined },
): void {
  if (config.remoteModel ?? false) {
    env.useFSCache = true;
    if (config.cacheDir) env.cacheDir = config.cacheDir;
  }
  env.allowRemoteModels = config.remoteModel ?? false;
  env.allowLocalModels = !config.remoteModel;
  // Set local model path if provided, it can be not used as it uses remote model and cache is enabled.
  if (!config.remoteModel && config.localModelPath && config.localModelPath.length !== 0) {
    env.localModelPath = config.localModelPath.endsWith('/') ? config.localModelPath : `${config.localModelPath}/`;
  }
  // Use / allow browser cache if running in the browser.
  if (typeof globalThis.window !== 'undefined') env.useBrowserCache = true;
}
