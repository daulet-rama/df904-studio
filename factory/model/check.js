import { parts, bookMap } from '../src/catalog.js'
import { separate } from '../src/separate.js'
import { readFileSync as read, existsSync } from 'node:fs'
import assert from 'node:assert/strict'
const glb = read('public/df904.glb')
const model = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)))
const nodes = model.nodes.map((n) => n.name)
const index = JSON.parse(read('public/book/index.json'))
const atlas = JSON.parse(read('src/contact-ultra.json'))
assert.equal(nodes.length, new Set(nodes).size)
assert.equal(index.length, 54)
let positions = 0,
  variants = 0
for (const g of index) {
  assert(existsSync('public/book/' + g.page + '.webp'))
  assert.deepEqual(
    [...new Set(g.rows.map((r) => r[0]))],
    Array.from({ length: g.rows.at(-1)[0] }, (_, i) => i + 1),
  )
  positions += g.rows.at(-1)[0]
  variants += g.rows.length
  for (const r of g.rows) assert(r[2] && r[3] && r[4] > g.page)
}
assert.equal(positions, 1649)
assert.equal(variants, 1677)
for (const [key, s] of Object.entries(parts)) {
  const group = index.find((g) => g.page === bookMap[key])
  if (s.code && !['motor', 'rear', 'front'].includes(key))
    assert(
      group?.rows.some((r) => r[1] && s.code.includes(r[1])),
      key,
    )
  if (process.env.CHECK_BAKE) assert(atlas[key] && (!s.split || atlas[key + 'Split']), key)
  for (const n of s.nodes) {
    assert(nodes.includes(n), key + ':' + n)
    assert(!s.split || separate(key, n).toArray().every(Number.isFinite), key + ':' + n)
  }
}
assert(!model.textures?.length)
assert(glb.length < 100000000)
const count = model.meshes
  .flatMap((s) => s.primitives)
  .reduce((v, p) => v + model.accessors[p.indices].count / 3, 0)
console.log({
  views: Object.keys(parts).length,
  nodes: nodes.length,
  triangles: count,
  compressedBytes: glb.length,
  positions,
  variants,
})
