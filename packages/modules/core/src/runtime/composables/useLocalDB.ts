import { utilCastItem, utilLogMessage, utilLogger } from '../utils';

import type { Dexie as DexieInstance, EntityTable, IDType } from 'dexie';

/** Primitive value stored beside entity lists. */
// TODO [next]: reuse from @vuehouse/dl/types (when created)
type Primitive = string | number | boolean | bigint | symbol;

/**
 * Builds a schema for the database.
 *
 * @template Schema - The schema of the database.
 * @returns The schema of the database.
 */
type SchemaBuilder<Schema> = { [Key in keyof Schema]: EntityTable<Schema[Key], keyof Schema[Key]> };
/** Extend schema for the database */
type SchemaExtension = { [key: string]: Record<string, unknown>[] | Exclude<Primitive, symbol> };
/** ISO date type. */
type IsoDate = ReturnType<typeof Date.prototype.toISOString>;
/** Predefined schema for the database. */
export type DatabaseInitialSchema<T extends SchemaExtension = SchemaExtension> = {
  id: string;
  created_at: IsoDate;
  updated_at?: IsoDate;
} & T;
/**
 * Initial schema for the database.
 *
 * @template Schema - The schema of the database.
 * @returns The initial schema of the database.
 */
type InitialSchema = Record<string, DatabaseInitialSchema<SchemaExtension>>;
/** Configuration for getting entities from the database. */
type GetEntitiesConfig = Partial<{
  sort: string;
  limit: number;
  order: 'created_at' | 'updated_at';
  reverse: boolean;
}>;
/* Update entity data schema. */
type UpdateEntityData<Schema extends InitialSchema, TableId extends keyof Schema> = Omit<
  Schema[TableId],
  'id' | 'created_at'
> &
  Partial<Pick<DatabaseInitialSchema, 'updated_at'>>;

/**
 * `useLocalDB` composable
 *
 * Creates an injectable database instance for the local database (IndexedDB).
 *
 * Uses Dexie under the hood to store local data for the application. Data can be retrieved by using
 * `$db['table']` in the application. Composable provides helper methods to interact with the database.
 *
 * @param name - Name of the database.
 * @param schema - Dexie-like schema of the database.
 *                 Notation with `id, created_at, updated_at` is required for the database to work. These are
 *                 required fields used across the helper methods.
 * @template Schema - Database schema.
 * @returns The database instance with helper methods.
 * @example
 * ```ts
 * const db = await useLocalDB<{ users: { id: string; name: string; email: string } }>('my-database', {
 *   users: 'id, name, email',
 * });
 * ```
 */
export default async function useLocalDB<Schema extends InitialSchema>(
  name: string,
  schema: Record<string, `id, created_at, updated_at, ${string}`>,
) {
  // Import from the direct location as the module can't be resolved by Vite.
  // @ts-ignore :: variable specifier keeps the entry out of TypeScript's typed module graph
  const { Dexie } = (await import(/* @vite-ignore */ 'dexie/dist/dexie.mjs')) as typeof import('dexie');
  const VERSION: number = 1;
  const LIST_LIMIT: number = 10;

  let db: DexieInstance & SchemaBuilder<Schema>;
  // Try to initialize the database
  try {
    db = new Dexie(name) as DexieInstance & SchemaBuilder<Schema>;
    db.version(VERSION).stores(schema);
  } catch (error: any) {
    utilLogger.warn(composeErrorMessage(ERROR_MESSAGES.UNABLE_TO_INITIALIZE_DATABASE, error));
  }

  return {
    async getDatabase(tableId: keyof Schema): Promise<(typeof db)[keyof Schema]> {
      return db[tableId];
    },
    async getEntity(tableId: keyof Schema, entityId: IDType<Schema[typeof tableId], any>) {
      return (await db[tableId].get({ id: entityId })) as Schema[typeof tableId];
    },
    async getEntities(tableId: keyof Schema, config?: GetEntitiesConfig): Promise<Array<Schema[typeof tableId]>> {
      const $config: GetEntitiesConfig = { order: 'created_at', reverse: false, ...config };
      const resolvedLimit = $config.limit || LIST_LIMIT;
      // Get raw database instance for the entity
      const entities: (typeof db)[keyof Schema] = db[tableId];
      try {
        if ($config.sort) {
          return utilCastItem<Array<Schema[typeof tableId]>>(await entities.limit(resolvedLimit).sortBy($config.sort));
        }
        let query = entities.orderBy($config.order! || 'created_at');
        if ($config.reverse) query = query.reverse();
        return utilCastItem<Array<Schema[typeof tableId]>>(await query.limit(resolvedLimit).toArray());
      } catch (error: any) {
        utilLogger.warn(composeErrorMessage(ERROR_MESSAGES.UNABLE_TO_GET_DATABASE_ENTITIES, error));
        return [];
      }
    },
    async updateEntity(
      tableId: keyof Schema,
      entityId: Schema[typeof tableId]['id'],
      data: UpdateEntityData<Schema, typeof tableId>,
    ) {
      return db[tableId].put(data as any, entityId as any);
    },
    async upsertEntity(
      tableId: keyof Schema,
      entityId: IDType<Schema[typeof tableId], any>,
      data: UpdateEntityData<Schema, typeof tableId>,
    ) {
      return db[tableId].upsert(entityId, data as any);
    },
    async addEntity(tableId: keyof Schema, entity: Schema[typeof tableId]) {
      return db[tableId].add(entity as any);
    },
    async deleteEntity(tableId: keyof Schema, entityId: IDType<Schema[typeof tableId], any>) {
      return db[tableId].delete(entityId);
    },
    async rollVersion(version: number = VERSION + 1) {
      db.version(version).stores(schema);
    },
  };
}
/**
 * Composes an error message for the database.
 *
 * @param message - The message to compose.
 * @param error - The error to compose.
 * @returns The composed error message.
 */
function composeErrorMessage(message: string, error?: Error) {
  return utilLogMessage([
    `${message} | ${error?.message || error?.toString() || 'Unknown error'}`,
    'useLocalDatabase',
    'doclayer',
  ]);
}
/**
 * Error messages for the database.
 */
const ERROR_MESSAGES = {
  REVERSE_ORDER_REQUIRES_ORDER: 'Reverse order requires an order parameter',
  UNABLE_TO_GET_DATABASE_ENTITIES: 'Unable to get database entities',
  UNABLE_TO_INITIALIZE_DATABASE: 'Unable to initialize database',
};
