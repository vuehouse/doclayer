import {
  useComponentUi,
  useContentGuard,
  useCurrentInstance,
  useSlotsParser,
  utilCastItem,
  utilLogger,
  utilLogMessage,
} from '#imports';
import { ref } from 'vue';

import type { SlotOutput, UiRecord, UiResolvedRecord } from '@vuehouse/dl/types';
import type { Ref } from 'vue';

/**
 * Keys for the slots.
 */
type SlotKeys = 'ui';

/**
 * `useUiExtender` composable
 *
 * Extends the UI of a component with the UI defined in the `ui` slot.
 *
 * @param ui - UI of the component.
 * @param slots - Slots of the component, passed manually from the child component - UiWrapper as it's the main consumer.
 * @returns Extended UI.
 */
export default async function useUiExtender<UI extends UiRecord<string, string>>(
  ui: UI,
): Promise<UiResolvedRecord<UI>> {
  const { resolveUi } = useComponentUi();
  // Get the current component Instance
  const { $instance } = useCurrentInstance();
  // Retrieve the slots object from the parent component instance, accounting for both devtoolsRawSetupState
  // (Nuxt Devtools) and direct slots access. If the parent defines slots via defineSlots, they are available
  // on devtoolsRawSetupState; otherwise, use the direct slots property.
  const slots = ($instance?.parent as any)?.devtoolsRawSetupState?.slots ?? ($instance?.parent as any)?.slots;
  if (!slots) utilLogger.warn(utilLogMessage(['No slots found in the parent component', 'useUiExtender', 'doclayer']));
  const parsedSlots = ref<SlotOutput<SlotKeys>>({ ui: undefined });
  // Parse component slots, using the slots from the component parent (if exists), otherwise use the slots from the component.
  useSlotsParser<SlotKeys>(slots || {}, utilCastItem<Ref<SlotOutput<SlotKeys>>>(parsedSlots));
  const resolvedUi = await resolveUi(parsedSlots.value!['ui'] || {}, ui);
  return useContentGuard(
    !resolvedUi,
    {
      source: 'useUiExtender',
      message: 'No UI found in the slots',
    },
    () => resolvedUi,
  ) as UiResolvedRecord<UI>;
}
