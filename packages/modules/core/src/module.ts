import { addImports, createResolver, defineNuxtModule } from '@nuxt/kit';
import pkg from '../package.json';

/**
 * DocLayer Core Module
 *
 * Injects shared configs, utilities and composables into the consuming Nuxt app.
 *
 * @license MIT
 * @author vue.house
 * @copyright vue.house
 * @preserve
 */
export default defineNuxtModule({
  meta: {
    name: pkg.name,
    configKey: 'dlCore',
    version: pkg.version,
    compatibility: {
      nuxt: '>=4.0.0',
    },
  },
  setup(_options, nuxt) {
    if (nuxt.options._prepare) return;

    const { resolve: pathResolver } = createResolver(import.meta.url);
    // Import utilities and composables (consumer app level)
    addImports([
      ...[
        'utilLogger',
        'utilAsyncMap',
        'utilCastItem',
        'utilLogMessage',
        'utilMDtoHAST',
        'utilSlugGen',
        'utilUID',
        'utilShortcut',
      ].map((name) => ({
        name: 'default' as const,
        as: name,
        from: pathResolver(`./runtime/utils/${name}`),
      })),
      ...['useLocalDB', 'useURLResolver'].map((name) => ({
        name: 'default' as const,
        as: name,
        from: pathResolver(`./runtime/composables/${name}`),
      })),
    ]);
  },
});

declare module '@nuxt/schema' {
  interface NuxtConfig {
    // @ts-ignore :: TS reports name conflicts
    dlCore?: Record<string, never>;
  }
}
