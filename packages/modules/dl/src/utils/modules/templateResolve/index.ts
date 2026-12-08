import { utilCastItem, utilLogMessage } from '#exports';
import { minify, config as terserConfig } from '@vuehouse/build-config';
import { composeModuleMeta } from '../../meta';
import { addTemplates, collectArtifacts as collectArtifactsInit, type Templates } from '../../nitro';
import { defineDoclayerModule } from '../macros';

const meta = composeModuleMeta({
  name: 'template-resolve',
});
/**
 * Template Resolve Module
 *
 * Resolves module runtime templates, injecting them to the app.
 *
 * @license MIT
 * @author vue.house
 * @preserve
 */
export default defineDoclayerModule({
  meta,
  async setup(_, { resolvePath, runtimeLoc, logger, options, isModule, nuxt }) {
    // Try to transfer compressed Tailwind class list
    try {
      const prepare = nuxt.options._prepare;
      const globalRootPrep = typeof options.rootPrep === 'boolean' && options.rootPrep;
      const resolvedRootPrep = {
        configs: globalRootPrep || (typeof options.rootPrep === 'object' && options.rootPrep.configs),
        public: globalRootPrep || (typeof options.rootPrep === 'object' && options.rootPrep.public),
      };

      const collectArtifacts = collectArtifactsInit(resolvePath);
      // Set all runtime templates (based on artifacts) to be resolved within the application context
      const templates = [
        /* CONFIGS */
        ...(await collectArtifacts({ path: `${runtimeLoc}/schema`, dst: 'doclayer' }, [
          ['content.', 'schema', 'contentSchema', '*'],
        ])),
        ...(await collectArtifacts({ path: `${runtimeLoc}/config`, dst: 'doclayer' }, [
          ['content.', 'content.config', 'contentConfig'],
          ['app.server.', 'app.server', 'initialAppConfig'],
          ['modules.', 'modules', 'modulesMeta', 'modules'],
        ])),
        ...(await collectArtifacts({ path: `${runtimeLoc}/config`, dst: 'doclayer' }, [
          ['app.client.', 'app.client', 'clientConfig'],
        ])),
        // TODO [next]: potentially move to the rootPrep module
        resolvedRootPrep.configs && prepare
          ? {
              write: true,
              dst: `./content.config.ts`,
              filename: `content.config.ts`,
              getContents: async () =>
                utilCastItem<string>(
                  (
                    await minify(
                      `
                    import { defineContentConfig } from '@nuxt/content';
                    import { collections } from './.nuxt/doclayer/content.config';

                    export default defineContentConfig({
                        collections: collections
                    });
                `,
                      terserConfig.moduleTemplate,
                    )
                  ).code,
                ),
            }
          : undefined,
        /* UTILITIES */
        ...(await collectArtifacts({
          path: `${runtimeLoc}/utils`,
          dst: '../app/.doclayer/utils',
          write: false,
        })),
        ...(await collectArtifacts({
          path: `${runtimeLoc}/macros`,
          dst: '../app/.doclayer/macros',
          write: false,
        })),
        ...(await collectArtifacts({
          path: `${runtimeLoc}/composables`,
          dst: '../app/.doclayer/composables',
          write: false,
        })),
        /* ADAPTERS */
        ...(await collectArtifacts(
          { path: `${runtimeLoc}/adapters/newsletter`, dst: '../app/.doclayer/adapters', write: false },
          [
            ['resend.', 'resend', 'resendAdapter'],
            ['substack.', 'substack', 'substackAdapter'],
          ],
        )),
        /* STYLES */
        ...(await collectArtifacts({
          path: `${runtimeLoc}/assets/styles`,
          dst: '../app/assets/styles',
          addToImports: false,
          write: false,
        })),
        /* TYPES :: importing only the entry point (index.ts) */
        ...(await collectArtifacts({
          path: `${runtimeLoc}/types`,
          dst: '../app/.doclayer/types',
          addToImports: false,
          write: false,
        })),
        /* PUBLIC ASSETS */
        ...(resolvedRootPrep.public && prepare
          ? await collectArtifacts({
              path: `${runtimeLoc}/public`,
              dst: '../public',
              addToImports: false,
              write: true,
            })
          : []),
      ] satisfies Templates;
      // Inject runtime templates
      await addTemplates(templates, await isModule);
      // Inject external source(s) imports :: Core
      (await isModule) &&
        (await addTemplates([
          {
            src: '@vuehouse/dl-core/utils',
            options: {
              addTemplate: false,
              addToImports: true,
              imports: [
                'utilLogger',
                'utilMDtoHAST',
                'utilSlugGen',
                'utilUID',
                'utilAsyncMap',
                'utilCastItem',
                'utilLogMessage',
                'utilShortcut',
              ],
            },
          },
        ]),
        await addTemplates([
          {
            src: '@vuehouse/dl-core/composables',
            options: {
              addTemplate: false,
              addToImports: true,
              imports: ['useLocalDB', 'useURLResolver'],
            },
          },
        ]));
      return logger.success(
        utilLogMessage([nuxt.options._prepare ? 'Initial configuration resolved' : 'Runtime templates resolved']),
      );
    } catch (error) {
      logger.warn(
        utilLogMessage([
          `Unable to resolve runtime templates | ${utilCastItem<Error>(error).message || 'Unknown error'}`,
          meta.name,
        ]),
      );
    }
  },
});
