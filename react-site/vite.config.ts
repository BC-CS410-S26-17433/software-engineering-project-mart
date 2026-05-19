import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    // Bind to loopback only so the dev server is not reachable from other hosts
    // on the LAN (or anything that has bridged access to this machine). If you
    // explicitly need to demo on another device, pass `--host` on the CLI.
    host: '127.0.0.1',
    port: 5173,
    // Fail fast if 5173 is taken rather than silently jumping to a port a
    // teammate may already have running with a different app on it.
    strictPort: true,
    open: true,
  },
  preview: {
    host: '127.0.0.1',
    port: 4173,
    strictPort: true,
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
