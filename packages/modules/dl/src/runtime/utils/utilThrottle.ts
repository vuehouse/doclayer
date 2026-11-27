import { ref, type Ref } from 'vue';

import type { Function as ThrottleFunction } from '@vuehouse/dl/types';

// Cache throttle states for each original function
const throttleStates = new WeakMap<ThrottleFunction, boolean>();
/**
 * `utilThrottle` utility function
 *
 * Executes a function immediately, then blocks further executions until the specified timeout has passed.
 * This is useful for actions that should happen once but not be repeated in quick succession.
 *
 * IMPORTANT: This implementation preserves throttle state even if the function is wrapped multiple times.
 *
 * @param callback - Function to throttle.
 * @param pending - Ref to track pending state.
 * @param timeout - Hold period in milliseconds.
 * @template Callback - Type of the callback function.
 * @returns Throttled function that executes immediately once, then waits.
 * @example
 * ```ts
 * const throttled = utilThrottle(() => {
 *   console.log('Hello, world!');
 * }, 1000);
 * throttled();
 * ```
 */
export default function utilThrottle<Callback extends ThrottleFunction>(
  callback: Callback,
  pending: Ref<boolean> = ref(false),
  timeout: number = 1000,
): { callback: Callback; pending?: Ref<boolean> } {
  return {
    callback: ((...args: any[]) => {
      pending.value = true;
      // Get current throttle state for this callback
      const isOnHold = throttleStates.get(callback) || false;
      if (!isOnHold) {
        callback(...args);
        // Prevent further calls during hold
        throttleStates.set(callback, true);
        // Reset hold after timeout
        setTimeout(() => {
          throttleStates.delete(callback);
          pending.value = false;
        }, timeout);
      }
    }) as Callback,
    pending,
  };
}
