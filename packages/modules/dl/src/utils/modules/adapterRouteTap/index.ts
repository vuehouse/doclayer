import { utilCastItem, utilLogMessage } from '#exports';
import { dlConfig, utilSafeImport } from '#exports/server';
import { composeModuleMeta } from '../../meta';
import { defineDoclayerModule } from './../macros';

import type {
  AdapterConfig,
  AdapterID,
  AppConfig,
  ExtractDelimiterString,
  Module,
  ModuleOptions,
  Prettify,
} from '@vuehouse/dl/types';
import type { NitroEventHandler } from 'nitropack';

/** Adapter meta; each property corresponds to a specific adapter type. */
type AdapterMeta = {
  id: AdapterID;
  name: ExtractDelimiterString<AdapterID, '-', 'after'>;
  type: ExtractDelimiterString<AdapterID>;
  config?: AdapterConfig;
};
/** Adapter meta callback; provides adapter metadata internally. */
type AdapterMetaCall = Record<
  ExtractDelimiterString<AdapterID>,
  ((meta?: 'dl-meta-call') => AdapterMeta) & Partial<AdapterMeta>
>;
/** Maps adapter endpoints (prebuilt) to an object specifying Nuxt module server route import. */
type AdapterRouteRegistry = (
  path: string,
) => Prettify<Partial<Record<ExtractDelimiterString<AdapterID, '-', 'after'>, NitroEventHandler>>>;

const meta = composeModuleMeta({ name: 'adapter-route-tap', configKey: 'adapterRouteTap' });
/**
 * Adapter Route Tap Module
 *
 * Injects used within the app adapter's server routes.
 *
 * @license MIT
 * @author vue.house
 * @copyright vue.house
 */
export default defineDoclayerModule({
  meta,
  async setup(kit, { nuxt, resolvePath, logger, isModule }) {
    if (await isModule) return;
    // Try to inject adapter(s) server routes into to the app
    try {
      // Get application config
      const { default: appConfig } = await utilSafeImport<Module<AppConfig>>(
        resolvePath(dlConfig.dirs.working, 'app', 'app.config.ts'),
        { source: meta.name, ts: true },
      );
      const adapters = utilCastItem<AdapterMetaCall>(appConfig.dl.adapters);
      const adapterData: Record<string, AdapterConfig> = {};
      adapters &&
        Object.keys(adapters).length !== 0 &&
        Object.values(adapters).forEach((metaCall) => {
          if (typeof metaCall !== 'function') return;
          // Use dedicated `metaCall` mode, provided by the adapter's macro.
          const { id, config, name, type } = metaCall('dl-meta-call');
          if (type && config) adapterData[type] = config;
          // Skip custom adapter, as they don't have server routes.
          if (name === 'custom' || serverlessAdapters.includes(id)) return;
          const handler = useRouteRegistry(resolvePath(dlConfig.dirs.server, 'adapters', `${name}.post`))[name];
          if (handler) {
            kit.addServerHandler(handler);
            logger.success(utilLogMessage([`${name.toUpperCase()} adapter server route added`]));
          } else {
            throw new Error('Server route not found');
          }
        });
      if (Object.keys(adapterData).length) {
        nuxt.options.runtimeConfig.dl = {
          ...(nuxt.options.runtimeConfig.dl as ModuleOptions),
          adapterData: serializeAdapterData(adapterData),
        };
      }
    } catch (error) {
      logger.warn(
        utilLogMessage([
          `Can not add adapter server route | ${utilCastItem<Error>(error).message || 'Unknown error'}`,
          meta.name,
        ]),
      );
    }
  },
});
/**
 * Drops non-JSON adapter fields (`body` callbacks) for Nitro runtimeConfig.
 *
 * @param data - Live adapter config collected from `app.config`.
 * @returns Serializable adapter snapshot.
 */
function serializeAdapterData(data: Record<string, AdapterConfig>): Record<string, Record<string, unknown>> {
  return JSON.parse(JSON.stringify(data, (_key, value) => (typeof value === 'function' ? undefined : value)));
}
/**
 * Returns an object mapping adapter routes (endpoints) names to their server handler configuration.
 *
 * @param path - Path to the route handler file (without runtime/ prefix).
 * @returns Object describing each route.
 */
function useRouteRegistry(path: string): ReturnType<AdapterRouteRegistry> {
  const routePrefix = '/api/adapter';
  return {
    resend: {
      method: 'post',
      handler: path,
      route: `${routePrefix}/resend`,
    },
    substack: {
      method: 'post',
      handler: path,
      route: `${routePrefix}/substack`,
    },
  };
}
// Define serverless adapters, those that don't have server routes.
const serverlessAdapters: AdapterID[] = ['analytics-google', 'analytics-posthog'];
