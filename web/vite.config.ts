import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Vite config for the MDM web admin.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    host: true,
    proxy: {
      // In dev, proxy API calls to the backend to avoid CORS.
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: 'dist',
    chunkSizeWarningLimit: 1500,
  },
});
