import { defineConfig } from 'vite';
// base relativa: funciona en cualquier subcarpeta de GitHub Pages (p. ej. /hand-toys/rebobina/)
export default defineConfig({ base: './', build: { outDir: 'dist', chunkSizeWarningLimit: 1500 } });
