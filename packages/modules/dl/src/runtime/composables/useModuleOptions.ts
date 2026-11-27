import { useState } from '#imports';

import type { Ref } from 'vue';
import type { ModuleOptions } from '@vuehouse/dl/types';

/**
 * `useOptions` composable.
 *
 * Defines a state for the Module options.
 *
 * @returns Sharable Module options instance.
 */
export default function useModuleOptions(): Ref<ModuleOptions> {
  return useState<ModuleOptions>('doclayer-options');
}
