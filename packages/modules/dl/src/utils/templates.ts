import { addImportsSources, addServerPlugin, addTemplate, type Resolver } from '@nuxt/kit';
import { collectFiles } from './fs';

/** Defines template artifact path meta. */
// TODO [next]: write about meta options for better understanding while defining
type ArtifactPathMeta = {
  /** Path to the directory to collect artifacts from. */
  path: string;
  /** Destination path to write the artifacts to. */
  dst?: string;
  /** Whether to import (`.nuxt/imports.d.ts`) the artifacts into the app. */
  addToImports?: boolean;
  /** Whether to add the artifacts to the server plugin. */
  serverPlugin?: boolean;
  /** Whether to write the artifacts to the file system. */
  write?: boolean;
};
/**
 * List of filters to include artifacts from the final template resolution.
 *
 * Filters work in a two-way manner:
 * 1. Used as an array of strings to include artifacts in the final template resolution if they match the pattern,
 *    e.g. `['resend.', 'substack.']` will include all artifacts from the `resend` and `substack`
 *    directories in the final template resolution.
 * 2. Used as an dedicated tuple to include artifacts and replace the file metadata,
 *    e.g. `['resend.', 'resend', 'resendAdapter']` will include artifacts from the `resend` directory
 *    and replace the file metadata with the given values.
 *
 * @example
 * ```ts
 * // Remove artifacts from being collected if they match the pattern
 * ['resend.', 'substack.']
 * // OR
 * // Replace the file metadata with the given values
 * [['resend.', 'resend', 'resendAdapter']],
 * ```
 */
type ArtifactsFilters =
  `${string}.`[] | [sourceName: `${string}.`, fileName: string, importAs?: string, importName?: string][];
/**
 * Initializes collector to gather artifact files from a specified directory.
 *
 * @param resolvePath - Resolver function used to resolve paths, provided by `@nuxt/kit`.
 * @returns `collectArtifacts` closure.
 */
export function collectArtifacts(resolvePath: Resolver['resolve']) {
  /**
   * Scans a specified directory for artifact files, creates Nuxt module template objects for each,
   * finally returns them as an array to be utilized as a template definition during the build/runtime process.
   *
   * @param meta - Template meta: path, destination, imports flag, write flag.
   * @param filters - Optional array of filters to match artifacts and pick or/and adjust them further.
   * @returns Promise resolving to an array of template objects representing the discovered artifacts.
   */
  return async function (meta: ArtifactPathMeta, filters?: ArtifactsFilters): Promise<Templates> {
    let files = await collectFiles(resolvePath(meta.path));
    // If filters applied, include only given file definition
    if (filters?.length) {
      const pattern = new RegExp(
        filters
          .map((filter) =>
            (Array.isArray(filter) ? filter.at(0)! : filter)
              // Escape special characters in the filter pattern
              .replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
          )
          .join('|'),
        'i',
      );
      files = files.filter((file) => pattern.test(file.split('/').pop() || ''));
    }
    // Exclude type definition / signature files
    files = files.filter((file) => !/\.d\.ts$|\.vue\.ts$/.test(file));
    // Build Nuxt module template artifacts
    const artifacts: Templates = [];
    const flatPath = meta.dst || '../' + meta.path.split('./').at(1);
    await Promise.all(
      files.map((file: string) => {
        const sourceFile = file.split('/').at(-1)!;
        const sourceFileParts = sourceFile.split('.');
        // Resolve three-party file names, such as: app.config.ts or type.d.ts.
        const sourceFileName =
          sourceFileParts.length > 2 ? sourceFileParts.slice(0, 2).join('.') : sourceFileParts.at(0);
        const sourceFileExtension =
          sourceFileParts.length > 2 && sourceFileParts.includes('.d')
            ? sourceFileParts.slice(1).join('.')
            : sourceFileParts.at(-1)!;
        let fileName = sourceFileName;
        let importAs = sourceFileName;
        let importName;
        // If custom name and import provided, replace them within the template
        filters?.length &&
          filters.forEach(([_sourceName, _fileName, _importAs, _importName]) => {
            if (_sourceName && sourceFileName?.includes(_sourceName.slice(0, -1))) {
              fileName = _fileName;
              importAs = _importAs ?? sourceFileParts.at(0);
              importName ??= _importName;
            }
          });
        // Collect Nuxt module template artifacts
        artifacts.push({
          write: meta.write ?? true,
          filename: `${flatPath}/${fileName}.${sourceFileExtension}`,
          src: resolvePath(`${meta.path}/${sourceFileName}.${sourceFileExtension}`),
          options: {
            as: importAs,
            name: importName,
            addToImports: meta.addToImports ?? true,
            serverPlugin: meta.serverPlugin ?? false,
          },
        });
      }),
    );
    return artifacts;
  };
}

/** Nuxt module template object extended with a custom options. */
type Template = Extract<Parameters<typeof import('@nuxt/kit').addTemplate>[0], object> & {
  options?: {
    name?: string;
    as?: string;
    addTemplate?: boolean;
    addToImports?: boolean;
    serverPlugin?: boolean;
    imports?: string[];
  };
};
export type Templates = (Template | undefined)[];
/**
 * Processes and adds template files to the app.
 * Combines Nuxt's `addTemple` and `addImportsSources`.
 *
 * @param templates - Template artifacts array to be added.
 * @param isModule - Whether the runtime operates within the module context.
 * @returns Promise that resolves when all templates have been added and processed.
 */
export async function addTemplates(templates: Templates, _isModule?: boolean): Promise<void> {
  templates.forEach((template) => {
    if (!template) return;
    const resolvedTemplate = (template.options?.addTemplate ?? true) ? addTemplate(template) : template;
    const from = template.src || resolvedTemplate.dst || './';
    if (resolvedTemplate.options?.addToImports) {
      addImportsSources([
        {
          from,
          imports: resolvedTemplate.options?.imports ?? [
            {
              name: template.options?.name || 'default',
              as: template.options?.as || template.options?.name,
              from,
            },
          ],
        },
      ]);
    }
    if (resolvedTemplate.options?.serverPlugin) addServerPlugin(from); // deprecated
  });
}
