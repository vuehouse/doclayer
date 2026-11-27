import { useAdapterData, utilCastItem, utilLogger, utilLogMessage } from '#exports';
import { default as useCurrentInstance } from '../composables/useCurrentInstance';

import type {
  AdapterContext,
  AdapterID,
  AdapterInfer,
  AdapterResponse,
  AdapterUseAsyncData,
  ExtractDelimiterString,
  GlobalInstance,
} from '@vuehouse/dl/types';

/** Nuxt instance with(in) SSR context. */
type Nuxt = Exclude<ReturnType<typeof useCurrentInstance>['$instance'], undefined>['__nuxt'];
/** Adapter async data handler. */
type AdapterAsyncData<Response> = import('nuxt/app').AsyncData<Response, import('nuxt/app').NuxtError | undefined>;
/**
 * `defineDoclayerAdapter` macro function
 *
 * Creates a Doclayer adapter factory using the provided callback.
 * The factory utilizes the `useAsyncData` composable to manage async data fetching in the adapter.
 *
 * Note: The `useAsyncData` composable must be provided as an argument to the returned function,
 * otherwise, the handler will run outside of a Nuxt app instance and a warning will be thrown.
 *
 * @param factory - Function receiving the adapter function (as a callback) and config/input object.
 * @template Context - Context object which includes `config` and `input` maps.
 * @template Response - Async response object shape.
 * @returns `useAsyncData` handler execution with sequentially provided data.
 * @example
 * ```ts
 * import { defineDoclayerAdapter } from '@vuehouse/dl/exports';
 *
 * defineDoclayerAdapter((adapter, context) => {
 *   const { config, input } = context;
 *   return () => adapter('name', async () => {
 *     // preform any async operations with your config and input here
 *     return {
 *       data: 'Hello, world!',
 *     };
 *   });
 * })
 * ```
 */
export default function defineDoclayerAdapter<Context extends AdapterContext, Response = AdapterResponse>(
  factory: (
    __adapter: ReturnType<typeof adapter<Response>>,
    __context: AdapterContext<Context>,
  ) => AdapterAsyncData<Response>,
): AdapterInfer<Context, Response> {
  return (__id, __config) => {
    try {
      const [type, name] = utilCastItem<[ExtractDelimiterString<AdapterID>, string]>(__id.split('-'));
      useAdapterData(
        utilCastItem<GlobalInstance['__DL__']['adapterData']>({ [type]: { name, ...(__config as object) } }),
      );
      return (input, useAsyncData) => {
        // Use with `metaCall` mode, utilized by the internal modules.
        if ((input as string) === 'dl-meta-call') return { type, name, id: __id, config: __config } as any;
        return factory(
          adapter<Response>(useAsyncData),
          utilCastItem<AdapterContext<Context>>({
            config: __config,
            input,
          }),
        );
      };
    } catch (error) {
      logAdapterError(__id, error);
    }
  };
}
/**
 * Calls Nuxt's `useAsyncData` with a handler that logs failures before rethrowing.
 *
 * @param useAsyncData - Nuxt's `useAsyncData` composable.
 * @param source - Adapter id used in the log line, such as `newsletter-resend`.
 * @template Data - Handler response data interface.
 * @returns Result of the `useAsyncData` execution for the adapter.
 */
function adapter<Response>(
  useAsyncData?: AdapterUseAsyncData,
): <Name extends string>(
  name: Name,
  handler: (nuxt: Nuxt) => Promise<Response>,
  effect?: boolean,
) => AdapterAsyncData<Response> {
  return (name, handler, effect) => {
    const nuxt = useCurrentInstance().$instance?.__nuxt;
    if (typeof effect === 'boolean' && effect) return utilCastItem<Response>(handler(nuxt));
    if (!useAsyncData || typeof useAsyncData !== 'function') {
      return utilLogger.warn(utilLogMessage([`useAsyncData was not provided to the adapter`, name, 'doclayer']));
    }
    return useAsyncData(`adapter-${name}`, () => handler(nuxt));
  };
}
/**
 * Logs an adapter error and rethrows it.
 *
 * @param source - Adapter id, such as `newsletter-resend`.
 * @param error - Thrown value.
 */
function logAdapterError(source: string, error: unknown): never {
  utilLogger.error(utilLogMessage([`${error}`, source, 'doclayer']));
  throw error;
}
