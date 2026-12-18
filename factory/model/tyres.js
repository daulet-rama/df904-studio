// Section dimensions are in metres. One agricultural tyre with two offset rows of curved lugs.
import {
  part,
  group,
  box,
  cyl,
  rod,
  ring,
  lathe,
  tube,
  surface,
  label,
  tau,
  pi,
  sin,
  cos,
} from './geometry.js'
for (const front of [true, false])
  for (const side of [1, -1]) {
    const id = (front ? 'front' : 'rear') + (side > 0 ? 'L' : 'R')
    const cx = front ? -1.143 : 1.209,
      cy = front ? 0.57 : 0.755,
      cz = front ? 0.864 : 0.804
    const radius = cy + 0.013,
      w = front ? 0.159 : 0.224,
      bead = front ? 0.323 : 0.454
    part(id + 'Tire')
    group([cx, cy, cz * side], [0, side === 1 ? 0 : pi, 0], () => {
      const shape = [
        [bead - 0.009, 0.806],
        [bead - 0.008, 0.863],
        [bead + 0.001, 0.913],
        [bead + 0.013, 0.944],
        [bead + 0.022, 0.957],
        [radius * 0.64, 0.978],
        [radius * 0.681, 0.995],
        [radius * 0.712, 1],
        [radius * 0.756, 0.996],
        [radius * 0.793, 0.98],
        [radius * 0.827, 0.951],
        [radius * 0.857, 0.904],
        [radius * 0.882, 0.818],
        [radius * 0.904, 0.71],
        [radius * 0.914, 0.59],
        [radius * 0.924, 0.375],
        [radius * 0.929, 0.145],
        [radius * 0.93, 0],
      ]
      const inner = [
        [bead - 0.009, 0.806],
        [bead + 0.019, 0.803],
        [radius * 0.708, 0.846],
        [radius * 0.776, 0.833],
        [radius * 0.821, 0.762],
        [radius * 0.854, 0.659],
        [radius * 0.87, 0.463],
        [radius * 0.88, 0],
      ]
      const mirror = (a) => a.slice(0, -1).map(([r, z]) => [r, -z])
      lathe(
        'rubber',
        [0, 0, 0],
        [...mirror(shape), ...shape.slice().reverse(), ...inner, ...mirror(inner).reverse()].map(([a, b]) => [
          a,
          w * b,
        ]),
        'z',
        144,
      )
      for (const [a, b, k] of [
        [0.618, 0.966, 0.004],
        [0.644, 0.977, 0.0026],
        [0.661, 0.984, 0.002],
        [0.774, 0.988, 0.002],
        [0.805, 0.971, 0.0035],
        [0.849, 0.917, 0.003],
      ]) {
        ring('rubber', [0, 0, w * b], a * radius, k, 'z', 132, 6)
      }
      // Raised size and tread markings, tangent to the sidewall.
      const inscription = (str, a, h) => {
        const step = (0.975 * h) / 0.715
        for (let i = 0; i < str.length; i++) {
          if (str[i] === ' ') continue
          const ang = a - (i - (str.length - 1) / 2) * step
          group([-0.715 * radius * sin(ang), 0.715 * radius * cos(ang), w + 0.0006], [0, 0, ang], () => {
            label('sidewall', str[i], [0, 0, 0], radius * h, 0.004, [0, 0, 0], 0)
          })
        }
      }
      inscription(front ? '11.2-24' : '16.9-34', 0.24, 0.057)

      for (const a of [1.36, 4.38])
        for (let i = 0; i < 3; i++) {
          group([0, 0, 0], [0, 0, a + i * 0.066], () => {
            for (const k of [-1, 1])
              box(
                'sidewall',
                [0, radius * (0.712 + k * 0.012), w + 0.00025],
                [0.006, radius * 0.035, 0.0035],
                0.001,
                [0, 0, -0.7 * k],
              )
          })
        }
      const count = front ? 17 : 21
      for (let j = 0; j < count; j++)
        for (const s of [-1, 1]) {
          const phase = (tau * (j + (s < 0 ? 0.5 : 0))) / count
          const rows = []
          // Closed sweeps form a rounded trapezoid. The shoulder sweeps back as it turns over the casing.
          for (const [z, shift, r, k] of [
            [-0.148, -0.128, 0.938, 0.38],
            [-0.143, -0.123, 0.973, 0.72],
            [-0.128, -0.117, 0.993, 0.906],
            [-0.104, -0.11, 0.999, 0.986],
            [0.082, -0.052, 1, 1.008],
            [0.268, 0.002, 1, 1.046],
            [0.455, 0.05, 0.998, 1.072],
            [0.624, 0.083, 0.993, 1.105],
            [0.772, 0.104, 0.982, 1.16],
            [0.866, 0.113, 0.963, 1.18],
            [0.932, 0.122, 0.934, 1.176],
            [0.974, 0.127, 0.895, 1.045],
            [0.985, 0.134, 0.858, 0.88],
            [0.978, 0.144, 0.835, 0.707],
            [0.953, 0.153, 0.827, 0.6],
          ]) {
            const row = []
            for (const [span, depth] of [
              [-0.84, -0.101],
              [-0.69, -0.066],
              [-0.574, -0.034],
              [-0.52, -0.011],
              [-0.49, -0.005],
              [-0.431, -0.001],
              [-0.375, 0],
              [0.381, 0],
              [0.441, -0.001],
              [0.484, -0.004],
              [0.511, -0.008],
              [0.55, -0.028],
              [0.632, -0.059],
              [0.804, -0.094],
            ]) {
              const a = phase + side * shift + span * k * (front ? 0.091 : 0.075)
              const taper = Math.max(0, (z - 0.65) / 0.35)
              const R = (r + depth * (1 - 0.42 * taper)) * radius
              row.push([sin(a) * R, cos(a) * R, (z + depth * taper * 1.44) * s * w])
            }
            rows.push(row)
          }
          surface('tread', rows, s === 1)
          // Recessed V-shaped shoulder marks visible in side elevation.
          const shoulder = (t, k) => [
            (0.87 + 0.056 * t) * radius * sin(phase + side * (0.141 - 0.017 * t + k * t)),
            (0.87 + 0.056 * t) * radius * cos(phase + side * (0.141 - 0.017 * t + k * t)),
            (0.987 - 0.037 * t) * s * w,
          ]
          tube(
            'belt',
            [
              shoulder(1, -0.027),
              shoulder(0.61, -0.025),
              shoulder(0.08, 0),
              shoulder(0.61, 0.025),
              shoulder(1, 0.027),
            ],
            0.0045,
            7,
            false,
            2,
          )
          for (const i of [0, rows.length - 1])
            surface(
              'tread',
              [rows[i], rows[i].map(([x, y, z]) => [0.937 * x, 0.937 * y, 0.896 * z])],
              i === 0 ? s === 1 : s !== 1,
            )
        }
      part(id + 'Rim')
      const x = bead * 0.59,
        y = -bead * 0.607
      cyl('rubber', [x, y, 0.064], 0.012, 0.043, 'z', 18)
      rod('brass', [x, y, 0.081], [x - 0.019, y + 0.019, 0.125], 0.005, 12)
      rod('black', [x - 0.019, y + 0.019, 0.125], [x - 0.024, y + 0.024, 0.137], 0.007, 12)
    })
  }
