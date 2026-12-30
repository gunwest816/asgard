import { T, v, PI, abs, lerp, clamp, smooth, camera, max, min } from './engine.js'
import { barriers } from './city.js'
import { bases } from './palace.js'
export const places = [
  {
    name: 'Золотой город',
    icon: 'castle',
    tag: 'Асгард',
    cam: [35, 65, 378, 0, 76, 0],
    text: 'За каскадами воды поднимается дворец Одина. Отсюда видно, как Биврёст пересекает море и упирается в первые ворота столицы.',
    hint: 'Потяни за панораму, чтобы облететь остров. Нажми на ромб над мостом или дворцом, чтобы подлететь ближе.',
  },
  {
    name: 'Биврёст',
    icon: 'bridge',
    tag: 'Радужный мост',
    cam: [1.15, 26, 326, 0, 51, 105],
    look: true,
    text: 'Световые полосы сходятся у ворот города. В противоположном конце моста стоит обсерватория, откуда открываются пути между мирами.',
    hint: 'Выбери свободный полёт и лети прямо к воротам. Обернись, чтобы увидеть кольца обсерватории.',
  },
  {
    name: 'Обсерватория',
    icon: 'orb',
    tag: 'Врата миров',
    cam: [-3, 36, 414, 0, 37.5, 494],
    text: 'Три кольца вращаются вокруг кристалла над круглой площадкой. Здесь начинается путь к девяти мирам Иггдрасиля.',
    hint: 'Нажми «К древу», чтобы рассмотреть ветви и корни Иггдрасиля.',
  },
  {
    name: 'Врата столицы',
    icon: 'district',
    tag: 'Нижний ярус',
    cam: [0.6, 32.8, 124.2, 0, 51, 67],
    look: true,
    text: 'Широкая лестница из светлого камня соединяет террасы столицы. За первым рядом башен видны сады, а выше — золотые шпили дворца.',
    hint: 'В режиме полёта двигайся вдоль красной дорожки. Камера будет подниматься вслед за ступенями.',
  },
  {
    name: 'Дворец Одина',
    icon: 'palace',
    tag: 'Верхний ярус',
    cam: [0.12, 53, 88, 0, 78, 34],
    look: true,
    text: 'У главных дверей в золото вплетена светящаяся печать. За ней скрыт тронный зал, а дальше — хранилище реликвий.',
    hint: 'Чтобы пройти во дворец, нажми «Войти в зал».',
  },
  {
    name: 'Тронный зал',
    icon: 'throne',
    tag: 'Дворец Одина',
    cam: [0.01, 5.29, 9, 0, 6.91, -19],
    look: true,
    text: 'Два ряда колонн обрамляют дорогу к высокому трону. Над золотой спинкой встаёт солнечный круг, а между арками догорают жаровни.',
    hint: 'Осмотрись, потянув за экран, или перейди в сокровищницу.',
  },
  {
    name: 'Сокровищница',
    icon: 'gem',
    tag: 'Дворец Одина',
    cam: [0.01, 6.63, 18.91, 0, 4.31, -3],
    look: true,
    text: 'Здесь хранятся пять реликвий. Каждая парит над собственным постаментом, отбрасывая цветной свет на каменные плиты.',
    hint: 'Выбери ромб над реликвией или нажми «Рассмотреть». Стрелки переключают предметы.',
  },
  {
    name: 'Иггдрасиль',
    icon: 'tree',
    tag: 'Девять миров',
    cam: [0, 4, 164, 0, 1, 0],
    text: 'Ветви Мирового древа несут светлые миры, а корни уходят в земли огня и туманов. Рядом со стволом мерцает голубая сфера Мидгарда.',
    hint: 'Выбери сферу с названием, чтобы открыть мир. Список всех миров есть внизу этого окна.',
  },
]
const target = v(),
  offset = new T.Spherical(),
  freeAngles = new T.Euler(0, 0, 0, 'YXZ')
let preset = places[0],
  fov = 46,
  homeRadius = 340,
  loc = 0,
  sub = -1,
  aspect = 1,
  locked = false
const deg = PI / 180
const fovFor = (horizontal) => (2 * Math.atan(Math.tan(horizontal * deg * 0.5) / aspect)) / deg
const cameraAt = (p, t, f) => {
  camera.position.copy(p)
  camera.lookAt(t)
  if (abs(f - camera.fov) > 0.002) {
    camera.fov = f
    camera.updateProjectionMatrix()
  }
  camera.updateMatrixWorld()
}
export function pose(i, child = -1) {
  aspect = innerWidth / innerHeight
  loc = i
  sub = child
  locked = false
  const narrow = aspect < 0.89,
    short = innerHeight < 541
  let data = places[i],
    a = data.cam.slice(),
    f = 46
  if (i === 0 && narrow) {
    a = [20, 61, 406, 0, 63, 0]
    f = clamp(fovFor(38), 48, 71)
  }
  if (i === 1) {
    f = narrow ? 67 : 49
  }
  if (i === 2 && narrow) {
    a = [-2, 38, 381, 0, 36, 494]
    f = clamp(fovFor(29), 48, 76)
  }
  if (i === 3 || i === 4) {
    f = narrow ? 71 : 54
  }
  if (i === 3 && child === 0) {
    a = [25.8, 28.7, 115.4, 49, 30.6, 115.5]
    f = narrow ? 77 : 62
  }
  if (i === 5) f = narrow ? 67 : 49
  if (i === 6) {
    if (child < 0) {
      if (aspect < 1.26) a = [0, 8.1, 24.61, 0, 4.8, -1]
      f = clamp(fovFor(aspect < 1.26 ? 47 : 59), 46, 96)
      if (aspect < 0.54) a[2] = 26.57
    } else {
      const p = bases[child],
        dx = p.x * 0.407
      a = [p.x - dx, p.y + 0.97, p.z + (narrow ? 9.3 : 7.25), p.x, p.y - 0.28, p.z]
      data = { look: false }
      f = narrow ? 65 : 46
    }
  }
  if (i === 7) {
    if (child < 0) {
      f = 48
      const dist = max(short ? 206 : innerHeight < 760 ? 194 : 183, 80 / (Math.tan((f * deg) / 2) * aspect))
      a = [0, 3, dist, 0, narrow ? (innerHeight < 660 ? -17 : -6) : short ? -5 : -7, 0]
    } else {
      const h = [0, 14, 12, 7, 15, 13, 16, 9, 13][child]
      a = [child === 7 ? 9 : 19, child === 6 ? 28 : 25, child === 6 ? 94 : 79, 0, h, 0]
      if (narrow) {
        a[2] *= 1.29
        f = clamp(fovFor(38), 57, 80)
      }
    }
  }
  preset = data
  fov = f
  target.set(...a.slice(3))
  const start = v(...a.slice(0, 3))
  offset.setFromVector3(start.clone().sub(target))
  homeRadius = offset.radius
  cameraAt(start, target, f)
  freeAngles.setFromQuaternion(camera.quaternion, 'YXZ')
}
export function beginFlight(lens) {
  locked = true
  freeAngles.setFromQuaternion(camera.quaternion, 'YXZ')
  fov = lens ?? clamp(camera.fov, 51, 79)
  camera.fov = fov
  camera.updateProjectionMatrix()
}
function applyCurrent() {
  if (locked || preset.look) {
    camera.rotation.copy(freeAngles)
    camera.fov = fov
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  } else {
    const from = v().setFromSpherical(offset).add(target)
    from.y = max(loc === 7 && sub < 0 ? -550 : loc === 6 ? 1.41 : 2.31, from.y)
    cameraAt(from, target, fov)
  }
}
export function drag(dx, dy) {
  const scale = (deg * camera.fov) / innerHeight
  if (locked || preset.look) {
    freeAngles.y -= dx * scale
    freeAngles.x = clamp(freeAngles.x - dy * scale, -1.48, 1.48)
  } else {
    offset.theta -= dx * scale * 1.28
    offset.phi = clamp(
      offset.phi - dy * scale,
      loc === 6 ? 0.79 : 0.186,
      loc === 7 && sub < 0 ? 2.64 : PI / 2 + Math.asin(clamp((target.y - 2) / offset.radius, 0, 0.75)),
    )
  }
  applyCurrent()
}
export function zoom(factor) {
  if (preset.look || locked) fov = clamp(fov * factor, 23, 103)
  else {
    const bounds =
      loc === 0
        ? [176, 438]
        : loc === 2
          ? [38, 131]
          : loc === 6
            ? [4.7, 10.4]
            : loc === 7 && sub < 0
              ? [57, homeRadius * 1.62]
              : [48, 135]
    offset.radius = clamp(offset.radius * factor, ...bounds)
    if (loc !== 7 || sub >= 0)
      offset.phi = min(offset.phi, PI / 2 + Math.asin(clamp((target.y - 2) / offset.radius, 0, 0.76)))
  }
  applyCurrent()
}
export function floorAt(p) {
  const r = Math.hypot(p.x, p.z)
  let floor = 1.87
  if (r <= 136) floor = 28.42
  if (r <= 109) floor = 37.44
  if (r <= 74) floor = 50.83
  if (r <= 59) floor = 57.3
  if (r <= 47) floor = 64.32
  if (abs(p.x) < 11.83 && p.z > 34 && p.z < 148)
    floor = max(floor, clamp(65.04 - (p.z - 40) * 0.39, 24.6, 65))
  if (p.x > 19 && p.x < 58.7 && abs(p.z - 115.5) < 5.1) floor = 28.44
  if (abs(p.x) < 8.2 && p.z > 134 && p.z < 476) floor = max(floor, 24.31)
  if (Math.hypot(p.x, p.z - 494) < 39) floor = 25
  for (let i = 0; i < 3; i++) {
    if (Math.hypot(abs(p.x) - (161 + i * 74), p.z - [-30, 47, -96][i]) < [42, 51, 72][i])
      floor = 24.5 + i * 6
  }
  return floor
}
function slide(p, x, z, r) {
  const dx = p.x - x,
    dz = p.z - z
  if (abs(dx) >= r || abs(dz) >= r) return
  const d = Math.hypot(dx, dz)
  if (d < r) {
    if (d < 0.0001) {
      p.z = z + r
      return
    }
    p.x = x + (dx * r) / d
    p.z = z + (dz * r) / d
  }
}
function avoid(p) {
  if (loc < 5) {
    for (const [x, z, r, h] of barriers) if (p.y < h) slide(p, x, z, r)
    if (p.y < 106) slide(p, 0, -1, 44)
    if (p.y < 43 && p.x > 18 && p.x < 60) {
      for (const side of [-1, 1]) {
        const z = 115.5 + side * 7.4
        if (abs(p.z - z) < 3.94) p.z = z + Math.sign(p.z - z || 1) * 3.94
      }
    }
    if (p.y < 33) slide(p, 56.3, 115.5, 2.77)
    if (p.y < 50) slide(p, 0, 497, 4.53)
  } else {
    for (const s of [-1, 1]) {
      for (let z = -27; z <= 27; z += 9) slide(p, s * 10.3, z, 1.61)
    }
    if (loc === 6 && p.y < 7.6) for (let b of bases) slide(p, b.x, b.z, 2.14)
    if (loc === 5 && p.y < 14) slide(p, 0, -22, 4.72)
  }
}
export function move(keys, dt) {
  const speed = (loc < 5 ? 31 : 6) * (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 3.35 : 1)
  const forward = +keys.has('KeyW') - +keys.has('KeyS'),
    right = +keys.has('KeyD') - +keys.has('KeyA')
  const up = +keys.has('KeyE') - +keys.has('KeyQ')
  const d = camera.getWorldDirection(v()).multiplyScalar(forward)
  d.addScaledVector(v(1, 0, 0).applyQuaternion(camera.quaternion), right)
  d.y += up
  const p = camera.position
  d.normalize()
  const steps = Math.ceil((speed * dt) / 1.18)
  for (let s = 0; s < steps; s++) {
    p.addScaledVector(d, (speed * dt) / steps)
    avoid(p)
  }
  if (loc < 5) {
    p.x = clamp(p.x, -352, 352)
    p.z = clamp(p.z, -279, 594)
    const limit = 387 + 221 * clamp((p.z - 268) / 250)
    const dist = Math.hypot(p.x, p.z)
    if (dist > limit) {
      p.x *= limit / dist
      p.z *= limit / dist
    }
    p.y = clamp(p.y, floorAt(p), 351)
  } else {
    p.x = clamp(p.x, -13.9, 13.9)
    p.z = clamp(p.z, -26.3, 26.8)
    p.y = clamp(p.y, loc === 5 && p.z < -12 ? 5 : 1.61, 19.6)
  }
  camera.updateMatrixWorld()
}
export const length = 32.25
const shots = [
  [0, [238, 137, 374, 0, 53, 50], [84, 85, 347, 0, 67, 10], 48, 46],
  [7.9, [0.15, 29, 415, 0, 55, 124], [0.1, 32, 166, 0, 60, 81], 55, 58],
  [14.43, [-14, 56, 407, 0, 37, 494], [21, 43, 421, 0, 38, 494], 47, 53],
  [19.54, [0.01, 36, 133, 0, 63, 70], [0.01, 66, 66, 0, 81, 32], 57, 52],
  [25.4, [-81, 93, 310, 0, 76, 0], [32, 66, 379, 0, 76, 0], 55, 46],
]
export function film(time) {
  let i = shots.findLastIndex((s) => s[0] <= time)
  const [start, a, b, fa, fb] = shots[i]
  const end = shots[i + 1]?.[0] || length
  const t = clamp((time - start) / (end - start)),
    u = 0.59 * t + 0.41 * smooth(t)
  const values = a.map((q, j) => lerp(q, b[j], u))
  const portrait = camera.aspect < 0.9
  let f = lerp(fa, fb, u)
  if (portrait) {
    f += 20
    values[0] *= 0.63
  }
  cameraAt(v(...values.slice(0, 3)), v(...values.slice(3, 6)), f)
  const fade = 1 - clamp(Math.min(time - start, end - time) / 0.294)
  return { fade, night: smooth(clamp((time - 22.3) / 6)), index: i }
}
