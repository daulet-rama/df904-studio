import { ultra, spreadFor } from './ultra.js'
import { Vector3 } from 'three'
import { parts } from './catalog.js'
const V = (...v) => new Vector3(...v)
export function separate(id, name) {
  if (ultra) {
    const delta = spreadFor(id, name)
    if (delta) return V(...delta)
  }
  if (id === 'front' || id === 'rear') {
    return V(0, 0, [-0.62, 0.06, 0.52, 0.86][parts[id].nodes.indexOf(name)] * (id === 'front' ? 0.754 : 1))
  }
  if (id === 'ballast')
    return name === 'pin' ? V(-0.51, 0, 0.58) : V(0, 0, (Number(name.slice(6)) - 4.5) * 0.112)
  if (id === 'cab')
    return V(
      ...({ roof: [0, 0.53, 0], seat: [0.11, 0.31, 1.26], steering: [-0.67, 0, 0.89] }[name] || [0, 0, 0]),
    )
  if (id === 'radiator')
    return V(
      ...({ cooler: [-0.34, 0, 0], hose: [0.132, 0.106, -0.18], cap: [0, 0.174, 0.069] }[name] || [
        0, 0, 0,
      ]),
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
