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
  ball,
} from './geometry.js'
// Hardware in pre-fit engine space. Cylinders here use the engine datum, X points aft.
function stud(x, y, z, axis = 'y', r = 0.011, sign = 1) {
  const p = [x, y, z],
    i = 'xyz'.indexOf(axis)
  cyl('steel', p, r * 1.23, r * 0.32, axis, 18)
  p[i] += sign * r * 0.54
  cyl('silver', p, r, 0.89 * r, axis, 6)
  p[i] += sign * r * 0.476
  cyl('metal', p, 0.52 * r, 0.17 * r, axis, 12)
}
part('alternator')
group([-1.023, 1.151, 0.339], [0, 0, 0], () => {
  // Copper windings sit behind two ventilated, cast end frames.
  cyl('iron', [0, 0, 0], 0.082, 0.174, 'x', 64)
  for (let j = 0; j < 17; j++) ring('copper', [(j - 8) * 0.008, 0, 0], 0.084, 0.0048, 'x', 48, 7)
  for (const x of [-0.082, -0.073, -0.012, 0.012, 0.073, 0.082]) {
    cyl('alloy', [x, 0, 0], 0.112, 0.009, 'x', 64)
    ring('silver', [x, 0, 0], 0.11, 0.003, 'x', 60, 6)
  }
  for (let i = 0; i < 24; i++)
    group([0, 0, 0], [(tau * i) / 24, 0, 0], () => {
      for (const s of [-1, 1]) {
        box('alloy', [s * 0.042, 0.101, 0], [0.066, 0.021, 0.011], 0.003, [0, 0.107 * s, 0])
        box('alloy', [s * 0.088, 0.077, 0], [0.015, 0.056, 0.01], 0.003)
      }
      if (i % 6 === 0) {
        cyl('alloy', [0, 0.108, 0], 0.013, 0.185, 'x', 16)
        stud(-0.098, 0.108, 0, 'x', 0.011, -1)
        stud(0.098, 0.108, 0, 'x', 0.01)
      }
    })
  cyl('graphite', [0, 0, 0], 0.11, 0.02, 'x', 64)
  for (const s of [-1, 1]) {
    cyl('iron', [s * 0.087, 0, 0], 0.096, 0.003, 'x', 60)
    cyl('alloy', [s * 0.09, 0, 0], 0.057, 0.021, 'x', 48)
    ring('silver', [s * 0.102, 0, 0], 0.042, 0.003, 'x', 44, 6)
  }
  cyl('steel', [-0.129, 0, 0], 0.052, 0.052, 'x', 48)
  for (let i = 0; i < 5; i++) cyl('metal', [-0.108 - 0.01 * i, 0, 0], 0.063, 0.005, 'x', 50)
  cyl('iron', [-0.154, 0, 0], 0.046, 0.009, 'x', 42)
  stud(-0.162, 0, 0, 'x', 0.022, -1)
  for (const s of [-1, 1]) {
    box('alloy', [0.027, s * 0.111, 0], [0.074, 0.065, 0.055], 0.009)
    cyl('steel', [0.027, s * 0.135, 0], 0.024, 0.083, 'x', 24)
    cyl('black', [0.027, s * 0.135, 0], 0.013, 0.084, 'x', 24)
  }
  box('iron', [0.11, 0, 0.021], [0.043, 0.079, 0.089], 0.01)
  cyl('brass', [0.138, 0, 0.035], 0.012, 0.05, 'x', 18)
  cyl('red', [0.132, 0, 0.035], 0.021, 0.026, 'x', 24)
  cyl('brass', [0.154, 0, 0.035], 0.017, 0.012, 'x', 6)
})
part('fan')
group([-1.248, 1.274, 0], [0, 0, 0], () => {
  cyl('graphite', [0, 0, 0], 0.089, 0.087, 'x', 48)
  ring('metal', [-0.046, 0, 0], 0.076, 0.006, 'x', 52, 7)
  for (let j = 0; j < 7; j++)
    group([0, 0, 0], [(tau * j) / 7, 0, 0], () => {
      const top = [],
        bottom = []
      for (let k = 0; k <= 16; k++) {
        const u = k / 16
        const a = [],
          b = []
        for (let l = 0; l <= 10; l++) {
          const q = l / 5 - 1
          const x = q * (0.016 + 0.014 * u) + 0.011 * (1 - q * q)
          const y = 0.062 + 0.197 * u - 0.009 * q ** 4 * u ** 8
          const z = q * (0.026 + 0.031 * u) - 0.037 * u * u
          a.push([x - 0.003, y, z])
          b.push([x + 0.003, y, z])
        }
        top.push(a)
        bottom.push(b)
      }
      surface('enamel', top)
      surface('enamel', bottom, true)
      for (const i of [0, 10])
        surface('enamel', [top.map((row) => row[i]), bottom.map((row) => row[i])], i === 0)
      surface('enamel', [top.at(-1), bottom.at(-1)])
      stud(-0.046, 0.061, 0, 'x', 0.009, -1)
    })
  cyl('alloy', [-0.052, 0, 0], 0.037, 0.026, 'x', 48)
  stud(-0.067, 0, 0, 'x', 0.018, -1)
})
part('cap')
group([-1.403, 1.611, 0.173], [0, 0, 0], () => {
  lathe(
    'silver',
    [0, 0, 0],
    [
      [0, -0.001],
      [0.039, -0.002],
      [0.041, -0.012],
      [0.044, -0.012],
      [0.048, -0.008],
      [0.048, 0.006],
      [0.044, 0.01],
      [0.037, 0.011],
      [0.034, 0.014],
      [0, 0.014],
    ],
    'y',
    72,
  )
  for (let j = 0; j < 2; j++)
    group([0, 0, 0], [0, j * pi, 0], () => box('silver', [0.046, -0.001, 0], [0.028, 0.019, 0.037], 0.006))
  ring('chrome', [0, 0.014, 0], 0.031, 0.0019, 'y', 54, 7)
  cyl('black', [0, 0.015, 0], 0.03, 0.002, 'y', 56)
  cyl('yellow', [0, 0.0164, 0], 0.027, 0.001, 'y', 60)
  group([0, 0.01709, 0], [0, -0.75, 0], () => {
    label('black', '!', [0, 0, -0.001], 0.017, 0.0003, [-pi / 2, 0, 0], 0)
    tube(
      'black',
      [
        [-0.019, 0, 0.013],
        [0, 0, -0.019],
        [0.019, 0, 0.013],
      ],
      0.00145,
      8,
      true,
      1,
    )
  })
  for (const y of [-0.01, -0.048]) cyl('belt', [0, y, 0], 0.034, 0.005, 'y', 50)
  cyl('brass', [0, -0.028, 0], 0.012, 0.055, 'y', 38)
  tube(
    'silver',
    Array.from({ length: 101 }, (_, i) => [
      0.023 * cos(i * 0.1 * pi),
      -0.012 - i * 0.00032,
      0.023 * sin(i * 0.1 * pi),
    ]),
    0.0024,
    9,
    false,
    1,
  )
  cyl('metal', [0, -0.053, 0], 0.029, 0.005, 'y', 46)
})
part('filter')
group([-0.315, 0.982, 0.337], [0, 0, 0], () => {
  lathe(
    'paint',
    [0, 0, 0],
    [
      [0, -0.142],
      [0.052, -0.142],
      [0.062, -0.141],
      [0.07, -0.137],
      [0.076, -0.131],
      [0.079, -0.12],
      [0.079, 0.09],
      [0.081, 0.096],
      [0.083, 0.102],
      [0.083, 0.109],
      [0.079, 0.112],
      [0.073, 0.11],
      [0.073, -0.111],
      [0, -0.131],
    ],
    'y',
    88,
  )
  for (let i = 0; i < 15; i++)
    group([0, 0, 0], [0, (tau * i) / 15, 0], () =>
      box('paint', [0, -0.097, 0.077], [0.02, 0.061, 0.006], 0.003),
    )
  // Keep the filter shell hollow for the removable plate and cartridge.
  for (const [y, h, mat] of [
    [0.091, 0.006, 'alloy'],
    [0.031, 0.038, 'graphite'],
    [-0.044, 0.003, 'alloy'],
    [-0.037, 0.002, 'alloy'],
  ]) {
    lathe(
      mat,
      [0, 0, 0],
      [
        [0.078, y - h / 2],
        [0.0798, y - h / 2],
        [0.0798, y + h / 2],
        [0.078, y + h / 2],
        [0.078, y - h / 2],
      ],
      'y',
      88,
    )
  }
  for (let i = 0; i < 6; i++)
    lathe(
      'metal',
      [0, 0, 0],
      [
        [0.0797, 0.018 + 0.005 * i],
        [0.0801, 0.018 + 0.005 * i],
        [0.0801, 0.019 + 0.005 * i],
      ],
      'y',
      88,
    )
  ring('silver', [0, 0.111, 0], 0.08, 0.0028, 'y', 80, 8)
})
part('radiator')
for (const s of [-1, 1]) {
  for (let i = 0; i < 10; i++)
    box('graphite', [-1.41 + s * 0.061, 1.54, 0.058 * i - 0.261], [0.034, 0.064, 0.008], 0.003)
  for (let i = 0; i < 48; i++)
    box('graphite', [-1.411 + 0.065 * s, 1.01 + 0.0103 * i, 0], [0.003, 0.003, 0.56])
  for (const x of [-1.46, -1.36]) {
    for (const y of [0.985, 1.518]) stud(x, y, s * 0.32, 'z', 0.009, s)
  }
  box('iron', [-1.405, 1.258, s * 0.309], [0.033, 0.556, 0.034], 0.006)
}
