// Build the overview and the full-resolution assemblies from the SAME baked model.
// Intact nodes stay in the overview only. Every proxy has one lossless replacement.
import { Document, NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS, EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions'
import { compactPrimitive, copyToDocument, prune } from '@gltf-transform/functions'
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { gzipSync } from 'node:zlib'
import assert from 'node:assert/strict'
import { parts } from '../src/catalog.js'

const packages = {
  diesel: ['engine'],
  electrics: ['loom', 'plug'],
  fuel: ['pump', 'injectors'],
  pulley: ['alternator', 'starter', 'compressor'],
  filter: ['filter', 'pleats', 'filterDisk', 'fastener', 'washer'],
  cooling: ['radiator', 'cap', 'fan', 'hose', 'clip', 'clipEnd', 'cooler', 'oilLines', 'shields'],
  linkage: parts.hitch.nodes.filter((n) => n !== 'hydraulics' && n !== 'topPin' && n !== 'hook'),
  hydraulics: ['hydraulics'],
  front: [
    'frontLTire',
    'frontRTire',
    'frontRHub',
    'frontLHub',
    'frontRRim',
    'frontLRim',
    'frontRDisk',
    'frontLDisk',
    'tubeFR',
    'tubeFL',
  ],
  rear: [
    'rearLTire',
    'rearRTire',
    'rearRHub',
    'rearLHub',
    'rearRRim',
    'rearLRim',
    'rearRDisk',
    'rearLDisk',
    'tubeBR',
    'tubeBL',
  ],
  masses: Array.from({ length: 8 }, (_, i) => 'mass' + (i < 4 ? 'L' : 'R') + (i % 4)),
  gearbox: parts.gearbox.nodes,
  frame: ['axle', 'drive', 'brakes', 'chassis', 'controls'],
  exterior: ['steps', 'exhaust', 'airpipe', 'tank', 'tools', 'wings', 'fenderL', 'fenderR'],
  cabin: ['cab', 'roof', 'doorL', 'doorR', 'steering', 'seat'],
}
const owner = new Map(Object.entries(packages).flatMap(([group, list]) => list.map((id) => [id, group])))
assert.equal(owner.size, Object.values(packages).flat().length)
const exterior = new Set(['front', 'rear', 'exterior', 'cabin'])
const visible = new Set(['linkage', 'hydraulics', 'frame', 'masses', 'gearbox'])
function simplify(node) {
  const id = node.getName(),
    group = owner.get(id)
  if (!group) return
  const tyre = id.endsWith('Tire')
  const skin = exterior.has(group) || group === 'masses'
  const keep = tyre ? 0.34 : skin ? 0.28 : visible.has(group) ? 0.13 : 0.05
  const error = (skin ? 0.004 : visible.has(group) ? 0.01 : 0.018) / node.getScale()[0]
  for (const prim of node.getMesh().listPrimitives()) {
    const indices = prim.getIndices()
    if (indices.getCount() < 240) continue
    const coords = Float32Array.from(prim.getAttribute('POSITION').getArray(), (v) => v / 32767)
    const normal = prim.getAttribute('NORMAL')
    const normals = Float32Array.from(normal.getArray(), (v) => v / 32767)
    const weight = skin ? 0.011 : 0.001
    const [lod] = MeshoptSimplifier.simplifyWithAttributes(
      Uint32Array.from(indices.getArray()),
      coords,
      3,
      normals,
      3,
      [weight, weight, weight],
      null,
      Math.max(24, Math.floor((indices.getCount() * keep) / 3) * 3),
      error,
      ['ErrorAbsolute', 'Prune'],
    )
    if (lod.length >= indices.getCount()) continue
    if (lod.length < 3) {
      if (node.getMesh().listPrimitives().length > 1) prim.dispose()
      continue
    }
    prim.setIndices(indices.clone().setArray(lod))
    compactPrimitive(prim)
    const compact = prim.getAttribute('NORMAL')
    prim.setAttribute(
      'NORMAL',
      compact.clone().setArray(Int8Array.from(compact.getArray(), (v) => Math.round((v * 127) / 32767))),
    )
    if (prim.getAttribute('POSITION').getCount() < 65535)
      prim.getIndices().setArray(Uint16Array.from(prim.getIndices().getArray()))
  }
}
function sameGeometry(source, copy) {
  assert.deepEqual(copy.getMatrix(), source.getMatrix())
  const expected = source.getMesh().listPrimitives(),
    actual = copy.getMesh().listPrimitives()
  assert.equal(actual.length, expected.length)
  for (let i = 0; i < actual.length; i++) {
    const a = actual[i],
      b = expected[i]
    assert.equal(a.getMaterial().getName(), b.getMaterial().getName())
    for (const key of b.listSemantics())
      assert.deepEqual(a.getAttribute(key).getArray(), b.getAttribute(key).getArray())
    // Meshopt can rotate the three indices within a triangle without changing its winding.
    const x = a.getIndices().getArray(),
      y = b.getIndices().getArray()
    assert.equal(x.length, y.length)
    for (let j = 0; j < x.length; j += 3) {
      if (x[j] === y[j] && x[j + 1] === y[j + 1] && x[j + 2] === y[j + 2]) continue
      if (x[j] === y[j + 1] && x[j + 1] === y[j + 2] && x[j + 2] === y[j]) continue
      if (x[j] === y[j + 2] && x[j + 1] === y[j] && x[j + 2] === y[j + 1]) continue
      throw Error(
        'Triangle mismatch: ' + source.getName() + ' ' + x.slice(j, j + 3) + ' vs ' + y.slice(j, j + 3),
      )
    }
  }
}

export async function packageGeometry(path) {
  await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready])
  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder })
  const original = await io.read(path)
  const nodes = new Map(
    original
      .getRoot()
      .listNodes()
      .map((n) => [n.getName(), n]),
  )
  const files = new Map(),
    manifest = {}
  function compress(name, bytes, folder = 'geometry') {
    const packed = gzipSync(bytes, { level: 8 }),
      chunks = []
    const step = 384 * 1024
    for (let i = 0; i < packed.length; i += step) {
      const data = packed.subarray(i, i + step)
      const hash = createHash('sha256').update(data).digest('hex').slice(0, 18)
      const file = folder + '/' + name + '-' + hash + '.bin'
      files.set(file, data)
      chunks.push([file, data.length])
    }
    return { chunks, size: packed.length }
  }
  const lighting = compress('softboxes', readFileSync('public/softboxes.hdr'), 'lighting')
  let faces = 0,
    total = 0
  for (const [name, ids] of Object.entries({ overview: [...nodes.keys()], ...packages })) {
    const doc = new Document(),
      scene = doc.createScene()
    const originals = ids.map((id) => {
      assert(nodes.has(id), id)
      return nodes.get(id)
    })
    const copies = copyToDocument(doc, original, originals)
    for (const node of originals) {
      const copy = copies.get(node)
      scene.addChild(copy)
      if (name === 'overview') simplify(copy)
    }
    if (name === 'overview')
      await doc.transform(prune({ keepAttributes: true, keepLeaves: true, keepSolidTextures: true }))
    doc.createExtension(KHRMeshQuantization).setRequired(true)
    doc.createExtension(EXTMeshoptCompression).setRequired(true)
    const bytes = await io.writeBinary(doc)
    const check = await io.readBinary(bytes)
    assert.equal(check.getRoot().listNodes().length, ids.length)
    let tris = 0
    for (const node of check.getRoot().listNodes()) {
      const id = node.getName()
      assert(ids.includes(id) && node.getMesh()?.listPrimitives().length)
      const count = node
        .getMesh()
        .listPrimitives()
        .reduce((sum, p) => sum + p.getIndices().getCount() / 3, 0)
      tris += count
      if (name !== 'overview' || !owner.has(id)) {
        sameGeometry(nodes.get(id), node)
        faces += count
      }
    }
    const { chunks, size } = compress(name, bytes)
    total += size
    manifest[name] = { chunks, nodes: name === 'overview' ? [] : ids }
    console.log('DF904', name, tris, 'triangles,', Math.ceil(size / 1000), 'kB')
  }
  console.log('DF904 full resolution:', faces, 'triangles, incl. overview', total, 'bytes')
  return { manifest, files, lighting }
}
