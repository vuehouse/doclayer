import { useAdapterData, utilLogger, utilLogMessage } from '#exports';
import { defineEventHandler, readBody, createError } from 'h3';
import { ofetch } from 'ofetch';

/**
 * Handles Newsletter subscription with Resend.com.
 *
 * @returns Result of the Resend API Response.
 */
// TODO: build server handler passing all the data and types to the server endpoint (automatically)
export default defineEventHandler(async (event) => {
  // Try to call Resend API, and subscribe new email address
  try {
    const input = await readBody<{ email: string; payload: string }>(event);
    const { newsletter } = useAdapterData(event);
    if (!input || !newsletter) throw new Error('Can not access adapter data');
    if (!process.env.DL_RESEND_API_KEY) throw new Error('Resend API Key is missing');
    await ofetch(newsletter.endpoint || 'https://api.resend.com/contacts', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.DL_RESEND_API_KEY}`,
      },
      body: input.payload,
    });
    // Return final response
    return new Response(JSON.stringify({ message: 'Success' }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    utilLogger.warn(utilLogMessage([`${error}`, '/api/adapter/resend', 'doclayer']));
    return createError({ statusCode: 400, statusMessage: 'Bad Request' });
  }
});
