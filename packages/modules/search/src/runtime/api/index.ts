import { toValue } from 'vue';
import { useModuleRuntime } from '../composables/useOptions';
import { AI_STATUS_COOKIE_NAME, CACHE_STORE, fileNames, loggerTag, paths } from '../static';
import { resolveFetch, timestamp, writeCookie } from '../utils';

import type { AssistantOptions, ModuleOptions, PromptApiResponseSuccess } from '@vuehouse/dl-search/types';
import type { AssistantSession } from '@vuehouse/dl-ai-kit';

/** Response structure for the capability mint API success. */
type CapabilityApiResponseSuccess = PromptApiResponseSuccess<{ token: string; exp: number }>;
/** Assistant data assets tuple. */
type AssistantDataAssets = [Content?: Response, Embeddings?: Response];

/**
 * Calls a remote DocLayer AI model API to resolve the given prompt and context.
 *
 * @async
 * @param config - Configuration for the remote DocLayer AI model, including endpoint and authentication token.
 * @param prompt - Prompt/question to send to the remote DocLayer AI model.
 * @param session - Session data for the remote DocLayer AI model.
 * @param session.priorContext - Prior context for the remote DocLayer AI model.
 * @param session.priorPrompts - Prior prompts for the remote DocLayer AI model.
 * @param session.digest - Digest for the remote DocLayer AI model.
 * @throws Throws an error if the API returns an error or an unexpected response.
 */
export async function callDoclayerModel(
  config: Extract<AssistantOptions['model'], { type: 'dl' }>['config'],
  prompt: string,
  { priorContext, priorPrompts, digest }: Exclude<AssistantSession, 'priorPaths' | 'priorConfidence'>,
): Promise<PromptApiResponseSuccess['data']> {
  const { endpoint, token } = config;
  if (!endpoint || !token) throw new Error(ERROR_MESSAGES['args']);

  await mintCapability(endpoint, token);
  const requestPayload = {
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${capabilityToken}`,
    },
    method: 'POST',
    body: JSON.stringify({
      prompt,
      priorPrompts,
      context: priorContext,
      digest,
    }),
  } satisfies RequestInit;
  let $response = await resolveFetch(`${endpoint}/chat/prompt`, undefined, requestPayload);
  if (!$response || (!$response.ok && $response.status !== 401)) throw new Error(ERROR_MESSAGES['prompt']);
  // Capability may have expired or been rejected — remint once and retry.
  if (!$response.ok && $response.status === 401) {
    clearCapability();
    await mintCapability(endpoint, token);
    requestPayload.headers['Authorization'] = `Bearer ${capabilityToken}`;
    $response = await resolveFetch(`${endpoint}/chat/prompt`, undefined, requestPayload);
    if (!$response || !$response.ok) throw new Error(ERROR_MESSAGES['prompt']);
  }
  const response: PromptApiResponseSuccess = await $response.json();
  return response.data;
}
/**
 * Resolves a prompt through `dl.adapters.assistant`.
 *
 * The adapter is registered in `app.config` and seeded onto `useSearchRuntime` by Nuxt plugins
 * (so this module never imports `nuxt/app` / `#imports` from published `node_modules` code).
 *
 * @async
 * @param prompt - Prompt/question to send to the assistant adapter.
 * @param context - Context (usually relevant content or background information) for the adapter.
 * @returns Resolves with the response data object if the adapter call succeeds.
 * @throws Throws an error if the adapter is missing or returns an error.
 */
export async function callAssistantAdapter(prompt: string, context: string): Promise<PromptApiResponseSuccess['data']> {
  const { assistant, useAsyncData } = toValue(useModuleRuntime()) || {};
  if (typeof assistant !== 'function') {
    throw new Error(
      `${ERROR_MESSAGES['remote']}, looks like the dl.adapters.assistant is not configured in app.config`,
    );
  }
  const response = await assistant(useAsyncData, { prompt, context });
  if (!response || response.data.value.status !== 'success') throw new Error(ERROR_MESSAGES['remote']);
  return response.data.value;
}
/**
 * Mints a short-lived signed chat capability token from the remote API host.
 *
 * Uses the long-lived Bearer credential once; subsequent chat calls send the
 * capability as `Authorization: Bearer`. Skips reminting while still within TTL.
 *
 * @param endpoint - Remote chat API endpoint.
 * @param token - Long-lived API credential (`apiKey.token`).
 * @throws When the capability endpoint rejects the request.
 */
export async function mintCapability(
  endpoint: Extract<AssistantOptions['model'], { type: 'dl' }>['config']['endpoint'],
  token: string,
): Promise<void> {
  // Skip reminting while the previous capability is still valid (60s safety margin).
  if (capabilityToken && capabilityExpiresAt - 60 > Math.floor(Date.now() / 1000)) return;
  // Issue a new capability
  const $response = await resolveFetch(`${endpoint}/chat/auth`, undefined, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
    method: 'POST',
  });
  if (!$response || !$response.ok) {
    clearCapability();
    throw new Error(ERROR_MESSAGES['capability']);
  }
  const response: CapabilityApiResponseSuccess = await $response.json();
  if (!response.data?.token || !response.data?.exp) {
    clearCapability();
    throw new Error(ERROR_MESSAGES['capability']);
  }
  capabilityToken = response.data.token;
  capabilityExpiresAt = response.data.exp;
  return;
}
/**
 * Clears the in-memory capability cache for the current tab.
 */
function clearCapability(): void {
  capabilityToken = '';
  capabilityExpiresAt = 0;
}
/**
 * Fetches the necessary assets for the Search Assistant.
 *
 * Downloads both the content data and compressed embedding vectors needed for local search and
 * embedding retrieval. Maintains the tuple order for downstream usage—first index is content,
 * second is embeddings.
 *
 * @async
 * @param debug - Module debug configuration.
 * @returns Resolves to a tuple where the first element is the content Response (if fetched), and the second is the embeddings Response (if fetched), preserving order.
 * @throws If any asset fails to be fetched.
 */
export async function getDataAssets(debug: ModuleOptions['debug']): Promise<AssistantDataAssets> {
  const data: AssistantDataAssets = [];
  // TODO: redefine with file list (array) as for the preparation process
  await Promise.allSettled([
    // WARNING: Don't change the order of these files, it's save to the tuple!
    resolveFetch(
      `${paths.data}/${fileNames[debug?.compression ? 'content' : 'contentCompressed']}${timestamp}`,
      CACHE_STORE['content'],
    ),
    resolveFetch(
      `${paths.data}/${fileNames[debug?.compression ? 'vectors' : 'vectorsCompressed']}${timestamp}`,
      CACHE_STORE['vectors'],
    ),
  ]).then((results) => {
    for (const result of results) {
      if (result.status === 'rejected') {
        writeCookie(AI_STATUS_COOKIE_NAME, 'rejected', { path: '/' });
        throw new Error(`${loggerTag}Can not fetch model assets, unable to run the Search Assistant`);
      } else {
        // Assign successfully fetched data
        data.push(result.value as Response);
      }
    }
  });

  return data;
}

// Set error messages for the API
const ERROR_MESSAGES = {
  capability: 'Failed to mint chat capability',
  prompt: 'Failed to call DocLayer model',
  remote: 'Failed to call assistant adapter',
  args: 'Missing request arguments',
} satisfies Record<string, string>;
// Set cached short-lived capability for the current browser tab
let capabilityToken = '';
// Set cached capability expiry (unix seconds) for the current browser tab
let capabilityExpiresAt = 0;
