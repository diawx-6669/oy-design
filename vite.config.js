import { defineConfig } from 'vite';
import { resolve } from 'node:path';

export default defineConfig({
  base: process.env.BASE_PATH || './',
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        create: resolve(__dirname, 'create.html'),
        dev: resolve(__dirname, 'dev.html'),
        syrmaq: resolve(__dirname, 'sandbox/syrmaq.html'),
        keste: resolve(__dirname, 'sandbox/keste.html'),
      },
    },
  },
});
