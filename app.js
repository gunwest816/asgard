import { U, camera, clamp, lerp, v, max } from './engine.js'
import { readSurfaces } from './materials.js'
import { buildCity, city, tickCity } from './city.js'
import { createRenderer, render, resize, setQuality } from './render.js'
import { buildPalace, halls, vault, treasures, bases, artifacts } from './palace.js'
import { ragnarok, motes } from './effects.js'
import { worlds, tree, buildTree, spin } from './yggdrasil.js'
import { lands, loadRegion, gears } from './realms.js'
import { places, pose, zoom, drag, beginFlight, move, film, length as filmLength } from './navigation.js'
import { settingsUI, infoUI, mapUI, omenUI, chip } from './panels.js'
import { icon, drawIcons } from './icons.js'
import {
  doors,
  rooms,
  walkStart,
  walkMove,
  closestDoor,
  near,
  fromDoor,
  field,
  flags,
  keepers,
} from './walk.js'
import { selectExtension, addDistrict, tickDistrict, openDoors } from './district.js'
import { ambience, step, hear, cue, playing } from './acoustics.js'
import { travel, stopTravel } from './passage.js'
import { residents, moveResidents } from './residents.js'
import { buildHarbour, harbour } from './harbour.js'
import { createClimate, updateClimate } from './climate.js'
import { startCamera, finishCamera, adjustFov, changeLens, exportFrame } from './photography.js'
import {
  roadsUI,
  passageUI,
  skyUI,
  hours,
  journalUI,
  eraUI,
  eraNames,
  districts,
  readings,
  weatherNames,
  hostUI,
} from './guide.js'

const $ = (id) => document.getElementById(id),
  body = document.body,
  canvas = $('scene')
const menu = $('menu'),
  music = $('music'),
  panel = $('modePanel'),
  pins = $('pins'),
  context = $('context')
const keys = new Set(),
  fingers = new Map()
const storage = 'asgard.v1.preferences'
let prefs = {
  motion: !matchMedia('(prefers-reduced-motion: reduce)').matches,
  pins: true,
  q: 1,
  volume: 0.54,
  environment: true,
  ambient: 0.61,
  records: [],
}
try {
  const saved = JSON.parse(localStorage.getItem(storage) || '{}')
  if ([0, 1, 2].includes(saved.q)) prefs.q = saved.q
  if (typeof saved.volume === 'number') prefs.volume = clamp(saved.volume)
  if (typeof saved.ambient === 'number') prefs.ambient = clamp(saved.ambient)
  if (Array.isArray(saved.records))
    prefs.records = [...new Set(saved.records.filter((v) => Number.isInteger(v) && v >= 1 && v <= 8))]
  for (const key of ['pins', 'motion', 'environment'])
    if (typeof saved[key] === 'boolean') prefs[key] = saved[key]
} catch {}
function save() {
  try {
    localStorage.setItem(storage, JSON.stringify(prefs))
  } catch {}
}
let loc = 0,
  item = -1,
  mode = 'look',
  day = 0,
  paused = false,
  ready = false,
  hidden = false,
  forceEnd
let time = 0,
  last = 0,
  filmTime = 0,
  rage = 0,
  lastInput = 0,
  toastID,
  stage = -1,
  oldMusic = false,
  manualSound = false,
  stopAtEnd = false
let positionBefore = null
let weather = 0,
  hour = 18.5,
  cycle = false,
  manualClock = false,
  era = 0,
  travelState = null,
  opening = null,
  focusActive = false
let walkHint = '',
  walkTarget = null,
  walkTitle = '',
  walkAnchor = 'city'
let pinList = [],
  portal = null
const leftDock = document.querySelector('.commands.left')
let beforePause = false
let pressedTime = 0
const phase = ['Закат', 'День', 'Ночь'],
  phaseIcons = ['dusk', 'sun', 'moon']
drawIcons()
music.volume = prefs.volume
function toast(text, ms = 2150) {
  $('toast').textContent = text
  $('toast').hidden = false
  clearTimeout(toastID)
  toastID = setTimeout(() => ($('toast').hidden = true), ms)
}
function setIcon(el, glyph, name, title = name) {
  el.innerHTML = icon(glyph)
  el.setAttribute('aria-label', name)
  el.title = title
}
function soundUI() {
  const score = !music.paused,
    audible = score || playing()
  const text = audible ? 'Выключить звук' : 'Включить звук'
  setIcon($('audioBtn'), audible ? 'volume' : 'off', text, text + ' (M)')
  $('audioBtn').setAttribute('aria-pressed', audible)
  const btn = menu.querySelector('[data-action="music"]')
  if (btn) {
    btn.setAttribute('aria-pressed', score)
    btn.innerHTML = icon(score ? 'volume' : 'off')
  }
}
function sound(on, user = false) {
  if (user) {
    manualSound = true
    if (mode === 'cinema') stopAtEnd = !on
  }
  if (on) {
    if (!music.volume) {
      prefs.volume = 0.45
      music.volume = prefs.volume
      save()
      if ($('volume')) $('volume').value = 45
    }
    music.play().catch((e) => {
      if (e.name !== 'AbortError') toast('Не удалось включить музыку. Нажми значок звука ещё раз.')
    })
  } else music.pause()
  soundUI()
}
music.addEventListener('play', soundUI)
music.addEventListener('pause', soundUI)
function syncFull() {
  const full = !!document.fullscreenElement
  setIcon($('fullBtn'), full ? 'shrink' : 'full', full ? 'Выйти из полноэкранного режима' : 'На весь экран')
  const btn = menu.querySelector('[data-action="full"]')
  if (btn) btn.innerHTML = icon(full ? 'shrink' : 'full') + (full ? 'В окне' : 'На весь экран')
}
async function full() {
  try {
    if (!document.fullscreenEnabled) throw Error()
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    toast('Полный экран недоступен в этом браузере')
  }
}
document.addEventListener('fullscreenchange', syncFull)
function openMenu(page, top, title, html) {
  clock(false)
  clearMove()
  menu.dataset.page = page
  $('overline').textContent = top
  $('heading').textContent = title
  $('contents').innerHTML = html
  if (!menu.open) menu.showModal()
  menu.scrollTop = 0
  if (page === 'settings' && !document.fullscreenEnabled)
    menu.querySelector('[data-action="full"]').hidden = true
}
function info() {
  if (loc === 0 && era > 0) {
    const words =
      era === 1
        ? 'Город ещё цел. Парусники покинули гавань, жители спешат на мост, а на башнях зажигают сигнальные огни. Посмотри на парадную лестницу с высоты или спустись к воротам.'
        : 'От моста уцелели только опоры. Пепел оседает на ступенях перед дворцом. На последней террасе ещё можно пройти между обломками и посмотреть, где прежде начинался путь к Биврёсту.'
    return openMenu(
      'info',
      'История Асгарда',
      eraNames[era],
      '<p class="copy">' +
        words +
        '</p><div class="shortcuts">' +
        chip('eras', 'history', 'Сменить эпоху') +
        chip('roads', 'walk', 'Прогулки') +
        '</div>',
    )
  }
  openMenu('info', ...infoUI(loc, item))
}
function atlas() {
  openMenu('map', 'Путеводитель', 'Карта Асгарда', mapUI(loc))
}
function settings() {
  openMenu(
    'settings',
    'Вечное царство',
    'Настройки',
    settingsUI(prefs, !music.paused, !!document.fullscreenElement),
  )
}
function clock(show) {
  $('clock').hidden = !show
  $('timeBtn').setAttribute('aria-expanded', show)
}
function lightUI() {
  const available =
    mode !== 'end' && mode !== 'cinema' && mode !== 'travel' && loc < 5 && !rooms.includes(field.zone)
  $('timeBtn').hidden = !available
  if (!available) clock(false)
  setIcon($('timeBtn'), phaseIcons[day], 'Время суток', 'Время суток · ' + phase[day] + ' (T)')
  for (const btn of $('clock').children) btn.setAttribute('aria-pressed', +btn.dataset.time === day)
}
function lighting(n, instant = false) {
  day = n
  if (instant || !prefs.motion) {
    U.uDay.value = +(n === 1)
    U.uNight.value = +(n === 2)
  }
  lightUI()
  clock(false)
}
function setMode(next) {
  if (mode === 'travel' && next !== 'travel') {
    travelState = null
    stopTravel()
    $('bifrostFade').style.opacity = '0'
  }
  if (opening) openDoors(null)
  opening = null
  $('waypoint').hidden = true
  walkHint = ''
  walkTarget = null
  mode = next
  body.dataset.mode = next
  body.classList.remove('sleepUI')
  clearMove()
  $('dock').hidden = mode !== 'look'
  panel.hidden = mode === 'look'
  if (panel.hidden) panel.replaceChildren()
  $('pilot').hidden = mode !== 'fly' && mode !== 'walk'
  $('optionsBtn').hidden = mode === 'cinema' || mode === 'travel'
  $('cameraBtn').hidden = mode === 'cinema' || mode === 'travel'
  context.innerHTML = ''
  $('viewer').insertBefore(context, panel)
  portal = null
  pinList = []
  pins.replaceChildren()
  lightUI()
}
function flash() {
  if (!prefs.motion || !ready) return
  $('veil')
    .getAnimations()
    .forEach((a) => a.cancel())
  $('veil').animate([{ opacity: 0.85 }, { opacity: 0 }], { duration: 465, easing: 'ease-out' })
}
function place(next, child = -1, fade = true) {
  if (menu.open) menu.close()
  if (mode === 'cinema') endScore()
  if (focusActive) closeCamera()
  if (era === 2 && ((next >= 1 && next < 7) || (child >= 0 && next === 3))) era = 0
  loc = next
  item = child
  if (loc === 7 && item === 0) {
    loc = 0
    item = -1
  }
  clock(false)
  setPhoto(false)
  setMode('look')
  setScene()
  if (fade) flash()
}
function setScene() {
  selectExtension('')
  field.zone = ''
  body.dataset.zone = ''
  city.visible = loc < 5
  halls.visible = loc === 5
  vault.visible = loc === 6
  tree.visible = loc === 7 && item < 0
  lands.visible = loc === 7 && item > 0
  U.uView.value = city.visible ? 0 : tree.visible ? 2 : lands.visible ? 3 : 1
  if (tree.visible) buildTree()
  if (lands.visible) loadRegion(item)
  U.uEnd.value = city.visible && mode !== 'cinema' ? (era === 2 ? 1 : era === 1 ? 0.243 : 0) : 0
  U.uEra.value = city.visible && mode !== 'cinema' && mode !== 'end' ? era : 0
  forceEnd(U.uEnd.value)
  if (city.visible) lighting(day, true)
  else {
    U.uNight.value = 0
    U.uDay.value = 0
  }
  pose(loc, item)
  body.dataset.loc = loc
  body.dataset.item = item
  if (mode === 'look') caption()
}
function forward(delta = 1) {
  if (item < 0 || loc === 3) place((loc + places.length + delta) % places.length)
  else if (loc === 7) place(7, 1 + ((item - 1 + delta + 8) % 8))
  else place(6, (item + delta + treasures.length) % treasures.length)
}
function caption() {
  const data = places[loc]
  let label = data.tag,
    name = data.name,
    active = loc,
    count = places.length,
    options = places.map((k) => k.name)
  let actions = ''
  if (era > 0 && loc === 0) {
    name = eraNames[era]
    label = 'История Асгарда'
    actions = chip('golden', 'undo', 'Вернуть Золотой век')
  } else if (loc === 3 && item === 0) {
    name = 'Улица мастеров'
    label = 'Торговые ряды'
    actions = chip('square', 'back', 'К воротам')
  } else if (loc === 3) actions = chip('market', 'district', 'Улица мастеров')
  else if (loc === 7 && item > 0) {
    name = worlds[item].name
    label = worlds[item].title
    actions = chip('backTree', 'tree', 'К древу')
    options = worlds.slice(1).map((w) => w.name)
    active = item - 1
    count = 8
  } else if (loc === 6 && item >= 0) {
    name = treasures[item][0]
    label = treasures[item][1]
    actions = chip('relics', 'gem', 'Все реликвии')
    options = treasures.map((t) => t[0])
    active = item
    count = 5
  } else if (loc === 2) actions = chip('passage', 'bridge', 'Открыть Биврёст')
  else if (loc === 4) actions = chip('forward', 'throne', 'Войти в зал')
  else if (loc === 5) actions = chip('forward', 'gem', 'В сокровищницу')
  else if (loc === 6) actions = chip('first', 'gem', 'Рассмотреть')
  else if (loc === 7) {
    actions =
      '<button class="chip" data-action="about" title="Список миров" aria-label="Список миров">' +
      icon('orb') +
      '<span>Список миров</span></button>'
    leftDock.appendChild(context)
  }
  $('label').textContent = label
  $('placeName').textContent = name
  $('nameBtn').setAttribute('aria-label', name + ' · описание')
  $('dots').innerHTML = options
    .map(
      (p, i) =>
        '<button data-dot="' +
        i +
        '" aria-label="' +
        p +
        '" title="' +
        p +
        '" aria-pressed="' +
        (active === i) +
        '"></button>',
    )
    .join('')
  $('treeBtn').hidden = loc === 7
  $('walkBtn').hidden = (loc === 7 && item < 0) || (loc === 6 && item >= 0)
  $('walkBtn').querySelector('span').textContent = loc === 7 ? 'Высадиться' : 'Пешком'
  $('walkBtn').setAttribute('aria-label', loc === 7 ? 'Высадиться' : 'Пешком')
  $('flyBtn').hidden = loc === 7 || (item >= 0 && loc !== 3)
  context.innerHTML = actions
  buildPins()
}
function addPin(title, target, xyz, kind = 'marker') {
  const btn = document.createElement('button')
  btn.className = kind === 'sphere' ? 'sphere' : kind === 'named' ? 'pin named' : 'pin'
  btn.setAttribute('aria-label', title)
  btn.innerHTML = '<b>' + title + '</b>' + (kind === 'sphere' ? '' : '<em></em>')
  btn.addEventListener('click', target)
  pins.appendChild(btn)
  pinList.push({ button: btn, point: v(...xyz), kind })
}
function buildPins() {
  pins.replaceChildren()
  pinList = []
  if (mode !== 'look' || item >= 0) return
  if (loc === 7) {
    worlds.forEach((w, i) => addPin(w.name, () => place(7, i), w.spot, 'sphere'))
  } else if (prefs.pins && !(era === 2 && loc === 0)) {
    if (loc === 0) {
      addPin('Дворец Одина', () => place(4), [0, 99, 38])
      addPin('Биврёст', () => place(1), [0, 24, 188])
    }
    if (loc === 1) addPin('Врата столицы', () => place(3), [0, 42, 136])
    if (loc === 2) addPin('Иггдрасиль', () => place(7), [0, 40, 497])
    if (loc === 3) addPin('Дворец Одина', () => place(4), [0, 76, 42])
    if (loc === 4) addPin('Тронный зал', () => place(5), [0, 79, 40])
    if (loc === 5) addPin('Сокровищница', () => place(6), [0, 8.03, -19])
    if (loc === 6) bases.forEach((p, i) => addPin(treasures[i][0], () => place(6, i), [p.x, 7.45, p.z]))
  }
  updatePins()
}
const projected = v()
function updatePins() {
  if (!pinList.length) return
  const width = innerWidth,
    height = innerHeight,
    mobile = width <= 880 && height > 540
  const tiny = height <= 540
  const yMax = height - (tiny ? 92 : mobile ? 176 : 149)
  for (const { point, button, kind } of pinList) {
    projected.copy(point).project(camera)
    const orb = kind === 'sphere',
      x = (projected.x + 1) * 0.5 * width,
      y = (1 - projected.y) * 0.5 * height
    const visible =
      projected.z < 1 && projected.z > 0 && x > 12 && x < width - 12 && y > (tiny ? 34 : 56) && y < yMax
    if (button.hidden === visible) button.hidden = !visible
    if (!visible) continue
    if (orb) {
      const dist = point.distanceTo(camera.position),
        d = clamp((5.98 * height) / (dist * Math.tan((camera.fov * Math.PI) / 360)), tiny ? 21 : 32, 112)
      button.style.width = button.style.height = d + 'px'
      const label = button.firstElementChild,
        w = label.offsetWidth
      label.style.marginLeft = 2 * (clamp(x, w / 2 + 6, width - w / 2 - 6) - x) + 'px'
    }
    button.style.transform =
      'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px) translate(-50%,-50%)'
  }
}
function setPhoto(on) {
  hidden = on
  body.classList.toggle('photo', on)
  $('returnUI').hidden = !on
  activity()
  clock(false)
}
function fly() {
  if (
    loc === 7 ||
    (item >= 0 && loc !== 3) ||
    (mode !== 'look' && mode !== 'walk') ||
    rooms.includes(field.zone)
  )
    return
  wakeAmbience()
  setMode('fly')
  beginFlight()
  panel.innerHTML =
    '<p>WASD · движение &nbsp; Q / E · высота &nbsp; Shift · быстрее</p>' +
    '<div class="row">' +
    chip('walk', 'walk', 'Приземлиться') +
    chip('exit', 'back', 'Выйти') +
    '</div>'
}
function nearby() {
  let next = null
  const { x, y, z } = camera.position
  if (loc < 5) {
    if (Math.abs(x) < 13 && z > 32 && z < 70 && y > 46 && y < 98) next = 5
    else if (Math.hypot(x, z - 494) < 42 && y < 67) next = 7
    else if (Math.hypot(x - 20, z - 115) < 10 && y < 37) next = 8
  } else if (loc === 5 && z < -8) next = 6
  else if (loc === 6 && z > 19) next = 5
  if (portal === next) return
  portal = next
  context.innerHTML =
    next === null
      ? ''
      : chip(
          'enter',
          next === 8 ? 'district' : places[next].icon,
          next === 8 ? 'Улица мастеров' : places[next].name,
        )
}
function enterPortal() {
  if (portal === null) return
  if (portal === 8) place(3, 0)
  else place(portal)
}
function clearMove() {
  keys.clear()
  fingers.clear()
}
function exit() {
  if (menu.open) return menu.close()
  if (focusActive) return closeCamera()
  if (hidden) return setPhoto(false)
  if (!$('clock').hidden) return clock(false)
  if (mode === 'cinema' || mode === 'end') {
    const prev = positionBefore || [0, -1]
    if (mode === 'end') era = 0
    return place(...prev)
  }
  if (mode === 'travel') return place(2)
  if (mode === 'walk') return place(loc, item)
  if (mode === 'fly') return place(loc, item)
  if (item >= 0) return place(loc)
  if (loc !== 0) place(0)
  else {
    pose(loc, item)
    updatePins()
  }
}

function refreshPause() {
  const el = $('pauseBtn')
  if (!el) return
  if (mode === 'end' && rage >= 1) setIcon(el, 'undo', 'Повторить')
  else setIcon(el, paused ? 'play' : 'pause', paused ? 'Продолжить' : 'Пауза')
  body.classList.remove('sleepUI')
  lastInput = performance.now()
}
function pause() {
  if (mode === 'end' && rage >= 1) {
    setRage(0)
    paused = false
  } else paused = !paused
  if (mode === 'cinema') {
    if (paused) {
      beforePause = !music.paused
      music.pause()
    } else if (beforePause) sound(true)
  }
  refreshPause()
}
function cinema() {
  if (mode === 'cinema') return
  positionBefore = [loc, item]
  setMode('cinema')
  loc = 0
  item = -1
  setScene()
  filmTime = 0
  paused = false
  pressedTime = performance.now()
  oldMusic = !music.paused
  stopAtEnd = !oldMusic
  music.loop = false
  music.currentTime = 0
  if (oldMusic || (!manualSound && prefs.volume > 0)) sound(true)
  panel.innerHTML =
    '<div class="row"><button class="circle" id="pauseBtn" data-action="pause" aria-label="Пауза">' +
    icon('pause') +
    '</button><div class="progress"><div id="tourProgress"></div></div>' +
    chip('exit', 'close', 'Выйти') +
    '</div>'
  lastInput = performance.now()
  film(0)
}
function endScore() {
  if (stopAtEnd) sound(false)
  else {
    if (music.ended) music.currentTime = 0
    if (music.paused && oldMusic) sound(true)
  }
  music.loop = true
  $('veil').style.opacity = 0
}
function startEnd() {
  positionBefore = [loc, item]
  menu.close()
  setMode('end')
  loc = 0
  item = -1
  setScene()
  pose(0)
  flash()
  paused = false
  stage = -1
  panel.innerHTML =
    '<div class="eyebrow">Рагнарёк</div><h2 id="endTitle"></h2><div class="row"><button class="circle" id="pauseBtn" data-action="pause" aria-label="Пауза">' +
    icon('pause') +
    '</button><input type="range" id="endRange" value="0" min="0" max="1000" step="1" aria-label="Ход Рагнарёка"><span id="pct"></span></div>' +
    chip('exit', 'undo', 'Восстановить город')
  setRage(0)
}
function setRage(u) {
  rage = clamp(u)
  U.uEnd.value = rage
  forceEnd(rage)
  const index = rage < 0.09 ? 0 : rage < 0.34 ? 1 : rage < 0.589 ? 2 : rage < 0.91 ? 3 : 4
  if (stage !== index) {
    stage = index
    $('endTitle').textContent = [
      'Предзнаменование',
      'Огненный дождь',
      'Падение башен',
      'Разлом Биврёста',
      'Последний свет',
    ][index]
  }
  $('endRange').value = Math.round(rage * 1000)
  $('pct').textContent = Math.floor(rage * 100) + '%'
  if (rage >= 1) {
    paused = true
    refreshPause()
  }
}
function action(key) {
  if (action2(key)) return
  switch (key) {
    case 'enter':
      enterPortal()
      break
    case 'market':
      place(3, 0)
      break
    case 'square':
      place(3)
      break
    case 'backTree':
      place(7)
      break
    case 'exit':
      exit()
      break
    case 'forward':
      forward()
      break
    case 'first':
      place(6, 0)
      break
    case 'relics':
      place(6)
      break
    case 'about':
      info()
      break
    case 'full':
      full()
      break
    case 'pause':
      pause()
      break
    case 'music':
      sound(music.paused, true)
      break
    case 'reset':
      menu.close()
      if (mode === 'walk') return startWalk(walkAnchor)
      pose(loc, item)
      if (mode === 'fly') beginFlight()
      updatePins()
      break
    case 'photo':
      menu.close()
      setPhoto(true)
      break
    case 'omen':
      openMenu('omen', 'Событие', 'Рагнарёк', omenUI())
      break
    case 'destroy':
      startEnd()
      break
  }
}
function activity() {
  lastInput = performance.now()
  if (hidden) $('returnUI').style.opacity = ''
  body.classList.remove('sleepUI')
}
document.addEventListener('pointermove', activity)
document.addEventListener('pointerdown', (e) => {
  activity()
  if (!$('clock').contains(e.target) && !$('timeBtn').contains(e.target)) clock(false)
  if (e.target === menu) {
    const r = menu.getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) menu.close()
  }
})
document.addEventListener('click', (e) => {
  const btn = e.target.closest('button')
  if (!btn || !ready) return
  const data = btn.dataset
  if (handleData(data)) return
  if (data.loc !== undefined) place(+data.loc)
  else if (data.item !== undefined) place(loc, +data.item)
  else if (data.action !== undefined) action(data.action)
  else if (data.time !== undefined) manualLight(+data.time)
  else if (data.dot !== undefined) {
    if (item < 0 || loc === 3) place(+data.dot)
    else place(loc, +data.dot + (loc === 7 ? 1 : 0))
  } else if (data.quality !== undefined) {
    prefs.q = +data.quality
    save()
    setQuality(prefs.q)
    for (const el of menu.querySelectorAll('[data-quality]'))
      el.setAttribute('aria-pressed', +el.dataset.quality === prefs.q)
  } else if (data.pref !== undefined) {
    const key = data.pref
    prefs[key] = !prefs[key]
    save()
    btn.setAttribute('aria-pressed', prefs[key])
    buildPins()
  }
})
$('close').onclick = () => menu.close()
$('brand').onclick = () => place(0)
$('audioBtn').onclick = toggleSound
$('timeBtn').onclick = () => clock($('clock').hidden)
$('optionsBtn').onclick = settings
$('fullBtn').onclick = full
$('nameBtn').onclick = info
$('prev').onclick = () => forward(-1)
$('next').onclick = () => forward(1)
$('flyBtn').onclick = fly
$('treeBtn').onclick = () => place(7)
$('atlasBtn').onclick = atlas
$('tourBtn').onclick = cinema
$('returnUI').onclick = () => setPhoto(false)
document.addEventListener('input', (e) => {
  if (e.target.id === 'environment') {
    prefs.ambient = +e.target.value / 100
    prefs.environment = prefs.ambient > 0
    environmentSwitch()
  }
  if (e.target.id === 'hour') {
    hour = +e.target.value / 60
    manualClock = true
    $('hourValue').textContent = hours(hour)
    clockLight()
  }
  if (e.target.id === 'volume') {
    music.volume = prefs.volume = +e.target.value / 100
    if (prefs.volume === 0) sound(false, true)
    else if (music.paused) sound(true, true)
    save()
  }
  if (e.target.id === 'endRange') {
    paused = true
    setRage(+e.target.value / 1000)
    refreshPause()
  }
})
function pointerEnd(e) {
  fingers.delete(e.pointerId)
  if (fingers.size === 1) {
    const p = Array.from(fingers.values())[0]
    p.lastX = p.x
    p.lastY = p.y
  }
}
canvas.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 || mode === 'cinema' || mode === 'travel' || opening) return
  canvas.setPointerCapture(e.pointerId)
  canvas.focus({ preventScroll: true })
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
})
canvas.addEventListener('pointermove', (e) => {
  if (mode === 'cinema' || !fingers.has(e.pointerId)) return
  let p = fingers.get(e.pointerId)
  const other = Array.from(fingers.values()).find((v) => v !== p)
  if (other) {
    const a = Math.hypot(other.x - p.x, other.y - p.y),
      b = Math.hypot(other.x - e.clientX, other.y - e.clientY)
    if (a > 0 && b > 0) focusActive ? changeLens(a / b) : zoom(a / b)
  } else {
    drag(e.clientX - p.x, e.clientY - p.y)
    if (focusActive) adjustFov()
  }
  p.x = e.clientX
  p.y = e.clientY
  updatePins()
})
for (let event of ['pointerup', 'pointercancel', 'lostpointercapture'])
  canvas.addEventListener(event, pointerEnd)
canvas.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault()
    if (mode === 'cinema' || mode === 'travel') return
    const factor = Math.exp(clamp(e.deltaY * (e.deltaMode ? 14 : 1) * 0.001, -0.36, 0.36))
    if (focusActive) changeLens(factor)
    else zoom(factor)
    updatePins()
  },
  { passive: false },
)
for (const el of document.querySelectorAll('[data-key]')) {
  el.addEventListener('pointerdown', (e) => {
    el.setPointerCapture(e.pointerId)
    keys.add(el.dataset.key)
    e.preventDefault()
  })
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'])
    el.addEventListener(name, () => keys.delete(el.dataset.key))
}
addEventListener('keydown', (e) => {
  if (menu.open || !ready || e.ctrlKey || e.metaKey || e.altKey) return
  const c = e.code
  if (handleKeys(e, c)) return
  if (c === 'Enter' && mode === 'fly' && !e.target.matches('button:focus-visible')) {
    e.preventDefault()
    return enterPortal()
  }
  if (c === 'Space' && e.target.matches('button:focus-visible')) return
  if (
    e.target.tagName === 'INPUT' &&
    ['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', 'Home', 'End'].includes(c)
  )
    return
  if (
    ![
      'Escape',
      'KeyH',
      'KeyF',
      'KeyM',
      'Space',
      'KeyY',
      'KeyT',
      'KeyR',
      'KeyW',
      'KeyA',
      'KeyS',
      'KeyD',
      'KeyQ',
      'KeyE',
      'ArrowLeft',
      'ArrowRight',
      'ArrowUp',
      'ArrowDown',
      'ShiftLeft',
      'ShiftRight',
      'KeyG',
      'KeyI',
    ].includes(c)
  )
    return
  if (!c.startsWith('Shift')) e.preventDefault()
  if (e.repeat) return
  activity()
  if (c === 'Escape') return exit()
  if (c === 'KeyH') return setPhoto(!hidden)
  if (c === 'KeyF') return full()
  if (c === 'KeyM') return toggleSound()
  if (c === 'Space')
    return mode === 'cinema' || mode === 'end' ? pause() : mode === 'look' ? cinema() : null
  if (mode === 'cinema') return
  if (c === 'KeyT' && !$('timeBtn').hidden) return manualLight((day + 1) % 3)
  if (mode === 'look') {
    if (c === 'KeyG') return atlas()
    if (c === 'KeyI') return info()
    if (c === 'KeyY') return place(7)
    if (c === 'KeyR') return action('omen')
    if (c === 'ArrowLeft') return forward(-1)
    if (c === 'ArrowRight') return forward(1)
    if (c === 'ArrowUp' || c === 'ArrowDown') {
      zoom(c === 'ArrowUp' ? 0.86 : 1.17)
      updatePins()
      return
    }
    if (['KeyW', 'KeyS', 'KeyD', 'KeyA', 'KeyE', 'KeyQ'].includes(c)) fly()
  }
  if (mode === 'fly' || mode === 'walk' || c.startsWith('Shift')) keys.add(c)
})
addEventListener('keyup', (e) => keys.delete(e.code))
addEventListener('blur', clearMove)
addEventListener('resize', () => {
  if (!ready) return
  resize()
  if (focusActive) adjustFov()
  if ((mode === 'look' || mode === 'end') && !focusActive) {
    pose(loc, item)
    updatePins()
  }
})
let resumeMusic = false
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    clearMove()
    resumeMusic = !music.paused
    music.pause()
  } else {
    last = performance.now()
    if (resumeMusic) sound(true)
    resumeMusic = false
  }
})
function draw(now) {
  if (!ready) return
  requestAnimationFrame(draw)
  if (document.hidden) return
  const dt = clamp((now - last) * 0.001, 0, 0.15)
  const fps = menu.open ? 16 : prefs.q === 0 ? 35 : 60
  if (last && now - last < 1000 / fps - 1.2) return
  last = now
  const moving = !menu.open && !focusActive
  if (hidden && now - lastInput > 1850 && $('returnUI').style.opacity !== '0')
    $('returnUI').style.opacity = '0'
  if (moving && !(paused && (mode === 'end' || mode === 'cinema'))) time += dt
  if (mode === 'cinema') {
    if (music.ended && filmTime > filmLength - 1) {
      exit()
      return
    }
    if (!paused && moving) {
      if (!music.paused && music.readyState >= 2) filmTime = music.currentTime
      else if (music.paused || now - pressedTime > 2000) filmTime += dt
    }
    if (filmTime >= filmLength - 0.038) {
      exit()
      return
    }
    const cut = film(filmTime)
    $('veil').style.opacity = prefs.motion ? cut.fade : 0
    $('tourProgress').style.width = (filmTime / filmLength) * 100 + '%'
    if (!paused && now - lastInput > 2650 && !body.classList.contains('sleepUI'))
      body.classList.add('sleepUI')
    U.uNight.value = max(cut.night, day === 2 ? 1 : 0)
    U.uDay.value = day === 1 ? 1 - cut.night : 0
  } else if (city.visible && manualClock) {
    if (cycle && moving) hour = (hour + dt / 15) % 24
    clockLight()
  } else if (city.visible) {
    const factor = 1 - Math.exp(-dt * 3.4)
    U.uDay.value = lerp(U.uDay.value, +(day === 1), factor)
    U.uNight.value = lerp(U.uNight.value, +(day === 2), factor)
  }
  if (mode === 'fly' && moving) {
    if (keys.size) move(keys, dt)
    nearby()
  }
  if (mode === 'end' && !paused && moving) setRage(rage + dt / 42)
  updateExplore(moving ? dt : 0)
  U.uTime.value = mode === 'end' ? rage * 42 : mode === 'cinema' ? filmTime : time
  if (city.visible) tickCity(U.uTime.value, travelState ? (travelState.p / 0.416) ** 2 : 0)
  tickDistrict()
  moveResidents(U.uTime.value)
  harbour(U.uTime.value)
  updateClimate(
    mode === 'travel' ? 0 : weather,
    dt,
    prefs.motion,
    focusActive || (mode === 'end' && paused),
  )
  hear(field.zone, time, mode === 'travel')
  if (vault.visible) artifacts(time)
  if (tree.visible) spin(time)
  if (lands.visible) gears(time)
  render(time)
}
function failed(message) {
  ready = false
  delete body.dataset.ready
  $('loading').hidden = false
  $('loadingText').textContent = message
  $('bar').hidden = true
  $('loadingText').insertAdjacentHTML(
    'afterend',
    '<br><button class="plate" onclick="location.reload()">Загрузить заново</button>',
  )
}
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault()
  failed('Браузер потерял связь с видеокартой. Перезагрузи сцену.')
})
async function start() {
  try {
    buildCity()
    buildPalace()
    addDistrict()
    residents()
    buildHarbour()
    createClimate()
    motes(city, 2160, 330, 170, 510, 3, 0xffca84, 3.2).position.z = 147
    forceEnd = ragnarok(city)
    createRenderer(canvas, prefs.q)
    await readSurfaces(prefs.q)
    if (!document.fullscreenEnabled) $('fullBtn').hidden = true
    soundUI()
    place(0, -1, false)
    render(0)
    ready = true
    body.dataset.ready = 'true'
    document.fonts.ready.then(updatePins)
    requestAnimationFrame(draw)
  } catch (e) {
    console.error(e.stack)
    failed('Для сцены нужен WebGL 2. Открой файл в Chrome или Edge с аппаратным ускорением.')
  }
}
requestAnimationFrame(() => requestAnimationFrame(start))

function wakeAmbience() {
  if (prefs.environment && prefs.ambient > 0) {
    ambience(true, prefs.ambient)
    soundUI()
  }
}
function environmentSwitch() {
  if (prefs.environment && !prefs.ambient) prefs.ambient = 0.61
  if ($('environment')) $('environment').value = Math.round(prefs.ambient * 100)
  ambience(prefs.environment, prefs.ambient)
  soundUI()
  save()
  const b = menu.querySelector('[data-action="ambience"]')
  if (b) {
    b.innerHTML = icon(prefs.environment ? 'volume' : 'off')
    b.setAttribute('aria-pressed', prefs.environment)
  }
}
function toggleSound() {
  const next = music.paused && !playing()
  prefs.environment = next
  environmentSwitch()
  sound(next, true)
}
function manualLight(n) {
  hour = [18.5, 12, 0][n]
  cycle = manualClock = false
  lighting(n)
}
function clockLight() {
  const h = hour
  const phase = Math.abs(h - 12)
  U.uNight.value = smoothstep(6.62, 8.61, phase)
  U.uDay.value = 1 - smoothstep(3.23, 6.32, phase)
  const n = U.uNight.value > 0.48 ? 2 : U.uDay.value > 0.5 ? 1 : 0
  if (n !== day) {
    day = n
    lightUI()
  }
}
function smoothstep(a, b, t) {
  const x = clamp((t - a) / (b - a))
  return x * x * (3 - 2 * x)
}
function setEra(n) {
  era = n
  place(0)
  toast(eraNames[era])
}
function openGate() {
  openMenu('passage', 'Биврёст · Обсерватория', 'Врата миров', passageUI(prefs.records))
}
function depart(id) {
  if (menu.open) menu.close()
  era = 0
  place(2, -1, false)
  wakeAmbience()
  if (!prefs.motion) return startWalk('realm' + id)
  setMode('travel')
  travelState = { id, p: 0 }
  cue('transit')
  panel.innerHTML =
    '<div class="eyebrow">Биврёст</div><h2>' +
    worlds[id].name +
    '</h2><div class="row"><div class="progress"><div id="gateProgress"></div></div>' +
    chip('skip', 'next', 'Пропустить') +
    '</div>'
  travel(id, 0)
}
function arrival() {
  const id = travelState.id
  startWalk('realm' + id)
  $('bifrostFade').animate([{ opacity: 0.92 }, { opacity: 0 }], { duration: 740, easing: 'ease-out' })
  toast(worlds[id].title)
}
function startWalk(anchor, fromAir = false, arrivalPoint = null) {
  if (menu.open) menu.close()
  if (focusActive) closeCamera()
  const world = anchor.startsWith('realm') ? +anchor.slice(5) : 0
  let zone = world
    ? anchor
    : ['hall', 'vault', 'roof', 'ruins', ...rooms].includes(anchor)
      ? anchor
      : 'city'
  if (era === 2 && !world && zone !== 'ruins') era = 0
  if (zone === 'ruins') era = 2
  const i = world
    ? 7
    : ['tavern', 'forge', 'market'].includes(anchor)
      ? 3
      : ['hall', 'library', 'chamber'].includes(anchor)
        ? 5
        : anchor === 'vault'
          ? 6
          : anchor === 'roof' || anchor === 'palace'
            ? 4
            : anchor === 'observatory'
              ? 2
              : anchor === 'bridge'
                ? 1
                : anchor === 'city'
                  ? 3
                  : 0
  const sub = world || (['market', 'tavern', 'forge'].includes(anchor) ? 0 : -1)
  if (!fromAir) place(i, sub, false)
  if (
    fromAir &&
    zone === 'city' &&
    camera.position.y > 146 &&
    Math.hypot(camera.position.x, camera.position.z + 7) < 22
  )
    zone = 'roof'
  setMode('walk')
  if (rooms.includes(zone)) {
    city.visible = halls.visible = vault.visible = tree.visible = lands.visible = false
    selectExtension(zone)
    U.uView.value = 1
    U.uEra.value = U.uEnd.value = U.uDay.value = U.uNight.value = 0
    forceEnd(0)
  } else selectExtension('')
  body.dataset.zone = zone
  walkAnchor = zone === 'roof' ? 'roof' : anchor
  walkStart(zone, arrivalPoint || anchor, fromAir)
  lightUI()
  canvas.focus({ preventScroll: true })
  wakeAmbience()
  if (!fromAir) flash()
  if (fromAir && field.landed) toast('Посадка на ближайшей площадке')
  walkTitle = world
    ? worlds[world].name
    : zone === 'ruins'
      ? eraNames[2]
      : districts.find((a) => a[0] === anchor)?.[2] || 'Асгард'
  const canFly = !world && !rooms.includes(zone)
  const nav = world ? chip('passage', 'bridge', 'Врата') : chip('roads', 'map', 'Места')
  const button = canFly
    ? chip('takeOff', 'flight', 'Взлететь')
    : world
      ? chip('journal', 'archive', 'Печати')
      : chip('outside', 'door', 'К выходу')
  panel.innerHTML =
    '<p>WASD · идти &nbsp; Shift · бежать &nbsp; Enter · действие</p><div class="row">' +
    nav +
    button +
    chip('exit', 'back', 'Обзор') +
    '</div>'
  updateWalkHint()
}
function walkHere() {
  if (mode === 'walk') {
    if (loc < 7 && !rooms.includes(field.zone)) fly()
    else exit()
    return
  }
  if (!['look', 'fly'].includes(mode)) return
  if (loc === 7) return item < 0 ? openGate() : startWalk('realm' + item)
  const anchor =
    era === 2 && loc === 0
      ? 'ruins'
      : loc === 3 && item === 0
        ? 'market'
        : ['city', 'bridge', 'observatory', 'city', 'palace', 'hall', 'vault'][loc]
  startWalk(anchor, mode === 'fly')
}
function doorTransition(id, run) {
  if (opening) return
  if (!prefs.motion) return run()
  clearMove()
  cue('gate')
  opening = { id, p: 0, run }
}
function returnDoor(zone) {
  const d = doors.find((k) => k.id === zone)
  if (!d) return
  startWalk(d.zone === 'city' ? (zone === 'hall' ? 'palace' : 'market') : 'hall', false, fromDoor(d))
}
function marker(id, record = false) {
  const [x, y, z, title, text] = flags[id]
  if (record && !prefs.records.includes(id)) {
    prefs.records.push(id)
    save()
    cue('seal')
  }
  openMenu(
    'seal',
    worlds[id].name + ' · Печати ' + prefs.records.length + ' / 8',
    title,
    '<p class="copy">' +
      text +
      '</p><div class="shortcuts">' +
      chip('journal', 'archive', 'Летопись') +
      chip('passage', 'orb', 'Другой мир') +
      (prefs.records.length === 8 ? '<button class="chip" data-visit="' + id + '">К печати</button>' : '') +
      chip('done', 'walk', 'Продолжить') +
      '</div>',
  )
}
function updateWalkHint() {
  const zone = field.zone,
    p = camera.position
  let label = '',
    target = null,
    where = walkTitle,
    distance = '',
    ico = 'door'
  const d = closestDoor(zone)
  if (d) {
    label = d.label
    target = () => doorTransition(d.id, () => startWalk(d.id))
  } else if (rooms.includes(zone)) {
    const host = keepers[zone]
    if (near(0, 9, 3.77)) {
      label = 'Выйти'
      target = () => doorTransition('return-' + zone, () => returnDoor(zone))
    } else if (host && near(host.x, host.z, host.range)) {
      label = 'Поговорить · ' + host.name
      ico = 'info'
      target = () => openMenu('host', host.role, host.name, hostUI(zone, prefs.records))
    } else if (p.z < 4.9) {
      label = readings[zone][0]
      ico = 'archive'
      target = () =>
        openMenu(
          'read',
          walkTitle,
          label,
          '<p class="copy">' + readings[zone][1] + '</p>' + chip('done', 'check', 'Закрыть'),
        )
    }
  } else if (zone === 'roof') {
    label = 'Спуститься в зал'
    target = () => returnDoor('roof')
  } else if (zone === 'hall' && near(0, 27.6, 4.12)) {
    label = 'К дворцу'
    target = () => doorTransition('return-hall', () => returnDoor('hall'))
  } else if (zone === 'vault') {
    const selected = bases.findIndex((b) => near(b.x, b.z, 4.95))
    if (selected >= 0) {
      label = treasures[selected][0]
      ico = 'gem'
      target = () =>
        openMenu(
          'read',
          treasures[selected][1],
          label,
          '<p class="copy">' + treasures[selected][2] + '</p>' + chip('done', 'check', 'Закрыть'),
        )
    } else if (near(0, 27, 4.5)) {
      label = 'Тронный зал'
      target = () => doorTransition('return-vault', () => returnDoor('vault'))
    }
  } else if (zone === 'city') {
    if (p.z > 456) {
      where = 'Обсерватория'
      label = 'Открыть Биврёст'
      ico = 'bridge'
      target = openGate
    } else if (p.z > 146) where = 'Биврёст'
    else if (near(14, 115.45, 5.41)) {
      label = 'На Улицу мастеров'
      ico = 'district'
      target = () => startWalk('market')
    } else if (p.x > 17 && Math.abs(p.z - 115.5) < 5.16) where = 'Улица мастеров'
    else if (p.z < 58 && Math.abs(p.x) < 12) where = 'Дворец Одина'
    else where = 'Золотой город'
  } else if (zone.startsWith('realm')) {
    const [x, , z] = flags[item],
      dx = x - p.x,
      dz = z - p.z
    const meters = Math.round(Math.hypot(dx, dz))
    const dir = camera.getWorldDirection(projected)
    const angle = Math.atan2(dx * -dir.z + dz * dir.x, dx * dir.x + dz * dir.z)
    const arrow = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'][(8 + Math.round(angle / (Math.PI / 4))) % 8]
    const found = prefs.records.includes(item)
    distance = found ? '  ·  Печать найдена' : '  ·  ' + arrow + '  ' + meters + ' м до печати'
    if (meters <= 4) {
      label = found ? 'Прочитать печать' : 'Коснуться печати'
      ico = 'gem'
      target = () => marker(item, true)
    }
  }
  walkTarget = target
  if (walkHint !== label) {
    walkHint = label
    context.innerHTML = target ? chip('interact', ico, label) : ''
  }
  const wp = $('waypoint')
  wp.hidden = false
  if (wp.textContent !== where + distance) wp.textContent = where + distance
}
function updateExplore(dt) {
  if (mode === 'travel' && travelState) {
    travelState.p += dt / 5.86
    if (travelState.p >= 1) {
      arrival()
      return
    }
    $('bifrostFade').style.opacity = travel(travelState.id, travelState.p)
    $('gateProgress').style.width = travelState.p * 100 + '%'
  }
  if (opening) {
    opening.p = clamp(opening.p + dt / 0.59)
    openDoors(opening.id, smoothstep(0, 0.89, opening.p))
    if (opening.p >= 1) {
      const go = opening.run
      opening = null
      openDoors(null)
      go()
    }
  } else {
    openDoors(null)
    if (mode === 'walk' && dt > 0) {
      walkMove(keys, dt, prefs.motion, step)
      updateWalkHint()
    }
  }
}
function action2(key) {
  switch (key) {
    case 'lens':
      enterCamera()
      break
    case 'walk':
      walkHere()
      break
    case 'takeOff':
      fly()
      break
    case 'interact':
      walkTarget?.()
      break
    case 'outside':
      returnDoor(field.zone)
      break
    case 'ambience':
      prefs.environment = !prefs.environment
      environmentSwitch()
      break
    case 'roads':
      openMenu('roads', 'Пешком по Асгарду', 'Прогулки', roadsUI(era))
      break
    case 'eras':
      openMenu('eras', 'История города', 'Три эпохи', eraUI(era))
      break
    case 'sky':
      openMenu('sky', 'Под открытым небом', 'Погода и часы', skyUI(weather, hour, cycle))
      break
    case 'cycle':
      manualClock = true
      cycle = !cycle
      menu.querySelector('[data-action="cycle"]').setAttribute('aria-pressed', cycle)
      clockLight()
      break
    case 'done':
      menu.close()
      break
    case 'golden':
      setEra(0)
      break
    case 'passage':
      openGate()
      break
    case 'skip':
      if (travelState) arrival()
      break
    case 'homegate':
      era = 0
      startWalk('observatory')
      break
    case 'atlas':
      atlas()
      break
    case 'journal':
      openMenu('journal', 'Летопись странника', 'Печати миров', journalUI(prefs.records))
      break
    default:
      return false
  }
  return true
}
function handleData(data) {
  if (data.road) startWalk(data.road)
  else if (data.era !== undefined) setEra(+data.era)
  else if (data.seal) marker(+data.seal)
  else if (data.visit) {
    const [x, , z] = flags[+data.visit]
    startWalk('realm' + data.visit, false, [x, z + 2.48, x, z, -0.136])
  } else if (data.travel) depart(+data.travel)
  else if (data.weather !== undefined) {
    weather = +data.weather
    for (const btn of menu.querySelectorAll('[data-weather]'))
      btn.setAttribute('aria-pressed', +btn.dataset.weather === weather)
    toast(weatherNames[weather])
  } else return false
  return true
}
function handleKeys(e, c) {
  if (c === 'Escape') return false
  if (focusActive) {
    if (c === 'KeyP') {
      e.preventDefault()
      if (!e.repeat) closeCamera()
    }
    if ((c === 'Enter' || c === 'Space') && !e.target.matches('button,select,input')) {
      e.preventDefault()
      if (!e.repeat) exportFrame()
    }
    return true
  }
  if (c === 'KeyP' && !opening && mode !== 'travel' && mode !== 'cinema') {
    e.preventDefault()
    if (!e.repeat) enterCamera()
    return true
  }
  if (mode === 'travel') {
    if (c === 'Space' || c === 'Enter') {
      e.preventDefault()
      arrival()
    }
    return true
  }
  if (opening) return true
  if (mode === 'cinema' || mode === 'end') return false
  if (c === 'Enter' && mode === 'walk' && walkTarget && !e.target.matches('button:focus-visible')) {
    e.preventDefault()
    if (!e.repeat) walkTarget()
    return true
  }
  if (['KeyV', 'KeyB'].includes(c) || (mode !== 'look' && ['KeyG', 'KeyY'].includes(c))) {
    e.preventDefault()
    if (e.repeat) return true
    if (c === 'KeyV') walkHere()
    if (c === 'KeyB') openGate()
    if (c === 'KeyG') atlas()
    if (c === 'KeyY') place(7)
    return true
  }
  return false
}

function enterCamera() {
  if (focusActive || opening || mode === 'travel' || mode === 'cinema') return
  clearMove()
  clock(false)
  setPhoto(false)
  focusActive = true
  const old = { day, hour, cycle, manualClock, light: U.uDay.value, dark: U.uNight.value }
  startCamera({
    time,
    hour,
    outdoor: city.visible && era < 2,
    exit: closeCamera,
    toast,
    light(value, reset = false) {
      if (!city.visible || era === 2) return
      if (reset) {
        day = old.day
        hour = old.hour
        cycle = old.cycle
        manualClock = old.manualClock
        U.uDay.value = old.light
        U.uNight.value = old.dark
        lightUI()
      } else {
        hour = value
        cycle = false
        manualClock = true
        clockLight()
      }
    },
  })
}
function closeCamera() {
  finishCamera()
  focusActive = false
  updatePins()
  canvas.focus({ preventScroll: true })
}
