import * as T from 'three'
import positions from './contact-data.json'

// A thin local shadow plane for each assembly. Its coordinates follow the same
// datum as the real meshes. The plane recedes before the camera goes underneath.
export function productShadows(scene, request) {
  const atlas = new T.TextureLoader().load('./contacts.png', request)
  atlas.minFilter = T.LinearFilter
  atlas.generateMipmaps = false
  const plane = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({
      alphaMap: atlas,
      transparent: true,
      depthWrite: false,
      color: 0x17181a,
      toneMapped: false,
    }),
  )
  plane.visible = false
  plane.rotation.x = -Math.PI * 0.5
  plane.renderOrder = -1
  scene.add(plane)
  let key = null
  return (detail, split, fade, el) => {
    const group = detail + (split ? 'Split' : '')
    const spec = Object.hasOwn(positions, group) ? positions[group] : null
    plane.visible = !!atlas.image && !!spec && fade > 0 && el > 0
    if (!plane.visible) return
    if (key !== group) {
      const [i, x, y, z, w] = spec
      key = group
      plane.scale.setScalar(w)
      plane.position.set(x, y - w * 0.001, z)
      atlas.repeat.set(1 / 5, 1 / 5)
      atlas.offset.set((i % 5) / 5, (4 - Math.floor(i / 5)) / 5)
    }
    plane.material.opacity = (split ? 0.385 : 0.534) * fade * T.MathUtils.smoothstep(el, 0, 0.09)
  }
}
