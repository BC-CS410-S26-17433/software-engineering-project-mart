import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    open: true,
  },
  build: {
    // Explicitly opt out of source maps in production builds. The default
    // is already false, but pinning it here makes the choice intentional
    // and stops a future config copy/paste from accidentally shipping the
    // original TypeScript and module structure to end users (information
    // disclosure -- makes reverse engineering and bug-finding trivial).
    sourcemap: false,
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test/setup.ts',
    coverage: {
      provider: 'istanbul',
      reporter: ['text', 'html', 'json-summary'],
    },
  },
});
