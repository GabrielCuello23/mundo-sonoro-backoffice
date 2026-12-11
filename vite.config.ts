import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [react()],
  base: process.env.VITE_BASE_PATH
    ? `${process.env.VITE_BASE_PATH.replace(/\/$/, '')}/`
    : '/',
  resolve: {
    alias: { '@': path.resolve(rootDir, 'src') },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/node_modules/')) {
            if (/recharts|d3-|victory-vendor/.test(id)) return 'charts';
            if (/react-dom|\/react\/|scheduler|react-router/.test(id)) return 'react-vendor';
            if (/lucide-react/.test(id)) return 'icons';
          }
        },
      },
    },
  },
  server: {
    port: 5173,
  },
});
