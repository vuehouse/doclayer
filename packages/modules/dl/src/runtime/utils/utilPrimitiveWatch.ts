import type { Primitive } from '@vuehouse/dl/types';

/** Watch function callback. */
type Callback = (newValue: Primitive, oldValue: Primitive) => void;

/**
 * `utilPrimitiveWatch` utility function
 *
 * Watches a primitive value and calls a function when it changes.
 *
 * @param value - The value to watch
 * @returns An object with the current value, a setter, and a watch function.
 * @example
 * ```ts
 * const value = utilPrimitiveWatch('Hello, world!');
 * value.get(); // 'Hello, world!'
 * value.set('Hello, universe!');
 * value.watch((newValue, oldValue) => {
 *   console.log(`Value changed from ${oldValue} to ${newValue}`);
 * });
 * ```
 */
export default function utilPrimitiveWatch(value: Primitive) {
  let current = value;
  const listeners: Callback[] = [];

  return {
    get() {
      return current;
    },
    set(newValue: Primitive) {
      if (newValue !== current) {
        const oldValue = current;
        current = newValue;
        listeners.forEach((callback) => callback(newValue, oldValue));
      }
    },
    watch(callback: Callback) {
      listeners.push(callback);
      // Automatically unwatch function
      return () => this.unwatch(callback);
    },
    unwatch(callback: Callback) {
      const index = listeners.indexOf(callback);
      // Check if the function is in the listeners array
      if (index !== -1) listeners.splice(index, 1);
      return this;
    },
  };
}
