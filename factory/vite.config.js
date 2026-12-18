import { defineConfig } from 'vite'
import { rmSync } from 'node:fs'
import { resolve } from 'node:path'
import { packageGeometry } from './model/packages.js'

export default defineConfig(async () => {
  const { manifest, files, lighting } = await packageGeometry('public/df904.glb')
  return {
    base: './',
    define: {
      __GEOMETRY__: JSON.stringify(manifest),
      __LIGHT_MAP__: JSON.stringify(lighting.chunks),
    },
    plugins: [
      {
        name: 'df904-geometry',
        configureServer(server) {
          server.middlewares.use((req, res, next) => {
            const bytes = files.get(req.url.slice(1))
            if (!bytes) return next()
            res.setHeader('Content-Type', 'application/octet-stream')
            res.end(bytes)
          })
        },
        buildStart() {
          if (this.meta.watchMode) return
          for (const [fileName, source] of files) this.emitFile({ type: 'asset', fileName, source })
        },
        writeBundle({ dir }) {
          for (const path of ['df904.glb', 'softboxes.hdr', 'studio.hdr'])
            rmSync(resolve(dir, path), { force: true })
        },
      },
    ],
    build: {
      outDir: '../docs/factory',
      emptyOutDir: true,
      chunkSizeWarningLimit: 560,
      rollupOptions: { output: { manualChunks: { icons: ['lucide'], three: ['three'] } } },
    },
  }
})
