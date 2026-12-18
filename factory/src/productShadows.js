import { ultra, baseForImages } from './ultra'
import hiPositions from './contact-ultra.json'
import * as T from 'three'

// A thin local shadow plane for each assembly. Its coordinates follow the same
// datum as the real meshes. The plane recedes before the camera goes underneath.
export function productShadows(scene, request) {
  const positions = hiPositions,
    cols = 9
  let atlas
  const plane = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({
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
    if (spec && !atlas) {
      atlas = new T.TextureLoader().load(baseForImages + 'contacts.png?v=body2', request)
      atlas.minFilter = T.LinearFilter
      atlas.generateMipmaps = false
      plane.material.alphaMap = atlas
      plane.material.needsUpdate = true
    }
    plane.visible = !!atlas?.image && !!spec && fade > 0 && el > 0
    if (!plane.visible) return
    if (key !== group) {
      const [i, x, y, z, w] = spec
      key = group
      plane.scale.setScalar(w)
      plane.position.set(x, y - w * 0.001, z)
      atlas.repeat.set(1 / cols, 1 / cols)
      atlas.offset.set((i % cols) / cols, (cols - 1 - Math.floor(i / cols)) / cols)
    }
    plane.material.opacity = (split ? 0.385 : 0.534) * fade * T.MathUtils.smoothstep(el, 0, 0.09)
  }
}
