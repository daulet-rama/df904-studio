import { geometryLoader, lightingMap } from './geometryLoader.js'
import { supports } from './supports.js'
import { ultra, baseForImages, spreadAll } from './ultra'
import { separate } from './separate'
import { metalOcclusion, installFilm } from './film'
import { productShadows } from './productShadows'
import { snapshot } from './snapshot'

import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { finishMaterial } from './studio'
import { parts } from './catalog'
const soft = ultra || import.meta.env.MODE === 'soft'
const V = (...v) => new T.Vector3(...v),
  clamp = T.MathUtils.clamp,
  lerp = T.MathUtils.lerp
const mobile = () => innerWidth < 760 && innerHeight > innerWidth
const small = () => innerHeight < 540
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const ease = (x) => x * x * (3 - 2 * x)
const progress = (v, a, b) => ease(clamp((v - a) / (b - a), 0, 1))
const angleDiff = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a))
const hinge = V(-0.135, 1.749, 0)
const zero = V()
function explosion(name) {
  if (name.startsWith('tube')) return V(name[4] === 'F' ? -0.34 : 0.37, 0, name[5] === 'L' ? 0.56 : -0.56)
  if (ultra && spreadAll(name)) return V(...spreadAll(name))
  if (name.startsWith('mass'))
    return V(0.37, 0, (name[4] === 'L' ? 1 : -1) * (1.764 + 0.123 * Number(name.at(-1))))
  if (/^(rear|front)/.test(name)) {
    const front = name.startsWith('front'),
      s = name.includes('L') ? 1 : -1
    const shift = name.endsWith('Hub') ? 0.57 : name.endsWith('Disk') ? 0.33 : name.endsWith('Rim') ? 0.14 : 0
    return V(front ? -0.34 : 0.37, 0, s * (0.937 + shift))
  }
  if (name.startsWith('weight')) return V(-1.09, 0.026, (Number(name.slice(6)) - 4.5) * 0.118)
  return V(
    ...({
      doorL: [0.47, 0.485, 1.075],
      doorR: [0.47, 0.485, -1.075],
      controls: [0.11, 0.68, -0.353],
      lift: [0.86, 0.46, 0],
      toplink: [1.17, 0.75, 0.16],
      topPin: [1.17, 0.75, 0.44],
      rodL: [0.95, 0.248, 0.49],
      rodR: [0.95, 0.248, -0.49],
      linkL: [1.17, -0.081, 0.256],
      linkR: [1.17, -0.081, -0.256],
      ramL: [0.573, 0.28, 0.46],
      ramR: [0.573, 0.28, -0.46],
      hydraulics: [0.96, 0.67, -0.36],
      pto: [0.908, 0.074, 0],
      drawbar: [0.901, -0.11, 0],
      hook: [1.177, -0.091, 0],
      compressor: [-0.38, 0.976, 0.86],
      oilLines: [-1.373, 0.665, 0],
      shields: [-0.976, 0.418, -0.651],
      cover: [0, 0.638, 0],
      rangeShaft: [0, -0.166, 0.984],
      reverseShaft: [0, -0.227, -0.818],
      input: [0, 0.136, 0.934],
      middle: [0, 0.215, -0.854],
      output: [0, 0.368, -1.147],
      clutch: [-0.316, 0.22, -0.495],
      drive: [0.321, 0, 0],
      brakes: [0.438, 0, 0],
      axle: [-0.256, -0.186, 0],
      wings: [0.536, 0.251, 0],
      tools: [0.205, 0.017, 0.617],
      steps: [-0.159, 0.107, 0],
      tank: [0.019, -0.235, 0],
      hood: [-0.67, 1.428, 0],
      engine: [-0.089, 0.579, 0],
      fan: [-0.574, 0.596, 0],
      radiator: [-0.961, 0.499, 0],
      cap: [-0.961, 0.724, 0],
      cooler: [-1.373, 0.501, 0],
      hose: [-0.768, 0.653, -0.459],
      alternator: [-0.419, 0.432, 0.756],
      filter: [0.08, 0.376, 0.637],
      exhaust: [0.052, 0.438, -0.705],
      airpipe: [0, 0.48, 0.5],
      air: [0, 0.807, 0.5],
      cab: [0.48, 0.494, 0],
      roof: [0.48, 1.084, 0],
      seat: [0.541, 0.819, 0.413],
      steering: [0.112, 0.739, 0.654],
      fenderL: [-0.282, 0.174, 0.723],
      fenderR: [-0.282, 0.174, -0.723],
      pin: [-1.09, 0, 1.321],
    }[name] || [0, 0, 0]),
  )
}
const floorMesh = (map, w, h) => {
  const obj = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false }),
  )
  obj.rotation.x = -Math.PI / 2
  return obj
}
function ground(scene, texture) {
  const floor = floorMesh(texture, 6, 6)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const ctx = canvas.getContext('2d'),
    gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  gradient.addColorStop(0, '#0c0f14f8')
  gradient.addColorStop(0.4, '#0c0f14fa')
  gradient.addColorStop(0.7, '#0c0f148f')
  gradient.addColorStop(1, '#0c0f1400')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 128, 128)
  const blob = new T.CanvasTexture(canvas)
  blob.colorSpace = T.SRGBColorSpace
  const contact = {}
  for (const s of [1, -1])
    for (const front of [true, false]) {
      const key = (front ? 'front' : 'rear') + (s === 1 ? 'L' : 'R') + 'Tire'
      const patch = (contact[key] = floorMesh(blob, front ? 0.825 : 0.964, front ? 0.567 : 0.715))
      patch.userData.origin = V(front ? -1.143 : 1.209, 0.006, (front ? 0.864 : 0.804) * s)
      scene.add(patch)
    }
  texture.colorSpace = T.SRGBColorSpace
  floor.renderOrder = -1
  scene.add(floor)
  return (nodes, fade, spread) => {
    floor.material.opacity = fade * (soft ? 0.65 : 0.719) * (1 - spread * 0.74)
    for (const [key, obj] of Object.entries(contact)) {
      obj.material.opacity = fade * 0.975
      obj.position.copy(obj.userData.origin).add(nodes[key].position)
    }
  }
}
async function lighting(scene, renderer) {
  const pm = new T.PMREMGenerator(renderer)
  try {
    const hdr = await lightingMap(new HDRLoader())
    scene.environment = pm.fromEquirectangular(hdr).texture
    scene.environmentIntensity = soft ? 0.94 : 1.12
    scene.environmentRotation.y = soft ? 0 : 2.08
    hdr.dispose()
  } catch {
    const env = new RoomEnvironment()
    scene.environment = pm.fromScene(env, 0.035).texture
    scene.environmentIntensity = 0.74
    env.dispose()
  }
  pm.dispose()
  const sun = new T.DirectionalLight(0xfff8f5, soft ? 0.68 : 2.34)
  sun.position.set(-3.1, 6.2, -4.2)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -3.12, right: 3.12, bottom: -2.9, top: 3.7, near: 0.3, far: 17 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.bias = -0.00024
  sun.shadow.normalBias = 0.0036
  sun.shadow.radius = 2.2
  const fill = new T.DirectionalLight(0xe2efff, soft ? 0.35 : 1.78)
  fill.position.set(1.8, 4.6, 2.41)
  scene.add(sun, fill, new T.HemisphereLight(0xf6faff, 0xc4c8d1, soft ? 0.12 : 0.706))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
}
export async function viewer(view, onSelect, onStop, onProgress) {
  const renderer = new T.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  })
  const canvas = renderer.domElement
  canvas.setAttribute(
    'aria-label',
    'Трёхмерная модель Dongfeng DF904. Вращайте стрелками, изменяйте масштаб клавишами плюс и минус.',
  )
  canvas.tabIndex = 0
  view.prepend(canvas)
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(24, 1, 0.01, 90)
  if (soft) installFilm()
  renderer.toneMapping = soft ? T.CustomToneMapping : T.NeutralToneMapping
  renderer.toneMappingExposure = soft ? 0.79 : 0.94

  const [{ scene: model, stream }, map] = await Promise.all([
    geometryLoader(new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), onProgress),
    new T.TextureLoader().loadAsync(baseForImages + 'ground.png?v=body2'),
    lighting(scene, renderer),
  ])
  const updateShadow = soft ? productShadows(scene, request) : null
  const updateSupports = supports(scene)
  let doors = false,
    weights = false,
    warmup = 3
  const updateFloor = ground(scene, map),
    nodes = {},
    bounds = {},
    tags = []
  // Animation, raycasting and markers keep stable group identities during upgrades.
  const fanPivot = new T.Group(),
    fanCenter = V(-1.206776, 1.247232, 0)
  fanPivot.position.copy(fanCenter)
  function mount(obj) {
    const id = obj.name
    let node = nodes[id]
    if (!node) {
      node = nodes[id] = new T.Group()
      node.name = id
      scene.add(node)
      if (id === 'fan') node.add(fanPivot)
    }
    const parent = id === 'fan' ? fanPivot : node
    // Compute bounds before parenting, while the part is in its model-space pose.
    bounds[id] = new T.Box3().setFromObject(obj)
    if (id === 'fan') obj.position.sub(fanCenter)
    parent.traverse((o) => {
      if (!o.isMesh) return
      o.geometry.dispose()
      o.material.dispose()
    })
    parent.clear()
    parent.add(obj)
    node.traverse((o) => {
      if (!o.isMesh) return
      o.userData.part = id
      o.material = o.material.clone()
      o.castShadow = o.material.name !== 'glass'
      o.receiveShadow = true
      o.material = finishMaterial(o.material, id)
      if (soft) o.material = metalOcclusion(o.material)
      if (o.material.name === 'glass') {
        o.material.side = T.DoubleSide
        o.material.depthWrite = false
      }
      o.userData.alpha = o.material.opacity
    })
    const { pos, rot, alpha } = node.userData
    if (pos) {
      node.userData.alpha = undefined
      place(node, pos, rot, alpha)
    }
  }
  for (const obj of [...model.children]) mount(obj)
  stream.attach((replacement) => {
    for (const obj of [...replacement.children]) mount(obj)
    renderer.shadowMap.needsUpdate = true
    request()
  })
  let running = false,
    studio = false,
    studioMix = 0
  let mode = 'overview',
    detail = null,
    split = false,
    amount = 0.88,
    auto = false,
    raf = 0,
    last = 0,
    tween = null
  let w = 0,
    h = 0,
    az = 0,
    el = 0,
    zoom = 1,
    goalZoom = 1,
    dx = 0,
    dy = 0,
    goalAz = 0,
    goalEl = 0,
    fade = 1,
    spread = 0
  let target = V(),
    dist = 1
  const ray = new T.Raycaster(),
    pointer = new T.Vector2()
  function frame() {
    const ratio = w / h,
      portrait = mobile(),
      compact = small()
    let a = -2.303,
      e = 0.092,
      center = V(0.012, 1.323, 0),
      height = 4.56,
      width = 6.12,
      x = 0.072,
      y = -0.018
    if (mode === 'engine') {
      a = -0.368
      e = 0.327
      center = V(-0.766, 1.324, 0.219)
      height = 2.835
      width = 4.23
      x = 0.077
      y = 0.005
    } else if (mode === 'explode') {
      a = -0.681
      e = 0.343
      center = V(-0.324, 1.61, 0)
      height = 6.89
      width = 9.15
      x = 0.024
      y = -0.023
    }
    if (portrait) {
      height = mode === 'explode' ? 8.42 : mode === 'engine' ? 5.68 : 5.04
      width = mode === 'explode' ? 7.96 : mode === 'engine' ? 4.144 : 4.64
      x = 0
      y = 0.019
    } else if (compact) {
      height *= 1.22
      y = 0.019
    }
    if (!portrait && !compact && ratio < 1.42 && mode === 'overview') {
      width = 5.68
      if (ratio > 1.05) {
        height = 5.12
        x = 0.105
      }
    }
    if (portrait && h < 700 && mode === 'engine') y = 0.048
    if (detail) {
      const p = parts[detail],
        b = new T.Box3()
      for (const key of p.nodes) b.union(bounds[key].clone().translate(split ? separate(detail, key) : zero))
      const size = b.getSize(V())
      center = b.getCenter(V())
      a = p.angle
      e = detail === 'cap' || detail === 'filter' ? 0.49 : 0.27
      if (soft) {
        a =
          {
            motor: -0.56,
            alternator: -0.92,
            filter: -0.43,
            front: -0.73,
            rear: -0.66,
            fan: -1.18,
            hood: -2.29,
          }[detail] ?? p.angle
        e =
          {
            motor: 0.32,
            alternator: 0.35,
            cap: 0.54,
            filter: 0.4,
            front: 0.21,
            rear: 0.23,
            hood: 0.19,
            seat: 0.45,
            steering: 0.68,
          }[detail] ?? 0.27
      }
      if (ultra) {
        if (detail === 'fastener') e = 0.56
        if (detail === 'clip') e = 0.54
        if (detail === 'filter' && split) {
          a = -0.38
          e = 0.57
        }
        if (detail === 'plug') e = 0.34
        if (detail === 'motor' && split) {
          a = -0.41
          e = 0.26
        }
      }
      if (split && ['front', 'rear'].includes(detail)) a = -1.018
      if (split && detail === 'radiator') a = -0.914
      if (split && detail === 'gears') {
        a = -0.135
        e = 0.91
      }
      if (split && detail === 'gearbox') {
        a = -0.242
        e = 0.781
      }
      if (['front', 'rear'].includes(detail) && !split) {
        a = -0.399
        e = 0.149
      }
      if (['brakes', 'axle', 'steps', 'wings'].includes(detail)) a = 1.254
      const projected = size.x * Math.abs(Math.cos(a)) + size.z * Math.abs(Math.sin(a))
      const extent = size.x * Math.abs(Math.sin(a)) + size.z * Math.abs(Math.cos(a))
      height = Math.max(size.y + extent * 0.154, projected * 0.735) * 1.58
      width = Math.max(projected + extent * 0.15, size.y * 0.86) * (portrait ? 1.154 : 1.89)
      if (detail === 'motor' && split) width *= 0.93
      if (detail === 'gearbox' && split && !portrait) {
        width *= 0.887
        height *= 0.879
      }
      if (detail === 'gears' && split) height *= 1.13
      if (!portrait && !split && ['hood', 'axle', 'steps', 'wings', 'brakes', 'frame'].includes(detail)) {
        width *= 0.884
        height *= 0.883
      }
      if (
        ultra &&
        ['pump', 'injectors', 'clip', 'loom', 'plug', 'starter', 'pleats', 'hose'].includes(detail)
      ) {
        width *= 0.937
        height *= 0.946
      }
      if (
        soft &&
        !portrait &&
        !split &&
        ['motor', 'alternator', 'filter', 'radiator', 'cap'].includes(detail)
      ) {
        width *= 0.88
        height *= 0.916
      }
      x = portrait ? 0 : clamp(202 / w, 0.128, 0.208)
      y = portrait ? -0.117 : 0.003
      if (portrait) height *= 1.78
      else if (compact) height *= 1.137
    }
    return {
      az: a,
      el: e,
      center,
      dist: Math.max(height, width / ratio) / (2 * Math.tan((24 * Math.PI) / 360)),
      x,
      y,
    }
  }
  let quality = 1,
    downshift = false,
    lag = 0
  function resize() {
    w = view.clientWidth
    h = view.clientHeight
    quality = Math.min(Math.max(devicePixelRatio, 1.25), Math.sqrt(5200000 / (w * h)), 2)
    downshift = false
    renderer.setPixelRatio(quality)
    renderer.setSize(w, h, false)
    const f = frame()
    dist = f.dist
    dx = f.x
    dy = f.y
    if (tween) {
      tween.f = f
    }
    request()
  }
  function pose(id) {
    const pos = V()
    let rot = 0,
      visible = true
    if (
      !detail &&
      mode !== 'explode' &&
      ['middle', 'input', 'output', 'rangeShaft', 'reverseShaft', 'clutch', 'pleats', 'filterDisk'].includes(
        id,
      )
    )
      visible = false
    if (!weights && !detail && mode !== 'explode' && (id.startsWith('weight') || id === 'pin'))
      visible = false
    if (!detail && mode !== 'explode' && id.startsWith('tube')) visible = false
    if (detail) {
      visible = parts[detail].nodes.includes(id)
      // Hidden objects stay at the origin to preserve valid transforms when switching parts.
      if (visible && split) pos.copy(separate(detail, id))
    } else if (mode === 'overview' && doors && id.startsWith('door')) rot = id === 'doorL' ? 1.07 : -1.07
    else if (mode === 'engine' && id === 'hood') rot = -1.091
    else if (mode === 'explode') pos.copy(explosion(id)).multiplyScalar(amount)
    if (!detail && mode === 'explode' && (id.startsWith('weight') || id === 'pin'))
      return { pos, rot, alpha: progress(amount, 0, 0.18) }
    return { pos, rot, alpha: visible ? 1 : 0 }
  }
  function place(node, pos, rot, alpha) {
    node.position.copy(pos)
    const door = node.name.startsWith('door')
    node.rotation.set(0, door ? rot : 0, door ? 0 : rot)
    if (rot) {
      const pivot = door ? V(0.84, 1.89, node.name === 'doorL' ? 0.669 : -0.669) : hinge
      node.position.add(pivot).sub(pivot.clone().applyQuaternion(node.quaternion))
    }
    node.visible = alpha > 0.008
    if (node.visible && node.userData.alpha !== alpha) {
      node.traverse((o) => {
        if (!o.isMesh) return
        const m = o.material
        m.opacity = o.userData.alpha * alpha
        const blend = m.name === 'window' || m.name === 'glass' || alpha < 0.999
        if (m.transparent !== blend) {
          m.transparent = blend
          m.depthWrite = !blend
          m.needsUpdate = true
        }
      })
    }
    node.userData.rot = rot
    node.userData.alpha = alpha
    node.userData.pos = pos
  }
  function transition(state, instant = false) {
    const previous = detail,
      oldMode = mode
    doors = state.doors
    weights = state.weights
    mode = state.mode
    detail = state.detail
    split = state.split
    amount = state.amount
    const f = frame(),
      start = {}
    for (const [id, node] of Object.entries(nodes)) {
      start[id] = {
        pos: node.userData.pos || V(),
        rot: node.userData.rot || 0,
        alpha: node.userData.alpha ?? 1,
        to: pose(id),
      }
    }
    const entering = detail && !previous,
      leaving = previous && !detail
    const side = V(Math.sin(az), 0.3, Math.cos(az))
    const lift = entering || leaving ? Math.min(0.65, Math.max(dist, f.dist) * 0.092) : 0
    let length = instant || reduced ? 0 : entering || leaving ? 985 : oldMode !== mode ? 1050 : 664

    goalAz = az
    goalEl = el
    goalZoom = zoom
    tween = {
      f,
      start,
      az,
      el,
      dx,
      dy,
      zoom,
      target: target.clone(),
      dist,
      fade,
      spread,
      time: performance.now(),
      length,
      entering,
      leaving,
      side,
      lift,
    }
    request()
  }
  function animate(t) {
    const s = tween,
      f = s.f
    const v = s.length ? clamp((t - s.time) / s.length, 0, 1) : 1
    const k = ease(v),
      u = s.entering ? progress(v, 0.14, 1) : s.leaving ? progress(v, 0, 0.86) : k
    az = goalAz = s.az + angleDiff(s.az, f.az) * u
    el = goalEl = lerp(s.el, f.el, u)
    dist = lerp(s.dist, f.dist, u)
    zoom = goalZoom = lerp(s.zoom, 1, u)
    dx = lerp(s.dx, f.x, u)
    dy = lerp(s.dy, f.y, u)
    target.lerpVectors(s.target, f.center, u)
    const pop = Math.sin(Math.PI * v) * s.lift
    target.addScaledVector(s.side, pop * u * (s.entering ? 1 : 0))
    for (const [id, a] of Object.entries(s.start)) {
      const n = nodes[id]
      // Ease larger assemblies out of the way before lifting the harness.
      const phase =
        ultra &&
        detail === 'motor' &&
        !s.entering &&
        [
          'loom',
          'plug',
          'filter',
          'pleats',
          'filterDisk',
          'starter',
          'fastener',
          'washer',
          'pump',
          'injectors',
        ].includes(id)
          ? split
            ? progress(v, 0.12, 1)
            : progress(v, 0, 0.88)
          : k
      const p = V().lerpVectors(a.pos, a.to.pos, phase)
      if (
        (s.entering || s.leaving) &&
        (id === 'cap' || id === 'filter') &&
        (s.entering ? a.to.alpha : a.alpha)
      ) {
        p.y += pop * (id === 'cap' ? 0.48 : -0.32)
      }
      if ((s.entering && a.to.alpha) || (s.leaving && a.alpha)) p.addScaledVector(s.side, pop)
      const blend = a.to.alpha < a.alpha ? progress(v, 0.08, 0.45) : progress(v, 0.54, 0.96)
      place(n, p, lerp(a.rot, a.to.rot, k), lerp(a.alpha, a.to.alpha, blend))
    }
    fade = lerp(s.fade, detail ? 0 : 1, detail ? progress(v, 0, 0.432) : progress(v, 0.51, 1))
    spread = lerp(s.spread, mode === 'explode' ? amount : 0, k)
    if (v >= 1) tween = null
  }
  function draw(t) {
    raf = 0
    const dt = Math.min((t - last) * 0.001, 0.063)
    last = t
    studioMix = lerp(studioMix, studio ? 1 : 0, reduced ? 1 : 1 - Math.exp(-14 * dt))
    if (Math.abs(studioMix - Number(studio)) < 0.0005) studioMix = Number(studio)
    if (running) fanPivot.rotation.x = (fanPivot.rotation.x + dt * 3.5) % (Math.PI * 2)
    if (tween || running) renderer.shadowMap.needsUpdate = true
    if (tween) animate(t)
    else {
      if (auto) goalAz += 0.273 * dt
      const k = 1 - Math.exp(-19 * dt)
      az = lerp(az, goalAz, k)
      el = lerp(el, goalEl, k)
      zoom = lerp(zoom, goalZoom, k)
    }
    const moving = !!(
      tween ||
      auto ||
      running ||
      studioMix !== Number(studio) ||
      Math.abs(goalAz - az) + Math.abs(el - goalEl) + Math.abs(goalZoom - zoom) > 0.0003
    )
    if (moving) lag = dt > 0.039 ? Math.min(lag + 1, 6) : Math.max(lag - 1, 0)
    else lag = 0
    if (!downshift && lag >= 3) {
      renderer.setPixelRatio(Math.min(quality, Math.sqrt(1070000 / (w * h)), 1))
      downshift = true
    } else if (downshift && !moving) {
      renderer.setPixelRatio(quality)
      downshift = false
    }
    const r = dist / zoom
    camera.position.setFromSphericalCoords(r, Math.PI / 2 - el, az).add(target)
    camera.near = Math.min(0.04, r * 0.017)
    camera.setViewOffset(w, h, -w * dx * (1 - studioMix), -h * dy * (1 - studioMix), w, h)
    camera.lookAt(target)
    if (soft) {
      renderer.toneMappingExposure = 0.844 - 0.201 * fade
      updateFloor(nodes, fade, spread)
      updateShadow(detail, split, tween ? progress((t - tween.time) / tween.length, 0.79, 1) : 1, el)
    }
    updateSupports(nodes.hood, !detail && mode !== 'explode' && nodes.hood.userData.alpha > 0.98)
    renderer.render(scene, camera)
    if (warmup > 0) {
      warmup--
      request()
    }
    positionTags()
    if (
      tween ||
      studioMix !== Number(studio) ||
      auto ||
      running ||
      Math.abs(goalAz - az) + Math.abs(el - goalEl) + Math.abs(goalZoom - zoom) > 0.0003
    )
      request()
  }
  function request() {
    if (!raf) raf = requestAnimationFrame(draw)
  }
  function stop() {
    if (auto) {
      auto = false
      goalAz = az
      onStop()
    }
  }
  function finish() {
    if (tween) {
      renderer.shadowMap.needsUpdate = true
      animate(tween.time + tween.length + 1)
    }
  }
  function positionTags() {
    const occupied = []
    for (const tag of tags) {
      const p = V(...tag.p)
      if (tag.mirror && Math.cos(az) < 0) p.z *= -1
      if (tag.name) p.applyMatrix4(nodes[tag.name].matrixWorld)
      p.project(camera)
      const x = ((p.x + 1) * w) / 2,
        y =
          ((1 - p.y) * h) / 2 -
          (tag.name === 'cap' || (ultra && ['fastener', 'plug', 'clip'].includes(tag.name)) ? 36 : 0)
      const backView = Math.sin(az) > 0.42 && el < 0.79
      if (!detail && mode === 'overview' && tag.button.dataset.part === 'hitch' && !backView) {
        tag.button.hidden = true
        continue
      }
      const covered =
        (!detail && mode === 'overview' && backView && tag.p[0] < -0.65) ||
        (!detail && mode === 'engine' && (backView || Math.cos(az) < -0.2))
      const hide =
        covered ||
        tween ||
        p.z > 1 ||
        p.z < 0 ||
        x < 19 ||
        x > w - 19 ||
        y < (mobile() ? 123 : small() ? 57 : 82) ||
        y > h - (mobile() ? 99 : small() ? 56 : 83) ||
        occupied.some(([a, b]) => Math.hypot(x - a, y - b) < (mobile() ? 36 : 42))
      tag.button.hidden = !!hide
      if (!hide) {
        occupied.push([x, y])
        tag.button.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0) translate(-50%,-50%)'
        tag.button.classList.toggle('reverse', x > w * 0.68)
        tag.button.classList.toggle('fold', x < (mobile() ? 119 : 150) || x > w - 146)
      }
    }
  }
  function changeZoom(factor) {
    finish()
    stop()
    goalZoom = clamp(goalZoom * factor, 0.67, detail ? (ultra ? 5.75 : 3.65) : 4.3)
    request()
  }
  function hit(e) {
    pointer.set((e.clientX / w) * 2 - 1, 1 - (e.clientY / h) * 2)
    ray.setFromCamera(pointer, camera)
    const visible = Object.values(nodes).filter((n) => n.visible)
    return ray
      .intersectObjects(visible, true)
      .find((h) => h.object.material.name !== 'glass' || h.object.userData.part.startsWith('door'))?.object
      .userData.part
  }
  const fingers = new Map()
  let origin = null,
    pinch = 0
  const gap = () => {
    let [a, b] = fingers.values()
    return Math.hypot(a.x - b.x, a.y - b.y)
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (![0, 2].includes(e.button)) return
    stop()
    canvas.setPointerCapture(e.pointerId)
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (fingers.size === 1 && e.button === 0 && !e.shiftKey) origin = { x: e.clientX, y: e.clientY }
    else {
      origin = null
      if (fingers.size === 2) pinch = gap()
    }
  })
  canvas.addEventListener('contextmenu', (e) => e.preventDefault())
  function pan(x, y) {
    const scale = (((2 * dist) / zoom) * Math.tan(Math.PI / 15)) / h
    target.addScaledVector(V(1, 0, 0).applyQuaternion(camera.quaternion), -x * scale)
    target.addScaledVector(V(0, 1, 0).applyQuaternion(camera.quaternion), y * scale)
    request()
  }
  canvas.addEventListener('pointermove', (e) => {
    if (!fingers.has(e.pointerId)) return
    const a = fingers.get(e.pointerId),
      x = e.clientX,
      y = e.clientY
    fingers.set(e.pointerId, { x, y })
    if (fingers.size > 1) {
      const d = gap()
      if (pinch > 1) changeZoom(d / pinch)
      pan((x - a.x) * 0.5, (y - a.y) * 0.5)
      pinch = d
      return
    }
    if (origin && Math.hypot(x - origin.x, y - origin.y) < 5) return
    origin = null
    finish()
    if (e.shiftKey || e.buttons & 2) return pan(x - a.x, y - a.y)
    goalAz -= ((x - a.x) * 5.55) / Math.min(900, w)
    goalEl = clamp(goalEl + ((y - a.y) * 3.15) / Math.min(900, h), detail ? -1.48 : 0.012, 1.465)
    request()
  })
  canvas.addEventListener('pointerup', (e) => {
    if (!fingers.has(e.pointerId)) return
    fingers.delete(e.pointerId)
    if (origin && !tween && !studio && Math.hypot(e.clientX - origin.x, e.clientY - origin.y) < 6) {
      const key = hit(e)
      if (key) onSelect(key)
    }
    origin = null
  })
  canvas.addEventListener('pointercancel', () => {
    fingers.clear()
    origin = null
  })
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault()
      changeZoom(Math.exp(-clamp(e.deltaY, -120, 120) * 0.00165))
    },
    { passive: false },
  )
  canvas.addEventListener('keydown', (e) => {
    if (e.key === '+' || e.key === '=') changeZoom(1.21)
    if (e.key === '-') changeZoom(0.826)
    if (!e.key.startsWith('Arrow')) return
    stop()
    finish()
    e.preventDefault()
    goalAz += (e.key === 'ArrowLeft' ? 1 : e.key === 'ArrowRight' ? -1 : 0) * 0.242
    goalEl = clamp(
      goalEl + (e.key === 'ArrowUp' ? 1 : e.key === 'ArrowDown' ? -1 : 0) * 0.167,
      detail ? -1.48 : 0.012,
      1.465,
    )
    request()
  })
  resize()
  window.addEventListener('resize', resize)
  canvas.addEventListener('webglcontextrestored', request)
  return {
    transition,
    stream,
    angle(value) {
      finish()
      goalAz = az + angleDiff(az, value)
      goalEl = 0.082
      request()
    },
    studio(value) {
      finish()
      studio = value
      request()
    },
    capture() {
      return snapshot(renderer, camera, scene, detail || mode)
    },
    fan(value) {
      running = value
      request()
    },
    zoom: changeZoom,
    markers(arr) {
      tags.splice(0, tags.length, ...arr)
      request()
    },
    rotate(value) {
      auto = value
      if (!value) goalAz = az
      request()
    },
  }
}
