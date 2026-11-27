#!/usr/bin/env node
import { defineCommand, runMain } from 'citty';
import { version } from '../../package.json';
import { initCommand } from './init';

/** Sub commands interface. */
type SubCommands = {
  init: typeof initCommand;
};

// Define base CLI commands
const subCommands = {
  init: initCommand,
} as const satisfies SubCommands;

const main = defineCommand({
  meta: {
    name: 'doclayer',
    version,
    description: 'CLI for DocLayer (doclayer.dev)',
  },
  subCommands,
});

runMain(main);
