// Leave the current view operable until the requested geometry is ready.
export function partLoading(el, getStream) {
  const title = el.querySelector('strong'),
    status = el.querySelector('small'),
    bar = el.querySelector('progress'),
    retry = el.querySelector('.retry')
  let pending = null,
    timer
  function hide() {
    pending = null
    clearTimeout(timer)
    el.hidden = true
  }
  function cancel() {
    if (!pending) return false
    hide()
    getStream()?.cancel()
    return true
  }
  function open(name, ids, show) {
    const stream = getStream()
    if (!stream) return show()
    hide()
    pending = { name, ids, show }
    title.textContent = name
    bar.hidden = false
    bar.value = 0
    retry.hidden = true
    timer = setTimeout(() => {
      el.hidden = false
    }, 145)
    stream.request(ids, {
      onProgress(v) {
        bar.value = v
        status.textContent =
          v < 1 ? 'Подождите, загружаем 3D · ' + Math.floor(v * 100) + '%' : 'Готовим модель…'
      },
      onReady() {
        hide()
        show()
      },
      onError() {
        clearTimeout(timer)
        el.hidden = false
        bar.hidden = true
        status.textContent = 'Не удалось загрузить узел'
        retry.hidden = false
      },
    })
  }
  el.querySelector('.dismiss').onclick = cancel
  retry.onclick = () => {
    if (pending) open(pending.name, pending.ids, pending.show)
  }
  return { open, cancel }
}
