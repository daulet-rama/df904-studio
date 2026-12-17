// Count uncompressed response bodies. Gallery shots and the comparison model
// are included in this ceiling even though the browser fetches them on demand.
import { readFileSync, statSync, readdirSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { MeshoptDecoder } from 'meshoptimizer'
import { parts, powertrain } from '../../src/catalog.js'
import { separate } from '../../src/separate.js'
import { ultra } from '../../src/ultra.js'
assert(ultra, 'Run with ULTRA=1')
const index = readFileSync('docs/ultra.html', 'utf8')
const htmlAssets = Array.from(index.matchAll(/(?:href|src)="\.\/([^"]+)"/g), (m) => m[1])
const fonts = readdirSync('docs/assets')
  .filter((k) => k.endsWith('.woff2'))
  .map((f) => 'assets/' + f)
const common = [
  'ultra.html',
  ...htmlAssets,
  ...fonts,
  'kazkioti.png',
  'softboxes.hdr',
  'ultra/df904.glb',
  'ultra/ground.png',
  'ultra/contacts.png',
]
const all = [
  ...common,
  'baseline.glb',
  'previous.png',
  ...['overview', 'engine', ...Object.keys(parts)].flatMap((k) => [
    'ultra/thumb/' + k + '.webp',
    'ultra/stills/' + k + '.webp',
  ]),
]
const bytes = (names) => [...new Set(names)].reduce((n, f) => n + statSync('docs/' + f).size, 0)
console.log('Initial upper bound:', bytes(common), 'Total including comparison and gallery:', bytes(all))
assert(bytes(all) < 100000000)
const atlas = JSON.parse(readFileSync('src/contact-ultra.json', 'utf8'))
await MeshoptDecoder.ready
const root = (
  await new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({ 'meshopt.decoder': MeshoptDecoder })
    .read('docs/ultra/df904.glb')
).getRoot()
const groups = Object.fromEntries(root.listNodes().map((n) => [n.getName(), n]))
for (const [id, spec] of Object.entries(parts)) {
  assert(atlas[id])
  if (spec.split) assert(atlas[id + 'Split'])
  for (const key of spec.nodes) {
    assert(groups[key]?.getMesh(), key + ' is missing')
    if (spec.split) assert(separate(id, key).toArray().every(Number.isFinite))
  }
}
const count = (keys) =>
  keys.reduce(
    (n, k) =>
      n +
      groups[k]
        .getMesh()
        .listPrimitives()
        .reduce((c, p) => c + p.getIndices().getCount() / 3, 0),
    0,
  )
console.log(
  'Selectable assemblies',
  Object.keys(parts).length,
  'GLB groups',
  Object.keys(groups).length,
  'triangles',
  count(Object.keys(groups)),
  'powertrain',
  count(powertrain),
)
