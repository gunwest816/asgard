import { T, U, camera, v, world } from './engine.js'

// Only one face is captured at a time. The previous complete cube stays bound while the next one is built.
const views = [
  [1, 0, 0, 0, -1, 0],
  [-1, 0, 0, 0, -1, 0],
  [0, 1, 0, 0, 0, 1],
  [0, -1, 0, 0, 0, -1],
  [0, 0, 1, 0, -1, 0],
  [0, 0, -1, 0, -1, 0],
]
const eye = new T.PerspectiveCamera(90, 1, 0.23, 3400),
  look = v(),
  origin = v()
let front,
  back,
  index = 0,
  stamped = '',
  pending = '',
  last = -99
function target() {
  return new T.WebGLCubeRenderTarget(144, {
    minFilter: T.LinearFilter,
    magFilter: T.LinearFilter,
    generateMipmaps: false,
  })
}
export function captureProbe(renderer, t, q) {
  const state = U.uView.value
  if (!q || state > 1 || U.uEnd.value > 0.45 || document.body.dataset.mode === 'travel') {
    U.uProbeWeight.value = 0
    return
  }
  const p = camera.position
  const room = U.uRoom.value
  const area =
    state === 1
      ? 20 + room + (document.body.dataset.loc === '6' ? 9 : 0)
      : Math.abs(p.z - 115.5) < 9 && p.x > 16 && p.x < 62
        ? 1
        : p.z > 446
          ? 2
          : p.z > 142 && p.y < 47
            ? 3
            : p.y > 163
              ? 4
              : p.z < 100
                ? 5
                : 0
  const key = [
    area,
    Math.round(U.uRain.value * 2),
    Math.round(U.uDay.value * 2),
    Math.round(U.uNight.value * 2),
    U.uEra.value,
  ].join(',')
  if (pending !== key) {
    pending = key
    index = 0
    if (state === 1) origin.set(0, room ? 2.141 : 5.51, room ? 3 : 1.8)
    else if (area === 1) origin.set(34, 29.2, 115.5)
    else if (area === 2) origin.set(0, 29, 479)
    else if (area === 3) origin.set(0, 24.8, 186)
    else if (area === 4) origin.set(0, 182, 13)
    else if (area === 5) origin.set(0.04, 65, 62)
    else origin.set(0, 47, 138)
  }
  U.uProbeWeight.value = stamped === key ? 1 : 0
  if (index === 6) {
    if (Math.abs(t - last) < (q === 2 ? 4.5 : 13.5)) return
    index = 0
  }
  if (!back) back = target()
  const dir = views[index]
  eye.position.copy(origin)
  eye.up.set(dir[3], dir[4], dir[5])
  eye.lookAt(look.set(dir[0], dir[1], dir[2]).add(origin))
  U.uProbeWeight.value = 0
  renderer.setRenderTarget(back, index)
  renderer.render(world, eye)
  renderer.setRenderTarget(null)
  if (++index === 6) {
    const previous = front
    front = back
    back = previous
    U.uProbe.value = front.texture
    last = t
    stamped = key
  }
  U.uProbeWeight.value = stamped === key ? 1 : 0
}
