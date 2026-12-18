import { partLoading } from './partLoading'
import { references, referenceFor } from './references'
import { gallery } from './stills'
import { ultra } from './ultra'
import { powertrain } from './catalog'
import { openBook } from './book.js'
import { bookMap } from './catalog'
import './style.css'
import {
  createIcons,
  Camera,
  Download,
  Images,
  Columns2,
  ChevronsLeftRight,
  Box,
  Engine,
  Layers,
  SlidersHorizontal,
  CircleHelp,
  Maximize,
  Minimize,
  X,
  Plus,
  Minus,
  Scan,
  Rotate3D,
  ChevronRight,
  ChevronLeft,
  ArrowLeft,
  ArrowUpRight,
  CircleDot,
  LayoutGrid,
  Search,
  MousePointerClick,
  ZoomIn,
  Play,
  Pause,
  ChevronUp,
  BookOpen,
} from 'lucide'
import { parts, specs } from './catalog'
import { viewer } from './scene'
const $ = (s) => document.querySelector(s)
const icons = {
  Camera,
  Download,
  Images,
  Columns2,
  ChevronsLeftRight,
  Box,
  Engine,
  Layers,
  SlidersHorizontal,
  CircleHelp,
  Maximize,
  Minimize,
  X,
  Plus,
  Minus,
  Scan,
  Rotate3D,
  ChevronRight,
  ChevronLeft,
  ArrowLeft,
  ArrowUpRight,
  CircleDot,
  LayoutGrid,
  Search,
  MousePointerClick,
  ZoomIn,
  Play,
  Pause,
  ChevronUp,
  BookOpen,
}
const icon = (n) => '<i data-lucide="' + n + '"></i>'
const paint = () => createIcons({ icons, attrs: { 'stroke-width': 1.8, 'aria-hidden': 'true' } })
const button = (action, ic, title, cls = 'tool') =>
  `<button class="${cls}" data-action="${action}" title="${title}" aria-label="${title}">${icon(ic)}</button>`
const nav = (key, ic, title) => `<button data-mode="${key}">${icon(ic)}${title}</button>`
const features = Object.keys(parts)
const state = {
  mode: 'overview',
  detail: null,
  split: false,
  amount: 0.88,
  auto: false,
  marks: true,
  fan: false,
  doors: false,
  weights: false,
}
if (ultra || import.meta.env.MODE === 'soft') {
  const params = new URLSearchParams(location.search)
  const key = params.get('part')
  if (features.includes(key)) {
    state.detail = key
    state.split = parts[key].split && params.get('split') === '1'
    state.marks = params.get('marks') !== '0'
  }
}
let scene,
  history = [],
  failed = false
const app = $('#app')
const preview = document.createElement('img')
preview.className = 'loading-preview'
preview.alt = ''
const previews = [
  'hitch',
  'motor',
  'front',
  'rear',
  'hood',
  'gearbox',
  'cab',
  'radiator',
  'pump',
  'compressor',
  'loom',
  'cooler',
  'topPin',
  'seat',
  'steering',
  'doors',
  'controls',
  'gears',
  'clutch',
  'tank',
  'fan',
  'filter',
  'alternator',
]
preview.src = previews.includes(state.detail)
  ? './stills/' + state.detail + '.webp?v=body2'
  : './preview.webp?v=body2'
$('#viewport').append(preview)
app.insertAdjacentHTML(
  'beforeend',
  `
 <div id="hotspots"></div>
 <header>
  <a class="brand" href="https://kazkioti.kz/ru" target="_blank" rel="noopener" aria-label="Перейти на сайт KAZKIOTI"><img src="./kazkioti.png" alt="KAZKIOTI"></a>
  <nav aria-label="Режим просмотра">${nav('overview', 'box', 'Обзор')}${nav('engine', 'engine', 'Под капотом')}${nav('explode', 'layers', 'Разборка')}</nav>
  <div class="aux"><button class="specs pill" data-action="spec" aria-label="Характеристики">${icon('sliders-horizontal')}<span>Характеристики</span></button><button class="pill book" data-action="book" aria-label="Заводские схемы">${icon('book-open')}<span>Схемы</span></button>${button('stills', 'images', 'Студийные рендеры', 'round pill')}${button('help', 'circle-help', 'Управление', 'round pill')}</div>
 </header>
 <section id="info" aria-live="polite"></section>
 <section id="detail" hidden></section>
 <div id="studio" hidden>
  <button class="pill" data-action="studio">${icon('arrow-left')}Вернуться</button>
  <button class="pill save" data-action="save">${icon('download')}Сохранить PNG</button>
 </div>
 <div id="loader" role="status"><span>Загрузка трактора · 0%</span><progress value="0" max="1"></progress></div>
 <aside id="part-load" hidden>
  <div role="status" aria-live="polite"><strong></strong><small></small><progress value="0" max="1" aria-label="Загрузка узла"></progress></div>
  <button class="retry" hidden>Повторить</button>
  <button class="dismiss" aria-label="Отменить открытие узла" title="Отменить">${icon('x')}</button>
 </aside>
 <footer>
  <button class="catalog" aria-label="Каталог узлов" data-action="catalog">${icon('layout-grid')}<span>Каталог узлов</span>${icon('chevron-up')}</button>
  <div class="dock pill" role="group" aria-label="Управление моделью">
  ${button('out', 'minus', 'Отдалить')}${button('in', 'plus', 'Приблизить')}<i class="line"></i>
  ${button('reset', 'scan', 'Исходный ракурс')}${button('marks', 'circle-dot', 'Скрыть метки')}
  <i class="line"></i>${button('studio', 'camera', 'Фоторежим')}${button('fullscreen', 'maximize', 'Во весь экран')}
  </div>
  <button class="auto" data-action="auto" aria-label="Автовращение" aria-pressed="false">${icon('Rotate3D')}<span>Автовращение</span><i></i></button>
 </footer>
 <dialog aria-labelledby="panel-title"><div class="head"></div><div class="body"></div></dialog>
`,
)
const loading = partLoading($('#part-load'), () => scene?.stream)
const control = (a) => $('[data-action="' + a + '"]')
const dialog = $('dialog')
const backIcon = icon('arrow-left')
function label(a, text) {
  const el = control(a)
  el.title = text
  el.setAttribute('aria-label', text)
}
function auto(value) {
  state.auto = value
  scene?.rotate(value)
  control('auto').setAttribute('aria-pressed', String(value))
}
function updateInfo() {
  const { mode, detail, split } = state
  app.dataset.mode = mode
  app.classList.toggle('isolated', !!detail)
  for (const el of document.querySelectorAll('nav button'))
    el.setAttribute('aria-pressed', String(el.dataset.mode === mode))
  $('#info').hidden = !!detail
  $('#detail').hidden = !detail
  if (detail) {
    const p = parts[detail],
      idx = features.indexOf(detail)
    $('#detail').scrollTop = 0
    $('#detail').innerHTML = `
    <button data-action="back" class="back">${backIcon} ${history.length ? 'Назад' : 'К трактору'}</button>
    <div class="detail-label">DF904 <span>/</span> Узел ${String(idx + 1).padStart(2, '0')}</div>
    <h2>${p.name}</h2>${p.code ? `<div class="code">${p.code}</div>` : ''}
    <p>${p.info}</p>
    <div class="detailSources">
    ${bookMap[detail] ? `<button class="page ref" data-action="book">${icon('book-open')}${detail === 'motor' ? 'Параметры' : 'Схема'} · с. ${bookMap[detail]} ${icon('arrow-up-right')}</button>` : '<div class="page">Форма условная · без артикула</div>'}
    ${referenceFor(detail) === detail ? '<button class="page ref" data-action="refs">' + icon('columns-2') + 'Сверить с фото</button>' : ''}
    </div>
    <div class="actions">
     ${detail === 'fan' ? '<button class="primary" data-action="fan">' + icon(state.fan ? 'pause' : 'play') + (state.fan ? 'Остановить' : 'Запустить') + '</button>' : p.split ? `<button class="primary" data-action="split">${icon(split ? 'box' : 'layers')}${split ? 'Собрать' : 'Разобрать'}</button>` : `<button data-action="overview" class="primary">${icon('box')}Весь трактор</button>`}
     ${detail === 'motor' ? button('fan', state.fan ? 'pause' : 'play', state.fan ? 'Остановить вентилятор' : 'Запустить вентилятор', 'round pill') : ''}
     ${button('prev', 'chevron-left', 'Предыдущий узел', 'round pill')}${button('next', 'chevron-right', 'Следующий узел', 'round pill')}
    </div>`
  } else {
    history = []
    const titles = {
      overview: `<div class="eyebrow">Dongfeng</div><h1>DF904</h1><div class="facts"><span>90 л.с.</span><b></b><span>4×4</span><b></b><span>12F+4R</span></div>
        <div class="quick"><button class="inspect pill evidence" data-action="refs">${icon('columns-2')}Сверить с фото</button><button class="inspect pill" data-part="hitch">${icon('layers')}Задняя навеска</button>
        <button class="inspect pill" data-action="doors">${icon('box')}${state.doors ? 'Закрыть двери' : 'Открыть двери'}</button>
        <button class="inspect pill" data-action="weights">${icon(state.weights ? 'minus' : 'plus')}${state.weights ? 'Снять грузы' : 'Передние грузы'}</button></div>`,
      engine: `<div class="eyebrow">YTO LR4M5</div><h1>Двигатель</h1><div class="facts"><span>5,13 л</span><b></b><span>4 цилиндра</span></div>
    <button class="inspect pill" data-part="motor">Извлечь двигатель ${icon('arrow-up-right')}</button>
    <button class="closehood" data-mode="overview">${backIcon} Закрыть капот</button>`,
      explode: `<div class="eyebrow">Dongfeng DF904</div><h1>Разборка</h1>
    <div class="slider"><input type="range" min="0" max="100" value="${Math.round(state.amount * 100)}" aria-label="Степень разборки"><output>${Math.round(state.amount * 100)}%</output></div>
    <button class="inspect pill" data-mode="overview">${icon('box')} Собрать трактор</button>`,
    }
    $('#info').innerHTML = titles[mode]
    if (mode === 'explode') {
      const input = $('.slider input')
      input.style.setProperty('--pct', input.value + '%')
      input.oninput = () => {
        state.amount = +input.value / 100
        $('output').textContent = input.value + '%'
        input.style.setProperty('--pct', input.value + '%')
        scene?.transition(state, true)
      }
    }
  }
  control('marks').disabled =
    !!detail &&
    ![
      'motor',
      'radiator',
      'cab',
      ...(ultra ? ['pump', 'filter', 'loom', 'hose', 'hitch', 'gearbox', 'links'] : []),
    ].includes(detail)
}
function updateTags() {
  const layer = $('#hotspots')
  layer.innerHTML = ''
  const tags = []
  control('marks').setAttribute('aria-pressed', String(state.marks))
  label('marks', state.marks ? 'Скрыть метки' : 'Показать метки')
  function mark(id, p, name, mirror = false, main = false, title = '') {
    const button = document.createElement('button')
    const text = title || parts[id]?.name || 'Открыть капот'
    button.setAttribute('aria-label', text)
    button.className = 'marker' + (main ? ' hero' : '')
    button.innerHTML = '<i>' + icon('plus') + '</i><span>' + text + '</span>'
    button.hidden = true
    if (id === 'open') button.dataset.mode = 'engine'
    else button.dataset.part = id
    layer.append(button)
    if (powertrain.includes(name)) p = [p[0] * 0.862 - 0.131, p[1] * 0.968 + 0.014, p[2] * 0.792]
    if (['seat', 'steering'].includes(name)) p[0] -= 0.191
    tags.push({ p, name, button, mirror })
  }
  if (scene && state.marks) {
    const { mode, detail, split } = state
    if (!detail && mode === 'overview') {
      mark('open', [-0.644, 1.832, 0.215], null, true, true)
      mark('cab', [0.704, 2.132, 0.63], null, true)
      mark('rear', [1.216, 0.755, 0.955], null, true)
      mark('hitch', [1.914, 1.1, 0], null, false)
    } else if (!detail && mode === 'explode') {
      mark('motor', [-0.621, 1.372, 0.311], 'engine')
      mark('hood', [-0.837, 1.551, 0.46], 'hood')
      mark('radiator', [-1.46, 1.357, 0.255], 'radiator')
      mark('cab', [0.841, 2.21, 0.623], 'cab')
      mark('rear', [1.202, 0.81, 0.97], 'rearLHub')
      mark('front', [-1.15, 0.56, 0.97], 'frontLHub')
      mark('hitch', [1.57, 1.184, 0], 'lift')
      mark('gearbox', [0.44, 0.858, 0], 'transmission')
      mark('ballast', [-2.119, 0.697, 0.221], 'weight7')
    } else if (!detail || detail === 'motor' || detail === 'radiator') {
      if (detail !== 'radiator') {
        mark('filter', [-0.315, 0.988, 0.416], 'filter')
        mark('alternator', [-1.023, 1.168, 0.423], 'alternator')
        if (!detail) mark('motor', [-0.615, 1.466, 0.283], 'engine')
        mark('radiator', [-1.412, 1.344, 0.316], 'radiator')
        if (ultra && detail === 'motor') {
          mark('compressor', [-1.071, 1.4, 0.375], 'compressor')
          mark('pump', [-0.646, 1.064, 0.449], 'pump')
          mark('loom', [-0.558, 1.306, 0.52], 'loom')
          mark('fastener', [-0.471, 1.563, 0.14], 'fastener')
          if (split) mark('starter', [-0.505, 1.119, -0.448], 'starter')
        }
        if (split) mark('fan', [-1.248, 1.26, 0.008], 'fan')
      }
      if (detail === 'radiator' || split) {
        mark('cap', [-1.406, 1.615, 0.17], 'cap')
        mark('hose', [-1.178, 1.563, -0.163], 'hose')
        mark('cooler', [-1.59, 1.228, 0.059], 'cooler')
      }
    } else if (detail === 'hitch') {
      mark('toplink', [1.775, 1.51, 0], 'toplink')
      mark('links', [2.164, 0.618, 0.403], 'linkL')
      mark('hydraulics', [1.779, 1.44, -0.306], 'hydraulics')
      mark('drawbar', [1.92, 0.535, 0], 'drawbar')
      if (split) mark('lift', [1.314, 1.219, 0.118], 'lift')
    } else if (detail === 'gearbox') {
      mark('gears', [0.442, 0.876, 0.128], 'input')
      mark('clutch', [-0.143, 0.806, 0.14], 'clutch')
    } else if (detail === 'links') {
      mark('rods', [1.816, 0.89, 0.327], 'rodL')
    } else if (ultra && detail === 'loom') {
      mark('plug', [-0.385, 1.521, 0.312], 'plug')
    } else if (ultra && detail === 'hose') {
      mark('clip', [-1.32, 1.533, -0.153], 'clip')
    } else if (ultra && detail === 'filter' && split) {
      mark('pleats', [-0.315, 0.982, 0.399], 'pleats')
    } else if (ultra && detail === 'pump') {
      mark('injectors', [-0.65, 1.333, 0.48], 'injectors')
    } else if (detail === 'cab') {
      mark('steering', [0.633, 1.869, 0.08], 'steering')
      mark('seat', [1.237, 1.903, 0.179], 'seat')
    }
  }
  scene?.markers(tags)
}
function refresh(instant = false) {
  loading.cancel()
  if (!['fan', 'motor'].includes(state.detail)) state.fan = false
  scene?.fan(state.fan)
  auto(false)
  updateInfo()
  updateTags()
  paint()
  scene?.transition(state, instant)
}
function changeMode(mode) {
  const apply = () => {
    state.mode = mode
    state.detail = null
    state.split = false
    if (mode === 'explode' && state.amount < 0.02) state.amount = 0.88
    refresh()
  }
  if (mode === 'engine') loading.open('Под капотом', parts.motor.nodes, apply)
  else apply()
}
function inspect(part, stack = false, fromList = false) {
  if (!Object.hasOwn(parts, part)) return
  if (state.detail === part) return loading.cancel()
  loading.open(parts[part].name, parts[part].nodes, () => {
    if (stack && state.detail) history.push([state.detail, state.split])
    else history = []
    if (fromList) state.mode = 'overview'
    state.detail = part
    state.split = false
    refresh()
  })
}
function back() {
  if (loading.cancel()) return
  if (state.studio) return commands.studio()

  if (history.length) {
    ;[state.detail, state.split] = history.pop()
    refresh()
  } else if (state.detail) {
    state.detail = null
    state.split = false
    refresh()
  } else changeMode('overview')
}
function select(id) {
  if (!state.detail && id === 'hood') {
    if (state.mode === 'overview') return changeMode('engine')
    if (state.mode === 'engine') return changeMode('overview')
  }
  let part = ultra ? { clipEnd: 'clip', filterDisk: 'filter', washer: 'fastener' }[id] || id : id
  if (id.startsWith('tube')) part = id[4] === 'F' ? 'front' : 'rear'
  if (id.startsWith('front') || id.startsWith('fender')) part = 'front'
  if (id.startsWith('rear')) part = 'rear'
  if (id.startsWith('weight') || id === 'pin') part = 'ballast'
  if (id === 'engine') part = 'motor'
  if (id.startsWith('door') && !state.detail && state.mode === 'overview') return commands.doors()
  if (id.startsWith('mass')) part = 'masses'
  if (
    [
      'linkL',
      'linkR',
      'rodL',
      'rodR',
      'toplink',
      'lift',
      'ramL',
      'ramR',
      'hydraulics',
      'drawbar',
      'hook',
      'topPin',
      'pto',
    ].includes(id) &&
    !state.detail
  )
    part = 'hitch'
  else
    part =
      {
        linkL: 'links',
        linkR: 'links',
        rodL: 'rods',
        rodR: 'rods',
        ramR: 'rams',
        ramL: 'rams',
        doorL: 'doors',
        doorR: 'doors',
        rangeShaft: 'gears',
        reverseShaft: 'gears',
        input: 'gears',
        middle: 'gears',
        output: 'gears',
        transmission: 'gearbox',
        cover: 'gearbox',
        chassis: 'frame',
      }[id] || part

  if (id === 'airpipe') part = 'air'
  if (parts[part] && part !== state.detail) inspect(part, true)
  else if (parts[state.detail]?.split) {
    state.split = !state.split
    refresh()
  }
}
function panel(title, body, cls = '') {
  auto(false)
  dialog.className = cls
  $('.head').innerHTML = '<h2 id="panel-title">' + title + '</h2>' + button('close', 'x', 'Закрыть', 'round')
  $('.body').innerHTML = body
  paint()
  dialog.showModal()
  $('.body').scrollTop = 0
}
function catalog() {
  const items = features
    .map((id, i) => {
      const p = parts[id]
      return `<button class="row" data-part="${id}"><span class="num">${String(i + 1).padStart(2, '0')}</span><span>${p.name}<small>${p.code || p.ref || '3D-модель'}</small></span>${icon('chevron-right')}</button>`
    })
    .join('')
  panel(
    'Каталог узлов',
    `<label class="search">${icon('search')}<input type="search" placeholder="Название или артикул" aria-label="Поиск по названию или артикулу"></label><button class="allparts" data-action="book">Заводские схемы и все артикулы ${icon('arrow-up-right')}</button><div class="list">${items}</div><p hidden id="empty">Отдельной 3D-модели нет. Попробуйте поиск по всем артикулам выше.</p>`,
  )
  $('.allparts').onclick = (e) => {
    e.stopPropagation()
    openBook(panel, null, $('.search input').value)
  }
  const normalize = (t) =>
    t
      .toLowerCase()
      .replaceAll('ё', 'е')
      .replace(/[^a-zа-я0-9]/g, '')
  $('.search input').oninput = (e) => {
    let count = 0
    for (const el of document.querySelectorAll('.row')) {
      el.hidden = !normalize(el.textContent + ' ' + parts[el.dataset.part].info).includes(
        normalize(e.target.value),
      )
      if (!el.hidden) count++
    }
    $('#empty').hidden = count !== 0
  }
}
function spec() {
  panel(
    'Характеристики',
    `<div class="eyebrow">Dongfeng DF904</div>` +
      specs
        .map(
          ([title, rows]) =>
            `<h3>${title}</h3><dl>${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`,
        )
        .join('') +
      `
 <p class="note">Характеристики из каталога KAZKIOTI. В справочнике запчастей эта модификация обозначена DF904E. Геометрия узлов и порядок разборки показаны условно.</p>
 <a class="external" href="https://kazkioti.kz/ru/tractors/df904" target="_blank" rel="noopener">На сайт производителя ${icon('arrow-up-right')}</a>`,
  )
}
function help() {
  panel(
    'Управление',
    [
      [
        'book-open',
        'Заводские схемы',
        'Найдите номер по таблице или откройте схему из карточки. В справочнике есть обе модели и заводские опции.',
      ],
      [
        'box',
        'Кабина и балласт',
        'Нажмите на дверь, чтобы открыть обе двери. Передние грузы устанавливаются кнопкой в обзоре.',
      ],
      [
        'camera',
        'Фоторежим',
        'Кнопка с камерой скрывает интерфейс. Выберите ракурс и сохраните снимок трактора или открытой детали в PNG.',
      ],
      ['Rotate3D', 'Вращение', 'Ведите мышью с зажатой левой кнопкой или проведите пальцем.'],
      [
        'zoom-in',
        'Масштаб',
        'Прокрутите колесо мыши, разведите два пальца или используйте кнопки − и +. Сдвигайте модель правой кнопкой мыши или двумя пальцами.',
      ],
      [
        'mouse-pointer-click',
        'Выбор детали',
        'Нажмите на метку или саму деталь. Под капотом можно выбрать генератор и масляный фильтр.',
      ],
      [
        'layers',
        'Разборка',
        'Потяните ползунок, чтобы раздвинуть узлы. Выбранные узлы можно разобрать ещё подробнее.',
      ],
      [
        'scan',
        'Возврат',
        'Верните исходный ракурс кнопкой в рамке. Клавиша Esc закроет карточку или вернёт к обзору.',
      ],
    ]
      .map(([i, t, v]) => `<div class="guide">${icon(i)}<div><b>${t}</b><p>${v}</p></div></div>`)
      .join('') +
      '<p class="note">Виртуальная реконструкция по буклету KAZKIOTI и каталогу Dongfeng 2019 года. По фотографиям видна только часть двигателя. Размеры скрытых элементов, проводка и внутреннее устройство механизмов приблизительны. Для ремонта и подбора запчастей сверяйтесь с документацией вашей комплектации.</p>',
    'guidebox',
  )
}
function chooseView(id) {
  if (parts[id]) {
    if (id === state.detail) return
    inspect(id, false, true)
  } else if (['backView', 'sideView'].includes(id)) {
    changeMode('overview')
    scene?.angle(id === 'backView' ? 1.57 : -3.14)
  } else changeMode(id)
}
const commands = {
  refs: () => references(panel, dialog, referenceFor(state.detail), chooseView, icon),
  stills: () => gallery({ dialog, icon, panel, current: state.detail || state.mode, choose: chooseView }),
  book: () => openBook(panel, bookMap[state.detail], null, parts[state.detail]?.code),
  doors: () =>
    loading.open('Двери кабины', parts.doors.nodes, () => {
      state.doors = !state.doors
      refresh()
    }),
  weights: () => {
    state.weights = !state.weights
    refresh()
  },
  studio: () => {
    loading.cancel()
    if (!scene) return
    auto(false)
    state.studio = !state.studio
    scene.studio(state.studio)
    app.classList.toggle('photo', state.studio)
    $('#studio').hidden = !state.studio
    if (state.studio) $('#studio [data-action=studio]').focus({ preventScroll: true })
    else $('.dock [data-action=studio]').focus({ preventScroll: true })
  },
  save: () =>
    loading.open(
      state.detail ? parts[state.detail].name : 'Трактор DF904',
      state.detail ? parts[state.detail].nodes : null,
      async () => {
        const b = control('save')
        if (b.disabled) return
        b.disabled = true
        b.textContent = 'Сохранение…'
        try {
          await scene.capture()
          b.innerHTML = icon('download') + 'Сохранить PNG'
        } catch {
          b.textContent = 'Повторить сохранение'
        } finally {
          b.disabled = false
          paint()
        }
      },
    ),
  catalog,
  help,
  spec,
  back,
  fan: () => {
    state.fan = !state.fan
    scene.fan(state.fan)
    const el = control('fan')
    el.innerHTML =
      icon(state.fan ? 'pause' : 'play') +
      (state.detail === 'fan' ? (state.fan ? 'Остановить' : 'Запустить') : '')
    label('fan', state.fan ? 'Остановить вентилятор' : 'Запустить вентилятор')
    paint()
  },
  overview: () => changeMode('overview'),
  close: () => dialog.close(),
  auto: () => auto(!state.auto),
  reset: () => refresh(),
  in: () => scene?.zoom(1.21),
  out: () => scene?.zoom(1 / 1.21),
  marks: () => {
    state.marks = !state.marks
    updateTags()
    paint()
  },
  prev: () => inspect(features[(features.indexOf(state.detail) - 1 + features.length) % features.length]),
  next: () => inspect(features[(features.indexOf(state.detail) + 1) % features.length]),
  split: () => {
    state.split = !state.split
    refresh()
  },
  fullscreen: async () => {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await app.requestFullscreen()
  },
}
if (!document.fullscreenEnabled) control('fullscreen').hidden = true
document.addEventListener('fullscreenchange', () => {
  const full = !!document.fullscreenElement
  control('fullscreen').innerHTML = icon(full ? 'minimize' : 'maximize')
  label('fullscreen', full ? 'Выйти из полноэкранного режима' : 'Во весь экран')
  paint()
})
app.addEventListener('click', (e) => {
  const b = e.target.closest('button')
  if (!b) return
  const { action, mode, part } = b.dataset
  if (failed && !['close', 'help', 'spec', 'book', 'stills', 'refs'].includes(action)) return
  if (part) {
    const fromList = dialog.open
    if (fromList) dialog.close()
    inspect(part, !fromList, fromList)
  } else if (mode) changeMode(mode)
  else commands[action]?.()
})
dialog.onclick = (e) => {
  if (e.target === dialog && e.clientX < dialog.getBoundingClientRect().left) dialog.close()
}
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !dialog.open && !document.fullscreenElement) back()
})
refresh(true)
const direct = new URLSearchParams(location.search)
if (direct.has('ref')) references(panel, dialog, referenceFor(direct.get('ref')), chooseView, icon)
else if (direct.has('book') || direct.has('code'))
  openBook(panel, Number(direct.get('book')), direct.get('code'))
viewer(
  $('#viewport'),
  select,
  () => auto(false),
  (v) => {
    $('#loader progress').value = v
    $('#loader span').textContent = v < 1 ? 'Загрузка трактора · ' + Math.floor(v * 100) + '%' : 'Готовим 3D…'
  },
)
  .then((v) => {
    scene = v
    // A deep link or a click on the preview also has priority over prefetching.
    const { detail, mode, split } = state
    const key = detail || (mode === 'engine' ? 'motor' : null)
    if (key) {
      state.detail = null
      state.mode = 'overview'
      state.split = false
    }
    refresh(true)
    if (key)
      loading.open(parts[key].name, parts[key].nodes, () => {
        Object.assign(state, { mode, detail, split })
        refresh(true)
      })
    requestAnimationFrame(() => {
      preview.remove()
      $('#loader').remove()
      setTimeout(() => v.stream.start(), 900)
    })
  })
  .catch((e) => {
    console.error(e)
    failed = true
    app.classList.add('failed')
    $('#viewport').innerHTML = '<img class=poster src="./preview.webp" alt="Трактор Dongfeng DF904">'
    $('#loader').innerHTML =
      '<p>Для 3D-просмотра нужен WebGL 2 и доступ к файлам сайта.</p><button class="primary">Повторить</button>'
    $('#loader button').onclick = () => location.reload()
  })
