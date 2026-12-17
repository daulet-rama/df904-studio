import {
  part,
  group,
  box,
  ring,
  lathe,
  cyl,
  rod,
  tube,
  ball,
  panel,
  label,
  surface,
  pi,
  tau,
  sin,
  cos,
} from './geometry.js'
import { axis, band, bolt, hex, thread, clamp, conduit, at, bellows, ferrule } from './ultra/fittings.js'
// Parts book pp. 120–131. Reference axes from the rear elevation on brochure page 10.
import { V } from './geometry.js'
const pt = (a, b, t) =>
  V(...a)
    .lerp(V(...b), t)
    .toArray()
function shaft(a, b, r, m = 'iron') {
  const l = V(...a).distanceTo(V(...b))
  axis(
    a,
    V(...b)
      .sub(V(...a))
      .toArray(),
    () => {
      cyl(m, [0, l * 0.5, 0], r, l, 'y', 32)
      for (let k of [0.08, 0.92]) band('steel', r * 1.13, r * 0.62, l * k, 0.002)
    },
  )
}
function eye(p, r = 0.047) {
  lathe(
    'casting',
    p,
    [
      [0.56 * r, -r * 0.46],
      [0.91 * r, -r * 0.46],
      [r, -r * 0.35],
      [r, r * 0.35],
      [0.91 * r, r * 0.46],
      [0.56 * r, r * 0.46],
      [0.56 * r, -r * 0.46],
    ],
    'z',
    48,
  )
  lathe(
    'metal',
    p,
    [
      [0.34 * r, -r * 0.61],
      [0.49 * r, -r * 0.61],
      [0.64 * r, -r * 0.26],
      [0.64 * r, r * 0.26],
      [0.49 * r, r * 0.61],
      [0.34 * r, r * 0.61],
      [0.34 * r, -r * 0.61],
    ],
    'z',
    40,
  )
}
function pin([x, y, z], s = 1, w = 0.12) {
  cyl('metal', [x, y, z], 0.015, w, 'z', 32)
  cyl('steel', [x, y, z - s * (w / 2 - 0.005)], 0.023, 0.012, 'z', 32)
  cyl('alloy', [x, y, z + s * (w / 2 - 0.019)], 0.022, 0.004, 'z', 32)
  const u = z + s * (w / 2 - 0.009)
  rod('silver', [x, y - 0.027, u], [x, y + 0.024, u], 0.0026)
  ring('silver', [x, y + 0.026, u], 0.016, 0.0025, 'x', 24)
}
function adjust(a, b, r) {
  const l = V(...b).distanceTo(V(...a))
  axis(
    a,
    V(...b)
      .sub(V(...a))
      .toArray(),
    () => {
      cyl('steel', [0, l * 0.5, 0], r * 0.57, l, 'y', 28)
      for (const t of [0.18, 0.69]) {
        thread(r * 0.55, 0.005, l * 0.13, l * t, 'metal', 18)
        hex('steel', r * 1.08, 0.027, l * (t < 0.3 ? 0.291 : 0.71))
      }
      cyl('iron', [0, l * 0.5, 0], r, 0.382 * l, 'y', 32)
      for (const t of [0.32, 0.68]) band('casting', r * 1.08, 0.021, t * l, 0.002)
      rod('steel', [-0.057, l * 0.43, 0], [0.057, l * 0.43, 0], 0.007)
      for (let j of [-1, 1]) cyl('metal', [j * 0.057, l * 0.43, 0], 0.009, 0.012, 'x', 20)
      cyl('brass', [0, l * 0.57, r], 0.006, 0.014, 'z', 6)
    },
  )
}
part('lift')
box('casting', [1.357, 1.06, 0], [0.519, 0.294, 0.555], 0.044, undefined, 3)
box('iron', [1.358, 1.209, 0], [0.535, 0.028, 0.563], 0.012)
cyl('iron', [1.537, 1.178, 0], 0.084, 0.782, 'z', 48)
for (let s of [-1, 1]) {
  for (let i = 0; i < 8; i++) {
    let x = 1.131 + 0.06 * i
    box('steel', [x, 1.053, 0.275 * s], [0.017, 0.245, 0.037], 0.008)
    bolt([x, 1.221, 0.25 * s], 'y', 0.012, 'steel')
  }
  let a = [1.527, 1.162, s * 0.321],
    b = [1.851, 1.307, s * 0.321],
    c = [1.711, 0.529, s * 0.348]
  panel(
    'casting',
    [
      [1.48, 1.113],
      [1.565, 1.098],
      [1.868, 1.271],
      [1.884, 1.322],
      [1.835, 1.354],
      [1.504, 1.239],
    ],
    s * 0.321,
    0.056,
    0.008,
  )
  for (const p of [a, b]) {
    cyl('iron', p, p === a ? 0.081 : 0.05, 0.084, 'z', 40)
    bolt([p[0], p[1], s * 0.368], s === 1 ? 'z' : '-z', 0.025, 'steel')
  }
  part(s > 0 ? 'ramL' : 'ramR')
  const d = [1.627, 0.647, s * 0.233],
    e = [1.717, 1.235, s * 0.253]
  shaft(d, pt(d, e, 0.72), 0.057, 'casting')
  shaft(pt(d, e, 0.72), e, 0.028, 'chrome')
  for (let p of [d, e]) {
    eye(p)
    pin(p, s)
  }
  for (let i = 0; i < 4; i++) {
    const off = [0.043 * cos((tau * i) / 4 + 0.785), 0, 0.043 * sin((tau * i) / 4 + 0.785)]
    let ex = (p) => p.map((x, j) => x + off[j])
    rod('metal', ex(pt(d, e, 0.03)), ex(pt(d, e, 0.7)), 0.006)
  }
  box('iron', [1.561, 0.653, s * 0.235], [0.188, 0.09, 0.137], 0.013)
  part(s > 0 ? 'linkL' : 'linkR')
  const root = [1.345, 0.534, 0.303 * s],
    end = [2.18, 0.617, 0.415 * s]
  for (const p of [root, end]) eye(p, 0.059)
  group(root, [0, -s * 0.133, 0.099], () => {
    panel(
      'iron',
      [
        [0.032, -0.039],
        [0.259, -0.057],
        [0.527, -0.048],
        [0.806, -0.032],
        [0.806, 0.036],
        [0.453, 0.054],
        [0.148, 0.045],
        [0.032, 0.035],
      ],
      0,
      0.044,
      0.006,
    )
    box('casting', [0.444, 0, 0], [0.572, 0.071, 0.05], 0.009)
    for (let i = 0; i < 3; i++) cyl('black', [0.45 + i * 0.047, 0, 0], 0.011, 0.052, 'z', 24)
  })
  pin(root, s, 0.136)
  part(s > 0 ? 'rodL' : 'rodR')
  let low = pt(root, end, 0.453)
  adjust(low, b, 0.032)
  for (const j of [-1, 1]) rod('iron', [low[0], low[1], low[2] + j * 0.034], pt(low, b, 0.164), 0.015, 16)
  for (let p of [low, b]) pin(p, s, 0.134)
  let base = [1.336, 0.454, s * 0.511],
    target = pt(root, end, 0.689)
  box('casting', base, [0.116, 0.112, 0.066], 0.015)
  shaft(base, pt(base, target, 0.64), 0.024)
  rod('metal', pt(base, target, 0.64), target, 0.013)
  for (let t of [0.1, 0.47, 0.91]) pin(pt(base, target, t), s, 0.078)
  pin(target, s, 0.131)
  part('lift')
}
part('toplink')
// Parked vertically under the rear screen, as seen from behind.
const low = [1.686, 1.032, 0],
  high = [1.786, 1.626, 0]
adjust(low, high, 0.034)
for (const p of [low, high]) eye(p, 0.051)
for (let s of [-1, 1]) {
  box('iron', [1.636, 1.032, 0.042 * s], [0.183, 0.14, 0.024], 0.01)
  for (let j = 0; j < 3; j++) cyl('black', [1.692, 0.99 + 0.04 * j, s * 0.043], 0.013, 0.027, 'z', 24)
}
part('topPin')
pin(low, 1, 0.168)
part('pto')
for (const [x, r, l, m] of [
  [1.577, 0.138, 0.14, 'casting'],
  [1.66, 0.118, 0.045, 'iron'],
  [1.693, 0.086, 0.022, 'steel'],
  [1.713, 0.056, 0.031, 'iron'],
  [1.78, 0.024, 0.141, 'metal'],
])
  cyl(m, [x, 0.808, 0], r, l, 'x', 64)
for (let i = 0; i < 8; i++) {
  let a = (i * pi) / 4
  bolt([1.688, 0.808 + cos(a) * 0.098, sin(a) * 0.098], 'x', 0.011)
  group([1.782, 0.808, 0], [a, 0, 0], () => box('steel', [0, 0.024, 0], [0.129, 0.008, 0.009], 0.002))
}
ring('iron', [1.805, 0.808, 0], 0.024, 0.003, 'x')
part('drawbar')
for (let s of [-1, 1]) {
  box('steel', [1.706, 0.923, s * 0.105], [0.246, 0.023, 0.024], 0.007)
  box('casting', [1.706, 0.855, s * 0.106], [0.244, 0.132, 0.014], 0.004)
  const hole = (x, y, r) =>
    Array.from({ length: 24 }, (_, i) => [x + cos((tau * i) / 24) * r, y + sin((tau * i) / 24) * r])
  panel(
    'iron',
    [
      [1.525, 0.416],
      [1.739, 0.416],
      [1.769, 0.456],
      [1.769, 0.666],
      [1.56, 0.738],
    ],
    s * 0.09,
    0.029,
    0.003,
    [0, 1, 2, 3].map((i) => hole(1.699, 0.465 + 0.061 * i, 0.016)),
  )
  for (let i = 0; i < 4; i++)
    bolt([1.61, 0.445 + i * 0.072, s * 0.11], s === 1 ? 'z' : '-z', 0.017, 'metal')
  if (s === 1)
    for (let j = 0; j < 2; j++) box('steel', [1.82, 0.483 + j * 0.107, 0], [0.27, 0.027, 0.144], 0.009)
}
for (let y of [0.526, 0.588]) pin([1.699, y, 0], 1, 0.29)
part('hook')
cyl('metal', [1.908, 0.533, 0], 0.023, 0.24, 'y', 40)
cyl('steel', [1.908, 0.652, 0], 0.032, 0.018)
ring('metal', [1.906, 0.683, 0], 0.03, 0.006, 'z', 40)
rod('silver', [1.854, 0.447, 0], [1.954, 0.447, 0], 0.004)
part('hydraulics')
// Valve bank, six couplers and separate supply and return plumbing.
box('iron', [1.557, 1.39, -0.271], [0.206, 0.12, 0.355], 0.009)
for (let i = 0; i < 3; i++) {
  const z = -0.161 - 0.079 * i
  box('casting', [1.605, 1.456, z], [0.173, 0.179, 0.075], 0.011)
  for (let j = 0; j < 2; j++) {
    let y = 1.418 + j * 0.081
    axis([1.685, y, z], 'x', () => {
      hex('metal', 0.034, 0.025, 0.01)
      cyl('metal', [0, 0.057, 0], 0.024, 0.087, 'y', 32)
      for (let k = 0; k < 4; k++) band('silver', 0.029, 0.006, 0.051 + 0.01 * k, 0.001)
      band('black', 0.024, 0.015, 0.096)
      band('metal', 0.029, 0.005, 0.102)
      cyl('iron', [0, 0.099, 0], 0.019, 0.015)
    })
    let c = conduit(
      'hoseRubber',
      [
        [1.61, y + 0.042, z],
        [1.613, 1.581, z],
        [1.724 + 0.028 * j, 1.577, z - 0.033],
        [1.783 + 0.038 * j, 1.383, z - 0.035],
        [1.75 + 0.041 * j, 1.224, z - 0.096],
        [1.538, 1.12, z - 0.04],
      ],
      0.012,
      16,
    )
    for (let t of [0.153, 0.38, 0.9]) ferrule(c, t, 0.012, 1)
  }
}
for (let s of [-1, 1]) {
  for (let j = 0; j < 2; j++) {
    const z = s * (0.24 + 0.039 * j)
    const c = conduit(
      j ? 'pipe' : 'belt',
      [
        [1.643, 1.439, -0.27],
        [1.666, 1.347, z],
        [1.605, 1.181, z * 1.29],
        [1.736, 1.063, z * 1.28],
        [1.751, 0.835 + j * 0.092, z],
        [1.681, 0.791 + j * 0.111, z],
      ],
      0.011,
    )
    for (let t of [0.19, 0.367, 0.921]) ferrule(c, t, 0.011, 1)
  }
}
