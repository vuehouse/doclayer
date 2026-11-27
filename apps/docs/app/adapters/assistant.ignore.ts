import { defineDoclayerAdapter } from '@vuehouse/dl/exports';

import type { PromptAsyncDataResponse } from '@vuehouse/dl/types';

type AssistantContext = {
  config: { endpoint: string };
  input: { prompt: string; context: string };
};

/**
 * Local assistant adapter used when `dlSearch.assistant.model.type` is `'remote'`.
 */
export default defineDoclayerAdapter<AssistantContext, PromptAsyncDataResponse['data']>((adapter) =>
  adapter(`assistant`, async () => {
    return {
      answer: 'This is an answer from remote model',
      confidence: 'high',
      status: 'success',
      score: 1,
    };
  }),
);
