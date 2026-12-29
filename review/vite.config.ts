import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  base: './',
  publicDir: '../public',
  cacheDir: '../node_modules/.vite-review',
  build: {
    outDir: '../review-dist',
    emptyOutDir: true,
  },
})
