import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS, EXTTextureWebP } from '@gltf-transform/extensions'
import { meshopt, prune } from '@gltf-transform/functions'
import { MeshoptEncoder } from 'meshoptimizer'
import fs from 'node:fs'
import { collect } from './geometry.js'
import './retrofit.js'
import './tyres.js'
import './trim.js'
import { execFileSync } from 'node:child_process'
const ultra = Boolean(process.env.ULTRA)
const file = ultra ? 'public/ultra/df904.glb' : 'public/df904-hd.glb'
const directory = process.argv[2] || '.build/meshy'
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder })
const d = await io.read('.build/tractor.glb'),
  root = d.getRoot(),
  buf = root.listBuffers()[0]
const nodes = Object.fromEntries(root.listNodes().map((v) => [v.getName(), v.getMesh()])),
  materials = Object.fromEntries(root.listMaterials().map((v) => [v.getName(), v]))
materials.sidewall = d
  .createMaterial('sidewall')
  .setBaseColorFactor([0.043, 0.044, 0.045, 1])
  .setMetallicFactor(0.01)
  .setRoughnessFactor(0.68)
materials.rubber.setBaseColorFactor([0.022, 0.023, 0.024, 1]).setRoughnessFactor(0.68)
materials.tread ??= d.createMaterial('tread')
materials.tread.setBaseColorFactor([0.03, 0.031, 0.032, 1]).setRoughnessFactor(0.722).setDoubleSided(true)
const groups = JSON.parse(fs.readFileSync(directory + '/groups.json'))
for (const [name] of groups) {
  if (!nodes[name]) continue
  for (const p of nodes[name].listPrimitives()) p.dispose()
}
const motor = [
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
      if (id === 'seat' || id === 'steering') {
        x -= 0.191
        y += 0.026
      }
      if (/^(front|rear)/.test(id)) {
        const front = id.startsWith('front'),
          s = id.includes('L') ? 1 : -1,
          factor = front ? 1.041 : 1.028
        x = (x - (front ? -1.15 : 1.202)) * factor + (front ? -1.143 : 1.216)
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
function add(id, m, pos, norm, idx, uv) {
  const p = d
    .createPrimitive()
    .setMaterial(m)
    .setAttribute('POSITION', attr('VEC3', pos))
    .setAttribute('NORMAL', attr('VEC3', norm))
    .setIndices(attr('SCALAR', idx))
  if (uv) p.setAttribute('TEXCOORD_0', attr('VEC2', uv))
  nodes[id].addPrimitive(p)
}
for (const { name, mat, geo } of collect()) {
  if (name.endsWith('Tire')) {
    const pos = geo.attributes.position
    for (let i = 0; i < pos.count; i++) {
      let y = pos.getY(i)
      pos.setY(i, Math.max(y, 0))
    }
  }
  if (!materials[mat]) throw new Error('Material ' + mat)
  add(name, materials[mat], geo.attributes.position.array, geo.attributes.normal.array, geo.index.array)
}
function texture(key) {
  return d
    .createTexture(key)
    .setImage(fs.readFileSync(directory + '/' + key + '.jpg'))
    .setMimeType('image/jpeg')
}
const base = texture('color'),
  normal = texture('normal'),
  mr = texture('mr')
const paints = {}
function paint(key) {
  if (paints[key]) return paints[key]
  const m = (paints[key] = d.createMaterial(key).setBaseColorTexture(base).setDoubleSided(true))
  m.setMetallicRoughnessTexture(mr)
    .setNormalTexture(normal)
    .setNormalScale(0.59)
    .setMetallicFactor(0.42)
    .setRoughnessFactor(1.085)
  if (key === 'Tire') m.setMetallicFactor(0).setBaseColorFactor([0.48, 0.49, 0.51, 1]).setNormalScale(0.86)
  if (key === 'window')
    m.setAlphaMode('BLEND')
      .setDoubleSided(false)
      .setBaseColorFactor([0.79, 0.871, 0.912, 0.34])
      .setMetallicFactor(0.064)
      .setRoughnessFactor(0.55)
      .setNormalScale(0.065)
  if (key === 'mudguard')
    m.setBaseColorFactor([0.084, 0.091, 0.103, 1]).setMetallicFactor(0.23).setNormalScale(0.28)
  if (key === 'frame') m.setMetallicFactor(0.21)
  return m
}
for (const [name, count] of groups) {
  if (name.includes('Tire') || ['air', 'airpipe', 'exhaust'].includes(name)) continue
  const b = fs.readFileSync(directory + '/' + name + '.bin')
  const inp = new Float32Array(b.buffer, b.byteOffset, count * 8),
    pos = new Float32Array(count * 3),
    norm = new Float32Array(count * 3),
    uv = new Float32Array(count * 2)
  for (let i = 0; i < count; i++) {
    pos.set(inp.subarray(i * 8, i * 8 + 3), i * 3)
    norm.set(inp.subarray(i * 8 + 3, i * 8 + 6), i * 3)
    uv.set(inp.subarray(i * 8 + 6, i * 8 + 8), i * 2)
  }
  const idx = new Uint32Array(b.buffer, b.byteOffset + 32 * count, b.byteLength / 4 - 8 * count)
  const m = paint(
    name.includes('Tire')
      ? 'Tire'
      : name === 'window'
        ? 'window'
        : name.startsWith('fender')
          ? 'mudguard'
          : ['hood', 'cab', 'roof'].includes(name)
            ? 'body'
            : 'frame',
  )
  add(name === 'window' ? 'cab' : name, m, pos, norm, idx, uv)
}
for (const m of Object.values(paints)) m.setRoughnessFactor(Math.min(1, m.getRoughnessFactor()))
root.listScenes()[0].setName('Dongfeng DF904 • Studio')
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
      if (mat === 'window') continue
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
      mat === 'body'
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
// Keep the high-quality source maps in the heavy release. The base build uses WebP.
if (!ultra || process.env.DRAFT) {
  d.createExtension(EXTTextureWebP).setRequired(true)
  for (const t of root.listTextures())
    t.setImage(fs.readFileSync(directory + '/' + t.getName() + '.webp')).setMimeType('image/webp')
}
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
