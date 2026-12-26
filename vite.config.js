import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' makes the built site work at any GitHub Pages address, whatever the repo is called.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: { outDir: 'dist', assetsDir: 'assets', chunkSizeWarningLimit: 900 }
});
