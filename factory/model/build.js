import fs from 'node:fs'
import * as T from 'three'
import { Document, NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { MeshoptEncoder } from 'meshoptimizer'
import { collect, parts } from './geometry.js'
import './engine.js'
import './powertrain.js'
import './ultra/block.js'
import './ultra/diesel.js'
import './ultra/loom.js'
import './ultra/cooling.js'
import './ultra/body.js'
import './drive.js'
import './tyres.js'
import './cooler.js'
import './rear.js'
import './cab.js'
import './bonnet.js'
const palette = {
  vinyl: ['15191b', 0.018, 0.4],
  console: ['888e90', 0.08, 0.47],
  handle: ['0055b6', 0.08, 0.292],
  sidewall: ['353638', 0.01, 0.68],
  body: ['0c50b2', 0.34, 0.202],
  navy: ['092453', 0.35, 0.22],
  lens: ['b4deec', 0.36, 0.103],
  mirror: ['b5c3d1', 0.96, 0.06],

  casting: ['24292c', 0.4, 0.477],
  paint: ['151a21', 0.5, 0.301],
  castAl: ['a8a8a3', 0.6, 0.407],
  oxide: ['765e4e', 0.52, 0.493],
  pipe: ['c3c2ba', 0.83, 0.264],
  hoseRubber: ['212327', 0.02, 0.525],
  wireRed: ['bd291c', 0.06, 0.392],
  wireBlue: ['1665a4', 0.04, 0.39],
  amber: ['f1a823', 0.06, 0.39],
  teal: ['297b62', 0.07, 0.42],
  cellulose: ['d59b4a', 0.03, 0.79],
  paperEdge: ['ebb764', 0.03, 0.72],
  blue: ['164aaf', 0.34, 0.232],
  blueDark: ['0b3693', 0.32, 0.29],
  black: ['10141a', 0.06, 0.43],
  iron: ['282d34', 0.49, 0.39],
  steel: ['444d58', 0.64, 0.37],
  metal: ['78838d', 0.75, 0.326],
  silver: ['d4dce5', 0.86, 0.24],
  chrome: ['eeeeec', 0.96, 0.155],
  ivory: ['e3e4e2', 0.3, 0.295],
  white: ['ffffff', 0.12, 0.27],
  rubber: ['2c2d2f', 0.01, 0.71],
  tread: ['323336', 0.01, 0.635],
  glass: ['385468', 0.46, 0.092],
  lamp: ['f2fbff', 0.45, 0.139],
  orange: ['ff8712', 0.25, 0.197],
  red: ['c81612', 0.24, 0.18],
  yellow: ['ffbe2f', 0.27, 0.35],
  leather: ['373a40', 0.03, 0.567],
  copper: ['bc7f4d', 0.67, 0.316],
  motor: ['24262c', 0.6, 0.38],
  brass: ['c28a3a', 0.76, 0.305],
  graphite: ['35373d', 0.22, 0.426],
  enamel: ['e4e6df', 0.24, 0.315],
  alloy: ['a3a6a5', 0.67, 0.427],
  belt: ['14161a', 0, 0.66],
}
const list = collect()
const v = list.reduce((n, { geo: g }) => n + g.attributes.position.count, 0)
let offset = 0,
  ix = []
for (const { geo: g, mat } of list) {
  if (mat !== 'glass') for (let j of g.index.array) ix.push(j + offset)
  offset += g.attributes.position.count
}
console.log(v, 'vertices,', ix.length / 3, 'opaque triangles,', list.length, 'surfaces')
fs.mkdirSync('.build', { recursive: true })
const occlusion = new Float32Array(v).fill(1)
const doc = new Document(),
  buf = doc.createBuffer(),
  scene = doc.createScene('Dongfeng DF904E')
let meshes = {},
  mats = {}
function attr(type, data) {
  return doc.createAccessor().setType(type).setArray(data).setBuffer(buf)
}
offset = 0
for (const { name, mat, geo: g } of list) {
  if (!meshes[name]) {
    const m = (meshes[name] = doc.createMesh(name))
    scene.addChild(doc.createNode(name).setMesh(m))
  }
  const [hex, metal, rough] = palette[mat]
  if (!mats[mat]) {
    const color = new T.Color('#' + hex).toArray()
    const m = (mats[mat] = doc
      .createMaterial(mat)
      .setBaseColorFactor([...color, mat === 'glass' ? 0.3 : 1])
      .setMetallicFactor(metal)
      .setRoughnessFactor(rough)
      .setDoubleSided(true))
    if (mat === 'glass') m.setAlphaMode('BLEND')
    if (mat === 'lamp') m.setEmissiveFactor([0.36, 0.39, 0.42])
  }
  let colors = new Uint8Array(g.attributes.position.count * 3)
  for (let i = 0; i < colors.length / 3; i++) {
    let a = occlusion[offset++]
    colors.fill(Math.round(255 * (mat === 'glass' ? 1 : 0.08 + 0.92 * a)), 3 * i, 3 * i + 3)
  }
  meshes[name].addPrimitive(
    doc
      .createPrimitive()
      .setMaterial(mats[mat])
      .setIndices(attr('SCALAR', g.index.array))
      .setAttribute('POSITION', attr('VEC3', g.attributes.position.array))
      .setAttribute('NORMAL', attr('VEC3', g.attributes.normal.array))
      .setAttribute('COLOR_0', attr('VEC3', colors).setNormalized(true)),
  )
}
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder })
await io.write('.build/tractor.glb', doc)
