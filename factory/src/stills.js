import { baseForImages } from './ultra'
import { parts } from './catalog'

// The gallery is loaded on demand, one rendered view at a time.
export function gallery({ panel, dialog, icon, current, choose }) {
  const ids =
    'overview sideView backView engine motor hitch topPin compressor pump loom radiator cooler fan filter alternator cab seat steering doors controls front rear hood gearbox clutch gears tank'.split(
      ' ',
    )
  const title = (id) =>
    ({ backView: 'Вид сзади', sideView: 'Вид сбоку' })[id] ||
    parts[id]?.name ||
    (id === 'engine' ? 'Под капотом' : 'Dongfeng DF904')
  let index = Math.max(0, ids.indexOf(current))
  panel(
    'Студийные рендеры',
    `
    <div class="still-view" tabindex="0"><img alt="" draggable="false"><span class="image-status">Загрузка…</span></div>
    <div class="film" aria-label="Выберите ракурс">${ids.map((id, i) => `<button data-shot="${i}" aria-label="${title(id)}" title="${title(id)}"><img alt="" width="68" height="51" src="${baseForImages}thumb/${id}.webp?v=body2"></button>`).join('')}</div>
    <div class="still-bar">
      <div class="caption" aria-live="polite"><small></small><strong></strong></div>
      <div class="stepper">
        <button class="pill round" data-step="-1" aria-label="Предыдущий рендер">${icon('chevron-left')}</button>
        <button class="pill round" data-step="1" aria-label="Следующий рендер">${icon('chevron-right')}</button>
      </div>
      <div class="still-actions">
        <a class="round pill" title="Скачать WebP" aria-label="Скачать WebP" download>${icon('download')}</a>
        <button class="primary show3d">${icon('box')}<span>Открыть в 3D</span></button>
      </div>
    </div>`,
    'shots',
  )
  const q = (s) => dialog.querySelector(s),
    img = q('.still-view img'),
    view = q('.still-view')
  function zoom(value, x = 0.5, y = 0.5) {
    view.classList.toggle('loupe', value)
    img.style.transformOrigin = x * 100 + '% ' + y * 100 + '%'
  }
  function display() {
    zoom(false)
    const id = ids[index]
    for (const b of dialog.querySelectorAll('[data-shot]')) {
      const active = +b.dataset.shot === index
      b.setAttribute('aria-pressed', String(active))
      if (active) b.scrollIntoView({ inline: 'center', block: 'nearest' })
    }
    q('small').textContent = String(index + 1).padStart(2, '0') + ' / ' + ids.length
    q('strong').textContent = title(id)
    q('.image-status').textContent = 'Загрузка…'
    img.style.opacity = '0'
    img.onload = () => {
      q('.image-status').textContent = ''
      img.style.opacity = '1'
    }
    img.onerror = () => {
      q('.image-status').textContent = 'Не удалось загрузить рендер'
    }
    img.src = baseForImages + 'stills/' + id + '.webp?v=body2'
    img.alt = title(id)
    q('a').href = img.src
    q('a').download = 'DF904-' + id + '.webp'
  }
  for (const b of dialog.querySelectorAll('[data-shot]'))
    b.onclick = () => {
      index = +b.dataset.shot
      display()
    }
  const step = (n) => {
    index = (index + n + ids.length) % ids.length
    display()
  }
  q('.show3d').onclick = () => {
    dialog.close()
    choose(ids[index])
  }
  for (const b of dialog.querySelectorAll('[data-step]')) b.onclick = () => step(+b.dataset.step)
  dialog.onkeydown = (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault()
      step(e.key === 'ArrowLeft' ? -1 : 1)
    }
  }
  dialog.addEventListener(
    'close',
    () => {
      dialog.onkeydown = null
    },
    { once: true },
  )
  let start
  view.onpointerdown = (e) => {
    start = { x: e.clientX, y: e.clientY }
    view.setPointerCapture(e.pointerId)
  }
  function focus(e, active) {
    const box = view.getBoundingClientRect()
    zoom(active, (e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height)
  }
  view.onpointermove = (e) => {
    if (view.classList.contains('loupe')) focus(e, true)
  }
  view.onpointerup = (e) => {
    if (!start) return
    const dx = e.clientX - start.x
    if (Math.hypot(dx, e.clientY - start.y) < 8) focus(e, !view.classList.contains('loupe'))
    else if (!view.classList.contains('loupe') && Math.abs(dx) > 46) step(dx < 0 ? 1 : -1)
    start = null
  }
  view.onkeydown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      zoom(!view.classList.contains('loupe'))
    }
  }
  display()
}
