import type { Plugin } from 'vite';

/**
 * `resolveIcon` Vite plugin
 *
 * Removes `undefined` value added to the <Icon/> name after the hydration issues.
 *
 * @returns Vite Plugin
 * @preserve
 */
export default function resolveIconPlugin(): Plugin {
  return {
    name: '@vuehouse/vite:resolve-icon',
    enforce: 'pre',
    transform(code, id) {
      if (!id.endsWith('.vue')) return null;
      if (!code.includes('<Icon') && !code.includes('<NuxtIcon')) return null;
      code.replace(/undefinedlucide/g, 'i-lucide');
      return code;
    },
  };
}
