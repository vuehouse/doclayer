import { ofetch } from 'ofetch';
import { default as defineDoclayerAdapter } from '../../macros/defineDoclayerAdapter';

import type { CreateEmailResponse as ResendResponse } from 'resend';

/** Resend adapter configuration. */
type ResentConfig = {
  inbox?: string;
  endpoint?: `https://${string}`;
};
/** Resend adapter context. */
type AdapterContext = { config: ResentConfig; input: { email: string } };

/**
 * `resendAdapter` function
 *
 * Initializes Resend adapter for newsletter subscriptions.
 * Can also be used for any other email-based communication, provided by Resend.com.
 * Uses dedicated server handler added by the module during buildtime.
 *
 *
 * @returns Generated newsletter Adapter.
 */
export default defineDoclayerAdapter<AdapterContext, ResendResponse>((adapter, { input, config }) => {
  if (!config.body) throw new Error('Resend adapter body is missing');
  return adapter(
    'newsletter',
    async () =>
      await ofetch('/api/adapter/resend', {
        method: 'POST',
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'POST',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        },
        body: JSON.stringify({
          email: input.email,
          payload: config.body!({ config, input }),
        }),
      }),
  );
});
