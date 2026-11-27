import type { AppConfig } from '@vuehouse/dl/types';
import type { AppConfigInput } from 'nuxt/schema';

/** Named return for `defineDoclayerAppConfig`. */
type DefinedDoclayerAppConfig<Config = AppConfigInput> = Config;

/**
 * `defineDoclayerAppConfig` macro function
 *
 * Initializes the Nuxt App Config on top of the pre-configured Doclayer App Config.
 *
 * @param config - Nuxt app config, extended with DocLayer config.
 * @example
 * ```ts
 * import { defineDoclayerAppConfig } from '@vuehouse/dl/exports';
 *
 * type CustomConfig = {
 *   customProperty: string;
 * }
 *
 * defineDoclayerAppConfig<CustomConfig>({
 *   dl: {
 *    ui: {
 *      header: true,
 *    }
 *   },
 *   customProperty: 'value',
 * })
 * ```
 */
export default function defineDoclayerAppConfig<Config extends object>(
  config: Config & Partial<AppConfig>,
): DefinedDoclayerAppConfig<Config> {
  return config;
}
