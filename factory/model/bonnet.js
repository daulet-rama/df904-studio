// DF904E, brochure pp. 10–13 and exploded view 23. Axes X forward negative, Y up.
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
import { bolt } from './ultra/fittings.js'
const run = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n, i))
const lerp = (a, b, t) => a + (b - a) * t
const mix = (a, b, t) => a.map((x, i) => lerp(x, b[i], t))
const edge = 0.366,
  bottom = 1.044
const crown = (u) => 1.544 + 0.033 * (u / edge) ** 2
// On the original the outer end of the lamp sweeps back into the blue shoulder.
const front = (u, h, d = 0) => [
  -1.638 + 0.047 * ((h - 1.166) / 0.458) ** 2 + 0.153 * (Math.abs(u) / edge) ** 2.45 - d,
  h,
  u,
]
const across = (v) =>
  run(80, (t) => {
    let u = (2 * t - 1) * edge
    return front(u, lerp(bottom, crown(u), v))
  })
part('hood')
surface('body', run(32, across))
const top = (u, t) => {
  const k = Math.abs(u / edge),
    x0 = front(u, crown(u))[0],
    x = lerp(x0, -0.127, t)
  const y =
    crown(u) +
    (1.788 - 0.053 * k ** 3 - crown(u)) * (1 - (1 - t) ** 2.05) +
    0.022 * sin(t * pi) * Math.exp(-3 * t)
  const w = edge + 0.015 * sin(t * pi) - 0.021 * t
  return [x, y, (u / edge) * w]
}
const roof = run(44, (t) => run(80, (s) => top(edge * (s * 2 - 1), t)))
surface('body', roof)
surface(
  'navy',
  roof.map((row) => row.map(([x, y, z]) => [x, y - 0.011, z])),
  true,
)
const last = roof.at(-1)
surface('blueDark', [last, last.map(([x, y, z]) => [x, y - 0.015, z])])
// Upper screen wraps the crown and ends with a sharply swept curve at the sides.
const screen = (s, t, d) => {
  const u = s * 0.287,
    k = Math.abs(s),
    [x, y, z] = top(u, lerp(0.003 + 0.008 * k * k, 0.226 - 0.115 * k ** 2 - 0.077 * k ** 6, t))
  return [x, y + d + 0.003 * (1 - k * k), z]
}
surface(
  'black',
  run(30, (t) => run(80, (v) => screen(2 * v - 1, t, 0.0035))),
)
for (let i = 0; i < 66; i++) {
  const s = -0.981 + (i * 1.962) / 65
  tube(
    'iron',
    run(12, (t) => screen(s, t, 0.0047)),
    0.00096,
    5,
    false,
    1,
  )
}
for (let j = 0; j < 25; j++)
  tube(
    'graphite',
    run(26, (v) => screen(2 * v - 1, j / 24, 0.005)),
    0.00078,
    5,
    false,
    1,
  )
for (const t of [0, 1])
  tube(
    'black',
    run(48, (v) => screen(2 * v - 1, t, 0.005)),
    0.003,
    8,
    false,
    1,
  )
for (const s of [-1, 1]) {
  // A rolled transition connects the wrap-around mask to the deep pressed flanks.
  const low = [
    [0, 1.044],
    [0.07, 1.04],
    [0.131, 1.03],
    [0.153, 0.995],
    [0.163, 0.954],
    [0.3, 0.951],
    [0.347, 1.046],
    [0.405, 1.146],
    [0.487, 1.236],
    [0.54, 1.266],
    [0.71, 1.313],
    [1, 1.404],
  ]
  const side = low
    .flatMap(([t, y], i) =>
      i ? run(4, (u) => [lerp(low[i - 1][0], t, u), lerp(low[i - 1][1], y, u)]).slice(1) : [[t, y]],
    )
    .map(([t, b]) => {
      const [x, h, z] = top(s * edge, t),
        w = 0.406 + 0.033 * sin(pi * t) ** 0.72 - 0.004 * t
      const row = [
        [x, h, z],
        [x + 0.019 * (1 - t), h - 0.009, s * (Math.abs(z) + 0.017)],
        [x + 0.031 * (1 - t), h - 0.027, s * (w - 0.01)],
        [x + 0.038 * (1 - t), h - 0.059, s * (w - 0.002)],
        [x + 0.04 * (1 - t), h - 0.098, s * w],
        [x + 0.04 * (1 - t), h - 0.121, s * (w + 0.001)],
        [x + 0.04 * (1 - t), h - 0.134, s * (w - 0.002)],
        [x + 0.042 * (1 - t), b + 0.078, s * (w - 0.002)],
        [x + 0.043 * (1 - t), b + 0.042, s * (w - 0.005)],
        [x + 0.045 * (1 - t), b + 0.018, s * (w - 0.015)],
        [x + 0.047 * (1 - t), b + 0.004, s * (w - 0.03)],
        [x + 0.048 * (1 - t), b, s * (w - 0.044)],
      ]
      return row
    })
  surface('body', side, s < 0)
  // Match the curved edge of the face even below the lamps.
  const first = side[0]
  const join = first.flatMap((p, i) => (i ? run(24, (t) => mix(first[i - 1], p, t)).slice(1) : [p]))
  const inner = side.map((r) => r.map(([x, y, z], i) => [x, y - (i < 4 ? 0.011 : 0), z - s * 0.011]))
  surface('navy', inner, s > 0)
  surface(
    'body',
    side.map((r, i) => [r.at(-1), inner[i].at(-1)]),
  )
  surface('navy', [side.at(-1), inner.at(-1)])
  surface(
    'body',
    run(10, (k) =>
      join.map(([x, y, z], i) => {
        const p = front(edge * s, y),
          q = [x, y, z]
        const a = [p[0] + (x - p[0]) * 0.22, y, p[2] + (z - p[2]) * 0.42]
        const b = [x - (x - p[0]) * 0.32, y, z]
        const mid = mix(a, b, k)
        return mix(mix(mix(p, a, k), mid, k), mix(mid, mix(b, q, k), k), k)
      }),
    ),
    s < 0,
  )
  tube(
    'blueDark',
    side.map((r) => r.at(-1)),
    0.005,
    10,
    false,
    2,
  )
  // One stamped side grille per flank, three shallow embossed channels.
  const sidePoint = (u, v, d = 0) => {
    const x = -1.367 + 0.322 * u + 0.052 * v + 0.006 * sin(pi * v),
      y = 1.099 + 0.025 * u * (1 - v) + (0.346 + 0.037 * u) * v
    const t = (x + 1.399) / 1.272
    return [x, y, s * (0.406 + 0.033 * Math.pow(sin(pi * Math.max(t, 0)), 0.72) - 0.004 * t + d)]
  }
  function vent(u, v, d = 0) {
    const a = 0.095 * Math.pow(Math.abs(v * 2 - 1), 12),
      b = 0.047 * Math.pow(Math.abs(u * 2 - 1), 14)
    return sidePoint(lerp(a, 1 - a, u), lerp(b, 1 - b, v), d + 0.017 * Math.exp(-((u - 0.245) ** 2) / 0.012))
  }
  surface(
    'black',
    run(40, (v) => run(40, (u) => vent(u, v, 0.006))),
    s < 0,
  )
  for (let i = 0; i < 42; i++)
    tube(
      'graphite',
      run(14, (u) => vent(u, (i + 0.5) / 42, 0.006)),
      0.00125,
      5,
      false,
      1,
    )
  for (let i = 0; i < 40; i++)
    tube(
      'iron',
      run(16, (v) => vent((i + 0.5) / 40, v, 0.0065)),
      0.00095,
      5,
      false,
      1,
    )
  const border = [
    ...run(16, (t) => vent(t, 0, 0.007)),
    ...run(16, (t) => vent(1, t, 0.007)),
    ...run(16, (t) => vent(1 - t, 1, 0.007)),
    ...run(16, (t) => vent(0, 1 - t, 0.007)),
  ]
  tube('black', border, 0.005, 10, true, 2)
  for (let u of [0.26, 0.485, 0.695]) {
    const line = (v, r) => vent(u + 0.027 * sin(pi * v) + r, 0.035 + 0.93 * v, 0.011 + 0.009 * sin(v * pi))
    surface(
      'black',
      run(20, (v) => [line(v, -0.038), line(v, 0), line(v, 0.024)]),
    )
    tube(
      'steel',
      run(18, (v) => line(v, -0.022)),
      0.0019,
      7,
      false,
      2,
    )
  }
  // The badge is on the shallow facet just aft of the vent.
  label('chrome', 'DF904E', [-0.821, 1.421, s * 0.442], 0.061, 0.004, [0, s > 0 ? 0 : pi, -0.014 * s], 0.2)
  box('navy', [-0.13, 1.568, s * 0.382], [0.033, 0.31, 0.033], 0.012)
  rod('paint', [-1.432, 1.439, s * 0.343], [-0.163, 1.685, s * 0.328], 0.011)
  rod('steel', [-0.138, 1.702, s * 0.329], [-0.19, 1.517, s * 0.314], 0.012)
  cyl('metal', [-0.137, 1.71, s * 0.369], 0.022, 0.052, 'z')
  box('steel', [-0.677, 1.67, s * 0.356], [0.067, 0.037, 0.081], 0.006)
  bolt([-0.677, 1.671, s * 0.384], s > 0 ? 'z' : '-z', 0.012)
}
// Contoured openings with a radiused painted rim and a dark recessed centre.
function outline(pts, r = 0.009) {
  return pts.flatMap((p, i) => {
    const toward = (q) => mix(p, q, Math.min(0.35, r / Math.hypot(p[0] - q[0], p[1] - q[1])))
    const a = toward(pts[(i + pts.length - 1) % pts.length]),
      b = toward(pts[(i + 1) % pts.length])

    const end = pts[(i + 1) % pts.length],
      next = mix(end, p, Math.min(0.35, r / Math.hypot(p[0] - end[0], p[1] - end[1])))
    return [
      ...run(4, (t) => mix(mix(a, p, t), mix(p, b, t), t)),
      ...run(9, (t) => mix(b, next, t)).slice(1, -1),
    ]
  })
}
function insert(points, center, material, profile, depth, r) {
  const contour = outline(points, r)
  const row = (f, d) => [...contour, contour[0]].map((q) => front(...mix(center, q, f), d))
  for (const [m, a, b] of profile) surface(m, [row(...a), row(...b)])
  surface(
    material,
    run(18, (t) => row(0.001 + 0.999 * t, depth)),
    true,
  )
}
function grid(points, d, pitch) {
  const xs = points.map((p) => p[0]),
    ys = points.map((p) => p[1])
  for (let a = 0; a < 2; a++) {
    const range = a ? ys : xs
    for (let u = Math.min(...range) + 0.006; u < Math.max(...range) - 0.003; u += pitch) {
      const cut = []
      points.forEach((p, i) => {
        const q = points[(i + 1) % points.length]
        if (u < p[a] !== u < q[a]) cut.push(mix(p, q, (u - p[a]) / (q[a] - p[a])))
      })
      if (cut.length === 2)
        tube(
          a ? 'graphite' : 'iron',
          run(6, (t) => front(...mix(cut[0], cut[1], 0.02 + 0.96 * t), d)),
          a ? 0.00118 : 0.00091,
          5,
          false,
          1,
        )
    }
  }
}
const centre = [
  [-0.082, 1.517],
  [0.082, 1.517],
  [0.175, 1.195],
  [0.131, 1.109],
  [-0.131, 1.109],
  [-0.175, 1.195],
]
insert(
  centre,
  [0, 1.301],
  'black',
  [
    ['body', [1.15, -0.002], [1.1, 0.022]],
    ['body', [1.1, 0.022], [1.06, 0.023]],
    ['blueDark', [1.06, 0.023], [1, 0.004]],
  ],
  0.0038,
  0.018,
)
grid(centre, 0.0055, 0.007)
for (let i = 0; i < 5; i++) {
  const y = 1.129 + i * 0.009,
    w = 0.124 + 0.003 * i
  tube(
    'iron',
    run(12, (t) => front((2 * t - 1) * w, y, 0.008)),
    0.0022,
    7,
    false,
    1,
  )
}
// Enamel roundel with the angular twin chevron monogram in the brochure.
group([-1.646, 1.277, 0], [0, -pi / 2, 0], () => {
  cyl('paint', [0, 0, 0], 0.068, 0.021, 'z', 64)
  ring('chrome', [0, 0, 0.014], 0.057, 0.006, 'z', 80, 12)
  ring('silver', [0, 0, 0.017], 0.053, 0.002, 'z', 72)
  panel(
    'silver',
    [
      [-0.047, 0.032],
      [-0.037, 0.044],
      [0.027, 0.045],
      [0.031, 0.039],
      [-0.032, 0.036],
      [-0.026, 0.014],
      [0.005, 0.031],
      [0.016, 0.021],
      [0.04, 0.04],
      [0.046, 0.028],
      [0.016, 0.006],
      [0.003, 0.015],
      [-0.024, 0],
      [-0.018, -0.019],
      [0.011, -0.003],
      [0.021, -0.012],
      [0.05, 0.008],
      [0.05, -0.006],
      [0.018, -0.027],
      [0.006, -0.018],
      [-0.016, -0.032],
      [-0.011, -0.051],
      [-0.024, -0.05],
    ],
    0.019,
    0.006,
    0.001,
  )
})
for (let s of [-1, 1]) {
  const reflect = (a) => a.map(([x, y]) => [x * s, y])
  const trim = [
    ['blueDark', [1.09, -0.001], [1.032, 0.012]],
    ['body', [1.032, 0.012], [1, 0.012]],
    ['black', [1, 0.012], [0.99, 0.006]],
  ]
  const upper = reflect([
    [0.127, 1.373],
    [0.332, 1.414],
    [0.304, 1.301],
    [0.168, 1.254],
  ])
  const lower = reflect([
    [0.178, 1.229],
    [0.306, 1.272],
    [0.291, 1.127],
    [0.264, 1.078],
    [0.165, 1.078],
    [0.15, 1.11],
    [0.191, 1.19],
  ])
  for (const [points, h] of [
    [upper, 1.332],
    [lower, 1.158],
  ]) {
    insert(points, [s * 0.232, h], 'black', trim, 0.005, 0.012)
    grid(points, 0.007, 0.0062)
  }
  // Compound headlight, deep twin reflector under an arched strip of small facets.
  const head = reflect([
    [0.101, 1.515],
    [0.352, 1.559],
    [0.324, 1.478],
    [0.286, 1.438],
    [0.13, 1.397],
  ])
  insert(
    head,
    [s * 0.227, 1.476],
    'silver',
    [
      ['body', [1.11, -0.002], [1.057, 0.011]],
      ['navy', [1.057, 0.011], [1.02, 0.012]],
      ['chrome', [1.02, 0.012], [1, 0.009]],
    ],
    0.009,
    0.007,
  )
  for (let i = 0; i < 9; i++) {
    const u = 0.124 + i * 0.0252,
      h = 1.505 + 0.162 * (u - 0.112)
    const v = front(s * u, h, 0.013)
    group(v, [0, -pi / 2 + 0.31 * s, 0], () => {
      box('lens', [0, 0, 0.001], [0.021, 0.012, 0.005], 0.002)
      box('lamp', [0, 0, 0.004], [0.015, 0.007, 0.004], 0.0015)
    })
  }
  for (const [u, h, r] of [
    [0.173, 1.457, 0.039],
    [0.247, 1.471, 0.035],
    [0.299, 1.485, 0.015],
  ]) {
    group(front(u * s, h, 0.002), [0, -pi / 2 + (0.77 * u * s) / 0.36, 0], () => {
      lathe(
        'chrome',
        [0, 0, 0],
        [
          [0.003, 0],
          [r * 0.47, 0.002],
          [r * 0.83, 0.009],
          [r, 0.015],
          [r, 0.018],
          [r * 0.94, 0.02],
        ],
        'z',
        24,
      )
      for (let i = 0; i < 16; i++) {
        let a = (tau * i) / 16
        rod(
          'silver',
          [r * 0.49 * cos(a), r * 0.49 * sin(a), 0.004],
          [r * 0.95 * cos(a), r * 0.95 * sin(a), 0.017],
          0.0009,
          6,
        )
      }
      ring('silver', [0, 0, 0.019], r * 0.98, 0.0028, 'z', 48)
      ball(u > 0.24 ? 'lens' : 'lamp', [0, 0, 0.019], [r * 0.7, r * 0.7, 0.009], 32)
      ring('chrome', [0, 0, 0.02], r * 0.73, 0.0019, 'z', 40)
    })
  }
  // Lower driving lights sit in separate dark triangular wells.
  group(front(0.236 * s, 1.161, -0.019), [0, -pi / 2 + 0.418 * s, 0], () => {
    cyl('black', [0, 0, 0], 0.062, 0.05, 'z', 56)
    lathe(
      'chrome',
      [0, 0, 0.026],
      [
        [0, -0.005],
        [0.044, -0.002],
        [0.056, 0.01],
        [0.062, 0.01],
        [0.067, 0.003],
        [0.067, -0.011],
      ],
      'z',
      64,
    )
    ring('silver', [0, 0, 0.033], 0.061, 0.0048, 'z', 64, 12)
    cyl('paint', [0, 0, 0.034], 0.047, 0.014, 'z', 48)
    ring('chrome', [0, 0, 0.04], 0.041, 0.005, 'z', 64)
    ball('lens', [0, 0, 0.041], [0.036, 0.036, 0.012], 40)
    ring('lamp', [0, 0, 0.046], 0.033, 0.0016, 'z')
  })
}
// Blue lower return above the open air slot. The plinth stays with the chassis.
const lip = (t) =>
  run(60, (v) => front((2 * v - 1) * (0.365 - 0.006 * t), bottom - 0.044 * t, 0.009 * sin(t * pi)))
surface('body', run(10, lip))
surface('navy', [lip(1), lip(1).map(([x, y, z]) => [x + 0.139, y, z])])
for (const s of [-1, 1])
  surface(
    'body',
    run(8, (t) => {
      const p = lip(t)[s < 0 ? 0 : 60]
      return [
        p,
        [p[0] + 0.029, p[1], s * (0.393 - 0.015 * t)],
        [-1.39, p[1], s * (0.398 - 0.021 * t)],
        [-1.33, p[1], s * (0.401 - 0.018 * t)],
      ]
    }),
  )
tube('blueDark', lip(0.112), 0.003, 10, false, 1)
part('chassis')
box('black', [-1.471, 0.977, 0], [0.074, 0.114, 0.668], 0.024)
for (let y of [0.962, 0.983, 1.002]) box('iron', [-1.51, y, 0], [0.008, 0.004, 0.642], 0.002)
for (let sign of [-1, 1]) {
  panel(
    'body',
    [
      [-1.431, 1.039],
      [-1.41, 1.005],
      [-1.287, 0.992],
      [-1.257, 0.938],
      [-1.091, 0.938],
      [-1.128, 1.02],
      [-1.213, 1.062],
    ],
    sign * 0.361,
    0.054,
    0.008,
  )
  box('body', [-1.189, 0.935, sign * 0.369], [0.149, 0.038, 0.06], 0.013)
}
box('paint', [-1.423, 0.877, 0], [0.403, 0.083, 0.786], 0.014)
box('steel', [-1.425, 0.922, 0], [0.4, 0.012, 0.772], 0.005)
box('body', [-1.435, 0.932, 0], [0.424, 0.034, 0.781], 0.016, undefined, 4)
box('iron', [-1.088, 0.834, 0], [1.222, 0.053, 0.643], 0.021)
for (const s of [-1, 1]) {
  for (const x of [-1.59, -1.409]) bolt([x, 0.876, 0.394 * s], s > 0 ? 'z' : '-z', 0.012, 'steel')
  // Rear bonnet-bearing brackets extend down to the longitudinal rails, fig. 23 pos. 36.
  const a = s * 0.334
  panel(
    'paint',
    [
      [-0.18, 0.853],
      [-0.078, 0.864],
      [-0.054, 1.382],
      [-0.089, 1.714],
      [-0.116, 1.758],
      [-0.171, 1.758],
      [-0.179, 1.325],
    ],
    a,
    0.025,
    0.005,
  )
  rod('iron', [-0.138, 0.907, a], [-0.144, 1.742, a], 0.021)
  for (const y of [0.917, 1.57, 1.637]) bolt([-0.14, y, 0.351 * s], s > 0 ? 'z' : '-z', 0.013, 'steel')
  cyl('metal', [-0.135, 1.749, s * 0.345], 0.031, 0.088, 'z', 24)
  box('casting', [-0.139, 1.607, s * 0.354], [0.124, 0.147, 0.066], 0.021)
}
