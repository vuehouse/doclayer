import { fileNames, loggerTag, paths } from '../static';
import { asyncGZIP, resolveError } from '../utils';
import { initializePipeline } from './pipeline';

import type { FeatureExtractionPipelineOptions } from '@huggingface/transformers';
import type { ContentBlock, ModuleDependencyGraph, ModuleOptions } from '@vuehouse/dl-search/types';
import type { StoredContentEmbeddings } from './prompt';

/** Content Embeddings Data. */
export type ContentEmbeddingsData = {
  /** Prepared (parsed) content to generate embeddings for. */
  content: ContentBlock[];
  /**
   * Collection name to generate embeddings from.
   *
   * @default 'docs'
   */
  collection: string;
};

/**  Extraction options for the feature extraction pipeline. */
export const extractorConfig = {
  /** Pooling method to use for the feature extraction. */
  pooling: 'mean',
  /**
   * Whether to normalize the embeddings.
   * Normalization is required for the cosine similarity calculation.
   */
  normalize: true,
} satisfies FeatureExtractionPipelineOptions;
/**
 * Generates embeddings for the content (saving data to the Nuxt app public destination).
 *
 * Index markers (`[meta:title]` / `[meta:prompt]`) stay in the embedded text so authored
 * prompts and headings participate in cosine retrieval. They are stripped later, after
 * ranking, when the context dump is built for the model.
 *
 * @async
 * @param data - Data to generate embeddings for.
 * @param rest [deps] - Module dependencies.
 */
export async function generateContentEmbeddings(
  data: ContentEmbeddingsData,
  ...rest: [
    Pick<
      ModuleDependencyGraph,
      'nuxt' | 'logger' | 'parse' | 'stringify' | 'resolvePath' | 'stat' | 'mkdir' | 'writeFile' | 'readFile' | 'gzip'
    >,
  ]
) {
  // Get deps and data
  const [deps] = rest;
  const { nuxt, logger, resolvePath, stringify, mkdir, stat, writeFile, gzip } = deps;
  const { content, collection } = data;
  // Try to generate content embeddings
  try {
    const { assistant, debug } = nuxt.options.runtimeConfig.dlSearch as Pick<ModuleOptions, 'debug' | 'assistant'>;
    // Initialize content embeddings storage
    const contentEmbeddings: StoredContentEmbeddings = {};
    const embeddingTasks = content.flatMap((block) => {
      const pageURL = block.meta?.url;
      if (!pageURL) return [];
      return Object.entries(block.content).map(([key, text]) => ({ pageURL, key, text }));
    });
    // Initialize extraction (text) model
    const { extractor: extractorInit } = initializePipeline(assistant, {
      localModelPath: resolvePath(`${paths._models}`),
    });
    const extractor = await extractorInit();
    await Promise.all(
      embeddingTasks.map(async ({ pageURL, key, text }) => {
        // Keep [meta:...] in the vector; strip only after retrieval (see extractContext).
        const output = await extractor(text as string, extractorConfig);
        contentEmbeddings[`${pageURL}/${key}`] = Array.from(output.data);
      }),
    );
    const publicDataDir = resolvePath(process.cwd(), paths.publicData);
    const publicDataDirStats = await stat(publicDataDir).catch((): null => null);
    if (!publicDataDirStats || !publicDataDirStats.isDirectory()) {
      // Since the Public Data directory does not exist, create it
      await mkdir(publicDataDir, { recursive: true });
    }
    // Initialize existing embeddings storage
    const embeddingsFilePath = resolvePath(
      publicDataDir,
      fileNames[debug?.compression ? 'vectors' : 'vectorsCompressed'],
    );
    // let existingEmbeddings: StoredContentEmbeddings = {};
    // const embeddingsFileStats = await stat(embeddingsFilePath).catch((): null => null);
    // if (embeddingsFileStats && embeddingsFileStats.isFile()) {
    //   // (?) Add existing embeddings to the storage
    //   existingEmbeddings = parse(await readFile(embeddingsFilePath, 'utf8'));
    // }
    // Write final content embeddings to the file
    const contentString = stringify(contentEmbeddings, { space: 0, quote: '"' })
      // remove trailing comma(s)
      .replace(/\s*},$/, '}');
    // Compress assents if compression debug is disabled
    await writeFile(embeddingsFilePath, debug?.compression ? contentString : await asyncGZIP(contentString, gzip));
    return logger.success(`${loggerTag}Embeddings saved for Collection: "${collection}"`);
  } catch (error) {
    return logger.warn(
      `${loggerTag}Error generating embeddings for Collection: "${collection}" | `,
      resolveError(error),
    );
  }
}
