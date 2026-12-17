import { defineConfig } from 'vite'
export default defineConfig({
  base: './',
  build: {
    outDir: '../docs/factory',
    emptyOutDir: true,
    rollupOptions: { output: { manualChunks: { icons: ['lucide'], three: ['three'] } } },
  },
})
