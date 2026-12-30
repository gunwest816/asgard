import {
  T,
  v,
  PI,
  TAU,
  cos,
  sin,
  abs,
  rgb,
  group,
  Kit,
  mesh,
  shader,
  rng,
  basicVertex,
  dispose,
  U,
} from './engine.js'
import { fire, motes } from './effects.js'
import { gold, lightGold, slate, brass } from './city.js'
import { worlds } from './yggdrasil.js'
import { surfaceHeader } from './materials.js'
import { mountains } from './sky.js'
import { flags } from './walk.js'
export const lands = group()
lands.visible = false
let region,
  index = -1,
  machines = []
function ground(region, id, base) {
  const g = new T.PlaneGeometry(1350, 1350)
  const mat = shader(
    basicVertex,
    surfaceHeader +
      `
 uniform vec3 base;uniform float id;varying vec3 wp;
 void main(){
   vec3 ray=wp-cameraPosition;
   float q=fb(wp.xz*.106+uTime*.093);
   float w=fb(wp.xz*vec2(.45,1.34)+q*1.2+vec2(0.,uTime*.12));
   float n=sat((q*.7+w*.32-.35)*2.4);
   vec3 color=mix(base,uMist,n*.37);
   if(id==8.){
     vec2 uv=wp.xz*.063+vec2(.024*q,-.018*w);
     vec4 rock=sampleSurface(uv,8.);
     float lava=smoothstep(.36,.67,n+.81*(.48-rock.b));
     float seam=smoothstep(.61,.835,1.-rock.b);
     vec3 crust=vec3(.196,.049,.053)*(.45+rock.b*1.46);
     vec3 molten=mix(vec3(.96,.162,.02),vec3(1.25,.756,.173),smoothstep(.53,.89,n));
     color=mix(crust,molten,max(lava,seam*.852))+.064*n;
   }
   if(id==4.){
     vec4 ice=sampleSurface(wp.xz*.034,2.);
     vec4 fine=sampleSurface(wp.xz*.113,3.);
     float crack=smoothstep(.541,.785,1.-ice.b);
     vec3 normal=normalize(vec3((ice.x-.5)*.58,1.,(fine.y-.5)*.196));
     vec3 v=-normalize(ray);
     float rim=pow(1.-sat(dot(v,normal)),3.);
     float gleam=pow(sat(dot(normal,normalize(v+vec3(-.58,.615,-.52)))),66.);
     color=mix(vec3(.081,.281,.41),vec3(.29,.677,.793),.26+.39*ice.b+.28*fine.b);
     color+=vec3(.43,.579,.636)*(crack*(.923-.55*fine.b)+gleam*.47);
     color=mix(color,uMist,rim*.72);
   }
   if(id==1.)color=mix(uMist,uSky,n*.32);
   if(id==7.)color=mix(base,uMist,n*.79);
   if(id==6.)color*=.45;
   if(id==2.||id==3.){
     vec2 ripples=sampleSurface(wp.xz*vec2(.039,.121)+vec2(.012,-.022)*uTime,3.).xy-.5;
     vec3 normal=normalize(vec3(ripples.x*.32,1.,ripples.y*.62));
     float rim=pow(1.-sat(dot(-normalize(ray),normal)),3.);
     color=mix(color,uMist,.57*rim);
     color+=vec3(.44,.73,.86)*smoothstep(.54,.87,w+ripples.y*.14)*.42;
   }
   float haze=smoothstep(32.,245.,length(ray));
   gl_FragColor=vec4(mix(color,uMist,haze),1.);
 }`,
    { side: T.DoubleSide },
    { id: { value: id }, base: { value: rgb(base) } },
  )
  mesh(region, g, mat, 0, -1.12, 0).rotation.x = -PI / 2
}
export function loadRegion(id) {
  U.uRegion.value = id
  if (id === index) return
  if (region) dispose(region)
  region = group(lands)
  index = id
  machines = []
  const r = rng(id * 5432),
    k = new Kit(region),
    data = worlds[id]
  const { color, sky, mist } = data
  U.uSky.value.copy(rgb(sky))
  U.uMist.value.copy(rgb(mist))
  const broad = [0, 0x958aad, 0x217280, 0x165187, 0x286283, 0x120c27, 0x110e27, 0x112432, 0x9a1c0c][id]
  const stone = [0, 0xf2daad, 0x405b4c, 0x4e6065, 0x7dcffa, 0x231d34, 0x64443b, 0x264553, 0x39222c][id]
  const grass = [0, 0x9989a7, 0x509049, 0x647943, 0xbfebff, 0x262034, 0x463133, 0x173b41, 0x552827][id]
  const metal = id === 1 || id === 6 ? gold : stone
  function loop(n, callback, offset = 0) {
    for (let j = 0; j < n; j++) {
      let a = (TAU * j) / n + offset
      callback(sin(a), cos(a), a, j)
    }
  }
  function island(x, y, z, size, depth = 7) {
    k.cyl(x, y - depth * 0.5, z, size * 0.28, depth, stone, 0.16, 3.58, 14)
    k.cyl(x, y, z, size, 0.79, grass, 0.17, 1, 14)
    loop(14, (a, b) => {
      const h = depth * (0.35 + r() * 0.43)
      k.part(
        'stone',
        x + size * 0.796 * a,
        y - h * 0.84,
        z + size * 0.796 * b,
        size * 0.268,
        h,
        size * 0.237,
        stone,
        0.04,
        0,
        [r() * 0.2, r(), r() * 0.2],
      )
    })
  }
  function shrub(x, y, z, h, leaf, pine = false) {
    k.cyl(x, y + h * 0.435, z, h * (pine ? 0.029 : 0.055), h * 0.87, 0x48352c, 0.04, 0.41, 9)
    if (pine) {
      k.part('fir', x, y + h * 0.56, z, h * 0.301, h * 0.97, h * 0.301, leaf, 0.08, 0.06, [0, x - z, 0])
      return
    }
    for (let i = 0; i < 5; i++) {
      let a = (i * TAU) / 5,
        xx = x + sin(a) * h * 0.275,
        zz = z + cos(a) * h * 0.275,
        f = y + (0.65 + r() * 0.32) * h
      k.rod(v(x, y + h * 0.362, z), v(xx, f, zz), 0.047 * h, 0x513129, 0.11, 0, 0.47)
      k.part(
        'crown',
        xx,
        f,
        zz,
        h * 0.33,
        h * (0.19 + r() * 0.17),
        h * 0.32,
        leaf,
        0.025,
        id === 1 ? 0.317 : 0.11,
        [r(), r(), r()],
      )
    }
  }
  function crystal(x, y, z, h, w, c, e = 0.24) {
    k.part('gem', x, y + h * 0.29, z, w, h * 0.74, w, c, 0.39, e, [
      (r() - 0.5) * 0.46,
      r(),
      (r() - 0.5) * 0.63,
    ])
  }
  ground(region, id, broad)
  if ([2, 3, 7, 8].includes(id)) {
    mountains(region, id)
  } else if (id !== 6) {
    loop(125, (a, b, angle, j) => {
      const radius = 214 + r() * 112,
        h = 13 + r() * 61
      if (id === 1) {
        if (j % 3 === 0) island(a * radius, 14 + r() * 54, b * radius, 6 + r() * 9, h * 0.45)
      } else if (id === 4 || id === 5)
        crystal(radius * a, 0, radius * b, h * 1.38, 8 + r() * 15, stone, 0.065)
    })
  }
  if (id === 1) {
    island(0, 10, 0, 17, 14)
    for (let j = 0; j < 3; j++) {
      let z = -10 + j * 9
      k.part('arch/40/.048', 0, 21, z, 7.9, 12 - j * 1.21, 7.9, lightGold, 1, 0.27)
      for (const s of [-1, 1]) {
        k.cyl(s * 7.9, 15.6, z, 0.55, 11, 0xfffcec, 0.37, 0.71, 12)
        k.cyl(s * 7.9, 16, z, 0.59, 0.72, lightGold, 1, 1, 12)
      }
    }
    k.ring(0, 21, -6, 6, 0.045, lightGold, 1, [0, 0, 0], 0.27)
    crystal(0, 19, -5.9, 6, 1.5, color, 0.84)
    k.glow(0, 21, -5.6, 19, 19, 0xe172ff)
    loop(
      12,
      (a, b, ang, j) => {
        let x = a * 36,
          y = 4 + r() * 13,
          z = b * 36
        island(x, y, z, 6 + r() * 2, 10)
        shrub(x, y, z, 5 + r() * 4, j % 2 ? 0xf8abc8 : 0xd974ad)
        k.glow(x, y - 7, z, 12, 14, 0x9252db)
      },
      0.07,
    )
    loop(16, (a, b, ang, j) => {
      if (b < 0.56) shrub(a * 15, 10, b * 15, 4 + r() * 4, 0xffb1c6)
    })
  } else if (id === 2) {
    island(0, 0, 0, 39)
    loop(26, (a, b, ang, j) => {
      if (b > 0.61) return
      shrub(a * (26 + r() * 8), 0, b * 31, 13 + r() * 21, j % 2 ? 0x428d4a : 0x76ad48)
    })
    loop(13, (a, b, ang, j) => {
      const h = 7 + r() * 3
      k.box(a * 14, h / 2, b * 14, 2.23, h, 1.91, stone, 0.23, 0, [0, ang, 0.063])
      k.part('gem', a * 12.95, h * 0.72, b * 12.95, 0.35, 1.27, 0.35, color, 0.39, 0.82)
    })
    k.ring(0, 9.21, 0, 14, 0.087, stone, 0.19)
    k.ring(0, 10.24, 0, 14, 0.016, color, 0.51, undefined, 0.38)
    shrub(0, 0, -3, 27, 0x83ba48)
    k.glow(1, 11, 0, 28, 28, 0x99ce39)
    for (let i = 0; i < 130; i++) {
      const a = r() * TAU,
        p = 5 + r() * 31
      shrub(p * sin(a), 0.24, p * cos(a), 1 + r() * 3.89, r() > 0.5 ? 0x456e3b : 0x749537, true)
    }
  } else if (id === 3) {
    island(0, 1, 0, 34)
    function house(x, z, w) {
      k.box(x, 1 + w * 0.57, z, w * 2, w * 1.14, w * 2.71, 0x995838, 0.25)
      for (const s of [-1, 1]) {
        k.box(x + s * w * 0.682, 1 + w * 1.48, z, w * 1.81, w * 0.22, w * 3.34, 0x41495c, 0.25, 0, [
          0,
          0,
          -s * 0.68,
        ])
        k.box(
          x + s * w * 0.681,
          1 + w * 1.45,
          z + w * 1.74,
          w * 2.11,
          w * 0.127,
          w * 0.144,
          lightGold,
          0.64,
          0,
          [0, 0, -s * 0.68],
        )
        k.box(x + s * w * 0.63, 1 + 0.74 * w, z + w * 1.362, 0.23 * w, 0.43 * w, 0.14, 0xffbb67, 0.29, 0.87)
        k.glow(x + s * w * 0.63, 1 + 0.74 * w, z + w * 1.47, w, w, 0xfd8d3b)
      }
      k.box(x, 1 + w * 0.53, z + w * 1.47, w * 0.62, w * 1.06, w * 0.36, 0x4c3333, 0.25)
      for (const sign of [-1, 1]) {
        for (let a = -2; a <= 2; a++)
          k.box(x + sign * w, 1 + w * 0.52, z + a * w * 0.55, w * 0.116, w * 1.17, 0.21, 0x4f3132, 0.32)
        for (let j = 0; j < 5; j++)
          k.box(x, 1 + j * w * 0.237, z + sign * w * 1.378, 2.06 * w, 0.086, 0.096, 0x5d3522, 0.44)
        k.box(x + sign * w * 0.759, 1 + w * 1.54, z + w * 1.81, w * 2.43, 0.127, 0.11, gold, 0.91, 0, [
          0,
          0,
          -sign * 0.623,
        ])
      }
      k.box(x - w * 0.6, 1 + 1.98 * w, z - w * 0.85, w * 0.34, w * 0.87, w * 0.39, stone, 0.23)
    }
    house(0, -3, 6.1)
    for (const s of [-1, 1])
      for (let j = 0; j < 3; j++) house(s * (13 + r() * 4.8), -14 + 13 * j, 2.26 + r())
    for (let i = 0; i < 180; i++) {
      let a = r() * TAU,
        p = 25 + r() * 8
      if (cos(a) > 0.63) continue
      shrub(sin(a) * p, 1, cos(a) * p, 3 + r() * 11, i % 4 ? 0x1b563a : 0x917238, true)
    }
    for (let i = 0; i < 20; i++) k.box(0, 1.45, 4 + i * 0.39, 3.3, 0.24, 0.38, 0x87624a, 0.27)
    for (let i = 0; i < 46; i++) k.box(0, 1.53, 11 + i * 0.91, 4.86, 0.33, 0.844, 0x875439, 0.27)
    for (let j = 0; j < 6; j++)
      for (let s of [-1, 1]) k.cyl(s * 2.41, 0.8, 32 + j * 4, 0.196, 4, 0x423538, 0.18)
  } else if (id === 4) {
    island(0, 1, 0, 30)
    for (let i = 0; i < 76; i++) {
      let a = r() * TAU,
        s = r() * 31
      if (cos(a) > 0.4) continue
      crystal(s * sin(a), 0, s * cos(a), 10 + r() * (44 - s), 2 + r() * 4, 0x83bde1, 0.14)
    }
    for (let i = -4; i <= 4; i++) {
      const h = 34 - abs(i) * 5
      k.cyl(i * 3.47, h * 0.5, 0, 2.41, h, stone, 0.38, 0.73, 6)
      k.cyl(i * 3.47, h + 4, 0, 1.76, 8, 0xceefff, 0.54, 0, 6, 0.26)
      k.box(i * 3.47, h * 0.5, 2.28, 0.41, h, 0.24, 0xbfefff, 0.5, 0.78)
    }
    k.part('arch/20/.15', 0, 9, 4, 4.1, 7, 4.1, 0xa9ffff, 0.64, 0.36)
    for (let s of [-1, 1]) k.cyl(s * 4.1, 5, 4, 0.66, 10, stone, 0.27, 1, 8)
    k.glow(0, 8, 6, 17, 17, 0x1fabff)
  } else if (id === 5) {
    island(0, 0, 0, 27)
    loop(13, (a, b, ang, j) => {
      const h = 18 + r() * 21
      if (b > 0.42) return
      k.part('gem', a * 21, 10, b * 21, 4, h * 0.72, 4.68, stone, 0.67, 0.01, [0, ang, 0.34])
      k.part('gem', a * 18, 9, b * 18, 0.51, h * 0.53, 0.46, color, 0.51, 0.86, [0, ang, 0.34])
    })
    k.ring(0, 13, 0, 11, 0.206, 0x352542, 0.49, [0, 0.31, 0.46])
    k.ring(0, 13, 0, 9.12, 0.022, color, 0.61, [0, 0.31, 0.46], 0.87)
    k.part('gem', 0, 13, 0, 2.38, 9.41, 2.38, 0xab2aff, 0.52, 0.81)
    k.glow(0, 13, 1, 41, 41, 0x9d2bfc)
  } else if (id === 6) {
    k.part('sphere', 0, 17, 0, 7, 7, 7, 0xffc146, 0.61, 1.33)
    k.glow(0, 17, 1, 51, 51, 0xff8426)
    for (let j = 0; j < 4; j++) {
      let g = group(region),
        kit = new Kit(g),
        radius = 13 + j * 4.22
      g.position.set(0, 17, 0)
      kit.ring(0, 0, 0, radius, 0.091, brass, 1, [0, 0, 0], 0.2, 96)
      kit.ring(0, 0, 0, radius * 0.912, 0.017, lightGold, 0.98, [0, 0, 0], 0.97, 96)
      loop(40, (a, b, t, i) =>
        kit.box(radius * a, radius * b, 0, 1.81, 4, 4.61, slate, 0.68, 0.02, [0, 0, -t]),
      )
      kit.flush()
      machines.push(g)
    }
    loop(20, (a, b, t, i) => {
      k.box(a * 42, 0, b * 42, 11, 6, 7.76, metal, 0.83, 0.02, [0, t, 0])
    })
  } else if (id === 7) {
    for (let s of [-1, 1])
      for (let j = 0; j < 8; j++) {
        const h = 12 + r() * 14,
          z = 29 - j * 8,
          x = s * (7 + r() * 2.7)
        k.cyl(x, h / 2, z, 1.41, h, stone, 0.43, 0.66, 8)
        k.part('gem', x, h, z, 0.96, 4, 0.96, color, 0.36, 0.46)
        k.glow(x, h, z, 10, 10, 0x63dcc7)
      }
    for (let i = 0; i < 27; i++) k.box(0, 0.51, 36 - i * 2.04, 11.52, 1.67, 1.92, stone, 0.41)
    k.ring(0, 11, -17, 12, 0.22, stone, 0.36, [0, 0, 0])
    k.ring(0, 11, -16, 10, 0.031, color, 0.94, [0, 0, 0], 0.72)
    k.glow(0, 10, -13, 31, 33, 0x55dec0)
  } else {
    k.cyl(0, 10, 0, 40, 24, stone, 0.34, 0.35, 18)
    k.cyl(0, 22, 0, 14, 1.02, 0xdc3607, 0.22, 1, 18, 1.1)
    let eruptions = [[0, 19, 0, 23, 31]]
    loop(25, (a, b, t, i) => {
      const width = 0.42 + r() * 0.57
      let previous = v(a * 14, 22.4, b * 14),
        last = width * 0.69
      for (let j = 1; j <= 13; j++) {
        const u = j / 13
        const angle = t + sin(u * 9 + i * 21.26) * 0.026 + u * 0.069 * sin(i * 2.17)
        const radius = 14 + u * 28
        const point = v(sin(angle) * radius, 22.4 - 23.31 * u, cos(angle) * radius)
        const size = width * (0.86 + 0.21 * sin(i * 61.63 + j * 2.47) + 0.26 * u)
        k.rod(
          previous,
          point,
          last,
          i % 2 ? 0xff4713 : 0xff8524,
          0.14,
          1.06,
          Math.round((4 * size) / last) / 4,
          7,
        )
        previous = point
        last = size
      }
      eruptions.push([a * 14, 21, b * 14, r() * 10 + 4, 10 + r() * 13])
      crystal(a * 40, -1, b * 40, 3 + r() * 12, 4, stone)
    })
    fire(region, eruptions)
  }
  details(id, k, r, color, stone)
  if (id === 6) {
    for (let i = 0; i < 92; i++) {
      const a = (i * TAU) / 92
      k.box(37.526 * sin(a), 3.895, 37.526 * cos(a), 2.72, 0.387, 4.17, slate, 0.84, 0, [0, a, 0])
      if (i % 3 === 0) k.cyl(35.54 * sin(a), 4.534, 35.54 * cos(a), 0.079, 1.04, brass, 0.76, 1, 7)
    }
    for (const y of [4.11, 4.94]) k.ring(0, y, 0, 35.54, 0.0023, lightGold, 0.91, undefined, 0.41, 112)
  }
  if (id === 8) {
    k.box(0, 23.81, 24.5, 7.87, 0.876, 25.64, stone, 0.23)
    for (let i = 0; i <= 18; i++) {
      const z = 12 + i * 1.396
      k.box(0, 24.21, z, 7.731, 0.105, 1.353, slate, 0.71)
      for (const s of [-1, 1]) {
        k.box(s * 3.623, 24.358, z, 0.246, 0.238, 1.353, brass, 0.94, 0.37)
        if (i % 3 === 0) {
          k.cyl(s * 3.67, 24.864, z, 0.162, 1.31, slate, 0.57, 0.713, 8)
          k.cyl(s * 3.76, 11.47, z, 0.71, 25.4, stone, 0.16, 0.77, 9)
        }
      }
    }
    for (const s of [-1, 1]) k.box(s * 3.67, 25.515, 24.5, 0.134, 0.147, 25.41, gold, 0.81)
  }
  const [fx, fy, fz] = flags[id]
  k.cyl(fx, fy + 0.056, fz, 0.872, 0.093, brass, 0.86, 0.91, 12)
  for (const radius of [0.75, 0.62, 0.397])
    k.ring(fx, fy + 0.115, fz, radius, 0.027, lightGold, 0.98, undefined, 0.85, 24)
  k.part('gem', fx, fy + 1.296, fz, 0.267, 0.519, 0.267, color, 0.43, 1.02)
  k.ring(fx, fy + 1.305, fz, 0.688, 0.041, lightGold, 0.96, [0, 0, 0], 0.42, 28)
  k.glow(fx, fy + 1.295, fz, 2.83, 3.25, color)
  k.flush()
  motes(region, 1740, 122, 69, 118, 0, color, 1.63)
}
export function gears(t) {
  machines.forEach((g, i) =>
    g.rotation.set(0.53 * i + t * 0.136, i * 0.751 + t * 0.13, 0.63 * i - 0.19 * t),
  )
}

function details(id, k, r, color, stone) {
  if (id === 2 || id === 3 || id === 4) {
    const edge = rng(763 + id)
    const radius = id === 2 ? 39 : id === 3 ? 34 : 30
    for (let j = 0; j < 126; j++) {
      const a = (j / 126) * TAU
      const distance = radius - 0.7 + edge() * 1.61
      const x = sin(a) * distance,
        z = cos(a) * distance
      if (id === 3 && abs(x) < 3.1 && z > 0) continue
      const h = 0.79 + edge() * 1.44
      k.part(
        'stone',
        x,
        (id === 2 ? -0.98 : -0.41) + edge() * 0.37,
        z,
        1.57 + edge() * 1.72,
        h,
        1.57 + edge() * 1.68,
        stone,
        0.099,
        0,
        [edge() * 0.43, a, edge() * 0.62],
      )
    }
  }
  if (id === 1) {
    for (let i = 0; i < 20; i++) {
      const a = (TAU * i) / 20
      k.rod(v(15 * sin(a), 10, 15 * cos(a)), v(15 * sin(a), 13.17, 15 * cos(a)), 0.17, lightGold, 0.91)
      k.part('gem', 15 * sin(a), 13.47, 15 * cos(a), 0.39, 0.86, 0.39, color, 0.46, 0.62)
    }
    k.ring(0, 12.11, 0, 15, 0.013, lightGold, 0.98)
    for (let i = 0; i < 3; i++) k.ring(0, 10.64, 0, 4.7 + 1.43 * i, 0.029, gold, 0.92)
    for (let i = 0; i < 45; i++) {
      let a = r() * TAU,
        rad = 17 + r() * 20
      const x = sin(a) * rad,
        z = cos(a) * rad
      k.part('gem', x, 8 + r() * 5, z, 0.21, 0.92, 0.21, 0xffcafa, 0.22, 0.67)
      k.glow(x, 10.25, z, 2, 4, 0xce5bcf)
    }
  }
  if (id === 2 || id === 3) {
    for (let j = 0; j < 250; j++) {
      const theta = r() * TAU,
        rad = 5 + r() * (id === 2 ? 31 : 27)
      const x = sin(theta) * rad,
        z = cos(theta) * rad
      if (id === 3 && (abs(x) < 3 || z < 2)) continue
      const y = id === 3 ? 1.37 : 0.36,
        h = 0.18 + r() * 0.46
      const palette = [0x326438, 0x5f883b, 0x91a64b, 0x9b9448]
      for (let j = 0; j < 3; j++)
        k.cyl(
          x + r() * 0.55,
          y + h * 0.44,
          z + r() * 0.55,
          0.123,
          h,
          palette[Math.floor(r() * 4)],
          0.03,
          0,
          4,
          0.1,
          0,
          [r() - 0.5, 0, r() - 0.5],
        )
      if (j % 7 === 0) k.part('stone', x, y + 0.6, z, 0.22, 0.22, 0.23, 0xffbc43, 0.07, 0.39)
    }
    if (id === 3) {
      for (let side of [-1, 1])
        for (let i = 0; i < 6; i++) {
          const x = side * 2.41,
            z = 32 + i * 4
          k.part('gem', x, 3.19, z, 0.167, 0.46, 0.167, 0xffbe58, 0.52, 0.96)
          k.glow(x, 3.2, z, 3.74, 4.5, 0xf97d22)
          if (i < 5) k.rod(v(x, 2.57, z), v(x, 2.57, z + 4), 0.043, 0xb78a64, 0.21)
        }
    }
  }
  if (id === 4 || id === 5 || id === 7) {
    const iced = id === 4
    for (let j = 0; j < 144; j++) {
      const a = TAU * r(),
        rad = iced ? 12 + r() * 45 : 24 + r() * 44
      const x = sin(a) * rad,
        z = cos(a) * rad
      if (abs(x) < 8 && z > 0) continue
      let y = iced && rad < 30 ? 0 : -1.16
      const h = r() ** 3 * 6.4 + 0.25
      k.part('gem', x, y, z, h * 0.27, h, h * 0.32, iced ? 0x8accf9 : stone, 0.56, iced ? 0.19 : 0.02, [
        r() - 0.5,
        0,
        r() - 0.5,
      ])
      if (j % 3 === 0) k.glow(x, y + 0.47, z, h * 2.33, h * 1.73, iced ? 0x3282b6 : 0x33215d)
    }
  }
  if (id === 5) {
    for (let i = 0; i < 7; i++) k.ring(0, 0.54, 0, 5 + i * 2.8, 0.012, 0xaa55ca, 0.66, undefined, 0.23)
    for (let j = 0; j < 18; j++) {
      const a = (j * TAU) / 18
      k.part('gem', 11 * sin(a), 13 + 11 * cos(a), 1 - 3.5 * sin(a), 0.41, 1.4, 0.7, 0xb564ef, 0.38, 0.46, [
        0,
        0.31,
        -a,
      ])
    }
  }
  if (id === 6) {
    for (let j = 0; j < 20; j++) {
      let a = (j * TAU) / 20
      k.box(42 * sin(a), 3.5, 42 * cos(a), 9.74, 1.31, 6.59, slate, 0.73, 0.09, [0, a, 0])
      for (const s of [-1, 1])
        k.cyl(42 * sin(a + s * 0.088), 6, 42 * cos(a + s * 0.088), 0.86, 6.77, brass, 0.97, 0.57, 8)
      k.part('gem', 42 * sin(a), 5.67, 42 * cos(a), 0.63, 2.76, 0.63, 0xffaf33, 0.78, 0.81)
      k.glow(42 * sin(a), 6.57, 42 * cos(a), 8, 8, 0xe56921)
    }
    for (const radius of [38, 44.6]) k.ring(0, 3.42, 0, radius, 0.008, lightGold, 0.99, undefined, 0.67, 84)
  }
  if (id === 7) {
    for (let j = 0; j < 26; j++) {
      let a = (j * TAU) / 26
      k.box(11.82 * sin(a), 11 + 11.82 * cos(a), -14.71, 0.389, 2.472, 0.34, 0x40ae98, 0.57, 0.33, [
        0,
        0,
        -a,
      ])
    }
    for (let side of [-1, 1])
      for (let j = 0; j < 26; j++) {
        let z = j * 2 - 15
        k.box(side * 5.28, 1.497, z, 0.16, 0.11, 1.81, color, 0.6, 0.44)
        if (j % 3 === 0) k.glow(side * 5.28, 2, z, 13, 5, 0x1e685e)
      }
  }
  if (id === 8) {
    for (let j = 0; j < 120; j++) {
      const theta = r() * TAU,
        rad = 15 + r() * 26
      let y = (40 - rad) * 0.906
      const s = 1.37 + r() * 2.53
      let x = sin(theta) * rad,
        z = cos(theta) * rad
      k.part('stone', x, y - 1.21, z, s, s * 0.84, s, stone, 0.27, 0.01, [r(), r(), r()])
      if (j % 3 === 0) k.glow(x, y + 1, z, 4, 5, 0xac3719)
    }
  }
}
