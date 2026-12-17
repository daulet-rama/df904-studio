import { defineConfig } from 'vite'
import { createHash } from 'node:crypto'
import { readFileSync, rmSync } from 'node:fs'
import { resolve } from 'node:path'

// Independent, cacheable chunks let slow connections resume without downloading the whole GLB again.
export default defineConfig(({ command }) => {
  const chunks = []
  if (command === 'build') {
    const model = readFileSync('public/df904.glb'),
      step = 512 * 1024
    for (let at = 0; at < model.length; at += step) {
      const source = model.subarray(at, at + step)
      const hash = createHash('sha256').update(source).digest('hex').slice(0, 18)
      chunks.push({ fileName: 'geometry/' + hash + '.bin', source })
    }
  }
  return {
    base: './',
    define: {
      __GEOMETRY__: JSON.stringify(chunks.map(({ fileName, source }) => [fileName, source.length])),
    },
    plugins: [
      {
        name: 'df904-geometry',
        apply: 'build',
        buildStart() {
          for (const { fileName, source } of chunks) this.emitFile({ type: 'asset', fileName, source })
        },
        writeBundle({ dir }) {
          rmSync(resolve(dir, 'df904.glb'), { force: true })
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
