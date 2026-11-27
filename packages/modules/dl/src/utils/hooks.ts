import { Hookable } from 'hookable';

/** Sets module internal hooks */
type Hooks = {
  // 'dl:modules-start': () => void;
  'dl:modules-done': () => void;
};

// Create a hookable instance to define the internal hooking system
export const hooks = new Hookable<Hooks>();
