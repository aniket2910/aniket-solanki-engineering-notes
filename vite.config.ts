import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { trackerApi } from './server/vitePlugin.ts';

// `base: './'` keeps the build portable: any static host, any sub-path.
export default defineConfig({
  plugins: [react(), tailwindcss(), trackerApi()],
  base: './',
  resolve: {
    alias: {
      '@content': fileURLToPath(new URL('./content', import.meta.url)),
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: { port: 5180 },
});
