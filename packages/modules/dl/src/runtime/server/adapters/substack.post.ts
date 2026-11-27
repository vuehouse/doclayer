import { utilLogger, useAdapterData, utilLogMessage } from '#exports';
import { createError, defineEventHandler, readBody } from 'h3';
import { chromium } from 'playwright';

/**
 * Handles Substack Newsletter subscription with Playwright headless browser.
 * Playwright is used to simulate user interaction with the Substack web app, since it does not have a regular API.
 *
 * @returns Result of the successfully finished subscription action.
 */
export default defineEventHandler(async (event) => {
  // Try to call Substack API, and subscribe new email address
  try {
    const input = await readBody<{ email: string }>(event);
    const { newsletter } = useAdapterData(event);
    if (!input || !newsletter?.endpoint) throw new Error('Can not access adapter data');
    // Initialize headless browser, imitating the user's session.
    const browser = await chromium.launch({
      headless: true,
      slowMo: 250,
    });
    const context = await browser.newContext({
      userAgent:
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36',
    });
    const page = await context.newPage();
    await page.goto(`${newsletter.endpoint}/subscribe`, {
      waitUntil: 'networkidle',
      timeout: 10000,
    });
    // await page.waitForTimeout(5000); // Wait to load all deps
    await page.locator('input[name="email"]').fill(input.email);
    await page.locator('button[type="submit"]').click();
    await page.waitForLoadState('networkidle');
    await browser.close();
    // Return final response
    return new Response(JSON.stringify({ message: 'Success' }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    utilLogger.warn(utilLogMessage([`${error}`, '/api/adapter/substack', 'doclayer']));
    return createError({ statusCode: 400, statusMessage: 'Bad Request' });
  }
});
/**
 * Builds the request body for subscribing a user to a Substack newsletter.
 *
 * @param endpoint - Endpoint URL for the Substack newsletter subscription page.
 * @param email - Email address of the user to subscribe.
 * @returns An object formatted as the expected payload for Substack subscription requests.
 * @deprecated
function buildRequestBody(endpoint: string, email: string) {
  return {
    first_url: endpoint,
    first_referrer: '',
    current_url: endpoint,
    current_referrer: '',
    first_session_url: endpoint,
    first_session_referrer: '',
    referral_code: '',
    source: 'subscribe_page',
    referring_pub_id: '',
    landingSurface: 'publisher',
    additional_referring_pub_ids: '',
    email,
  };
}
 */
