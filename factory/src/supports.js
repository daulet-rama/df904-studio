import * as T from 'three'
// Bonnet gas struts, item 40 on printed page 108. Length follows the two mount points.
export function supports(scene) {
  const V = (...args) => new T.Vector3(...args)
  const up = V(0, 1, 0)
  const sides = [-1, 1].map((sign) => {
    const base = V(-0.152, 1.562, sign * 0.37),
      latch = V(-0.677, 1.671, sign * 0.354)
    const rig = new T.Group()
    function piece(radius, len, t, color) {
      const m = new T.Mesh(
        new T.CylinderGeometry(radius, radius, len, 24),
        new T.MeshStandardMaterial({ color, roughness: 0.28, metalness: 0.74 }),
      )
      m.position.y = t
      rig.add(m)
      return m
    }
    piece(0.014, 0.364, 0.194, 0x20252a)
    for (const y of [0.037, 0.353, 0.365]) piece(0.016, 0.009, y, 0x596471)
    const shaft = piece(0.008, 1, 0.5, 0xd8dfe9)
    const pin = piece(0.016, 0.037, 0, 0x3c414b)
    const tip = piece(0.016, 0.037, 0, 0x3c414b)
    tip.rotation.x = pin.rotation.x = Math.PI / 2
    rig.position.copy(base)
    scene.add(rig)
    return { rig, base, latch, shaft, tip }
  })
  return (hood, enabled) => {
    for (const { rig, base, latch, shaft, tip } of sides) {
      rig.visible = enabled
      if (!enabled) continue
      const delta = latch.clone().applyQuaternion(hood.quaternion).add(hood.position).sub(base)
      tip.position.y = delta.length()
      shaft.scale.y = delta.length() - 0.33
      shaft.position.y = 0.33 + shaft.scale.y * 0.5
      rig.quaternion.setFromUnitVectors(up, delta.normalize())
    }
  }
}
