import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

import type { Nuxt, ViteConfig } from '@nuxt/schema';
import type { NitroConfig } from 'nitropack';

const runtimeIds = ['vue', '@vue/runtime-core', '@vue/runtime-dom', '@vue/reactivity', '@vue/shared'];

/**
 * Pins this module to the host app's Vue for Vite and Nitro.
 *
 * @param nuxt - Consuming Nuxt instance.
 * @param packageName - Package name added to `build.transpile`.
 * @param packageRoot - Package root allowed through the Vite dev server.
 */
export function injectHost(nuxt: Nuxt, packageName: string, packageRoot: string): void {
  const vueRoot = resolveHost(nuxt.options.rootDir);
  if (!vueRoot) return;

  nuxt.options.build.transpile.push(packageName);
  nuxt.options.alias.vue = vueRoot;
  nuxt.hook('vite:extendConfig', (config: ViteConfig) => {
    config.resolve ??= {};
    config.resolve.dedupe = [...new Set([...(config.resolve.dedupe ?? []), ...runtimeIds])];
    if (Array.isArray(config.resolve.alias)) {
      config.resolve.alias = [{ find: /^vue$/, replacement: vueRoot }, ...config.resolve.alias];
    } else {
      config.resolve.alias = { ...config.resolve.alias, vue: vueRoot };
    }
    config.optimizeDeps ??= {};
    config.optimizeDeps.exclude = [...new Set([...(config.optimizeDeps.exclude ?? []), packageName])];
    config.server ??= {};
    config.server.fs ??= {};
    config.server.fs.allow = [...new Set([...(config.server.fs.allow ?? []), packageRoot])];
  });
  nuxt.hook('nitro:config', (nitroConfig) => {
    (nitroConfig as NitroConfig).alias = { ...(nitroConfig as NitroConfig).alias, vue: vueRoot };
  });
}
/**
 * Resolves `vue` from the host app.
 *
 * A symlinked install otherwise resolves `vue` from this package, so refs update here while Nuxt UI never re-renders.
 *
 * @param rootDir - Nuxt `rootDir` of the consuming app.
 */
function resolveHost(rootDir: string): string | undefined {
  try {
    return dirname(createRequire(join(rootDir, 'package.json')).resolve('vue/package.json'));
  } catch {
    return undefined;
  }
}
