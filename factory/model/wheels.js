import { part, group, box, ring, lathe, cyl, rod, tube, surface, pi, tau, sin, cos } from './geometry.js'

export function wheel(front, side) {
  const r = front ? 0.574 : 0.8,
    w = front ? 0.148 : 0.211,
    rim = front ? 0.305 : 0.432,
    bolts = front ? 6 : 8
  const name = (front ? 'front' : 'rear') + (side === 1 ? 'L' : 'R')
  const x = front ? -1.15 : 1.202,
    y = r - 0.006
  group([x, y, (front ? 0.845 : 0.838) * side], [0, side === 1 ? 0 : pi, 0], () => {
    part(name + 'Rim')
    lathe(
      'ivory',
      [0, 0, 0],
      [
        [1, -0.88],
        [1.045, -0.86],
        [1.047, -0.79],
        [1, -0.75],
        [0.981, 0.74],
        [1.043, 0.79],
        [1.049, 0.856],
        [1.024, 0.901],
        [0.997, 0.89],
        [0.987, 0.81],
        [0.914, 0.76],
        [0.89, 0.67],
        [0.875, 0.58],
        [0.86, 0.23],
        [0.827, 0.19],
        [0.817, -0.2],
        [0.86, -0.27],
        [0.88, -0.7],
        [0.96, -0.78],
        [0.98, -0.88],
        [1, -0.88],
      ].map(([a, b]) => [a * rim, b * w]),
      'z',
      64,
    )
    ring('ivory', [0, 0, w * 0.81], rim * 0.95, 0.008)
    for (let i = 0; i < bolts; i++)
      group([0, 0, 0], [0, 0, (tau * i) / bolts], () => {
        box('ivory', [0, 0.815 * rim, 0], [0.057, 0.054, 0.047], 0.01)
        cyl('metal', [0, 0.78 * rim, 0.001], 0.011, 0.097, 'z', 10)
      })
    part(name + 'Disk')

    // Form the scalloped web between the bolt pads. The openings are through gaps.
    const profile = [
      [0.208, 0.04],
      [0.38, 0.04],
      [0.5, 0.12],
      [0.612, 0.21],
      [0.653, 0.14],
      [0.755, -0.056],
      [0.775, -0.064],
      [0.775, 0.056],
      [0.753, 0.06],
      [0.667, 0.239],
      [0.622, 0.288],
      [0.56, 0.298],
      [0.457, 0.2],
      [0.208, 0.2],
      [0.208, 0.04],
    ]
    surface(
      'ivory',
      Array.from({ length: 193 }, (_, i) => {
        let a = (tau * i) / 192
        return profile.map(([r, depth]) => {
          const scallop = Math.pow(0.5 + 0.5 * cos(bolts * a), 1.35)
          const q = r + Math.max(0, r - 0.62) * (0.91 * scallop - 0.6)
          return [rim * q * sin(a), rim * q * cos(a), w * depth]
        })
      }),
    )
    ring('ivory', [0, 0, w * 0.268], rim * 0.602, 0.006)
    for (let i = 0; i < bolts; i++)
      group([0, 0, 0], [0, 0, (tau * i) / bolts], () => {
        cyl('steel', [0, 0.78 * rim, 0.027], 0.022, 0.01, 'z', 14)
        cyl('silver', [0, 0.78 * rim, 0.039], 0.016, 0.022, 'z', 6)
        cyl('metal', [0, 0.78 * rim, 0.054], 0.009, 0.012, 'z', 10)
      })
    part(name + 'Hub')
    const h = front ? 0.118 : 0.166
    cyl('ivory', [0, 0, w * 0.247], h * 1.19, 0.032, 'z', 72)
    ring('ivory', [0, 0, w * 0.247 + 0.01], h * 1.152, 0.008, 'z', 72)
    cyl('iron', [0, 0, w * 0.377], h * 0.685, w * 0.236, 'z', 72)
    cyl('iron', [0, 0, w * 0.55], h * 0.654, w * 0.52, 'z', 36, h * 0.54)
    ring('metal', [0, 0, w * 0.72], h * 0.575, 0.005)
    cyl('steel', [0, 0, w * 0.83], h * 0.5, 0.024, 'z', 32)
    cyl('iron', [0, 0, w * 0.9], h * 0.4, 0.016, 'z', 32)
    for (let i = 0; i < 8; i++)
      group([0, 0, 0], [0, 0, (tau * i) / 8], () => {
        cyl('metal', [0, h * 0.918, w * 0.32 + 0.025], 0.016, 0.014, 'z', 12)
        cyl('silver', [0, h * 0.918, w * 0.32 + 0.041], 0.013, 0.02, 'z', 6)
        cyl('steel', [0, h * 0.918, w * 0.32 + 0.055], 0.008, 0.01, 'z', 10)
      })
  })
  part(front ? 'axle' : 'drive')
  cyl('iron', [x, y, 0.46 * side], front ? 0.082 : 0.149, 0.79, 'z', 24)
  for (let j = 0; j < 4; j++)
    cyl('steel', [x, y, (0.33 + j * 0.12) * side], front ? 0.1 : 0.162, 0.032, 'z', 24)
  cyl('iron', [x, y, 0.682 * side], front ? 0.161 : 0.218, 0.155, 'z', 32)
  if (front) {
    rod('steel', [x - 0.18, y + 0.02, 0.68 * side], [x + 0.06, y + 0.09, 0.61 * side], 0.045)
    rod('metal', [x - 0.18, y + 0.03, 0], [x - 0.18, y + 0.03, 0.68 * side], 0.026)
    part(side > 0 ? 'fenderL' : 'fenderR')
    group([x, y, 0.845 * side], [0, 0, 0], () => {
      const arc = (r, t, z) => [r * sin(t), r * cos(t), z]
      const rows = Array.from({ length: 38 }, (_, i) => {
        const t = -0.47 + (i / 37) * 1.975
        return [
          [0.64, -0.168],
          [0.658, -0.175],
          [0.673, -0.156],
          [0.68, -0.123],
          [0.687, 0],
          [0.68, 0.123],
          [0.673, 0.156],
          [0.658, 0.175],
          [0.64, 0.168],
          [0.647, 0.14],
          [0.655, 0],
          [0.646, -0.14],
          [0.64, -0.168],
        ].map(([r, z]) => arc(r, t, z))
      })
      surface('iron', rows)
      for (const z of [-0.106, 0.106])
        tube(
          'steel',
          rows.map((v, i) => arc(0.686, -0.47 + (i / 37) * 1.975, z)),
          0.006,
          6,
          false,
          1,
        )
      for (const t of [0.05, 0.72]) {
        rod('iron', [0, 0, -0.219 * side], arc(0.651, t, -0.14 * side), 0.023)
        rod('steel', arc(0.641, t, -0.144 * side), arc(0.641, t, 0.118 * side), 0.012)
        for (const z of [-0.1, 0.1]) rod('metal', arc(0.657, t, z), arc(0.69, t, z), 0.01, 6)
      }
      for (let t of [-0.47, -0.47 + 1.975])
        surface('iron', [rows[t < 0 ? 0 : 37], rows[t < 0 ? 0 : 37].map(() => arc(0.664, t, 0))], t < 0)
    })
  }
}
