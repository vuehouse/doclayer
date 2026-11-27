import { loggerTag, paths } from '../static';
import { decompressData, resolveError } from './';

import type { AST, Exclusions, ModuleDependencyGraph, ModuleOptions } from '@vuehouse/dl-search/types';

/**
 * Data for the buildASTTree helper.
 */
type ASTBuilderData = {
  /** The stringified database */
  db: string;
  /** The collection name e.g. docs, pages, etc. */
  collection?: string;
  /** Whether to record the AST and database to files  */
  record?: boolean;
};

/**
 * Builds AST from the database.
 *
 * @param data - Data to work with.
 * @param rest [deps] - Module dependencies.
 * @returns The parsed raw AST.
 */
export async function buildAST(
  data: ASTBuilderData = { db: '', collection: 'docs' },
  ...rest: [
    Pick<
      ModuleDependencyGraph,
      'nuxt' | 'logger' | 'stringify' | 'resolvePath' | 'Parser' | 'stat' | 'mkdir' | 'writeFile'
    >,
  ]
): Promise<AST | undefined | void> {
  // Get dependencies and data
  const [deps] = rest;
  const { nuxt, logger, stringify, resolvePath, Parser, stat, mkdir, writeFile } = deps;
  const { record, exclusions: defaultExclusions } = nuxt.options.runtimeConfig.dlSearch as Pick<
    ModuleOptions,
    'record' | 'exclusions'
  >;
  const { db, collection } = data;
  if (db?.length === 0) return logger.warn(`${loggerTag}No database, cannot build AST for Collection: "${collection}"`);
  // Extract code exclusions
  // TODO: consider making it with the callback providing default values;
  // drop callback as it can be problematic during the serialization.
  const exclusions = typeof defaultExclusions === 'function' ? defaultExclusions() : defaultExclusions || {};
  // Initialize AST and raw Collections arrays
  const ast: Record<string, any>[] = [];
  const rawCollections: Record<string, any>[] = [];
  // Try to build AST
  try {
    const decompressedData = await decompressData(db);
    decompressedData.split('\n').forEach(async (line) => {
      const sqliteInsertPrefix = `INSERT INTO _content_${collection}`;
      const sqliteValuesPrefix = line.match(/VALUES \((.*?)\)/);
      if (line.includes(sqliteInsertPrefix) && sqliteValuesPrefix) {
        // TODO: load parser dynamically from here
        const astParser = new Parser();
        const [sqlFirstItem] = line.split(`INSERT INTO _content_${collection}`);
        // Check if the SQL insert is split through inserts per page
        // TODO: write about different content parsing between Nuxt Content 3.5.1 and 3.6.0+
        if (sqlFirstItem !== '') {
          line
            .split(`INSERT INTO _content_${collection}`)
            // Remove initial instruction to create a database table
            .slice(1)
            .forEach((insert) => {
              if (
                !insert ||
                insert.trim() === '' ||
                Array.isArray(insert) ||
                // Be carful when using this phrase since it will not include content within the final data
                // Currently the navigation inserts are disable
                exclusions.ast?.some((astExclusion: Exclude<Exclusions['ast'], undefined>[number]) =>
                  insert.includes(astExclusion),
                )
              ) {
                return;
              }
              // Clean insert
              const newPageHash = Math.random().toString(36).substring(5, 35);
              const _insert = insert
                .replace(/'[^']+?'\); -- .+$/, `'${newPageHash}'); -- ${newPageHash}`)
                .replace(/\\/g, '');
              const safeSQLInsert = `INSERT INTO _content_${collection}${_insert}`;
              // Assign page AST
              const _ast = astParser.astify(safeSQLInsert);
              ast.push(_ast);
            });
        } else if (!line.includes('.navigation') || !line.includes('.navigation.yml')) {
          // Assign page AST
          const $ast = astParser.astify(line);
          ast.push($ast);
        }
        // Check if data recording is enabled
        if (record) {
          const rawValues = sqliteValuesPrefix![1]?.split(',').map((value) => value.trim().replace(/'/g, ''));
          if (rawValues) rawCollections.push(rawValues);
        }
      }
    });
    // Write test file for debugging, in the app root directory
    // await writeFile('ast-debug.json', JSON.stringify(ast, null, 2));
    // Check if AST(s) isn't empty
    if (ast.length === 0) throw Error();
  } catch (error: any) {
    // TODO: build common error handler
    logger.warn(`${loggerTag}Cannot build AST for Collection: "${collection}" |`, resolveError(error));
    throw new Error();
  }
  // Check if data recording is enabled (only for dev purposes)
  if (record) {
    // Try to write AST and DB files
    try {
      const collectionDir = resolvePath(`${paths._db}/${collection}`);
      const collectionDirStats = await stat(collectionDir).catch((): null => null);
      if (!collectionDirStats || !collectionDirStats.isDirectory()) {
        // Since the directory does not exist, create it
        await mkdir(collectionDir, { recursive: true });
      }
      const dbPath = collectionDir + '/_db.json';
      await writeFile(dbPath, stringify(rawCollections));
      const astPath = collectionDir + '/_ast.json';
      await writeFile(astPath, stringify(ast));
    } catch (error: any) {
      logger.warn(`${loggerTag}Cannot write AST or DB files for collection: "${collection}" |`, resolveError(error));
      throw new Error();
    }
  }
  // Return final AST
  return <Awaited<AST>>ast;
}
