// Figs. 5-1, 12-1, 12-2 and 18-1. Relative layout only. No manufacturing dimensions.
import { part, group, box, cyl, rod, ring, lathe, tube, panel, tau, sin, cos } from './geometry.js'
import { axis, band, bolt, hex, thread } from './ultra/fittings.js'

const circle = (x, y, r, n = 32) =>
  Array.from({ length: n }, (_, i) => [x + r * cos((tau * i) / n), y + r * sin((tau * i) / n)])
const polar = (n, cb) => {
  for (let i = 0; i < n; i++) group([0, 0, 0], [(tau * i) / n, 0, 0], () => cb(i))
}
part('clutch')
group([-0.183, 0.809, 0], [0, 0, 0], () => {
  // Friction plate, perforated facing and central splined sleeve.
  group([0, 0, 0], [0, Math.PI / 2, 0], () => {
    panel('steel', circle(0, 0, 0.201, 96), 0, 0.011, 0.001, [
      circle(0, 0, 0.03),
      ...circle(0, 0, 0.105, 8).map(([x, y]) => circle(x, y, 0.025, 20)),
    ])
  })
  for (const s of [-1, 1]) {
    axis([0, 0, 0], 'x', () => band('graphite', 0.2, 0.007, 0.009 * s, 0.001, 80, 0.144))
    polar(24, () => cyl('steel', [0.012 * s, 0.172, 0], 0.006, 0.003, 'x', 14))
  }
  axis([0, 0, 0], 'x', () => {
    band('iron', 0.051, 0.082, 0.01, 0.003, 56, 0.027)
    band('metal', 0.203, 0.019, 0.023, 0.002, 80, 0.086)
    band('casting', 0.195, 0.037, 0.046, 0.003, 72, 0.151)
    band('steel', 0.199, 0.017, 0.068, 0.002, 80, 0.062)
    band('metal', 0.074, 0.015, 0.079, 0.002, 64, 0.049)
    band('metal', 0.066, 0.054, 0.146, 0.004, 64, 0.035)
    band('iron', 0.079, 0.019, 0.161, 0.003, 64, 0.043)
    band('steel', 0.051, 0.09, 0.209, 0.002, 64, 0.036)
  })
  polar(18, () => box('steel', [0.01, 0.027, 0], [0.076, 0.005, 0.004]))
  polar(6, () => {
    box('alloy', [0.076, 0.12, 0], [0.016, 0.115, 0.015], 0.004)
    for (const s of [-1, 1]) bolt([0.077, 0.176, s * 0.039], 'x', 0.009, 'steel', true)
    box('iron', [0.081, 0.184, 0], [0.034, 0.028, 0.054], 0.005)
    box('metal', [0.098, 0.101, 0], [0.014, 0.139, 0.032], 0.004, [0, 0, 0.154])
    cyl('steel', [0.09, 0.144, 0], 0.009, 0.049, 'z', 24)
    bolt([0.106, 0.156, 0], 'x', 0.009)
    axis([0.078, 0.121, 0.029], 'x', () => thread(0.008, 0.004, 0.032, 0, 'steel', 14))
  })
  for (let s of [-1, 1]) {
    rod('casting', [0.157, 0, 0.077 * s], [0.177, -0.097, 0.065 * s], 0.012)
    cyl('metal', [0.157, 0, 0.077 * s], 0.016, 0.033, 'z')
  }
  rod('casting', [0.177, -0.097, -0.065], [0.177, -0.097, 0.065], 0.014)
})
function gear(x, y, z, r, w) {
  // Asymmetric shoulders, variable-width crowns and root relief. Tooth counts are illustrative.
  const n = Math.round(264 * r)
  group([x, y, z], [0, 0, 0], () => {
    cyl('metal', [0, 0, 0], r - 0.009, w, 'x', 60)
    cyl('steel', [0, 0, 0], Math.max(0.034, r * 0.52), w + 0.013, 'x', 48)
    for (let s of [-1, 1]) {
      ring('steel', [(s * w) / 2, 0, 0], r * 0.805, 0.003, 'x')
      ring('alloy', [s * (w / 2 + 0.005), 0, 0], 0.031, 0.002, 'x')
    }
    polar(n, () => {
      group([0, r - 0.01, 0], [0, Math.PI / 2, 0], () =>
        panel(
          'steel',
          [
            [-0.009, -0.001],
            [-0.006, 0.009],
            [-0.004, 0.013],
            [0.004, 0.013],
            [0.006, 0.009],
            [0.009, -0.001],
          ],
          0,
          w - 0.003,
          0.001,
        ),
      )
    })
  })
}
// 7, 20, 45, 55, 64. Reverse idler is a short shaft separate from the range shaft.
for (let [id, y, z, left, right, gears, collars] of [
  [
    'input',
    0.876,
    0.128,
    -0.045,
    0.519,
    [
      [0.223, 0.076, 0.067],
      [0.349, 0.083, 0.051],
    ],
    [0.132, 0.432],
  ],
  [
    'rangeShaft',
    0.644,
    -0.106,
    0.038,
    0.812,
    [
      [0.411, 0.089, 0.046],
      [0.573, 0.067, 0.047],
      [0.704, 0.061, 0.051],
    ],
    [0.21, 0.329],
  ],
  [
    'middle',
    0.701,
    0.069,
    0.012,
    0.799,
    [
      [0.126, 0.102, 0.068],
      [0.223, 0.106, 0.048],
      [0.349, 0.096, 0.052],
      [0.483, 0.071, 0.061],
    ],
    [0.289, 0.574],
  ],
  [
    'output',
    0.833,
    -0.103,
    0.072,
    0.886,
    [
      [0.411, 0.096, 0.062],
      [0.573, 0.09, 0.056],
      [0.704, 0.12, 0.055],
    ],
    [0.228, 0.304],
  ],
  ['reverseShaft', 0.739, -0.217, 0.478, 0.647, [[0.573, 0.051, 0.052]], []],
]) {
  part(id)
  const mid = (left + right) / 2,
    len = right - left
  cyl('steel', [mid, y, z], 0.023, len, 'x', 48)
  group([mid, y, z], [0, 0, 0], () => {
    polar(16, () => box('metal', [0, 0.024, 0], [len * 0.96, 0.004, 0.005]))
  })
  for (const [x, r, w] of gears) gear(x, y, z, r, w)
  for (const x of collars) {
    cyl('steel', [x, y, z], 0.052, 0.054, 'x', 48)
    for (const s of [-1, 1]) ring('silver', [x + 0.018 * s, y, z], 0.052, 0.003, 'x')
    group([x, y, z], [0, 0, 0], () => polar(20, () => box('metal', [0.015, 0.053, 0], [0.017, 0.004, 0.006])))
  }
  for (const x of [left + 0.029, right - 0.029]) {
    axis([x, y, z], 'x', () => {
      band('iron', 0.048, 0.029, 0, 0.002, 48, 0.039)
      band('steel', 0.032, 0.032, 0, 0.002, 48, 0.022)
    })
    group([x, y, z], [0, 0, 0], () => polar(14, () => cyl('silver', [0, 0.035, 0], 0.005, 0.027, 'x', 12)))
  }
}
part('cover')
box('casting', [0.548, 1.052, 0], [0.283, 0.053, 0.256], 0.021)
for (let k = 0; k < 3; k++) {
  const z = (k - 1) * 0.069
  cyl('steel', [0.459, 1.063, z], 0.023, 0.407, 'x', 32)
  cyl('metal', [0.249, 1.063, z], 0.022, 0.037, 'x', 6)
}
for (const s of [-1, 1])
  for (let i = 0; i < 3; i++) bolt([0.446 + i * 0.099, 1.079, 0.106 * s], 'y', 0.009, 'metal', true)
part('transmission')
for (let s of [1, -1]) {
  const side = s === 1 ? 'z' : '-z'
  panel(
    'iron',
    [
      [0.153, 0.569],
      [0.215, 0.519],
      [0.762, 0.519],
      [0.834, 0.658],
      [0.829, 0.956],
      [0.18, 0.956],
    ],
    0.258 * s,
    0.018,
    0.008,
  )
  for (let i = 0; i < 6; i++) {
    let x = 0.201 + i * 0.114
    box('casting', [x, 0.764, 0.271 * s], [0.023, 0.466, 0.028], 0.009)
    for (const y of [0.549, 0.963]) bolt([x, y, 0.285 * s], side, 0.011, 'steel', true)
  }
  box('casting', [0.62, 0.752, 0.291 * s], [0.31, 0.291, 0.044], 0.021)
  cyl('iron', [0.62, 0.752, 0.315 * s], 0.111, 0.036, 'z', 60)
  for (let j = 0; j < 8; j++)
    bolt(
      [0.62 + cos((j * tau) / 8) * 0.091, 0.752 + sin((j * tau) / 8) * 0.091, 0.334 * s],
      side,
      0.01,
      'metal',
    )
  bolt([0.62, 0.752, 0.335 * s], side, 0.019, 'steel', true)
  part('drive')
  cyl('iron', [1.209, 0.755, 0.572 * s], 0.21, 0.08, 'z', 56)
  for (let i = 0; i < 8; i++) {
    const a = (tau * i) / 8
    group([1.209, 0.755, 0.48 * s], [0, 0, a], () =>
      box('casting', [0, 0.172, 0], [0.024, 0.056, 0.164], 0.008),
    )
    bolt(
      [1.209 + 0.179 * cos(a), 0.755 + 0.179 * sin(a), 0.531 * s],
      s === 1 ? '-z' : 'z',
      0.012,
      'steel',
      true,
    )
  }
  for (let z of [0.343, 0.486]) ring('casting', [1.209, 0.755, z * s], 0.153, 0.012, 'z')
  part('axle')
  for (let z of [0.203, 0.483]) {
    cyl('casting', [-1.143, 0.57, s * z], 0.127, 0.033, 'z', 56)
    for (let i = 0; i < 8; i++)
      bolt(
        [-1.143 + 0.108 * cos((tau * i) / 8), 0.57 + 0.108 * sin((tau * i) / 8), s * (z + 0.018)],
        side,
        0.009,
        'metal',
      )
  }
  for (let x of [-1.293, -1.002]) cyl('casting', [x, 0.579, 0.617 * s], 0.043, 0.153, 'y', 32)
  for (let y of [0.464, 0.676]) cyl('steel', [-1.143, y, 0.575 * s], 0.076, 0.024, 'y', 36)
  part('brakes')
  group([1.209, 0.755, s * 0.36], [0, s === 1 ? 0 : Math.PI, 0], () => {
    axis([0, 0, 0], 'z', () => {
      band('casting', 0.198, 0.073, 0.018, 0.006, 72, 0.173)
      band('steel', 0.167, 0.025, 0.01, 0.002, 64, 0.101)
      band('metal', 0.203, 0.017, 0.052, 0.003, 72, 0.142)
      for (const z of [-0.017, 0.034]) band('rubber', 0.178, 0.007, z, 0.001, 64, 0.166)
    })
    panel('steel', circle(0, 0, 0.166, 80), -0.025, 0.012, 0.001, [
      circle(0, 0, 0.045),
      ...circle(0, 0, 0.101, 8).map(([x, y]) => circle(x, y, 0.016, 18)),
    ])
    for (let i = 0; i < 32; i++)
      group([0, 0, 0], [0, 0, (tau * i) / 32], () => {
        box('graphite', [0, 0.15, -0.035], [0.024, 0.033, 0.009], 0.002)
        if (!(i % 4)) bolt([0, 0.161, 0.061], 'z', 0.01, 'steel')
      })
    cyl('metal', [0, 0.197, 0.016], 0.014, 0.029, 'y', 6)
    cyl('steel', [0, -0.197, 0.016], 0.012, 0.022, 'y', 6)
  })
  tube(
    'pipe',
    [
      [1.209, 0.964, 0.376 * s],
      [1.105, 0.988, 0.373 * s],
      [0.893, 0.976, 0.302 * s],
      [0.783, 0.982, 0.249 * s],
      [0.682, 0.983, 0.25 * s],
    ],
    0.005,
    12,
  )
  part('controls')
  cyl('steel', [0.079, 1.422, s * 0.148], 0.018, 0.303, 'z')
  for (let i = 0; i < (s > 0 ? 1 : 2); i++) {
    let z = s * (0.176 + i * 0.087)
    cyl('iron', [0.079, 1.422, z], 0.028, 0.039, 'z')
    ring('metal', [0.079, 1.422, z], 0.027, 0.003, 'z')
    group([0.21, 1.209, z], [0, 0, -0.48], () => {
      for (let k = -3; k <= 3; k++) box('belt', [k * 0.011, 0.018, 0], [0.006, 0.006, 0.063], 0.002)
    })
    rod('steel', [0.063, 1.389, z], [0.01, 1.213, z], 0.006)
  }
  part('transmission')
}
