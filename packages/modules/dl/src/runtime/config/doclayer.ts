import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Internal configuration used by the DocLayer.
 */
type Config = {
  /**
   * Directory paths.
   *
   * Contains paths to various directories used in the project.
   */
  dirs: Record<
    | 'config'
    | 'working'
    | 'nitro'
    | 'build'
    | 'nuxt'
    | 'plugins'
    | 'public'
    | 'output'
    | 'server'
    | 'context'
    | 'components'
    | 'layouts'
    | 'vite'
    | 'home',
    string
  >;
};

/**
/**
 * Generates the absolute path for specific module directories.
 *
 * @param path - Relative path to resolve.
 * @returns Resolved absolute directory path.
 */
function generatePath(path: string): string {
  // @ts-ignore :: TS wrongly interprets env preset.
  const currentDir = dirname(fileURLToPath(import.meta.url));
  return join(currentDir, path);
}

// Note: Be aware that the path may vary as the directory structure changes.
export const dlConfig = {
  dirs: {
    context: process.cwd(),
    working: process.cwd(),
    build: generatePath('./../../.build'),
    nuxt: generatePath('./../../.nuxt'),
    config: generatePath('./'),
    layouts: generatePath('./../layouts'),
    plugins: generatePath('./../plugins'),
    components: generatePath('./../components'),
    home: generatePath('./../home'),
    nitro: generatePath('./../../../dist/runtime/nitro/'),
    vite: generatePath('./../../utils/vite'),
    server: generatePath('./../server'),
    public: generatePath('./../public'),
    output: '.vercel/output',
  },
} satisfies Config;

export * from './critters';
export * from './modules';
export * from './security';
