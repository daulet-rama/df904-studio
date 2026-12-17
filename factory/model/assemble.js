import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { meshopt, prune } from '@gltf-transform/functions'
import { MeshoptEncoder } from 'meshoptimizer'
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
const ultra = true,
  file = 'public/df904.glb'
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder })
const d = await io.read('.build/tractor.glb'),
  root = d.getRoot(),
  buf = root.listBuffers()[0]
const nodes = Object.fromEntries(root.listNodes().map((v) => [v.getName(), v.getMesh()])),
  materials = {}
const motor = [
  'shields',
  'compressor',
  'oilLines',
  'loom',
  'plug',
  'pump',
  'injectors',
  'starter',
  'fastener',
  'washer',
  'clip',
  'clipEnd',
  'filterDisk',
  'pleats',
  'engine',
  'alternator',
  'filter',
  'cooler',
  'fan',
  'radiator',
  'cap',
  'hose',
]
for (const [id, m] of Object.entries(nodes)) {
  for (const p of m.listPrimitives()) {
    const a = p.getAttribute('POSITION'),
      v = []
    for (let i = 0; i < a.getCount(); i++) {
      let [x, y, z] = a.getElement(i, v)
      if (motor.includes(id)) {
        x = x * 0.862 - 0.131
        y = y * 0.968 + 0.014
        z = z * 0.792
      }
      if (/^(front|rear)/.test(id) && !id.endsWith('Tire')) {
        const front = id.startsWith('front'),
          s = id.includes('L') ? 1 : -1,
          factor = front ? 1.041 : 1.028
        x = (x - (front ? -1.15 : 1.202)) * factor + (front ? -1.143 : 1.209)
        y = (y - (front ? 0.568 : 0.794)) * factor + (front ? 0.57 : 0.755)
        z = (z - s * (front ? 0.845 : 0.838)) * (front ? 1.121 : 1.1) + s * (front ? 0.864 : 0.804)
      }
      a.setElement(i, [x, y, z])
      if (ultra && motor.includes(id)) {
        const normal = p.getAttribute('NORMAL'),
          n = normal.getElement(i, [])
        n[0] /= 0.862
        n[1] /= 0.968
        n[2] /= 0.792
        const len = Math.hypot(...n) || 1
        normal.setElement(
          i,
          n.map((t) => t / len),
        )
      }
    }
  }
}
const attr = (type, data) => d.createAccessor().setType(type).setArray(data).setBuffer(buf)
if (!process.env.DRAFT) {
  const positions = [],
    normals = [],
    indices = [],
    parts = []
  let off = 0
  for (const [name, mesh] of Object.entries(nodes)) {
    if (name.startsWith('weight') || name === 'pin') continue
    for (const p of mesh.listPrimitives()) {
      const mat = p.getMaterial().getName()
      if (mat === 'glass') continue
      const v = p.getAttribute('POSITION').getArray()
      const n = p.getAttribute('NORMAL').getArray()
      positions.push(Buffer.from(v.buffer, v.byteOffset, v.byteLength))
      normals.push(Buffer.from(n.buffer, n.byteOffset, n.byteLength))
      const ix = Uint32Array.from(p.getIndices().getArray(), (k) => k + off)
      indices.push(Buffer.from(ix.buffer))
      parts.push({ p, off, count: v.length / 3, mat, name })
      off += v.length / 3
    }
  }
  const raw = Buffer.concat([
    Buffer.from(new Int32Array([off, indices.reduce((a, b) => a + b.length / 12, 0)]).buffer),
    ...positions,
    ...normals,
    ...indices,
  ])
  console.log('AO vertices', off)
  execFileSync('g++', ['-O3', '-ffast-math', '-fopenmp', 'model/ambient.cpp', '-o', '.build/ambient'])
  const ao = execFileSync('.build/ambient', [], { input: raw, maxBuffer: 95000000 })
  for (const { p, off, count, mat, name } of parts) {
    const c = new Uint8Array(count * 3)
    const weight =
      mat === 'body' || mat === 'blue'
        ? 0.55
        : mat === 'frame'
          ? 0.77
          : ultra && motor.includes(name)
            ? ['pleats', 'washer', 'fastener', 'filterDisk'].includes(name)
              ? 0.39
              : 0.731
            : 0.88
    for (let i = 0; i < count; i++) {
      const shadow = ao.readFloatLE(4 * (off + i))
      const a = 1 - weight * (1 - shadow)
      c.fill(Math.round(a * 255), 3 * i, 3 * i + 3)
    }
    p.setAttribute('COLOR_0', attr('VEC3', c).setNormalized(true))
  }
}
await d.transform(prune())
let faces = 0
for (const node of root.listNodes()) {
  const count = node
    .getMesh()
    .listPrimitives()
    .reduce((sum, p) => sum + p.getIndices().getCount() / 3, 0)
  faces += count
  console.log(node.getName(), count)
}
console.log('faces', faces)
await io.write('.build/real.glb', d)
await MeshoptEncoder.ready
await d.transform(
  meshopt({
    encoder: MeshoptEncoder,
    level: 'medium',
    quantizePosition: 16,
    quantizeNormal: 13,
    quantizeTexcoord: 16,
  }),
)
await io.write(file, d)
console.log(fs.statSync(file).size, root.listNodes().length)
