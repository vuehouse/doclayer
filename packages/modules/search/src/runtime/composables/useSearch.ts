import { resolvePrompt } from '../ai/prompt';
import { resolveSearch } from '../search';
import { useOptions } from './useOptions';

import type { ModelConfig } from '@vuehouse/dl-search/types';

/**
 * Module Client handlers.
 */
export type Client = () => {
  prompt: typeof resolvePrompt;
  search: typeof resolveSearch;
  /** Provides the model type used for the Assistant. */
  model: ModelConfig['type'];
};
/**
 * Doc Layer Search Module.
 *
 * @returns Module externals.
 */
export const useDlSearch = (() => ({
  prompt: resolvePrompt,
  search: resolveSearch,
  model: useOptions().value?.assistant?.model?.type ?? 'local',
})) satisfies Client;

// TODO: use common logger for client and server
