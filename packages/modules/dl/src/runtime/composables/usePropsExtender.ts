import { useSlotsParser, useCurrentInstance, utilLogger, utilLogMessage, utilObjectParser } from '#imports';
import { ref } from 'vue';

import type { Primitive } from '@vuehouse/dl/types';

/**
 * `usePropsExtender` composable
 *
 * Automatically updates/overwrites component props by extending them with props from the `props` slot.
 * It's sued along with `DlRenderer` component to pass/overwrite props to the rendered component.
 *
 * Works only:
 * - for `string` props,
 * - with `#props` slot defined in the `.md` component,
 * - with rendered components (with `<ContentRenderer />`) retrieving `:data` property.
 *
 * @returns Updated component props, extending them from the parent's `props` slot.
 * @example
 * ```ts
 * usePropsExtender();
 * ```
 * @example To store the props in a variable.
 * ```ts
 * const props = usePropsExtender();
 * ```
 */
// Check/test for wider variety of props types
export default function usePropsExtender(): Record<string, unknown> | void {
  const { $instance } = useCurrentInstance();
  if (!$instance?.parent) return;

  const { slots, props } = $instance.parent;
  if (slots.props && props) {
    const parsedPropsSlot = ref({ props: undefined });
    useSlotsParser({ props: slots.props }, parsedPropsSlot);
    const slotProps = utilObjectParser<string, Record<string, Primitive>>(parsedPropsSlot.value.props || '{}');
    const slotPropsKeys = Object.keys(slotProps);
    // Use reference to update parent props
    const resolvedProps = utilObjectParser(Object.keys(props).length ? props : $instance?.props || {});
    // Override only Primitive props
    Object.entries(resolvedProps).forEach(([key, value]) => {
      if (key in slotProps && ['string', 'boolean', 'number', 'undefined'].includes(typeof value)) {
        resolvedProps[key] = slotProps[key];
        slotPropsKeys.splice(slotPropsKeys.indexOf(key), 1);
      }
    });
    slotPropsKeys.forEach((key) => {
      utilLogger.warn(
        utilLogMessage([`No props found to be overridden by the ${key} prop`, 'usePropsExtender', 'doclayer']),
      );
    });
  } else if (slots.props && !props) {
    utilLogger.warn(utilLogMessage(['No props slot found in the parent component.', 'usePropsExtender', 'doclayer']));
  }
  return props;
}
