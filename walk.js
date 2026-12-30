import { camera, clamp, v, PI, abs, sin, cos } from './engine.js'
import { barriers } from './city.js'
import { bases } from './palace.js'
import { beginFlight, drag } from './navigation.js'

// Each doorway has one world position and one local origin for its moving panels.
export const doors = [
  {
    id: 'tavern',
    zone: 'city',
    x: 28.87,
    y: 26.41,
    z: 111.24,
    a: 0,
    w: 2.68,
    h: 3.54,
    label: 'Таверна «Янтарный рог»',
  },
  { id: 'forge', zone: 'city', x: 40.71, y: 26.41, z: 119.76, a: PI, w: 2.68, h: 3.54, label: 'Кузница' },
  { id: 'hall', zone: 'city', x: 0, y: 62.72, z: 37.96, a: 0, w: 5.46, h: 8.6, label: 'Тронный зал' },
  {
    id: 'library',
    zone: 'hall',
    x: -14.58,
    y: 0,
    z: 4.5,
    a: PI / 2,
    w: 4.46,
    h: 6.42,
    label: 'Королевская библиотека',
  },
  {
    id: 'chamber',
    zone: 'hall',
    x: 14.58,
    y: 0,
    z: 4.5,
    a: -PI / 2,
    w: 4.46,
    h: 6.42,
    label: 'Покои правителя',
  },
  {
    id: 'vault',
    zone: 'hall',
    x: 14.58,
    y: 0,
    z: -13.5,
    a: -PI / 2,
    w: 4.46,
    h: 6.42,
    label: 'Сокровищница',
  },
  {
    id: 'roof',
    zone: 'hall',
    x: -14.58,
    y: 0,
    z: -13.5,
    a: PI / 2,
    w: 4.46,
    h: 6.42,
    label: 'Подъём на шпиль',
  },
]
export const rooms = ['tavern', 'forge', 'library', 'chamber']
// Conversations, body placement and the collision radius use the same coordinates.
export const keepers = {
  tavern: { x: -5.26, z: 2.57, yaw: 1.03, role: 'Хозяин таверны', name: 'Ульф', range: 2.85 },
  forge: { x: -0.105, z: 0.55, yaw: 0, role: 'Кузнец', name: 'Бранд', range: 3.38 },
  library: { x: 3.09, z: -1.13, yaw: -0.805, role: 'Хранительница летописей', name: 'Ингрид', range: 2.91 },
}
export const roomNames = Object.fromEntries(doors.map((d) => [d.id, d.label]))
export const indoor = (z) => z === 'hall' || z === 'vault' || rooms.includes(z)
export const roomBlocks = {
  tavern: [
    [-5.68, -2.66, 1.11, 4.43],
    [-4.43, 4.56, 1.21, 1.26],
    [3.74, 4.71, 2.03, 1.39],
    [4.16, -1.34, 1.71, 2.29],
    [0, -8.4, 2.54, 1.25],
  ],
  forge: [
    [-4.31, 0, 1.84, 2],
    [4.7, -0.76, 1.67, 3.1],
    [0, -6.64, 3.73, 2.67],
    [0.21, 1.56, 1.08, 0.8],
  ],
  library: [
    [0, -1.2, 2.41, 1.48],
    [-5.76, -0.65, 0.72, 7.2],
    [5.76, -0.65, 0.72, 7.2],
    [0, -7.76, 2.52, 1.36],
  ],
  chamber: [
    [-4.31, -4.72, 2.34, 3.03],
    [5.2, 0.47, 1.54, 3.23],
    [0, 4.39, 1.2, 1.26],
    [2.47, -7.94, 1.75, 1.58],
  ],
}
export const spawn = {
  city: [0, 141, 0, 64, 0.362],
  market: [22.52, 115.5, 55, 115.5, 0.056],
  bridge: [0, 209, 0, 97, 0.218],
  observatory: [0.04, 473, 0, 497, 0.425],
  palace: [0, 52, 0, 37, 0.431],
  roof: [3.42, 6.31, 30, 184, -0.781],
  hall: [0, 13, 0, -21, 0.17],
  vault: [0, 17, 0, -4, 0.145],
  tavern: [0, 7.81, -1, -3, 0.094],
  forge: [-0.7, 7.65, 0.34, -6, 0.057],
  library: [0, 7.82, 0, -6, 0.111],
  chamber: [0, 7.79, -1, -4, 0.08],
  ruins: [0, 128, 0, 65, 0.25],
  // Feet start on the landing platform of each realm.
  realm1: [0, 12, 0, -6, 0.39],
  realm2: [0, 28, 0, -6, 0.285],
  realm3: [0, 43, 0, -1, 0.116],
  realm4: [0, 22, 0, 1, 0.36],
  realm5: [0, 21, 0, 0, 0.412],
  realm6: [0, 37.4, 0, 0, 0.305],
  realm7: [0, 31, 0, -12, 0.137],
  realm8: [0, 35, 0, 0, 0.2],
}
export const flags = [
  null,
  [
    0,
    10.46,
    -2.55,
    'Зеркало рассвета',
    'В арках Альвхейма первый луч проходит сразу через три утра. Садовники сверяют по нему часы на всех островах.',
  ],
  [
    0,
    0.45,
    5.6,
    'Камень семян',
    'На ободе высечены тринадцать имён деревьев. После каждого весеннего разлива на камне проступает ещё одно.',
  ],
  [
    -3,
    1.44,
    8.67,
    'Пристань мореходов',
    'Семь зарубок на причальном столбе отмечают зимы, когда гавань не замерзала. В эти годы над крышами видели Биврёст.',
  ],
  [
    0,
    1.46,
    7.47,
    'Печать инея',
    'Великан, вырезавший эти врата, запечатал внутри них эхо. Оно повторяет первые шаги каждого гостя.',
  ],
  [
    0,
    0.44,
    5.49,
    'Тёмная линза',
    'Обсидиановое кольцо собирает свет погибших звёзд. Пока горит его сердцевина, подземный город помнит небо.',
  ],
  [
    14.1,
    4.09,
    34.62,
    'Клеймо кузнецов',
    'Каждый оборот колец сжимает звёздный жар. Кузнецы узнают готовность металла по тени на внутренней стенке.',
  ],
  [
    0,
    1.41,
    -9.3,
    'Маяк туманов',
    'Когда пропадает дорога, стражи зажигают один огонь. Его отражениям во льду путники доверяют больше, чем компасу.',
  ],
  [
    0,
    24.27,
    14.03,
    'Сердце кальдеры',
    'Тёплый знак хранит память о первом извержении. Искра из его центра питает горн в квартале мастеров.',
  ],
]
export const field = { zone: '', floor: 0, speed: 0, step: 0, surface: 'stone', stride: 0, landed: false }
export const walkObstacles = []
const hypot = Math.hypot
const inside = (x, z, w, d) => abs(x) < w && abs(z) < d
const margin = 0.32
const outer = [
  [161, -30, 41, 22],
  [235, 47, 50, 28],
  [309, -96, 71, 34],
]
const touch = (x, z, r) => x * x + z * z < r * r
const crowded = (x, z, y) => barriers.some(([cx, cz, r, h]) => y < h && touch(x - cx, z - cz, r - 0.05))
function cityFloor(x, z, ruins) {
  const r = hypot(x, z),
    X = abs(x)
  if (z > 146.41 && z < 466.75 && X < 6.77 && !ruins) return 22.17
  if (touch(x, z - 494, 37.19) && !ruins) {
    if (touch(x, z - 497, 3.81) || crowded(x, z, 23)) return NaN
    return touch(x, z - 494, 28.14) ? 22.67 : 22.178
  }
  if (z >= 133.16 && z <= 146.53 && X < 7.26 && !ruins)
    return 22.29 + clamp((146.33 - z) / 1.27, 0, 9) * 0.478
  if (ruins && r > 133.8) return NaN
  if (z >= 131.38 && z < 133.6 && X < 8.59) return 26.785
  if (z >= 38.42 && z <= 131.51 && X < 9.52) {
    const y = 62.73 - clamp((z - 40) / 1.433, 0, 63) * 0.559
    if (X > 8.2) {
      const lamp = 40 + Math.round((z - 40) / 7.165) * 7.165
      if (touch(X - 9.45, z - lamp, 0.82)) return NaN
    }
    return y
  }
  if (x > 16.09 && x < 58.99 && abs(z - 115.5) < 5.1) {
    if (
      abs(z - 115.5) > 2.647 &&
      !(
        ((abs(x - 28.87) < 1.04 && z < 115.5) || (abs(x - 40.71) < 1.04 && z > 115.5)) &&
        abs(z - 115.5) < 3.76
      )
    )
      return NaN
    if (touch(x - 56.3, z - 115.5, 2.63)) return NaN
    return 26.453
  }
  if (x > 18.15 && x < 60.12 && abs(z - 115.5) < 10.7) return NaN
  if (touch(x, z - 23, 14.61) || touch(x, z + 3, 40.5) || (X < 10.03 && z > 27 && z < 38.55)) return NaN
  if (z > 108.6 && z < 129.4 && X < 10.48 && X >= 9.48) return NaN
  for (const [cx, cz, r, y] of outer)
    if (touch(X - cx, z - cz, r - 0.8)) return crowded(x, z, y + 1.7) ? NaN : y + 0.166
  if (r > 133.8) return NaN
  let h = r < 73.3 ? 48.17 : r < 108.72 ? 35.17 : 26.17
  if (hypot(x, z + 1) < 59.13) h = 55.17
  if (hypot(x, z + 5) < 46.95) h = 62.17
  if (ruins) return h
  if (crowded(x, z, h + 1.7)) return NaN
  for (const [cx, cz, rad] of walkObstacles) if (touch(x - cx, z - cz, rad)) return NaN
  return h
}
export function floor(zone, x, z) {
  const r = hypot(x, z)
  if (zone === 'city' || zone === 'ruins') return cityFloor(x, z, zone === 'ruins')
  if (zone === 'roof') return touch(x, z + 7, 13.76) && !touch(x, z + 7, 5.61) ? 174.47 : NaN
  if (rooms.includes(zone)) {
    if (!inside(x, z, 7.08, 9.04)) return NaN
    const host = keepers[zone]
    if (host && touch(x - host.x, z - host.z, 0.68)) return NaN
    if (roomBlocks[zone].some(([cx, cz, w, d]) => inside(x - cx, z - cz, w + margin, d + margin)))
      return NaN
    return 0.11
  }
  if (zone === 'hall' || zone === 'vault') {
    if (!inside(x, z, 14.02, 27.07)) return NaN
    if (touch(abs(x) - 10.3, z - 9 * Math.round(z / 9), 1.47)) return NaN
    if (zone === 'vault') return bases.some((b) => touch(x - b.x, z - b.z, 2.2)) ? NaN : 0.05
    if (touch(abs(x) - 6.6, z - 9 * Math.round(z / 9), 1.15) || touch(x, z + 22, 4.59)) return NaN
    if (z < -12.15 && abs(x) < 8.5) return 0.114 + clamp((-z - 12) / 0.367, 0, 10) * 0.323
    return 0.114
  }
  const id = +zone.slice(5)
  if (
    id === 1 &&
    r < 16.18 &&
    !(abs(abs(x) - 7.9) < 0.95 && abs(z + 10 - Math.round((z + 10) / 9) * 9) < 0.9)
  )
    return 10.414
  if (id === 2 && r < 37.1 && hypot(x, z + 3) > 2) {
    if (r > 12.07 && r < 15.83 && (abs(sin(Math.atan2(x, z) * 6.5)) * r) / 6.5 < 1.45) return NaN
    return 0.418
  }
  if (id === 3) {
    if (inside(x, z - 31, 2.03, 20.12)) return 1.727
    if (r >= 32.38 || inside(x, z + 3, 6.58, 9.41) || (abs(x) > 9.8 && abs(x) < 21 && z < 18.7)) return NaN
    return abs(x) < 1.8 && z > 3 ? 1.588 : 1.42
  }
  if (id === 4 && r < 28.5 && z > 2.91 && !(abs(abs(x) - 4.1) < 1.07 && z < 5.12)) return 1.414
  if (id === 5 && r < 25.59 && z > 2.45) return 0.421
  if (id === 6 && r > 35.55 && r < 39.15) return 4.105
  if (id === 7 && inside(x, z - 9.07, 5.08, 27.36)) return 1.368
  if (id === 8 && inside(x, z - 24.5, 3.36, 12.9)) return 24.272
  return NaN
}
const footLook = v(),
  forward = v(),
  side = v()
const valid = Number.isFinite
function landing(zone, x, z) {
  let y = floor(zone, x, z)
  if (valid(y)) return [x, y, z]
  // Search radially around the pilot rather than dropping through roofs, cliffs or sea.
  for (let radius = 0.6; radius <= 98; radius += radius < 10 ? 0.55 : radius < 28 ? 1.2 : 3.3) {
    const count = Math.min(108, Math.ceil(radius * 7))
    for (let i = 0; i < count; i++) {
      const dir = (i * 2 * PI) / count + radius * 0.22
      const xx = x + sin(dir) * radius,
        zz = z + cos(dir) * radius
      y = floor(zone, xx, zz)
      if (valid(y)) return [xx, y, zz]
    }
  }
  return null
}
export function walkStart(zone, anchor = zone, fromAir = false) {
  const p = camera.position
  let [x, z, tx, tz, pitch = 0] = Array.isArray(anchor) ? anchor : spawn[anchor] || spawn.city
  let spot = fromAir ? landing(zone, p.x, p.z) : null
  field.landed = fromAir && (!spot || hypot(spot[0] - p.x, spot[2] - p.z) > 2.25)
  if (!spot) {
    spot = landing(zone, x, z)
    if (!spot) throw new Error('Не найден пол ' + zone)
    const d = hypot(tx - x, tz - z)
    p.set(spot[0], spot[1] + 1.712, spot[2])
    camera.lookAt(tx, p.y + Math.tan(pitch) * d, tz)
  } else {
    camera.getWorldDirection(footLook)
    footLook.y = clamp(footLook.y, -0.34, 0.46)
    p.set(spot[0], spot[1] + 1.712, spot[2])
    camera.lookAt(footLook.add(p))
  }
  field.zone = zone
  field.floor = spot[1]
  field.speed = field.step = field.stride = 0
  beginFlight(innerWidth < innerHeight ? 79 : 66)
  camera.updateMatrixWorld()
}
function material(zone, x, z) {
  if (
    zone === 'tavern' ||
    zone === 'chamber' ||
    zone === 'library' ||
    (zone === 'realm3' && abs(x) < 2.4 && z > 5)
  )
    return 'wood'
  if ((zone === 'city' && z > 146) || zone === 'realm4') return 'glass'
  if (zone === 'realm6' || zone === 'realm8' || zone === 'forge') return 'metal'
  if (
    (zone === 'hall' && abs(x) < 2) ||
    (zone === 'city' && abs(x) < 3 && z > 38 && z < 133) ||
    zone === 'realm2'
  )
    return 'soft'
  return 'stone'
}
export function walkMove(keys, dt, animate, onStep) {
  const zone = field.zone,
    p = camera.position
  const dx = +keys.has('KeyD') - +keys.has('KeyA'),
    dz = +keys.has('KeyW') - +keys.has('KeyS')
  const look = +keys.has('ArrowRight') - +keys.has('ArrowLeft'),
    tilt = +keys.has('ArrowDown') - +keys.has('ArrowUp')
  if (look || tilt) drag(look * dt * innerHeight * 1.27, tilt * dt * innerHeight * 0.936)
  const run = keys.has('ShiftLeft') || keys.has('ShiftRight')
  const speed = (indoor(zone) ? 3.74 : 5.42) * (run ? 1.93 : 1)
  field.speed += (speed * +(dx !== 0 || dz !== 0) - field.speed) * (1 - Math.exp(-dt * 17))
  camera.getWorldDirection(forward)
  forward.y = 0
  forward.normalize()
  side.set(-forward.z, 0, forward.x)
  forward.multiplyScalar(dz).addScaledVector(side, dx).normalize()
  const dist = field.speed * dt,
    steps = Math.max(1, Math.ceil(dist / 0.145))
  const x = p.x,
    z = p.z
  function tryStep(x, z) {
    const y = floor(zone, x, z)
    if (!valid(y) || abs(y - field.floor) > 0.825) return false
    field.floor = y
    p.x = x
    p.z = z
    return true
  }
  for (let i = 0; i < steps; i++) {
    const ax = (forward.x * dist) / steps,
      az = (forward.z * dist) / steps
    if (!tryStep(p.x + ax, p.z + az)) {
      tryStep(p.x + ax, p.z)
      tryStep(p.x, p.z + az)
    }
  }
  const covered = hypot(p.x - x, p.z - z)
  field.stride += covered / (run ? 2.04 : 1.48)
  field.surface = material(zone, p.x, p.z)
  if (field.stride >= 1) {
    field.step++
    field.stride -= Math.floor(field.stride)
    onStep(field.surface, run, field.step)
  }
  const lift = animate && covered > 0.0001 ? 0.035 * sin(field.stride * 2 * PI) : 0
  p.y += (field.floor + 1.712 + lift - p.y) * (1 - Math.exp(-20 * dt))
  camera.updateMatrixWorld()
}
export function closestDoor(zone) {
  const { x, z } = camera.position
  return doors.find((d) => d.zone === zone && hypot(x - d.x, z - d.z) < (d.id === 'hall' ? 6 : 3.83))
}
export const fromDoor = (d) => [
  d.x + sin(d.a) * 2.31,
  d.z + cos(d.a) * 2.31,
  d.x + sin(d.a) * 7,
  d.z + cos(d.a) * 7,
  0.03,
]
export const near = (x, z, d) => hypot(camera.position.x - x, camera.position.z - z) < d
