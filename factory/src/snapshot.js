// Capture the current WebGL camera, including PBR materials and the contact shadows.
// Do not rasterise the HTML controls into the exported image.
export async function snapshot(renderer, camera, scene, subject) {
  const canvas = renderer.domElement
  const scale = renderer.getPixelRatio(),
    width = canvas.clientWidth,
    height = canvas.clientHeight
  const ratio = Math.min(3200 / Math.max(width, height), Math.sqrt(6300000 / (width * height)))
  const frame = document.createElement('canvas')
  try {
    renderer.setPixelRatio(ratio)
    renderer.render(scene, camera)
    const w = (frame.width = canvas.width),
      h = (frame.height = canvas.height)
    const ctx = frame.getContext('2d', { alpha: false })
    const backdrop = ctx.createLinearGradient(0, 0, 0, h)
    ;['#e9ecf0', '#fafafa', '#dadee2', '#edf0f3'].forEach((color, i) =>
      backdrop.addColorStop([0, 0.38, 0.8, 1][i], color),
    )
    ctx.fillStyle = backdrop
    ctx.fillRect(0, 0, w, h)
    ctx.save()
    ctx.scale(w, h)
    const white = ctx.createRadialGradient(0.5, 0.41, 0, 0.5, 0.41, 0.641)
    white.addColorStop(0, 'white')
    white.addColorStop(0.435, '#ffffffd9')
    white.addColorStop(1, '#ffffff00')
    ctx.fillStyle = white
    ctx.fillRect(0, 0, 1, 1)
    ctx.restore()
    ctx.drawImage(canvas, 0, 0)
  } finally {
    renderer.setPixelRatio(scale)
    renderer.render(scene, camera)
  }
  const blob = await new Promise((resolve) => frame.toBlob(resolve, 'image/png'))
  if (!blob) throw Error('Не удалось сохранить изображение')
  const url = URL.createObjectURL(blob),
    a = document.createElement('a')
  a.download = 'DF904-' + subject + '.png'
  a.href = url
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
