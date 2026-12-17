import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      '#build/doclayer/locale.json': fileURLToPath(new URL('./test/stubs/locale.ts', import.meta.url)),
    },
  },
});
