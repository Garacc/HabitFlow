import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  // CRITICAL for HBuilderX / File Protocol:
  // Sets paths to be relative (e.g., "./assets/index.js") instead of absolute ("/assets/index.js")
  base: './', 
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
  }
});