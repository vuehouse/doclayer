import { utilCastItem, utilLogMessage } from '#exports';
import { dlConfig, utilSafeImport } from '#exports/server';
import { writeFile } from 'node:fs/promises';
import { composeModuleMeta } from '../../meta';
import { defineDoclayerModule } from './../macros';

const meta = composeModuleMeta({
  name: 'mdl-config-convert',
});
/**
 * Markdownlint Config Convert Module
 *
 * During prepare, within the app, converts the app's `.markdownlint.js` into `.markdownlint.json` for markdownlint-cli
 * (which cannot load ESM config & custom Rule objects the same way).
 *
 * @license MIT
 * @author vue.house
 * @preserve
 */
export default defineDoclayerModule({
  meta,
  async setup(_, { resolvePath, logger, options, isModule }) {
    if (!options?.mdlConvert || (await isModule)) return;
    // Try to convert markdownlint configuration file to JSON
    try {
      const workingDir = resolvePath(dlConfig.dirs.working);
      const inputPath = resolvePath(workingDir, INPUT_CANDIDATES.at(0)!);
      if (!inputPath) {
        return logger.info(
          utilLogMessage(['No markdownlint configuration file (markdownlint.js) found - skipping JSON generation']),
        );
      }
      // Get the config from the input file (module)
      const { default: config } = await utilSafeImport<{
        default: Record<string, unknown>;
      }>(inputPath, { source: meta.name, timeout: 2000 });
      if (!config || typeof config !== 'object') throw new Error(`No config export found`);
      // Generate the JSON config for markdownlint CLI
      const outputPath = resolvePath(workingDir, '.markdownlint.json');
      const jsonConfig = generateConfig(config);
      await writeFile(outputPath, `${JSON.stringify(jsonConfig, null, 2)}\n`, 'utf8');
      return logger.success(utilLogMessage([`Markdownlint JSON config generated`]));
    } catch (error) {
      logger.warn(
        utilLogMessage([
          `Can not convert markdownlint JSON config | ${utilCastItem<Error>(error).message || 'Unknown error'}`,
          meta.name,
        ]),
      );
    }
  },
});
/**
 * Keep JSON-safe rule settings only.
 *
 * @remarks `customRules` is omitted — markdownlint-cli loads them via `--rules`.
 */
function generateConfig(config: Record<string, unknown>) {
  const { customRules: _customRules, ...rest } = config;
  return JSON.parse(JSON.stringify(rest)) as Record<string, unknown>;
}
// Set input (config files) candidates for the module
const INPUT_CANDIDATES = ['.markdownlint.js'] as const;
