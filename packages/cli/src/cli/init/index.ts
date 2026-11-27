import { defineCommand } from 'citty';
import { STATIC } from '../../static';
import { init } from './script';

import type { CommandMeta } from 'citty';

const initCommand = defineCommand({
  meta: {
    name: 'init',
    description: 'Clone the DocLayer boilerplate into a new directory',
  },
  args: {
    dir: {
      type: 'positional',
      description: 'Directory to create',
      default: STATIC.NEW_PROJECT_DIRECTORY,
      valueHint: 'dir',
    },
    https: {
      type: 'boolean',
      description: 'Clone over HTTPS instead of SSH',
    },
  },
  run(context) {
    const { args, cmd } = context;
    return init(args, cmd.meta as CommandMeta);
  },
});

export { initCommand };
