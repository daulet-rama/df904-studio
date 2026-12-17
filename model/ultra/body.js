import { part, box, cyl, group, rod, ring, lathe, label, surface, tau, pi, sin, cos } from '../geometry.js'
import { axis, band, bolt, hex, thread, clamp, conduit, at, bellows, ferrule } from './fittings.js'
// Extra wheel geometry is authored before the existing axle fit.
for (const s of [-1, 1])
  for (const front of [true, false]) {
    const name = (front ? 'front' : 'rear') + (s === 1 ? 'L' : 'R'),
      r = front ? 0.305 : 0.432,
      w = front ? 0.148 : 0.211,
      h = front ? 0.118 : 0.166
    group(
      [front ? -1.15 : 1.202, front ? 0.568 : 0.794, (front ? 0.845 : 0.838) * s],
      [0, s === 1 ? 0 : pi, 0],
      () => {
        part(name + 'Hub')
        for (let i = 0; i < 8; i++)
          group([0, 0, 0], [0, 0, (tau * i) / 8], () => {
            bolt([0, h * 0.324, w * 0.9 + 0.009], 'z', 0.0068, 'metal', true)
            axis([0, h * 0.814, w * 0.32 + 0.047], 'z', () => thread(0.008, 0.0027, 0.013, 0, 'alloy', 21))
            box('steel', [0, h * 0.551, w * 0.542], [0.011, 0.03, w * 0.35], 0.005, [-0.114, 0, 0])
          })
        ring('black', [0, 0, w * 0.904], h * 0.405, 0.0026, 'z', 64, 8)
        bolt([0, 0, w * 0.9 + 0.009], 'z', 0.014, 'alloy', true)
        part(name + 'Disk')
        for (let i = 0; i < (front ? 6 : 8); i++)
          group([0, 0, 0], [0, 0, (tau * i) / (front ? 6 : 8)], () => {
            axis([0, r * 0.78, 0.05], 'z', () => {
              thread(0.009, 0.00246, 0.012, 0, 'silver', 28)
              band('metal', 0.018, 0.002, 0.0, 0.00055)
            })
          })
        part(name + 'Rim')
        axis([-0.169 * r, 0.874 * r, 0.01], 'z', () => {
          cyl('belt', [0, 0.024, 0], 0.011, 0.061)
          hex('brass', 0.011, 0.012, 0.044)
          thread(0.008, 0.002, 0.018, 0.055, 'brass', 27)
          band('black', 0.009, 0.014, 0.074, 0.001, 32, 0)
        })
      },
    )
  }
for (const s of [-1, 1]) {
  part('chassis')
  // Bundled hydraulic lines and servo cylinder at the front axle.
  for (let i = 0; i < 3; i++) {
    const z = s * (0.362 + i * 0.031)
    const line = conduit(
      'belt',
      [
        [0.087, 0.77, s * 0.44],
        [-0.12, 0.738, z],
        [-0.362, 0.801, z],
        [-0.73, 0.812, z],
        [-0.86, 0.774, z],
        [-0.984, 0.68, s * (0.44 + 0.038 * i)],
        [-1.07, 0.579, s * (0.447 + i * 0.048)],
      ],
      0.011,
    )
    for (let t of [0.113, 0.68, 0.922]) ferrule(line, t, 0.011)
  }
  axis([-1.019, 0.573, 0.474 * s], s === 1 ? 'z' : '-z', () => {
    cyl('iron', [0, 0, 0], 0.058, 0.226, 'y', 48)
    cyl('chrome', [0, 0.17, 0], 0.034, 0.144, 'y', 48)
    for (const y of [-0.105, 0.105]) band('steel', 0.064, 0.026, y)
    band('rubber', 0.043, 0.014, 0.121)
  })
  for (let x of [-0.235, -0.54, -0.79]) {
    box('metal', [x, 0.811, s * 0.385], [0.024, 0.034, 0.137], 0.008)
    bolt([x, 0.811, s * 0.454], s === 1 ? 'z' : '-z', 0.009)
  }
  part('hood')
  group([-1.238, 1.282, 0.364 * s], [0, -0.176 * s, -0.184], () => {
    // Diamond screen inside the louvres.
    for (let i = 0; i < 31; i++)
      for (let k = 0; k < 2; k++) {
        let y = -0.134 + i * 0.0086
        const p = []
        for (let j = 0; j < 29; j++) p.push([-0.119 + j * 0.00847, y + 0.0043 * ((j + k) % 2), 0.034 * s])
        for (let j = 1; j < p.length; j++) rod('steel', p[j - 1], p[j], 0.00072, 5)
      }
    for (let x of [-0.126, 0.126])
      for (let y of [-0.128, 0.128]) bolt([x, y, 0.038 * s], s > 0 ? 'z' : '-z', 0.0065, 'alloy', true)
  })
  part('cab')
  for (let y of [1.858, 2.34])
    for (let x of [0.731, 0.876])
      bolt([x, y, s * (0.69 - 0.04 * (y - 1.93))], s > 0 ? 'z' : '-z', 0.008, 'metal', true)
  for (let i = 0; i < 21; i++)
    box(
      'orange',
      [-0.145, 1.753 + 0.037 * sin((tau * i) / 21), s * 0.937 + 0.037 * cos((tau * i) / 21)],
      [0.013, 0.006, 0.004],
      0.0015,
      [0, 0, 0],
    )
}
part('hood')
for (let j = -9; j <= 9; j++) {
  let z = 0.01 * j
  rod('steel', [-1.629, 1.156, z], [-1.629, 1.449, z * 0.825], 0.00125, 10)
}
for (let i = 0; i < 3; i++)
  for (let s of [-1, 1])
    bolt([-1.627, 1.162 + i * 0.138, s * (0.119 - i * 0.018)], '-x', 0.0058, 'metal', true)
