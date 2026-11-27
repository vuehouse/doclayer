import { addPrerenderRoutes, addServerHandler, createResolver, defineNuxtModule, useLogger } from '@nuxt/kit';
import { readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import pkg from '../package.json';

import type { NitroConfig, NitroHooks, PrerenderRoute } from 'nitropack';

/**
 * Sets Nitro route prepare hook type overwrite.
 *
 * @param route - Route to prepare (original value).
 * @param outputDir - Nuxt output final directory for the route.
 * @returns Original hook handler.
 */
type NitroRoutePrepareHook = (
  route: Parameters<NitroHooks['prerender:route']>[0],
  outputDir?: string,
) => ReturnType<NitroHooks['prerender:route']>;

/** `dl-vercel` module inline options. */
export type ModuleOptions = Partial<{
  /**
   * Vercel project ID for the module (aka User ID).
   * You can get it from the Vercel Panel -> Your Account -> Settings -> General.
   *
   * @default undefined
   */
  projectId: string;
  /**
   * Vercel organization name for the module.
   * You can get it from the Vercel Panel -> Your Project -> Settings.
   *
   * @default undefined
   */
  orgId: string;
  /**
   * Version of the module.
   *
   * @default 3
   */
  version: number;
  /**
   * Path to the final static Nuxt app files.
   *
   * By default for prebuilt setup Vercel requires the `.vercel/output/static` path to be fulfilled.
   * It can be handled within the custom Nuxt static app output directory.
   *
   * @default `.vercel/output/static`
   */
  path: string;
}>;
/** Vercel build output API route entry. */
type VercelRoute = {
  /** Source route path. */
  src?: string;
  /** Destination route path. */
  dest?: string;
  /** Handler for the route. */
  handle?: string;
  /** Headers for the route. */
  headers?: Record<string, string>;
  /** Whether to continue the route. */
  continue?: boolean;
};
/** Vercel configuration. */
type VercelConfig = {
  /** Routes for the configuration. */
  routes?: VercelRoute[];
};

/**
 * DocLayer Vercel Deployment Module
 *
 * Sets up Vercel configuration and project endpoints for Nuxt applications.
 *
 * @license MIT
 * @author vue.house
 * @copyright vue.house
 * @preserve
 */
export default defineNuxtModule<ModuleOptions>({
  meta: {
    name: pkg.name,
    configKey: 'dlVercel',
    author: 'vue.house',
    version: pkg.version,
    compatibility: {
      nuxt: '>=4.0.0',
    },
  },
  defaults: {
    version: 3,
    path: '.vercel/output/static',
  },
  setup(moduleOptions, nuxt) {
    if (nuxt.options.dev || nuxt.options._prepare) return;

    const logger = useLogger('dl-vercel');
    const { path } = moduleOptions;
    const { resolve } = createResolver(import.meta.url);
    // Create Vercel config endpoint
    addServerHandler({ route: `/config.json`, handler: resolve('./runtime/config.get') });
    addPrerenderRoutes(`/config.json`);
    // Create Vercel project endpoint
    if (moduleOptions.orgId && moduleOptions.projectId) {
      addServerHandler({ route: `/project.json`, handler: resolve('./runtime/project.get') });
      addPrerenderRoutes(`/project.json`);
    }
    // Set the runtime configuration for the module
    // @ts-ignore :: TS requires to have dedicated objects within the runtimeConfig
    nuxt.options.runtimeConfig ??= {};
    nuxt.options.runtimeConfig.dlVercel ??= {};
    nuxt.options.runtimeConfig.dlVercel = moduleOptions;

    nuxt.hook('nitro:config', (nitroConfig) => {
      if (!nitroConfig?.output) return;
      const outputDir = nitroConfig.output.publicDir || '.output/public';
      const [basePath] = outputDir.split('.output')!;
      const vercelOutputPath = path || '.vercel/output/static';
      // Overwrite output directory with Vercel-dedicated path
      nitroConfig.output.publicDir = basePath + vercelOutputPath;
      const nitroHooks = (nitroConfig as NitroConfig).hooks as NitroHooks;
      // Intercept the hook execution to inject the vercel output path
      const content = nitroHooks['prerender:route'] as NitroRoutePrepareHook;
      if (content && typeof content === 'function') {
        const $transferContent = (route: PrerenderRoute) => content(route, vercelOutputPath);
        // Assign newly compressed content to the certain route
        nitroHooks!['prerender:route'] = $transferContent;
      }
    });
    nuxt.hook('nitro:init', (nitro) => {
      // Nitro emits routeRules headers without `continue`, which stops Vercel before processing the routes.
      nitro.hooks.hook('close', async () => {
        await continueHeaderRoutes(nitro.options.output.dir);
      });
    });
    nuxt.hook('nitro:build:public-assets', async () => {
      if (moduleOptions.orgId && moduleOptions.projectId) {
        rename(
          resolve(`${process.cwd()}/.vercel/output/static/project.json`),
          resolve(`${process.cwd()}/.vercel/project.json`),
        );
      }
    });
    return logger.info(`Module initialized successfully`);
  },
});
/**
 * Marks header-only Vercel routes as `continue` so static files are still served.
 *
 * @param outputDir - Vercel output directory (`.vercel/output`).
 */
async function continueHeaderRoutes(outputDir: string): Promise<void> {
  const configPath = join(outputDir, 'config.json');
  let config: VercelConfig;
  try {
    config = JSON.parse(await readFile(configPath, 'utf-8')) as VercelConfig;
  } catch {
    return;
  }
  if (!Array.isArray(config.routes)) return;
  config.routes = config.routes.map((route) =>
    route.headers && route.src && !route.dest && !route.handle ? { ...route, continue: true } : route,
  );
  await writeFile(configPath, JSON.stringify(config, null, 2));
}

declare module '@nuxt/schema' {
  interface NuxtConfig {
    // @ts-ignore :: TS reports name conflicts
    dlVercel: ModuleOptions;
  }
  interface RuntimeConfig {
    dlVercel: ModuleOptions;
  }
}
