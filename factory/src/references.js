const rows = {
  overview: [
    'Общий вид',
    10,
    'Модель с закрытой кабиной. На передней раме виден кронштейн. Десять съёмных грузов можно установить в обзоре.',
  ],
  hood: [
    'Капот',
    13,
    'Сравните форму фар, центральную решётку и боковую сетку. На рендере капот снят с рамы. Нижняя опора осталась на тракторе.',
  ],
  seat: [
    'Сиденье',
    10,
    'На фото видны вставки спинки, боковые валики и подушка. Опора и механизм регулировки частично скрыты, их форма приблизительна.',
  ],
  sideView: [
    'Вид сбоку',
    12,
    'База 2 352 мм задаёт масштаб. Сравните профиль капота, положение ступеней, форму дверей и арки. Перспектива и угол съёмки различаются.',
  ],
  backView: [
    'Вид сзади',
    10,
    'Тяги, цилиндры и вилка показаны по схемам 27–29. Разводка шлангов и размеры креплений приблизительные.',
  ],
  motor: [
    'Под капотом',
    11,
    'Буклет показывает только фрагмент. Видны компрессор, гофра, тяга и таблички. Общий вид двигателя восстановлен приблизительно.',
  ],
}
export const referenceFor = (key) => (Object.hasOwn(rows, key) ? key : 'overview')
export function references(panel, dialog, start, choose, icon) {
  panel(
    'Сверка с буклетом',
    `<div class="refTabs">${Object.entries(rows)
      .map(([k, [t]]) => `<button data-angle="${k}">${t}</button>`)
      .join('')}</div>
 <div class="refImages"><figure><img alt="Фото из каталога"><figcaption></figcaption></figure><figure><img alt="Рендер этой же модели в Blender"><figcaption>3D-модель · Blender</figcaption></figure></div>
 <div class="refFoot"><p></p><button class="primary">${icon('box')}Открыть в 3D</button></div>`,
    'references',
  )
  const buttons = dialog.querySelectorAll('[data-angle]'),
    imgs = dialog.querySelectorAll('figure img')
  function set(k) {
    for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.angle === k))
    const current = dialog.querySelector('[aria-pressed="true"][data-angle]')
    current?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    imgs[0].alt = 'Буклет KAZKIOTI · ' + rows[k][0]
    imgs[1].alt = 'Модель в Blender · ' + rows[k][0]
    imgs[0].src = './ref/' + k + '.jpg'
    imgs[1].src = './stills/' + k + '.webp?v=body2'
    dialog.querySelector('figcaption').textContent = 'KAZKIOTI · с. ' + rows[k][1]
    dialog.querySelector('.refFoot p').textContent = rows[k][2]
    dialog.querySelector('.refFoot button').onclick = () => {
      dialog.close()
      choose(k)
    }
  }
  for (const b of buttons) b.onclick = () => set(b.dataset.angle)
  set(start)
}
