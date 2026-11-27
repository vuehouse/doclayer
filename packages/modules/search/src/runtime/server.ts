import { generateContentEmbeddings, type ContentEmbeddingsData } from './ai/embed';
import { fileNames, loggerTag, models, paths } from './static';
import { buildAST, generateContentFromParsedAST, resolveError } from './utils';

import type { ModuleDependencyGraph, ModuleOptions, ParserInput } from '@vuehouse/dl-search/types';

/**
 * Resolves server runtime/build logic.
 *
 * @param rest [deps] - Module dependencies.
 */
export default async function (...rest: [ModuleDependencyGraph]) {
  // Get dependencies and options
  const [deps] = rest;
  const { nuxt, logger, resolvePath, parse, stringify, copyFile, cp, rm, stat, mkdir } = deps;
  const { assistant, collections: defaultCollections } = nuxt.options.runtimeConfig.dlSearch as Pick<
    ModuleOptions,
    'assistant' | 'collections'
  >;
  // TODO: remove alias resolving, Nitro needs to know where the real file is.
  const [databasePath] = nuxt.options.alias['#content/manifest']?.split('/manifest.ts') || [];
  if (!databasePath) return logger.warn(`${loggerTag}No database path found, module will not run`);
  // Get compressed content database from Nuxt App (.nuxt/) directory
  const compressedDBPath = resolvePath(databasePath!, 'database.compressed.mjs');
  const compressedDB = await import(compressedDBPath);
  const collectionNames = defaultCollections || [];
  const collections: Record<string, string> = parse(stringify(compressedDB, { space: 0, quote: '"' }));
  if (!collections || Object.keys(collections).length === 0) {
    return logger.warn(`${loggerTag}No database to parse, module will not run`);
  }
  // Try to prepare app public data location
  try {
    const publicDataDir = resolvePath(process.cwd(), paths.publicData);
    const publicDataDirStats = await stat(publicDataDir).catch((): null => null);
    // If directory exists, clean it (remove) before creating a new one
    if (publicDataDirStats?.isDirectory()) await rm(publicDataDir, { recursive: true, force: true });
    await mkdir(publicDataDir, { recursive: true });
  } catch (error) {
    return logger.warn(`${loggerTag}Error clearing public data directory |`, resolveError(error));
  }
  // Try to build AST(s) for Collections
  try {
    const sharedContentMapPath = resolvePath(nuxt.options.alias['#build']!, 'doclayer', 'sc-map.json');
    const sharedContentMap = await import(sharedContentMapPath).then((module) => module.default).catch(() => undefined);
    // Pre-build the AST for the `shared` collection (the `_shared/*.md` files).
    // TODO: test if the shared folder not exists or it's empty
    let sharedContent: ParserInput['sharedContent'];
    const sharedContentAST =
      collections['shared']?.length !== 0 && Object.keys(sharedContentMap || {}).length !== 0
        ? await buildAST({ db: <string>collections['shared'], collection: 'shared' }, deps).catch(() => undefined)
        : undefined;
    if (sharedContentAST) {
      sharedContent = (await generateContentFromParsedAST(
        { ast: sharedContentAST, collection: 'shared', sharedContent: false },
        deps,
      ).catch(() => undefined)) as ParserInput['sharedContent'];
    }
    // Iterate over Collections, enclosed with sync operation to process the content data before saving to files.
    await Promise.allSettled(
      collectionNames!.map(async (collection) => {
        const ast = await buildAST(
          {
            db: <string>collections[collection],
            collection,
          },
          deps,
        );
        if (ast) {
          const content = await generateContentFromParsedAST(
            {
              ast,
              collection,
              sharedContent,
            } satisfies ParserInput,
            deps,
          );
          if (content && assistant?.enabled) {
            await generateContentEmbeddings({ content, collection } satisfies ContentEmbeddingsData, deps);
          }
        } else {
          logger.warn(`${loggerTag}Cannot parse content, no AST found for collection: "${collection}"`);
        }
      }),
    ).then((results) => {
      results.forEach((result) => {
        if (result.status === 'rejected') throw Error();
      });
    });
  } catch (error: any) {
    return logger.warn(`${loggerTag}Database parsing failed |`, resolveError(error));
  }
  // Try to finalize module - proceed with system files operations
  try {
    logger.info(`${loggerTag}Finalizing content, resolving module files...`);
    // Clean public models directory, before adding models to the app
    if (assistant?.model?.type !== 'custom') {
      await rm(resolvePath(process.cwd(), paths.publicModels), { recursive: true, force: true });
    }
    if (assistant?.enabled && assistant.model?.type !== 'custom') {
      // Copy network test speed file (needed to prepare the Assistant)
      await copyFile(
        resolvePath(paths._aiData, fileNames.test),
        resolvePath(process.cwd(), paths.publicData, fileNames.test),
      );
      // Recursively copy models folder
      const $models = [models.search, models[assistant.embedding!.model!]];
      await Promise.all(
        $models.map(async (model) => {
          // Copy model to public models directory
          await cp(resolvePath(paths._models, model), resolvePath(process.cwd(), paths.publicModels, model), {
            recursive: true,
          });
        }),
      );
    } else if (!assistant?.enabled) {
      console.warn(`${loggerTag}AI Assistant is disabled, client-side preparation process aborted`);
    }
  } catch (error) {
    // GRACEFUL ERROR HANDLING for the whole Module
    return logger.warn(`${loggerTag}Error resolving module files |`, resolveError(error));
  }
  return logger.success(`${loggerTag}Module initialized successfully`);
}
