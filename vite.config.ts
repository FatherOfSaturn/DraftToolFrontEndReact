import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: '0.0.0.0',
    port: 5180,
    proxy: {
      // The frontend defaults its WebSocket base to the page origin. Forward
      // `/ws` to the backend so dev works without a separate VITE_WS_BASE_URL
      // (and without mixed-content issues behind HTTPS tunnels).
      '/ws': {
        target: 'http://localhost:8080',
        ws: true,
        changeOrigin: false,
      },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    clearMocks: true,
  },
});
