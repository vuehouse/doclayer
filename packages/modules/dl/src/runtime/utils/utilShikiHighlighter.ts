import { default as appConfig } from '#build/doclayer/app.server';
import { utilCastItem } from '#imports';
import { createHighlighter } from 'shiki/bundle/web';

import type { DeepNonNullable, Highlighter, InitialAppConfig } from '@vuehouse/dl/types';

const highlighterInstance = await highlighter();
/**
 * `utilShikiHighlighter` utility function
 *
 * Initializes Shiki highlighter instance (globally, once).
 *
 * @param config - `appConfig.dl.ui` config.
 * @returns Shiki highlighter instance.
 */
export default async function utilShikiHighlighter(
  customConfig?: Highlighter,
): Promise<ReturnType<typeof createHighlighter>> {
  return customConfig ? (await highlighter(customConfig))() : highlighterInstance();
}
/**
 * Sets up Shiki highlighter instance.
 * Implements the custom configuration.
 *
 * @param config - `DlCode` component config.
 * @returns Shiki highlighter instance.
 */
async function highlighter(
  config: Highlighter = utilCastItem<DeepNonNullable<InitialAppConfig>>(appConfig).dl.components['DlCode'][
    'highlighter'
  ],
) {
  const { langs, themes } = config;
  const instance = await createHighlighter({ langs, themes: [themes.light, themes.dark] });
  return () => instance;
}
