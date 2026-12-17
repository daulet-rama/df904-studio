// Vite substitutes the build mode. Offline contact-map generation runs in Node.
export const ultra =
  import.meta.env?.MODE === 'ultra' || (typeof process !== 'undefined' && process.env?.ULTRA === '1')
export const baseForImages = ultra ? './ultra/' : './'
const groups = {
  hose: ['hose', 'clip', 'clipEnd'],
  filter: ['filter', 'filterDisk', 'pleats'],
  fastener: ['fastener', 'washer'],
  loom: ['loom', 'plug'],
}
export const additions = {
  pump: [
    'Топливный насос',
    ['pump', 'injectors'],
    'Четыре секции насоса соединены с форсунками трубками высокого давления. Нажмите «Разобрать», чтобы снять трубки и рассмотреть штуцеры.',
    -0.51,
    true,
  ],
  injectors: [
    'Трубки впрыска',
    ['injectors'],
    'Изгибы жёстких трубок позволяют провести их от насоса к четырём форсункам. Общая планка удерживает трубки вместе.',
    -0.49,
  ],
  loom: [
    'Жгут проводов',
    groups.loom,
    'Гофрированные рукава защищают проводку. Цветные провода подходят к шестиконтактному разъёму. Его можно снять и осмотреть отдельно.',
    -0.45,
    true,
  ],
  plug: [
    'Разъём',
    ['plug'],
    'Защёлка фиксирует корпус. Внутри расположены два ряда контактов. Поверните разъём, чтобы увидеть уплотнения со стороны проводов.',
    -1.06,
  ],
  starter: [
    'Стартер',
    ['starter'],
    'Видны втягивающее реле, медные выводы и приводная шестерня. В собранном двигателе этот узел находится с обратной стороны блока.',
    2.4,
  ],
  fastener: [
    'Болт с шайбой',
    groups.fastener,
    'Крепление крышки двигателя. Разведите детали, чтобы увидеть головку с фаской, гладкую часть стержня и витки резьбы.',
    -0.56,
    true,
  ],
  clip: [
    'Хомут',
    ['clip'],
    'Винт в корпусе перемещает стальную ленту вокруг патрубка. Приблизьте модель, чтобы рассмотреть резьбу и шлиц.',
    -0.59,
  ],
  pleats: [
    'Картридж',
    ['pleats'],
    'Складки фильтрующей бумаги увеличивают её рабочую площадь. В центре видна опорная втулка.',
    -0.56,
  ],
}
export function extend(parts, powertrain, item) {
  for (const [key, [title, nodes, text, angle, split]] of Object.entries(additions))
    parts[key] = item(title, nodes, null, null, text, angle, split)
  for (const key of ['filter', 'hose']) {
    parts[key].nodes = groups[key]
    parts[key].split = true
  }
  parts.filter.info =
    'В разборке можно снять опорную пластину с уплотнителем и извлечь складчатый картридж из корпуса.'
  parts.motor.info =
    'Четырёхцилиндровый дизель объёмом 5,13 л. Нажмите «Разобрать», чтобы рассмотреть проводку, топливный насос, стартер и крепёж.'
  parts.radiator.nodes.push('clip', 'clipEnd')
  const components = new Set([
    ...Object.values(groups).flat(),
    ...Object.values(additions).flatMap((row) => row[1]),
  ])
  for (const name of components) if (!powertrain.includes(name)) powertrain.push(name)
}
export function spreadFor(id, name) {
  if (id === 'hose')
    return { hose: [0, 0, 0], clip: [-0.101, 0.017, 0], clipEnd: [0.015, -0.084, 0.042] }[name]
  if (id === 'filter')
    return { filter: [0, 0, 0], pleats: [0.209, 0.017, 0], filterDisk: [0.416, 0.004, 0] }[name]
  if (id === 'fastener') return { fastener: [0, 0.036, 0], washer: [0, -0.056, 0] }[name]
  if (id === 'pump') return { injectors: [0, 0.117, 0.026] }[name]
  if (id === 'loom') return { plug: [-0.217, 0.111, 0.143] }[name]
  if (id === 'radiator') return { clip: [0.132, 0.106, -0.18], clipEnd: [0.132, 0.106, -0.18] }[name]
  return {
    loom: [0.042, 0.608, 0.006],
    plug: [0.042, 0.608, 0.006],
    pump: [0.423, -0.166, 0.67],
    injectors: [0.423, -0.166, 0.67],
    fastener: [0.844, 0.287, 0.415],
    washer: [0.844, 0.214, 0.415],
    starter: [0.944, 0.254, 0.033],
    filter: [0.671, 0.103, 0.569],
    pleats: [0.671, 0.103, 0.569],
    filterDisk: [0.671, 0.103, 0.569],
    alternator: [-0.182, -0.218, 0.536],
    hose: [-0.233, 0.332, -0.061],
    clip: [-0.233, 0.332, -0.061],
    clipEnd: [-0.233, 0.332, -0.061],
  }[name]
}
export function spreadAll(name) {
  return {
    pump: [0.101, 0.338, 0.658],
    injectors: [0.101, 0.338, 0.658],
    loom: [-0.224, 0.725, 0.519],
    plug: [-0.224, 0.725, 0.519],
    starter: [0.233, 0.505, -0.373],
    fastener: [-0.089, 0.579, 0],
    washer: [-0.089, 0.579, 0],
    clip: [-0.768, 0.653, -0.459],
    clipEnd: [-0.768, 0.653, -0.459],
    pleats: [0.493, 0.376, 0.637],
    filterDisk: [0.493, 0.376, 0.637],
    filter: [0.493, 0.376, 0.637],
  }[name]
}
