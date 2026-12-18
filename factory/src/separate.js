import { ultra, spreadFor } from './ultra.js'
import { Vector3 } from 'three'
import { parts } from './catalog.js'
const V = (...v) => new Vector3(...v)
export function separate(id, name) {
  if (name.startsWith('tube')) return V(0, 0, -0.288)
  if (id === 'masses') return V(0, 0, (Number(name.at(-1)) - 1.5) * 0.122)
  if (id === 'rear' && name.startsWith('mass')) return V(0, 0, 1.15 + Number(name.at(-1)) * 0.119)
  // Lay out the five rows of fig. 12-2 in order. The short reverse idler is last.
  if (id === 'gears')
    return V(
      ...({
        input: [0.111, 0.212, -0.674],
        rangeShaft: [0, 0.279, -0.171],
        middle: [0, 0.048, -0.069],
        output: [-0.029, -0.26, 0.39],
        reverseShaft: [0.053, -0.308, 0.726],
      }[name] || [0, 0, 0]),
    )
  if (id === 'gearbox') {
    if (name === 'cover') return V(-0.12, 0.487, -0.318)
    if (name === 'clutch') return V(-0.415, 0, 0.11)
    if (name === 'transmission') return V()
    return separate('gears', name).add(V(1.14, 0, 0))
  }
  if (id === 'drive' && name === 'brakes') return V(0.716, 0.11, 0)
  if (id === 'drawbar' && name === 'hook') return V(0, 0.386, 0)
  if (id === 'air' && name === 'air') return V(0, 0.249, 0)
  if (name === 'oilLines') return V(id === 'cooler' ? 0.25 : id === 'motor' ? -0.94 : -0.34, 0.23, 0.122)
  if (name === 'shields') return V(id === 'motor' ? -0.62 : -0.097, 0.085, -0.612)
  if (name === 'compressor') return V(-0.136, 0.183, 0.616)
  if (name.startsWith('door')) return V(0, 0, name === 'doorL' ? 0.81 : -0.81)
  if (name === 'controls') return V(-0.575, 0, 0.179)
  if (['hitch', 'toplink', 'links', 'rods', 'lift'].includes(id))
    return V(
      ...({
        toplink: [0.46, 0.34, 0],
        topPin: [0.46, 0.34, 0.272],
        rodL: [0.14, 0.088, 0.523],
        rodR: [0.14, 0.088, -0.523],
        linkL: [0, -0.247, 0.295],
        linkR: [0, -0.247, -0.295],
        ramL: [-0.031, 0, 0.328],
        ramR: [-0.031, 0, -0.328],
        hydraulics: [-0.05, 0.247, -0.379],
        pto: [0.427, 0, 0],
        drawbar: [0.458, -0.24, 0],
        hook: [0.675, -0.24, 0],
      }[name] || [0, 0, 0]),
    )
  if (ultra) {
    const delta = spreadFor(id, name)
    if (delta) return V(...delta)
  }
  if (id === 'front' || id === 'rear') {
    return V(0, 0, [-0.85, 0.135, 0.52, 0.86][parts[id].nodes.indexOf(name)] * (id === 'front' ? 0.754 : 1))
  }
  if (id === 'ballast')
    return name === 'pin' ? V(-0.51, 0, 0.58) : V(0, 0, (Number(name.slice(6)) - 4.5) * 0.112)
  if (id === 'cab')
    return V(
      ...({ roof: [0, 0.53, 0], seat: [0.11, 0.31, 1.26], steering: [-0.67, 0, 0.89] }[name] || [0, 0, 0]),
    )
  if (id === 'radiator')
    return V(
      ...({ cooler: [-0.34, 0, 0], hose: [0.132, 0.106, -0.18], cap: [0, 0.174, 0.069] }[name] || [0, 0, 0]),
    )
  return V(
    ...({
      radiator: [-0.58, 0, 0],
      cap: [-0.68, 0.219, -0.167],
      cooler: [-0.95, 0, 0],
      hose: [-0.138, 0.232, -0.05],
      fan: [-0.258, 0, 0],
      alternator: [-0.125, 0, 0.409],
      filter: [0, 0, 0.408],
    }[name] || [0, 0, 0]),
  )
}
