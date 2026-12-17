// Engine coordinates in metres, prior to registration to the tractor frame.
// A single path drives the sleeve, connector, clips and changes of section.
import * as T from 'three'
import { V, mesh, group, box, cyl, lathe, ring, rod, label, pi, tau, cos, sin } from '../geometry.js'

const up = V(0, 1, 0)
export function axis(p, d, fn) {
  const dir =
    typeof d === 'string'
      ? { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1], '-x': [-1, 0, 0], '-y': [0, -1, 0], '-z': [0, 0, -1] }[
          d
        ]
      : d
  group(p, new T.Quaternion().setFromUnitVectors(up, V(...dir).normalize()), fn)
}
export const route = (pts) => new T.CatmullRomCurve3(pts.map((a) => V(...a)))
export function at(c, t, cb) {
  axis(c.getPointAt(t).toArray(), c.getTangentAt(t).toArray(), cb)
}
export function sleeve(c, m, start, end, n, profile, segments = 32) {
  const frames = c.computeFrenetFrames(n, false)
  const p = [],
    idx = []
  for (let i = 0; i <= n; i++) {
    let u = i / n,
      t = start + u * (end - start),
      r = profile(u, i),
      center = c.getPointAt(t)
    // Reproject the normal for short sub-ranges on bent pipes.
    const v = c.getTangentAt(t)
    let b = V().crossVectors(v, frames.normals[i]).normalize()
    let a = V().crossVectors(b, v)
    for (let j = 0; j < segments; j++) {
      const theta = (tau * j) / segments
      p.push(
        ...center
          .clone()
          .addScaledVector(a, r * cos(theta))
          .addScaledVector(b, r * sin(theta))
          .toArray(),
      )
      if (i) {
        const oa = (i - 1) * segments + j,
          ob = (i - 1) * segments + ((j + 1) % segments)
        idx.push(oa, ob, oa + segments, oa + segments, ob, ob + segments)
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setIndex(idx)
  mesh(m, g)
}
export function conduit(m, pts, r, segments = 24, k = 10) {
  const c = route(pts)
  mesh(m, new T.TubeGeometry(c, pts.length * k, r, segments, false))
  return c
}
export function bellows(c, r, from = 0, to = 1, count = 40, mat = 'belt', depth = 0.19, n = 24) {
  sleeve(c, mat, from, to, 6 * count, (_, i) => r * (1 + depth * [0, 0.09, 0.83, 1, 0.83, 0.09][i % 6]), n)
}
export function band(mat, r, h, y = 0, b = 0.00065, n = 40, inner = r * 0.79) {
  const l = y - h * 0.5,
    u = y + h * 0.5,
    k = Math.min(h * 0.3, b)
  lathe(
    mat,
    [0, 0, 0],
    [
      [inner, l],
      [r - k, l],
      [r - k * 0.24, l + k * 0.24],
      [r, l + k],
      [r, u - k],
      [r - k * 0.24, u - k * 0.24],
      [r - k, u],
      [inner, u],
      [inner, l],
    ],
    'y',
    n,
  )
}
export function thread(r, pitch, length, start, m = 'silver', res = 48) {
  // Helical ridge with root, two flanks and flattened crest, continuous through all turns.
  const steps = Math.round((length / pitch) * res),
    p = [],
    f = []
  for (let i = 0; i <= steps; i++) {
    const a = (tau * i) / res,
      y = start + (i * pitch) / res
    const height = Math.min(1, (i / res) * 2, ((steps - i) / res) * 2) * 0.607 * pitch
    for (const [h, dy] of [
      [-0.03, -0.42],
      [1, -0.072],
      [1, 0.072],
      [-0.03, 0.42],
    ]) {
      const q = r + h * height
      p.push(q * cos(a), y + dy * pitch, -q * sin(a))
    }
    if (i)
      for (let j = 0; j < 3; j++) {
        let a = i * 4 + j
        f.push(a - 4, a, a + 1, a - 4, a + 1, a - 3)
      }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setIndex(f)
  g.computeVertexNormals()
  const flat = g.toNonIndexed()
  flat.computeVertexNormals()
  mesh(m, flat)
}
export function hex(m, r, h, y = 0, detail = false) {
  const p = [],
    tri = []
  // Facets cut by a circular chamfer, with a small fillet along each vertical corner.
  const N = detail ? 12 : 4
  for (let j = 0; j < 6; j++) {
    const a = (tau * (j + 0.5)) / 6
    for (let i = 0; i <= N; i++) {
      const angle = ((i / N - 0.5) * tau) / 6
      const rad = (r * 0.8660254) / cos(angle),
        v = cos(a + angle),
        w = -sin(a + angle)
      for (const [q, hf] of [
        [0.81, 0],
        [rad / r, 0.115],
        [rad / r, 0.85],
        [0.839, 0.994],
        [0.81, 1],
        [0, 1],
      ]) {
        p.push(q * r * v, y + h * hf, q * r * w)
      }
      if (i)
        for (let b = 0; b < 5; b++) {
          const k = p.length / 3 - 6 + b
          tri.push(k - 6, k, k + 1, k - 6, k + 1, k - 5)
        }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setIndex(tri)
  const flat = g.toNonIndexed()
  flat.computeVertexNormals()
  mesh(m, flat)
}
export function bolt(p, d, r = 0.01, m = 'silver', socket = false) {
  axis(p, d, () => {
    band('steel', r * 1.21, r * 0.22, 0, 0.00044, 20)
    hex(m, r, r * 0.74, r * 0.1)
    if (socket) {
      cyl('iron', [0, r * 0.845, 0], r * 0.49, r * 0.03, 'y', 6)
      cyl('black', [0, r * 0.86, 0], r * 0.389, r * 0.032, 'y', 6)
    } else {
      cyl('metal', [0, r * 0.83, 0], r * 0.51, r * 0.046, 'y', 20)
      for (let j = 0; j < 3; j++)
        group([0, 0, 0], [0, (j * tau) / 3, 0], () =>
          box(m, [0, r * 0.86, r * 0.345], [r * 0.078, r * 0.052, r * 0.226]),
        )
    }
  })
}
export function ferrule(c, t, r, sign = 1) {
  at(c, t, () =>
    group([0, 0, 0], [sign < 0 ? pi : 0, 0, 0], () => {
      band('metal', 1.26 * r, 2.6 * r, 0, r * 0.101, 28)
      for (let i = -1; i <= 1; i++) band('silver', 1.32 * r, 0.205 * r, i * r * 0.83, r * 0.047, 30)
      cyl('steel', [0, r * 1.66, 0], r * 0.95, r * 1.2, 'y', 26)
      hex('brass', 1.54 * r, 1.53 * r, r * 1.9)
      band('alloy', r * 1.39, r * 0.37, r * 3.53, r * 0.077, 28)
    }),
  )
}
export function clamp(r, wide = 0.015, angle = 0) {
  group([0, 0, 0], [0, angle, 0], () => {
    band('silver', r + 0.0016, wide, 0, 0.00036, 72, r - 0.00038)
    for (const s of [-1, 1]) ring('alloy', [0, wide * 0.46 * s, 0], r + 0.0014, 0.00043, 'y', 72, 6)
    for (let i = 0; i < 62; i++)
      group([0, 0, 0], [0, (tau * i) / 62, 0], () =>
        box('steel', [0, 0, r + 0.00161], [0.00142, wide * 0.59, 0.00022], 0, [0, 0, 0.18]),
      )
    box('metal', [0.001, 0, r + 0.004], [0.032, wide * 1.28, 0.007], 0.0023)
    cyl('alloy', [0, 0, r + 0.008], 0.0066, 0.028, 'x', 40)
    cyl('steel', [0, 0, r + 0.008], 0.0041, 0.045, 'x', 36)
    axis([0, 0, r + 0.008], 'x', () => {
      thread(0.0041, 0.00195, 0.04, -0.022, 'metal', 25)
      band('silver', 0.007, 0.002, 0.019, 0.00044)
      hex('silver', 0.0066, 0.0058, 0.02, true)
    })
    box('iron', [0.02581, 0, r + 0.008], [0.00015, 0.0011, 0.0096])
  })
}
export function terminal(p, d, r = 0.01) {
  axis(p, d, () => {
    band('black', r * 1.91, 0.009, 0)
    hex('brass', r * 1.46, 0.017, 0.001)
    cyl('metal', [0, 0.024, 0], r, 0.021)
    for (let i = 0; i < 3; i++) band('alloy', r * 1.12, 0.0025, 0.022 + i * 0.004)
  })
}
