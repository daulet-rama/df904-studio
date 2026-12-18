// Each GLB is meshopt encoded, gzip compressed and cut into immutable, hashed blocks.
// Use short requests and preserve finished blocks across retries or changes of selection.
const manifest = __GEOMETRY__
const owner = new Map(
  Object.entries(manifest).flatMap(([name, group]) => group.nodes.map((id) => [id, name])),
)
function createJob(name, chunks = manifest[name].chunks) {
  const blocks = chunks.map(([path, size]) => ({
    path,
    size,
    loaded: 0,
    data: null,
    busy: false,
  }))
  return {
    name,
    blocks,
    size: blocks.reduce((n, b) => n + b.size, 0),
    done: false,
    decoding: false,
    error: null,
  }
}
async function download(block, urgent, notify) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const controller = new AbortController()
    let timer
    const reset = () => {
      clearTimeout(timer)
      timer = setTimeout(() => controller.abort(), 14000 + attempt * 6000)
    }
    reset()
    try {
      const res = await fetch('./' + block.path, {
        signal: controller.signal,
        cache: attempt ? 'reload' : 'force-cache',
        priority: urgent() ? 'high' : 'low',
      })
      if (!res.ok) throw Error('HTTP ' + res.status)
      const reader = res.body.getReader()
      const bytes = new Uint8Array(block.size)
      let offset = 0
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        reset()
        bytes.set(value, offset)
        offset += value.length
        block.loaded = offset
        notify()
      }
      if (offset !== block.size) throw Error('Неполный файл модели')
      block.data = bytes
      return
    } catch (e) {
      block.loaded = 0
      if (attempt === 2 || navigator.onLine === false || !urgent()) throw e
      await new Promise((resolve) => setTimeout(resolve, 350 * (attempt + 1)))
    } finally {
      clearTimeout(timer)
    }
  }
}

async function decompress(job) {
  const packed = new Blob(job.blocks.map((b) => b.data))
  let buffer
  if (typeof DecompressionStream !== 'undefined') {
    const stream = packed.stream().pipeThrough(new DecompressionStream('gzip'))
    buffer = await new Response(stream).arrayBuffer()
  } else {
    const { gunzipSync } = await import('three/addons/libs/fflate.module.js')
    buffer = gunzipSync(new Uint8Array(await packed.arrayBuffer())).buffer
  }
  return buffer
}
async function unpack(job, loader) {
  const { scene } = await loader.parseAsync(await decompress(job), './')
  const ids = manifest[job.name].nodes
  if (
    ids.length &&
    (scene.children.length !== ids.length || !scene.children.every((o) => ids.includes(o.name)))
  )
    throw Error('Неверный состав узла')
  return scene
}

async function fetchInitial(initial, progress, limit) {
  let cursor = 0
  async function worker() {
    while (cursor < initial.blocks.length) {
      const block = initial.blocks[cursor++]
      await download(
        block,
        () => true,
        () => progress(initial.blocks.reduce((n, b) => n + b.loaded, 0) / initial.size),
      )
    }
  }
  await Promise.all(Array.from({ length: limit }, worker))
}
export async function lightingMap(loader) {
  const job = createJob('lighting', __LIGHT_MAP__)
  await fetchInitial(job, () => {}, 2)
  const url = URL.createObjectURL(new Blob([await decompress(job)]))
  try {
    return await loader.loadAsync(url)
  } finally {
    URL.revokeObjectURL(url)
  }
}
export async function geometryLoader(loader, progress) {
  const initial = createJob('overview')
  await fetchInitial(initial, progress, 4)
  const scene = await unpack(initial, loader)
  return { scene, stream: streamAssemblies(loader) }
}

function streamAssemblies(loader) {
  const jobs = Object.keys(manifest)
    .filter((k) => k !== 'overview')
    .map((name) => createJob(name))
  let focus = null,
    active = 0,
    background = false,
    install
  const connection = navigator.connection
  const canPrefetch = () =>
    background &&
    !document.hidden &&
    navigator.onLine !== false &&
    !connection?.saveData &&
    !['slow-2g', '2g'].includes(connection?.effectiveType)

  function notify() {
    if (!focus) return
    const { wanted, onProgress, onReady, onError } = focus
    const failed = wanted.find((j) => j.error)
    if (failed || wanted.every((j) => j.done)) {
      focus = null
      if (failed) onError(failed.error)
      else onReady()
      return
    }
    let size = 0,
      loaded = 0
    for (const job of wanted) {
      size += job.size
      loaded += job.done ? job.size : job.blocks.reduce((n, b) => n + b.loaded, 0)
    }
    onProgress(loaded / size)
  }

  async function decode(job) {
    job.decoding = true
    try {
      const replacement = await unpack(job, loader)
      install(replacement)
      job.done = true
    } catch (e) {
      job.error = e
      for (const block of job.blocks) block.loaded = 0
    } finally {
      for (const block of job.blocks) block.data = null
      job.decoding = false
      notify()
      pump()
    }
  }

  async function next(job, block) {
    active++
    block.busy = true
    try {
      await download(block, () => !!focus?.wanted.includes(job), notify)
    } catch (e) {
      job.error = e
    } finally {
      active--
      block.busy = false
      if (job.blocks.every((b) => b.data)) decode(job)
      notify()
      pump()
    }
  }
  // Background work uses just one slot. A click gets the remaining slots immediately.
  // An already running request is shared with the click, including its partial progress.
  function pump() {
    if (!install || (!focus && !canPrefetch())) return
    const limit = focus ? 5 : 1
    for (const job of focus?.wanted || jobs) {
      if (job.done || job.error || job.decoding) continue
      for (const block of job.blocks) {
        if (active >= limit) return
        if (!block.data && !block.busy) next(job, block)
      }
    }
  }
  return {
    attach(apply) {
      install = apply
      document.addEventListener('visibilitychange', pump)
      connection?.addEventListener?.('change', pump)
      window.addEventListener('online', () => {
        for (const job of jobs) if (!job.done) job.error = null
        pump()
      })
    },
    start() {
      background = true
      pump()
    },
    cancel() {
      focus = null
      pump()
    },
    request(ids, callbacks) {
      const groups = new Set(ids ? ids.map((id) => owner.get(id)) : owner.values())
      const wanted = jobs.filter((j) => !j.done && groups.has(j.name))
      for (const job of wanted) job.error = null
      focus = { wanted, ...callbacks }
      notify()
      pump()
    },
  }
}
