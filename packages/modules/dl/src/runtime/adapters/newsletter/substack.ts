import { ofetch } from 'ofetch';
import defineDoclayerAdapter from './../../macros/defineDoclayerAdapter';

/** Substack Newsletter config. */
type SubstackContext = { config: { endpoint: `https://www.${string}` }; input: { email: string } };
/** Substack API Response data. */
type SubstackResponse = {
  success: string;
};

/**
 * `substackAdapter` function
 *
 * Initializes Substack adapter for newsletter subscriptions.
 * Uses dedicated server handler.
 *
 * @returns Generated newsletter Adapter.
 */
export default defineDoclayerAdapter<SubstackContext, SubstackResponse>((adapter, { input }) => {
  return adapter(
    'newsletter',
    async () =>
      await ofetch('/api/adapter/substack', {
        method: 'POST',
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'POST',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        },
        body: JSON.stringify({
          email: input.email,
        }),
      }),
  );
});
