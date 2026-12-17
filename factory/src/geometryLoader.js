// Reconstruct the exact exported GLB before passing the buffer to Three.js.
export async function geometryLoader(loader, progress) {
  const chunks = __GEOMETRY__
  if (!chunks.length)
    return loader.loadAsync('./df904.glb', (e) => progress(e.loaded / (e.total || 20421220)))
  const total = chunks.reduce((sum, [, n]) => sum + n, 0)
  const bytes = new Uint8Array(total)
  let cursor = 0,
    offset = 0,
    done = 0
  async function fetchBlock(path, size) {
    for (let i = 0; i < 3; i++) {
      const abort = new AbortController()
      const timer = setTimeout(() => abort.abort(), 20000 + 12000 * i)
      try {
        const res = await fetch('./' + path, { signal: abort.signal, cache: i ? 'reload' : 'default' })
        if (!res.ok) throw Error('HTTP ' + res.status)
        const block = new Uint8Array(await res.arrayBuffer())
        if (block.length !== size) throw Error('Неполный файл модели')
        return block
      } catch (err) {
        if (i === 2) throw err
      } finally {
        clearTimeout(timer)
      }
    }
  }
  async function load() {
    while (cursor < chunks.length) {
      const [path, size] = chunks[cursor++],
        start = offset
      offset += size
      const block = await fetchBlock(path, size)
      bytes.set(block, start)
      done += size
      progress(done / total)
    }
  }
  await Promise.all(Array.from({ length: 5 }, load))
  return loader.parseAsync(bytes.buffer, './')
}
