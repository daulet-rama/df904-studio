import { part, box, cyl, group, rod, ring, lathe, label, surface, tau, pi, sin, cos } from '../geometry.js'
import {
  axis,
  band,
  bolt,
  hex,
  thread,
  clamp,
  conduit,
  at,
  bellows,
  ferrule,
  route,
  sleeve,
} from './fittings.js'
part('hose')
const hose = conduit(
  'hoseRubber',
  [
    [-1.351, 1.52, -0.171],
    [-1.286, 1.52, -0.171],
    [-1.245, 1.527, -0.18],
    [-1.185, 1.552, -0.188],
    [-1.124, 1.551, -0.185],
    [-1.085, 1.531, -0.173],
    [-1.069, 1.487, -0.147],
    [-1.069, 1.434, -0.12],
  ],
  0.032,
  72,
  18,
)
// Hollow EPDM elbow with dark inner lining, layered ends and raised mould marks.
sleeve(hose, 'belt', 1, 0, 116, () => 0.025, 64)
for (const t of [0, 1]) at(hose, t, () => band('hoseRubber', 0.03205, 0.002, 0, 0.00033, 80, 0.025))
for (const t of [0.012, 0.136, 0.844, 0.988])
  at(hose, t, () => band('graphite', 0.03255, 0.002, 0, 0.00027, 76, 0.03))
for (const t of [0.25, 0.273, 0.737])
  at(hose, t, () => band('rubber', 0.03246, 0.003, 0, 0.0005, 76, 0.031))
for (let j = 0; j < 9; j++) {
  const l = 'EPDM   13'[j]
  if (l === ' ') continue
  const u = 0.397 + j * 0.021
  const v = hose.getPointAt(u),
    d = hose.getTangentAt(u)
  label('alloy', l, [v.x, v.y + 0.002, v.z + 0.0321], 0.0061, 0.0004, [0, 0, Math.atan2(d.y, d.x)], 0)
}
for (const [key, t] of [
  ['clip', 0.078],
  ['clipEnd', 0.928],
]) {
  part(key)
  at(hose, t, () => clamp(0.032, 0.017, key === 'clip' ? 0.94 : 0.105))
}
part('radiator')
cyl('metal', [-1.338, 1.52, -0.171], 0.0245, 0.105, 'x', 56)
for (let s of [-1, 1]) {
  const side = s > 0 ? 'z' : '-z'
  for (let j = 0; j < 4; j++) {
    let y = 1.048 + j * 0.142
    bolt([-1.405, y, 0.338 * s], side, 0.014, 'metal', true)
    box('steel', [-1.407, y, 0.326 * s], [0.081, 0.05, 0.016], 0.007)
  }
  // Folded fin sheets, front and back, stand proud of the dark core.
  for (let j = 0; j < 34; j++) {
    const rows = []
    for (let i = 0; i < 110; i++) {
      const y = 1.01 + i * 0.00438,
        x = -1.411 + s * 0.067,
        z = -0.275 + j * 0.016 + (i % 2) * 0.014
      rows.push([
        [x, y, z],
        [x - 0.005 * s, y, z],
      ])
    }
    surface('metal', rows)
  }
}
for (let i = 0; i < 11; i++) bolt([-1.455, 1.572, -0.273 + 0.054 * i], 'y', 0.0065, 'metal', true)
part('cooler')
for (const s of [-1, 1]) {
  const a = [-1.555, 1.398, s * 0.249]
  axis(a, 'y', () => {
    hex('brass', 0.024, 0.022, -0.002)
    band('metal', 0.017, 0.014, 0.026)
  })
  const c = conduit(
    'pipe',
    [
      [-1.384, 0.97, 0.33 * s],
      [-1.307, 0.951, 0.325 * s],
      [-1.26, 0.933, 0.34 * s],
    ],
    0.0109,
  )
  ferrule(c, 0.438, 0.011, -1)
}
part('filter')
group([-0.315, 0.982, 0.337], [0, 0, 0], () => {
  for (let j = 0; j < 31; j++)
    group([0, 0, 0], [0, pi - 0.57 + j * 0.036, 0], () => {
      const w = 0.0006 * (1 + ((j * 11) % 5) * 0.71)
      box('iron', [0, -0.008, 0.07928], [w, 0.037, 0.00054])
    })
  for (const s of [-1, 1])
    group([0, 0, 0], [0, s * 1.37, 0], () => {
      for (let j = 0; j < 6; j++)
        box('blueDark', [0, 0.011 - j * 0.007, 0.07928], [j === 0 ? 0.054 : 0.044, 0.0019, 0.00055])
    })
  ring('silver', [0, 0.111, 0], 0.079, 0.0028, 'y', 92)
})
part('filterDisk')
group([-0.315, 0.982, 0.337], [0, 0, 0], () => {
  band('alloy', 0.076, 0.007, 0.113, 0.0012, 96, 0.021)
  ring('rubber', [0, 0.118, 0], 0.067, 0.005, 'y', 88, 16)
  band('steel', 0.029, 0.027, 0.101, 0.001, 80, 0.021)
  ring('silver', [0, 0.118, 0], 0.024, 0.0028, 'y', 80, 12)
  // Internal raised thread runs on the bore.
  thread(0.0196, 0.0028, 0.024, 0.091, 'metal', 64)
  for (let j = 0; j < 8; j++) {
    const x = 0.047 * sin((tau * j) / 8),
      z = 0.047 * cos((tau * j) / 8)
    ring('metal', [x, 0.117, z], 0.01, 0.0016, 'y', 32, 8)
    cyl('black', [x, 0.1166, z], 0.0094, 0.0008, 'y', 36)
    cyl('black', [x, 0.1093, z], 0.0094, 0.0008, 'y', 36)
  }
  ring('black', [0, 0.105, 0], 0.051, 0.005, 'y', 72)
})
part('pleats')
group([-0.315, 0.982, 0.337], [0, 0, 0], () => {
  for (const y of [-0.095, 0.083]) {
    band('metal', 0.068, 0.011, y, 0.001, 72, 0.026)
    ring('steel', [0, y, 0.0], 0.066, 0.0025, 'y', 84)
  }
  band('iron', 0.028, 0.174, -0.007, 0.0007, 64, 0.025)
  for (let j = 0; j < 76; j++) {
    const row = (a, r) => [
      [r * sin(a), -0.09, r * cos(a)],
      [r * sin(a), 0.08, r * cos(a)],
    ]
    const a = (tau * j) / 76,
      b = (tau * (j + 0.5)) / 76
    surface('cellulose', [row(a, 0.031), row(b, 0.066)])
    surface('cellulose', [row(b, 0.066), row(a + tau / 76, 0.031)])
    rod('paperEdge', ...row(b, 0.066), 0.00069, 7)
  }
  for (let j = 0; j < 12; j++)
    group([0, 0, 0], [0, (tau * j) / 12, 0], () => {
      for (let i = 0; i < 10; i++) cyl('black', [0, -0.081 + 0.016 * i, 0.025], 0.004, 0.0004, 'z', 12)
    })
  for (let s of [-1, 1]) ring('paperEdge', [0, s * 0.052, 0], 0.066, 0.0013, 'y', 86)
})
