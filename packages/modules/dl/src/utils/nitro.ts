// Internal utilities using the module runtime code, dedicated only to the Nitro server actions.
export * from './templates';
export * from './fs';
// Get module dev mode
// TODO: make it global, reusable for all packages
export const DL_DEV = process.env.DL_DEV || process.argv.includes('--dldev');
