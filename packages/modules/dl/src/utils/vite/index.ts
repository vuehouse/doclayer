import { default as muteWarnsPlugin } from './plugins/muteWarns';
import { default as excludeVirtualsPlugin } from './plugins/excludeVirtuals';
import { default as initializeConfigPlugin } from './plugins/initializeConfig';
import { default as resolveConflictsPlugin } from './plugins/resolveConflicts';
import { default as wrapTablePlugin } from './plugins/wrapTable';

import type { ModuleOptions } from '@vuehouse/dl/types';
import type { Plugin } from 'vite';

export const plugins = (moduleOptions?: ModuleOptions): Plugin[] => {
  return [
    initializeConfigPlugin(),
    excludeVirtualsPlugin(),
    resolveConflictsPlugin(),
    muteWarnsPlugin(moduleOptions),
    wrapTablePlugin(),
  ];
};
