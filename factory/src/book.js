import { positions } from './positions.js'
import { bookMap, parts } from './catalog.js'
import './book.css'
const norm = (t) =>
  String(t || '')
    .toLowerCase()
    .replaceAll('ё', 'е')
    .replaceAll('×', 'x')
    .replace(/[^а-яa-z0-9]/g, '')
const terms = [
  [/washer|wahser/i, 'шайба'],
  [/\bnut/i, 'гайка'],
  [/bolt|blot/i, 'болт'],
  [/bearing/i, 'подшипник'],
  [/rim/i, 'обод диск'],
  [/\bpin/i, 'палец штифт шплинт'],
  [/oil cooler/i, 'масляный радиатор'],
  [/radiator/i, 'радиатор'],
  [/hose/i, 'шланг патрубок'],
  [/gear/i, 'шестерня передача'],
  [/clutch/i, 'сцепление'],
  [/tyre|tire/i, 'шина покрышка'],
  [/tube/i, 'камера трубка'],
  [/valve/i, 'клапан распределитель'],
  [/top link/i, 'верхняя тяга'],
  [/lower link/i, 'нижняя тяга'],
  [/pipe/i, 'трубка патрубок'],
  [/shaft/i, 'вал'],
  [/cylinder/i, 'цилиндр'],
  [/lamp|light/i, 'фара фонарь'],
  [/glass/i, 'стекло'],
  [/bracket/i, 'кронштейн'],
  [/seal/i, 'уплотнение сальник'],
  [/spring/i, 'пружина'],
  [/filter/i, 'фильтр'],
  [/compressor/i, 'компрессор'],
  [/wiring/i, 'проводка жгут'],
  [/clamp|hoop/i, 'хомут'],
  [/weight/i, 'груз противовес'],
  [/door/i, 'дверь'],
  [/lock/i, 'замок'],
  [/lever/i, 'рычаг'],
  [/mirror/i, 'зеркало'],
]
let data
const el = (selector, ctx = document) => ctx.querySelector(selector)
const make = (tag, cls, text) => {
  const n = document.createElement(tag)
  n.className = cls
  n.textContent = text
  return n
}
async function get() {
  const r = await fetch('./book/index.json')
  if (!r.ok) throw Error('Загрузка каталога')
  const groups = await r.json()
  groups
    .find((g) => g.page === 124)
    .rows.push([
      '*',
      '1204.56.032-3',
      'Вилка раскоса · Lift link fork weldment',
      '',
      124,
      'Выноска на схеме без номера',
    ])
  groups.unshift({ page: 1, title: 'Двигатели · технические данные', rows: [] })
  for (const g of groups) {
    g.keys = g.rows.map(([n, c, t]) =>
      norm([g.title, c, t, ...terms.filter(([re]) => re.test(t)).map((row) => row[1])].join(' ')),
    )
  }
  return groups
}
export async function openBook(panel, page, query = '', code = '') {
  panel(
    'Заводской каталог',
    `<div class="bookTools">
  <input type="search" autocomplete="off" placeholder="Артикул или название" aria-label="Поиск по всем схемам">
  <select aria-label="Раздел каталога"></select></div>
  <div class="bookGrid"><section class="paper"><div class="paperBar"><strong></strong><button class="modelLink" hidden></button><button class="enlarge" aria-label="Увеличить схему">＋</button></div>
  <div class="paperView"><div class="sheet"><img alt="Сборочная схема" draggable="false"><i hidden class="focusNo"></i></div></div>
  <div class="credit">Dongfeng · DF804 / DF904 · 2019 · Номера страниц по печатному изданию</div></section>
  <section class="directory"><div class="indexState" role="status">Загрузка…</div><div class="results"></div></section></div>
  <p class="caution">Каталог включает обе модели и опции. Перед заказом уточните исполнение по серийному номеру. 3D показывает выбранные узлы в приближении.</p>`,
    'bookPanel',
  )
  const host = el('dialog.bookPanel'),
    input = el('input', host),
    menu = el('select', host),
    list = el('.results', host),
    note = el('.indexState', host),
    img = el('.paper img', host),
    zoom = el('.enlarge', host),
    view = el('.paperView', host),
    model = el('.modelLink', host)
  let groups
  try {
    groups = await (data ??= get())
  } catch {
    data = null
    note.textContent = 'Не удалось загрузить таблицы. Откройте каталог ещё раз.'
    return
  }
  if (!host.contains(list)) return
  input.value = query || ''
  let current = groups.find((g) => g.page === page) || groups.find((g) => g.page === 124)
  for (let g of groups) menu.add(new Option(g.title + '  ·  с. ' + g.page, g.page))
  let expanded = false
  function magnify(v) {
    expanded = v
    view.classList.toggle('magnified', v)
    zoom.textContent = v ? '−' : '＋'
    zoom.setAttribute('aria-label', v ? 'Уменьшить схему' : 'Увеличить схему')
    view.scrollTo((view.scrollWidth - view.clientWidth) / 2, (view.scrollHeight - view.clientHeight) / 2)
  }
  zoom.onclick = () => magnify(!expanded)
  img.onclick = (e) => {
    const r = img.getBoundingClientRect(),
      u = (e.clientX - r.left) / r.width,
      v = (e.clientY - r.top) / r.height
    magnify(!expanded)
    if (expanded) view.scrollTo(img.width * u - view.clientWidth / 2, img.height * v - view.clientHeight / 2)
  }
  function show(g, row, button) {
    current = g
    menu.value = g.page
    if (img.dataset.p !== String(g.page)) {
      img.dataset.p = g.page
      img.src = './book/' + g.page + '.webp'
      img.alt = g.title
      magnify(false)
    }
    el('.paperBar strong', host).textContent =
      'С. ' + g.page + (row ? '  ·  Поз. ' + row[0] : '') + (row?.[1] ? '  ·  ' + row[1] : '')
    const mark = el('.focusNo', host)
    const point = positions[g.page]?.[row?.[0]]
    mark.hidden = !point
    if (point) {
      mark.style.left = (point[0] / 850) * 100 + '%'
      mark.style.top = (point[1] / 601) * 100 + '%'
      if (expanded) mark.scrollIntoView({ block: 'center', inline: 'center' })
    }
    const matches = Object.keys(bookMap).filter((k) => bookMap[k] === g.page)
    const override = {
      20: { 3: 'front' },
      24: { 9: 'masses' },
      124: { 4: 'topPin', 8: 'toplink', 18: 'rods', 35: 'links', '*': 'rods' },
      6: { 1: 'clip', 20: 'oilLines', 21: 'oilLines', 4: 'shields', 17: 'cooler', 2: 'hose' },
    }
    const key =
      override[g.page]?.[row?.[0]] ||
      matches.find((k) => row?.[1] && parts[k].code?.includes(row[1])) ||
      matches[0]
    model.hidden = !key
    if (key) {
      model.textContent = '3D · ' + parts[key].name
      model.dataset.part = key
      model.title = 'Открыть узел целиком'
    }
    el('.picked', list)?.classList.remove('picked')
    button?.classList.add('picked')
  }
  function update() {
    const q = norm(input.value)
    let rows = []
    for (const g of q ? groups : [current]) {
      g.rows.forEach((r, i) => {
        if (!q || g.keys[i].includes(q)) rows.push([g, r])
      })
    }
    if (q) rows.sort((a, b) => Number(norm(b[1][1]) === q) - Number(norm(a[1][1]) === q))
    list.replaceChildren()
    note.textContent = q
      ? 'Найдено · ' + rows.length
      : 'Позиции · ' + (current.rows.filter((r) => r[0] !== '*').at(-1)?.[0] || '—')
    const selected = Math.max(
      0,
      rows.findIndex(([, r]) => code && r[1] && norm(code).startsWith(norm(r[1]))),
    )
    const fragment = document.createDocumentFragment()
    for (const [g, r] of rows) {
      const [pos, c, name, qty, table, rem] = r
      const btn = make('button', 'result', '')
      const entry = make('span', 'entry', '')
      entry.append(make('b', 'sku', c || 'Артикул не указан'), make('span', 'desc', name))
      entry.append(
        make(
          'small',
          '',
          (q ? g.title + ' · ' : '') +
            (pos === '*' ? 'Схема, с. ' : 'Таблица, с. ') +
            table +
            (rem ? ' · ' + rem : ''),
        ),
      )
      btn.append(make('span', 'pos', pos), entry, make('span', 'qty', qty === '按需' ? 'по потр.' : qty))
      btn.onclick = () => show(g, r, btn)
      fragment.append(btn)
    }
    list.append(fragment)
    if (!rows.length) {
      if (!q && current.page === 1) {
        list.append(
          make('p', 'about', 'DF904E · YTO LR4M5-23'),
          make(
            'p',
            'about',
            '4 цилиндра, 5,13 л, 66,2 кВт при 2 300 об/мин. Диаметр цилиндра 110 мм, ход поршня 135 мм.',
          ),
          make(
            'p',
            'about',
            'В издании нет сборочного чертежа блока двигателя. Система охлаждения показана на с. 6, выпуск на с. 16, кондиционер на с. 142.',
          ),
        )
      } else list.append(make('p', 'about', 'Совпадений нет. Проверьте артикул или выберите раздел.'))
      show(current)
    } else if (!q && !code) {
      show(current)
      list.scrollTop = 0
    } else {
      show(...rows[selected], list.children[selected])
      list.scrollTop = selected ? list.children[selected].offsetTop - 56 : 0
    }
    code = ''
  }
  menu.onchange = () => {
    current = groups.find((g) => String(g.page) === menu.value)
    input.value = ''
    update()
  }
  input.oninput = update
  update()
}
