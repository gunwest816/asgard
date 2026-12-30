import { camera, clamp } from './engine.js'
import { frameCamera, grade, lens, photograph } from './render.js'
import { icon } from './icons.js'
import { hours } from './guide.js'

const panel = document.getElementById('cameraPanel')
const presets = [
  ['Естественный', 0, 1, 1, 0],
  ['Янтарь', 0.06, 1.077, 0.95, 0.715],
  ['Полярный', -0.18, 1.137, 0.855, -0.821],
  ['Серебро', 0.02, 1.166, 0, 0],
]
let focal,
  startFov,
  oldTime,
  api,
  processing = false,
  active = false
function range(id, name, min, max, step, value) {
  return (
    '<label class="optic">' +
    name +
    '<output id="o-' +
    id +
    '"></output><input id="lens-' +
    id +
    '" type="range" min="' +
    min +
    '" max="' +
    max +
    '" step="' +
    step +
    '" value="' +
    value +
    '"></label>'
  )
}
function button(id, ico, label, cls = 'chip') {
  return (
    '<button class="' +
    cls +
    '" data-lens="' +
    id +
    '" title="' +
    label +
    '" aria-label="' +
    label +
    '">' +
    icon(ico) +
    (cls === 'circle' ? '' : label) +
    '</button>'
  )
}
function set(id, val, label) {
  const ref = document.getElementById('lens-' + id)
  if (!ref) return
  ref.value = val
  document.getElementById('o-' + id).textContent = label
}
function sensor() {
  return 36 / Math.max(camera.aspect, 1)
}
export function adjustFov() {
  if (!active) return
  camera.fov = (360 * Math.atan(sensor() / (2 * focal))) / Math.PI
  camera.updateProjectionMatrix()
  set('mm', focal, Math.round(focal) + ' мм')
}
export function changeLens(factor) {
  if (!active) return
  focal = clamp(focal / factor, 8, 160)
  adjustFov()
}
function applyPreset(i) {
  const [, ex, co, sa, te] = presets[i]
  grade.set(ex, co, sa, te)
  for (const b of panel.querySelectorAll('[data-style]'))
    b.setAttribute('aria-pressed', +b.dataset.style === i)
  set('ev', ex, ex.toFixed(2) + ' EV')
  set('sat', sa, Math.round(sa * 100) + '%')
  set('temp', te, Math.round(te * 100))
}
function defaults() {
  focal = clamp(sensor() / (2 * Math.tan((startFov * Math.PI) / 360)), 8, 160)
  adjustFov()
  applyPreset(0)
  lens.set(0, 0)
  set('dof', 0, 'Выкл.')
  set('dist', 0, 'По центру')
  set('time', oldTime * 60, hours(oldTime))
  api.light(oldTime, true)
}
export function startCamera(control) {
  api = control
  startFov = camera.fov
  oldTime = api.hour
  active = true
  document.body.classList.add('studio')
  frameCamera(true)
  panel.innerHTML =
    '<div class="c-head"><div><span class="eyebrow">ASGARD · 4K</span><h2>Камера</h2></div>' +
    button('grid', 'map', 'Сетка', 'circle') +
    button('fold', 'eye', 'Свернуть', 'circle') +
    button('exit', 'close', 'Закрыть камеру', 'circle') +
    '</div>' +
    '<div class="c-body">' +
    range('mm', 'Фокусное расстояние', 8, 160, 1, 24) +
    range('dof', 'Размытие', 0, 100, 1, 0) +
    range('dist', 'Фокус', 0, 100, 1, 0) +
    '<div class="looks">' +
    presets.map(([s], i) => '<button data-style="' + i + '">' + s + '</button>').join('') +
    '</div>' +
    range('ev', 'Экспозиция', -1.4, 1.4, 0.01, 0) +
    range('sat', 'Насыщенность', 0, 1.63, 0.01, 1) +
    range('temp', 'Теплота', -1, 1, 0.01, 0) +
    (api.outdoor ? range('time', 'Время суток', 0, 1439, 1, oldTime * 60) : '') +
    '<div class="row c-quality"><select id="stillSize" aria-label="Разрешение"><option value="3840">4K · PNG</option><option value="1920">Full HD · PNG</option></select>' +
    button('reset', 'undo', 'Сброс') +
    '</div></div><div class="c-save">' +
    button('save', 'save', 'Сохранить кадр', 'plate gold') +
    '</div>'
  panel.hidden = false
  panel.classList.remove('folded')
  defaults()
}
export function finishCamera() {
  if (!active) return
  active = false
  panel.hidden = true
  panel.replaceChildren()
  document.body.classList.remove('studio', 'gridlines')
  frameCamera(false)
  grade.set(0, 1, 1, 0)
  lens.set(0, 0)
  camera.fov = startFov
  camera.updateProjectionMatrix()
  api.light(oldTime, true)
}
panel.addEventListener('input', (e) => {
  const val = +e.target.value
  switch (e.target.id) {
    case 'lens-mm':
      focal = val
      adjustFov()
      break
    case 'lens-dof':
      lens.y = val / 100
      set('dof', val, val ? val + '%' : 'Выкл.')
      break
    case 'lens-dist':
      lens.x = val ? Math.exp((val - 1) * 0.0711) : 0
      set('dist', val, val ? (lens.x < 10 ? lens.x.toFixed(1) : Math.round(lens.x)) + ' м' : 'По центру')
      break
    case 'lens-time':
      api.light(val / 60)
      set('time', val, hours(val / 60))
      break
    case 'lens-ev':
      grade.x = val
      set('ev', val, val.toFixed(2) + ' EV')
      break
    case 'lens-sat':
      grade.z = val
      set('sat', val, Math.round(val * 100) + '%')
      break
    case 'lens-temp':
      grade.w = val
      set('temp', val, Math.round(val * 100))
      break
  }
})
export async function exportFrame() {
  if (processing || !active) return
  processing = true
  const opt = document.getElementById('stillSize')
  const btn = panel.querySelector('[data-lens="save"]')
  const label = btn.innerHTML
  btn.disabled = true
  btn.textContent = 'Проявляем кадр…'
  const size = +opt.value
  try {
    const png = await photograph(api.time, size)
    const link = document.createElement('a')
    const url = URL.createObjectURL(png)
    link.download = 'Asgard-' + new Date().toISOString().slice(0, 19).replace(/[T:]/g, '-') + '.png'
    link.href = url
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 30000)
    api.toast('Кадр отправлен в загрузки · ' + (size === 3840 ? '4K' : 'Full HD'))
  } catch {
    api.toast('Не удалось сохранить кадр. Выбери Full HD.', 4100)
  } finally {
    btn.disabled = false
    btn.innerHTML = label
    processing = false
  }
}
panel.addEventListener('click', (e) => {
  const b = e.target.closest('button')
  if (!b) return
  if (b.dataset.style !== undefined) applyPreset(+b.dataset.style)
  switch (b.dataset.lens) {
    case 'save':
      exportFrame()
      break
    case 'reset':
      defaults()
      break
    case 'grid':
      b.setAttribute('aria-pressed', document.body.classList.toggle('gridlines'))
      break
    case 'fold':
      panel.classList.toggle('folded')
      break
    case 'exit':
      api.exit()
      break
  }
})
