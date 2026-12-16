import { utilCastItem } from '#exports';
import { dlConfig } from '#exports/server';
import * as nuxtKit from '@nuxt/kit';
import { logger } from '@vuehouse/dl-core/exports';
import { readFile, stat } from 'node:fs/promises';
import { hooks } from '../hooks';

import type { Nuxt } from '@nuxt/schema';
import type { ModuleOptions } from '../../runtime/types';
import type { MetaComposerConfig } from '../meta';

/** Module metadata record. */
type MetaRecord = MetaComposerConfig;
/** Custom metadata record. */
type CustomMetaRecord = Omit<MetaRecord, 'name'>;
/** Module context record. */
type Context = {
  /** Current Nuxt instance. */
  nuxt: Nuxt;
  /** Module options. */
  options: ModuleOptions;
  /** Provides DocLayer module internal hooks. */
  hook: (typeof hooks)['hook'];
  /** Provides DocLayer module local instance of logger. */
  logger: ReturnType<ReturnType<typeof logger>>;
  /** Runtime artifacts location, relative to the executing module file. */
  runtimeLoc: `${string}runtime`;
  /** Path resolver with (`import.meta.url`) as resolving entry. */
  resolvePath: ReturnType<(typeof nuxtKit)['createResolver']>['resolve'];
  /**
   * Checks if the runtime is being executed within the module context or as part of the application.
   * Uses Node api to read the `nuxt.config.ts` file.
   */
  isModule: Promise<boolean>;
};
/** Sets module setup function. */
type Setup = (kit: typeof nuxtKit, context: Context) => Promise<void>;
/** Sets optional arguments for the module's setup function. */
type OptionalSetup = (kit?: typeof nuxtKit | Context['hook'], context?: Context) => Promise<void>;
/**
 * Represents module definition.
 *
 * @template Meta - Type extending MetaRecord, specifying additional, custom metadata fields.
 */
type DlModule<Meta extends MetaRecord> = {
  /** Metadata for the module, extended with fields from Meta generic. */
  meta: {
    name: string;
  } & Meta;
  /**
   * The setup function for the DocLayer module.
   * Receives the entire Nuxt Kit as argument.
   *
   * @param kit - The NuxtKit (@nuxt/kit) object.
   */
  setup: Setup;
};
/** Sets module call definition with optional setup arguments. */
type DlModuleCall<Meta extends MetaRecord> = { meta: DlModule<Meta>['meta'] } & { setup: OptionalSetup };
/**
 * Defines the return type for a module, allowing both optional (no arguments)
 * and required (with Nuxt Kit and context) signatures for the setup function.
 */
type DlModuleReturn<Meta extends MetaRecord> = Omit<DlModule<Meta>, 'setup'> & {
  setup: {
    (hook?: Context['hook']): Promise<void>;
    (kit: typeof nuxtKit, context: Exclude<Context, undefined>): Promise<void>;
  };
};
/**
 * `defineDoclayerModule` macro function
 *
 * Utility to define an internal DocLayer module in a consistent way,
 * injecting the Nuxt Kit (@nuxt/kit), as well as dedicated context.
 *
 * @template Meta - Type of meta fields.
 * @param module - Module definition to wrap.
 * @returns DocLayer module definition.
 * @internal Use this macro only within the DocLayer module context.
 * @example
 * ```ts
 * import { defineDoclayerModule } from './utils/macros';
 *
 * export default defineDoclayerModule({
 *   meta: { name: 'example-module' },
 *   async setup(kit, context) {
 *     // Use kit
 *     kit.addTemplate({ ... })
 *     if (await context.isModule) {
 *        // Do something for module
 *     };
 *   },
 * });
 * // Call the internal module
 * await internalModule.setup();
 * ```
 */
export function defineDoclayerModule<Meta extends MetaRecord>(module: DlModule<Meta>): DlModuleReturn<Meta>;

export function defineDoclayerModule<Meta extends MetaRecord>(module: DlModuleCall<Meta>): DlModuleReturn<Meta>;
export function defineDoclayerModule<Meta extends MetaRecord>(
  module: DlModule<Meta> | DlModuleCall<Meta>,
): DlModuleReturn<Meta> {
  return {
    ...module,
    setup: async (...args: Parameters<typeof module.setup>) => {
      const loggerInstance = logger('doclayer');
      const nuxt = nuxtKit.useNuxt();
      const options = utilCastItem<ModuleOptions>(nuxt.options.runtimeConfig.dl);
      const [hook] = args as [Exclude<Context['hook'], undefined>];
      const resolvePath = nuxtKit.createResolver(import.meta.url).resolve;
      // As this file is `src/utils/modules/macros.ts` under prepare, and `dist/module.mjs` once bundled,
      // `--dldev` keeps the source tree. A plain prepare reads `dist/runtime` from that same source file.
      const runtimeLoc = (await stat(resolvePath('./../../runtime')).then(
        () => './../../runtime',
        () => './runtime',
      )) as Awaited<Context['runtimeLoc']>;
      return await module.setup(nuxtKit, {
        nuxt,
        options,
        hook: hook instanceof Function ? hook : hooks.hook,
        logger: loggerInstance(),
        runtimeLoc,
        resolvePath,
        isModule: (async () => {
          return await readFile(nuxtKit.createResolver(dlConfig.dirs.working).resolve('./nuxt.config.ts'), 'utf8').then(
            () => false,
            () => true,
          );
        })(),
      });
    },
  };
}
/** Module definition type for external usage. */
export type DefineDoclayerModule<Meta extends CustomMetaRecord = CustomMetaRecord> = (
  module: DlModule<Meta & MetaRecord>,
) => DlModuleReturn<Meta & MetaRecord>;
/**
 * Module definition interface for external usage.
 *
 * @knipignore
 * */
export type DefineDoclayerModuleInterface<Meta extends CustomMetaRecord = CustomMetaRecord> = Parameters<
  DefineDoclayerModule<Meta>
>[0];
