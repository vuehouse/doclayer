import { utilObjectParser } from '#exports';
import { getCurrentInstance, type ComponentInternalInstance } from 'vue';

import type { Nullable, Prettify } from '@vuehouse/dl/types';
import type { NuxtApp as Nuxt } from '#app/nuxt';

/** Stripped, limited Vue Component instance. */
type StrippedInstance = Prettify<
  Pick<ComponentInternalInstance, 'type' | 'slots' | 'props'> & { __nuxt: Nullable<Nuxt['ssrContext']> }
>;

/**
 * `useCurrentInstance` composable
 *
 * Provides a safe way to access the current component instance along with selected properties and its parent (stripped).
 * Additionally, it can return a safe contextual utility instance if provided.
 *
 * @param utility - (Optional) Composable or function to be returned when the instance is accessible.
 * @template Utility - The type of the utility to return.
 * @returns Safe and stripped Vue Component Instance, with contextual utility if provided.
 * @example
 * ```ts
 * const { $instance, utility: $useAppConfig } = useCurrentInstance(useAppConfig);
 * ```
 */
export default function useCurrentInstance<Utility extends Function>(
  utility?: Utility,
): {
  $instance: Nullable<
    StrippedInstance & {
      parent: Nullable<Omit<StrippedInstance, '__nuxt'>>;
    }
  >;
  utility?: Utility | null;
} {
  const $instance = utilObjectParser(getCurrentInstance());
  return {
    $instance:
      $instance && 'type' in $instance
        ? {
            parent: $instance.parent
              ? {
                  type: $instance.parent.type,
                  slots: $instance.parent.slots,
                  props: $instance.parent.props,
                }
              : undefined,
            type: $instance.type,
            slots: $instance.slots,
            props: $instance.props,
            __nuxt: $instance.appContext?.app?.$nuxt?.ssrContext,
          }
        : undefined,
    utility: $instance && utility,
  };
}
