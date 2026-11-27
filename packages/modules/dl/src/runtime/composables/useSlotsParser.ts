// @ts-ignore :: TODO: get rid of dependency cycle
import { utilCastItem, utilLogMessage, utilLogger, utilObjectParser } from '#imports';
import { toValue } from 'vue';

import type { Nullable } from '@vuehouse/dl/types';
import type { BundledLanguage } from 'shiki/bundle/web';
import type { Ref, Slot, useSlots } from 'vue';

/** Slot item interface. */
interface SlotItem {
  /** Children of the slot item. */
  children?:
    | {
        default?: Slot;
      }
    | string
    | SlotItem
    | SlotItem[];
  /** Props of the slot item. */
  props?: CodeOutlet;
}
/**
 * Default slot Value after Parsing.
 *
 * @template Value - Value type of the parsed slot string.
 */
export type SlotDefault<Value extends string = string> = Record<'default', Value>;
/**
 * Slot Output Value (dynamic) after Parsing.
 *
 * @template Keys - Keys of the slots to parse.
 */
export type SlotOutput<Keys extends string, T = string | undefined> = Record<Keys, T extends string ? string : T>;
/** Slot Output Value with Code (dynamic) after Parsing. */
export type CodeOutlet = {
  /** Code extracted from the slot. */
  code: string;
  /** Language of the extracted code. */
  lang: BundledLanguage;
  /**
   * Language of the extracted code.
   *
   * @remarks Used to satisfy slot parsing interface.
   * @deprecated Use `lang` instead.
   * @private
   */
  language?: BundledLanguage;
};
/**
 * Code Outlet Record.
 *
 * @template Keys - Keys of the slots to parse.
 * @template ExtractCode - Whether to extract code from props.
 */
export type CodeOutletRecord<Keys extends string, ExtractCode extends boolean = false> = Record<
  Keys,
  Nullable<ExtractCode extends true ? CodeOutlet[] : string>
>;
type CodeOutletRecordRef = Ref<CodeOutletRecord<string, true>>;

// TODO [next]: consider of using the option for that
const MAX_RECURSION_DEPTH = 20;
/**
 * `useSlotParser` composable
 *
 * Parses a component slots and returns a value as a string(s).
 *
 * @param slots - Slots to parse.
 * @param output - Parsed slots Ref object (output).
 * @param extractCode - Whether to extract code from props (default: false).
 * @template Keys - Keys of the slots to parse (to be more type safety).
 * @returns The parsed slots.
 */
// TODO: add config instead of arguments (for extractCode)
export default function useSlotsParser<Keys extends string = string>(
  slots: ReturnType<typeof useSlots>,
  output: Ref<CodeOutletRecord<Keys, typeof extractCode>>,
  extractCode: boolean = false,
) {
  // TODO [next]: fix types on return
  return Object.entries(toValue(slots)).forEach(([key, slot]) => slotParser(key, slot!, output, extractCode));
}
/**
 * Parses a slot and returns a value of it as a string.
 *
 * @param key - Key (name) of the slot.
 * @param slot - Slot to parse.
 * @param output - Output to store the parsed slot.
 * @param extractCode - Whether to extract code from slot.
 * @param depth - Current recursion depth (internal use only).
 * @returns The parsed slot.
 */
export function slotParser(
  key: string,
  slot: Slot,
  output: Ref<Record<string, Nullable<string | CodeOutlet[]>>>,
  extractCode: boolean,
  depth = 0,
): Nullable<void> {
  // Check if the recursion depth is too deep
  if (depth >= MAX_RECURSION_DEPTH) {
    utilLogger.warn(
      utilLogMessage([
        'Maximum recursion depth reached, check whether all components have proper syntax or unintended recursive slot usage',
        'useSlotParser',
        'doclayer',
      ]),
    );
    return undefined;
  }
  // Try to parse the slot
  try {
    if (slot && typeof slot === 'string') {
      appendToOutput(utilCastItem<Ref<Record<string, string>>>(output), key, slot);
      return;
    }
    // Check if slot is executable
    if (typeof slot === 'function') {
      // Get slot items as an array
      const items = utilCastItem<SlotItem[]>(slot());
      if (!Array.isArray(items)) {
        const serialized = serializeSlotValue(items);
        if (serialized) return appendToOutput(utilCastItem<Ref<Record<string, string>>>(output), key, serialized);
        utilLogger.warn(utilLogMessage(['Slot function does not return an array', 'useSlotParser', 'doclayer']));
        return undefined;
      }
      items.forEach((item: SlotItem) => {
        // Check if the slot item has a code prop; this is used to define the `DlCode` default slot.
        if (extractCode && item.props?.code) {
          const { code, language: lang } = item.props;
          appendToCodeOutput(utilCastItem<CodeOutletRecordRef>(output), key, {
            code,
            lang: lang!,
          });
        } else if (typeof item.children === 'object' && !Array.isArray(item.children) && item.children) {
          // Named slots such as `#title` live next to `default`. Reading only `default` drops the whole node.
          Object.entries(item.children).forEach(([slotName, nestedSlot]) => {
            if (slotName === '_' || typeof nestedSlot !== 'function') return;
            slotParser(key, nestedSlot, output, extractCode, depth + 1);
          });
        } else if (typeof item.children === 'string' && item.children) {
          appendToOutput(utilCastItem<Ref<Record<string, string>>>(output), key, item.children);
        } else {
          const serialized = serializeSlotValue(item.children ?? item);
          if (serialized) appendToOutput(utilCastItem<Ref<Record<string, string>>>(output), key, serialized);
        }
      });
      // Keep the slot name so the node still renders - component `vnode` can have no flat text.
      if (output.value && items.length && !(key in output.value)) output.value[key] = '';
    }
  } catch (error) {
    utilLogger.warn(
      utilLogMessage([`Unable to parse slots. ${utilCastItem<Error>(error).message}`, 'useSlotParser', 'doclayer']),
    );
    return undefined;
  }
}
/**
 * Serializes a slot vnode tree to its text content.
 *
 * @param value - Slot vnode, vnode list, or text.
 * @param depth - Current recursion depth.
 * @returns Serialized text, or an empty string when the value has none.
 * @example
 * ```ts
 * serializeSlotValue([{ children: 'Title' }, { children: [{ children: 'Body' }] }]);
 * ```
 */
function serializeSlotValue(value: unknown, depth = 0): string {
  if (depth >= MAX_RECURSION_DEPTH || value == null || typeof value === 'boolean' || typeof value === 'function') {
    return '';
  }
  if (typeof value === 'string' || typeof value === 'number') return String(value);
  if (Array.isArray(value)) {
    return value
      .map((item) => serializeSlotValue(item, depth + 1))
      .filter(Boolean)
      .join(' ');
  }
  if (typeof value === 'object' && 'children' in value) return serializeSlotValue(value.children, depth + 1);
  return '';
}
/**
 * Cleans a final slot string.
 *
 * @param string - String to clean.
 * @returns Cleaned string.
 */
function cleanSlotString(string: string): string {
  if (!string || typeof string !== 'string') return '';
  return string
    .replace(/undefined/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}
/**
 * Appends a value to the output (final slot string).
 *
 * @param output - Output to store the parsed slot.
 * @param key - Key of the slot.
 * @param value - Value to append to the output.
 */
function appendToOutput(output: Ref<Record<string, string>>, key: string, value: string) {
  if (!output.value) return;
  const _output = (!output.value[key]?.startsWith('$') && output.value[key]) || '';
  const update = cleanSlotString(value);
  output.value[key] = _output ? `${_output} | ${update}` : update;
}
/**
 * Collects slot code output as an array.
 *
 * @param output - Output to store the parsed slot.
 * @param key - Key of the slot.
 * @param code - Code to append to the output.
 * @returns Code output array.
 */
function appendToCodeOutput(output: CodeOutletRecordRef, key: string, code: CodeOutlet) {
  if (!output.value) return;
  output.value[key] = [...(output.value[key]?.map((item) => toValue(utilObjectParser(item))) || []), code];
  if (utilCastItem<'$'>(output.value[key][0]) === '$') output.value[key].shift();
}
