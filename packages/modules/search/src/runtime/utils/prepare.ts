/**
 * CAUTION: CLIENT SIDE ONLY
 * This file resolves client-side logic, it's not a part of the backend module generation.
 * It will be injected into the final statically generated app.
 * @preserve
 */
import { toValue } from 'vue';
import { useOptions } from '../composables/useOptions';
import {
  AI_BUILD_TS_COOKIE_NAME,
  AI_STATUS_COOKIE_NAME,
  CACHE_STORE,
  fileNames,
  loggerTag,
  models,
  paths,
  type CacheName,
} from '../static';
import { resolveFetch, resolveNetworkSpeed } from './network';
import { deleteCookie, readCookie, writeCookie } from './tools';

import type { PreparationStatus } from '@vuehouse/dl-search/types';
import type { Ref } from 'vue';

/**
 * Preparation file object.
 */
type PreparationFile = {
  /** Path to the file to download. */
  path: string;
  /** Cache name to use for the file. */
  cacheName: CacheName;
  /** Options to use for the file. */
  options?: RequestInit;
};

// Set prompt `prepare()` args so the hard-reset shortcut can re-run the same session.
let activeStatus: Ref<null | PreparationStatus> | undefined;
let activeBoundary = 5;
let isResetBound = false;
// Get module build timestamp
const tsCookie =
  typeof document !== 'undefined' &&
  document.cookie.split('; ').find((cookie: string) => cookie.startsWith(`${AI_BUILD_TS_COOKIE_NAME}`));
export const timestamp = tsCookie ? `?ts=${tsCookie.split('=').at(1)}` : '';

/**
 * Resolves the preparation process to use DocLayer Search Assistant.
 *
 * @async
 * @param status - Status indicator for the preparation process.
 * @param networkSpeedBoundary - Network speed boundary in Mbps. If the network speed is below the boundary,
 *                               the preparation process will be rejected.
 * @returns Initialization status for the preparations process.
 */
// TODO [next]: try to resolve download canceling if the browser will be closed, or speed drops below the boundary.
export async function resolvePreparation(
  status: Ref<null | PreparationStatus>,
  networkSpeedBoundary: number = 5,
): Promise<Ref<PreparationStatus> | void> {
  if (!status || toValue(status) !== null) {
    return console.warn(`${loggerTag}Status Ref must be defined and of null value`);
  }
  // Exit preparation process if the environment is not a browser.
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    status.value = 'rejected';
    return;
  }
  activeStatus = status;
  activeBoundary = networkSpeedBoundary;
  bindPreparationReset();
  // Get Assistant status
  const statusCookie = readCookie(AI_STATUS_COOKIE_NAME);
  // Exit preparation process if status is set to 'rejected'.
  if (statusCookie === 'rejected') {
    status.value = 'rejected';
    return;
  }
  // Exit preparation process if status is set to 'finished'
  if (statusCookie === 'finished') {
    status.value = 'finished';
    return;
  }

  const networkSpeed = await resolveNetworkSpeed();
  if (networkSpeed > networkSpeedBoundary && activeStatus.value !== 'finished' && activeStatus.value !== 'rejected') {
    // Set synchronously - a deferred `initialized` can overwrite `finished` when assets are cached.
    status.value = 'initialized';
    writeCookie(AI_STATUS_COOKIE_NAME, 'initialized', { path: '/' });
    // Get module options
    const { debug, assistant } = toValue(useOptions());
    // Set files list to fetch within the preparation process.
    // These files (content and models), as their weights can/should be downloaded in the background.
    // Thanks to that User will be able to use the Assistant immediately (when ready, or faster).
    const files = [
      {
        path: `${paths.data}/${fileNames[debug?.compression ? 'content' : 'contentCompressed']}${timestamp}`,
        cacheName: CACHE_STORE['content'],
      },
      {
        path: `${paths.data}/${fileNames[debug?.compression ? 'vectors' : 'vectorsCompressed']}${timestamp}`,
        cacheName: CACHE_STORE['vectors'],
      },
      {
        path: `${paths.models}/${models[(assistant?.embedding?.model || 'e5') as keyof typeof models]}/onnx/model_quantized.onnx`,
        cacheName: CACHE_STORE['modelEmbed'],
      },
    ] as PreparationFile[];
    if (assistant?.model?.type === 'local') {
      files.push({
        path: `${paths.models}/search/onnx/model_quantized.onnx`,
        cacheName: CACHE_STORE['modelSearch'],
      });
    }
    // Try to fetch assistant assets
    try {
      await Promise.all(
        files.map(async ({ path, cacheName, options }) => await resolveFetch(path, cacheName, options)),
      );
      status.value = 'finished';
      writeCookie(AI_STATUS_COOKIE_NAME, status.value, { path: '/' });
    } catch (error) {
      status.value = 'rejected';
      writeCookie(AI_STATUS_COOKIE_NAME, 'rejected', { path: '/' });
      console.warn(`${loggerTag}Preparation failed |`, error);
    }
  } else {
    status.value = 'rejected';
    writeCookie(AI_STATUS_COOKIE_NAME, 'rejected', { path: '/' });
  }
}
/**
 * Binds a Mac/Win hard-reset (custom) shortcut that clears the assistant status cookie and re-runs preparation.
 *
 * Mac: Cmd+Alt+R. Windows: Ctrl+Alt+R.
 *
 * @internal
 */
function bindPreparationReset(): void {
  if (isResetBound || typeof document === 'undefined') return;
  isResetBound = true;
  globalThis.document.addEventListener('keydown', (event) => {
    const keyCombo = (event.metaKey || event.ctrlKey) && event.altKey && event.code === 'KeyR';
    if (!keyCombo) return;
    if (!activeStatus) return;
    event.preventDefault();
    deleteCookie(AI_STATUS_COOKIE_NAME);
    activeStatus.value = null;
    void resolvePreparation(activeStatus, activeBoundary);
  });
}
