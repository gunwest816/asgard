import { T, PI, TAU, sin, cos, abs, sqrt, v, shader, basicVertex, mesh, group, rng, Kit } from './engine.js'
import { fallingWater, splashMist } from './water.js'
import { surfaceHeader } from './materials.js'
import { market } from './street.js'
import { mountains, ocean } from './sky.js'
export const gold = 0xe8aa4f,
  brass = 0xb57536,
  lightGold = 0xffda83,
  slate = 0x293649,
  ivory = 0xe6b78b,
  glass = 0x23667a,
  plinth = 0x514853,
  amber = 0xffb656
export const city = group()
export const barriers = []
const k = new Kit(city),
  rand = rng(75)
export const motion = []
export function tickCity(t, charge = 0) {
  for (const [o, axis, speed] of motion) o.rotation[axis] = speed * t + charge * speed * 148
}
function circle(n, fn, angle = 0) {
  for (let i = 0; i < n; i++) {
    const a = (i * TAU) / n + angle
    fn(sin(a), cos(a), a, i)
  }
}
function lamp(x, y, z, s = 1) {
  k.cyl(x, y + s * 0.84, z, s * 0.31, s * 1.7, brass, 0.72, 0.58, 8)
  k.cyl(x, y + 1.79 * s, z, 0.45 * s, 0.28 * s, gold, 1, 1, 8)
  k.part('gem', x, y + 2.35 * s, z, 0.38 * s, s * 0.81, 0.38 * s, 0xffc35e, 0.26, 1.6)
  k.glow(x, y + 2.48 * s, z, s * 5, s * 6)
}
function oak(x, y, z, s, pine = false) {
  const color = [0x9b5c28, 0xe6a240, 0xc8722f, 0x80532d, 0xe8b458, 0xae4520][Math.floor(rand() * 6)]
  k.cyl(x, y + s * 0.35, z, s * 0.058, s * 0.7, 0x382823, 0, 0.6, 5)
  if (pine) {
    k.part('fir', x, y + s * 0.659, z, s * 0.262, s * 0.935, s * 0.262, 0x26504a, 0.06, 0.026, [
      0,
      x + z,
      0,
    ])
  } else {
    k.part('crown', x, y + s * 0.84, z, s * 0.36, s * 0.39, s * 0.36, color, 0, 0.06, [rand(), 1, rand()])
    if (s > 4)
      k.part('crown', x + s * 0.19, y + s * 0.72, z, s * 0.31, s * 0.27, s * 0.31, 0xbf7033, 0, 0.05, [
        rand(),
        1,
        rand(),
      ])
  }
}
function terrace(x, y, z, r, h, n = 48, arcades = 0) {
  k.cyl(x, y - h * 0.5, z, r, h, plinth, 0.12, 0.97, n)
  k.cyl(x, y - h * 0.29, z, r * 0.995, h * 0.3, slate, 0.16, 1, n, -1, n * 2)
  k.cyl(x, y - h * 0.134, z, r * 0.988, h * 0.148, brass, 0.75, 1.025, n)
  k.cyl(x, y - 0.55, z, r * 1.015, 1.12, ivory, 0.27, 1, n)
  k.cyl(x, y - 1.4, z, r * 1.018, 0.44, lightGold, 0.96, 1, n, 0.12)
  k.cyl(x, y + 0.05, z, r * 0.962, 0.23, 0xb27d54, 0.25, 1, n)
  if (arcades)
    circle(arcades, (a, b, ang, i) => {
      if (abs(a * r) < 12.8 && abs(x) < 1 && ((b > 0 && z < 300) || (b < 0 && z > 300))) return
      const xx = x + r * a,
        zz = z + r * b
      k.box(xx, y - h * 0.56, zz, 1.21, h * 0.79, 1.42, ivory, 0.33, 0, [0, ang, 0])
      k.cyl(xx, y - h * 0.23, zz, 1.31, h * 0.18, gold, 0.91, 0.55, 6)
      if (i % 2 === 0) k.part('gem', xx, y + 0.7, zz, 0.74, 2.75, 0.74, gold, 0.89)
    })
}
function tower(x, base, z, r, h, detail = 0, mat = ivory, cap = gold, fallTime = 0.18 + rand() * 0.45) {
  k.collapse(x, base, z, fallTime)
  const n = detail > 1 ? 20 : detail ? 12 : 8
  const y = base + h
  k.cyl(x, base + h * 0.5, z, r, h, mat, 0.26, 1, n, -1, n * (detail ? 2 : 1))
  k.cyl(x, base + 0.077 * h, z, r * 1.25, h * 0.16, plinth, 0.23, 0.83, n)
  k.cyl(x, y - 0.078 * h, z, r * 1.024, h * 0.068, cap, 0.94, 1, n)
  k.cyl(x, y, z, r * 1.12, 0.115 * h, brass, 0.98, 0.88, n)
  const roof = detail ? h * 0.264 : r * 1.75
  barriers.push([x, z, r * 1.14 + 0.66, y + 0.67 * roof])
  k.cyl(x, y + roof * 0.54, z, r * 1.05, roof, cap, 0.94, 0, n)
  k.cyl(x, y + roof * 1.02, z, r * 0.085, roof * 0.78, lightGold, 1, 0, 6, 0.17)
  if (detail) {
    k.cyl(x, y - h * 0.2, z, r * 1.01, h * 0.018, gold, 0.92, 1, n)
    k.cyl(x, y - h * 0.026, z, r * 1.14, h * 0.04, lightGold, 0.91, 1, n)
    circle(n, (a, b, ang, i) => {
      k.box(
        x + a * r * 0.986,
        base + h * 0.516,
        z + b * r * 0.986,
        r * 0.099,
        h * 0.99,
        r * 0.102,
        gold,
        0.94,
        0,
        [0, ang, 0],
      )
      if (detail > 1) {
        k.part(
          'gem',
          x + a * r * 0.98,
          y + roof * 0.035,
          z + b * r * 0.98,
          r * 0.125,
          roof * 0.57,
          r * 0.13,
          lightGold,
          1,
        )
        k.box(
          x + r * 1.014 * sin(ang + PI / n),
          y - 0.142 * h,
          z + r * 1.014 * cos(ang + PI / n),
          r * 0.074,
          h * 0.065,
          r * 0.063,
          amber,
          0.4,
          0.86,
          [0, ang, 0],
        )
      }
    })
    k.glow(x, y + roof * 1.395, z, r * 0.98, r * 0.98, amber)
  }
  k.collapse()
}
function palace() {
  terrace(0, 48, 0, 72, 14, 64, 52)
  terrace(0, 55, -1, 58, 7, 64, 40)
  terrace(0, 62, -5, 46, 7, 64, 36)
  // Nested fluted spires fan out around the high central hall.
  function flute(x, z, r, h, tier) {
    const base = 61,
      top = base + h,
      seg = tier === 0 ? 20 : 12
    barriers.push([x, z, r * 1.13 + 1.5, top + 4])
    k.collapse(x, base, z, tier === 0 ? 0.66 : 0.5 + rand() * 0.16)
    k.cyl(x, base + h * 0.44, z, r, h * 0.88, 0xbc7637, 0.89, 0.86, seg)
    k.cyl(x, top - 0.18 * h, z, r * 0.9, h * 0.1, lightGold, 1, 1, seg)
    k.cyl(x, top - 0.035 * h, z, r * 0.94, h * 0.21, gold, 0.99, 0, seg)
    k.cyl(x, top + 0.075 * h, z, r * 0.102, h * 0.2, lightGold, 1, 0, 8, 0.17)
    circle(seg, (a, b, ang, i) => {
      let height = h * (0.76 + 0.17 * (0.5 + 0.5 * cos(ang * 2)) + 0.035 * (i % 2))
      let px = x + a * r * 0.91,
        pz = z + b * r * 0.91
      k.cyl(px, base + height * 0.5, pz, r * 0.163, height, i % 2 ? gold : lightGold, 0.98, 0.74, 8)
      k.cyl(px, base + height + 0.078 * h, pz, r * 0.124, 0.16 * h, lightGold, 0.96, 0, 8)
      if (tier < 2) {
        let theta = ang + PI / seg
        k.box(
          x + r * 0.938 * sin(theta),
          base + height * 0.487,
          z + r * 0.938 * cos(theta),
          r * 0.078,
          height * 0.86,
          r * 0.064,
          0xffb03e,
          0.4,
          0.81,
          [0, theta, 0],
        )
      }
    })
    k.glow(x, top + 0.17 * h, z, r * 2, r * 2, 0xffaf53)
    k.collapse()
  }
  flute(0, -7, 12.6, 111, 0)
  for (const s of [-1, 1]) {
    flute(18 * s, -7, 7.45, 93, 1)
    flute(29.8 * s, -6, 5.1, 73, 2)
    flute(37 * s, -5, 3.55, 55, 2)
    flute(11 * s, 9, 6.1, 75, 1)
    flute(22 * s, 11, 4.8, 61, 2)
    flute(31 * s, 13, 3.6, 47, 2)
    flute(20 * s, -22, 5.3, 72, 2)
    for (let i = 0; i < 8; i++) {
      const x = (9 + i * 4.65) * s,
        z = 24 - i * 1.04,
        h = 74 - i * 6.1
      k.collapse(x, 60, z, 0.42 + 0.034 * i)
      k.cyl(x, 58 + h * 0.46, z, 2.3, h * 0.92, 0xb27335, 0.94, 0.91, 12)
      k.cyl(x, 58 + h, z, 2.2, h * 0.16, lightGold, 1, 0, 12)
      k.box(x, 58 + h * 0.47, z + 2.13, 0.72, h * 0.91, 0.35, lightGold, 0.92, 0.23)
      k.box(x + s * 1.32, 58 + h * 0.45, z + 1.6, 0.34, h * 0.84, 0.26, 0xffbb48, 0.62, 0.92)
    }
    k.collapse()
    k.collapse(0, 58, 37, 0.615)
    for (let j = 0; j < 4; j++) {
      const z = 32 + j * 3,
        xx = s * (14 + j * 3)
      k.rod(v(xx, 59, z), v(0, 119 - 6 * j, z), 1.03, lightGold, 0.98, 0.18, 0.25, 8)
      k.rod(v(xx + s * 2.6, 59, z), v(0, 119 - 6 * j, z), 0.69, brass, 0.98, 0.12, 0.32, 8)
    }
  }
  k.collapse(0, 60, 27, 0.64)
  k.cyl(0, 80, 23, 14, 37, slate, 0.52, 0.55, 12)
  k.box(0, 76, 36, 13, 29, 3, 0x093552, 0.66, 0.16)
  for (const s of [-1, 1]) {
    for (const x of [0.094, 5.69, 6.05]) {
      k.box(s * x, 76.33, 37.57, 0.067, 27.4, 0.117, brass, 0.88, 0.08)
    }
    for (const y of [63.28, 89.32]) {
      k.box(s * 2.89, y, 37.57, 5.57, 0.093, 0.103, lightGold, 0.96, 0.08)
      const d = y === 63.28 ? 1 : -1
      k.rod(v(s * 5.69, y + d * 4.32, 37.67), v(s * 1.73, y, 37.67), 0.073, gold, 0.99, 0.2)
      k.rod(v(s * 5.69, y + d * 3.45, 37.67), v(s * 2.53, y, 37.67), 0.039, brass, 0.97, 0.17)
    }
  }
  for (let j = 0; j < 3; j++) {
    k.part(
      'arch/32/.052',
      0,
      86,
      37.76 + j * 0.43,
      6.8 + j * 0.74,
      10 + j * 1.5,
      2.25,
      lightGold,
      0.99,
      0.26,
    )
    for (const s of [-1, 1])
      k.box(s * (6.8 + j * 0.74), 74, 37.76 + j * 0.43, 0.59, 24, 1.14, gold, 1, 0.22)
  }
  for (let j = 0; j < 40; j++) {
    const a = (TAU * j) / 40
    k.box(sin(a) * 4.61, 78 + cos(a) * 4.61, 38.73, 0.085, j % 4 ? 0.36 : 0.97, 0.1, gold, 0.84, 0.88, [
      0,
      0,
      -a,
    ])
  }
  k.part('gem', 0, 78, 38.33, 1.58, 9, 0.6, 0x4dbeff, 0.27, 0.81)
  k.ring(0, 78, 38.74, 4.1, 0.05, lightGold, 1, [0, 0, 0], 0.23)
  k.glow(0, 79, 39.4, 20, 22, 0x306182)
  k.collapse()
  for (let i = 0; i < 64; i++) {
    const z = 40 + i * 1.433,
      y = 62.56 - i * 0.559
    k.box(0, y - 1.14, z, 21 + sin(i * 0.17) * 2, 2.42, 2.1, i % 9 ? ivory : gold, 0.48)
    k.box(0, y + 0.138, z + 0.332, 6, 0.095, 1.56, 0x8c2730, 0.13)
    k.box(0, y - 0.149, z + 1.085, 6, 0.562, 0.072, 0x8c2730, 0.13)
    if (i % 5 === 0) for (const s of [-1, 1]) lamp(s * 9.45, y, z, 1.4)
  }
  for (const s of [-1, 1]) {
    for (let j = 0; j < 2; j++) tower(s * (46 + 8 * j), 42, -26 + j * 41, 6 - j, 49 - j * 8, 2, 0xc78f54)
  }
}
function cityScape() {
  k.cyl(0, 10, 0, 133, 20, 0x464052, 0.14, 0.975, 80)
  terrace(0, 26, 0, 134, 27, 80, 96)
  terrace(0, 35, 0, 107, 9, 72, 68)
  const occupied = []
  function free(x, z, r) {
    return !occupied.some(([a, b, c]) => (x - a) ** 2 + (z - b) ** 2 < (r + c) ** 2)
  }
  for (const s of [-1, 1]) {
    for (const [x, z, r, h] of [
      [23, 101, 4.6, 29],
      [58, 76, 5.36, 34],
      [87, 34, 6, 49],
      [107, 4, 5.8, 53],
      [44, -67, 6, 51],
      [29, 84, 4.4, 26],
      [79, -49, 4.4, 47],
    ]) {
      tower(x * s, Math.hypot(x, z) > 107 ? 25 : 34, z, r, h, 2, 0xc79056)
      occupied.push([x * s, z, r * 1.6])
    }
  }
  for (let i = 0; i < 920; i++) {
    const a = TAU * rand(),
      r = 74 + rand() * 52
    const x = r * sin(a),
      z = r * cos(a),
      w = 1.78 + rand() * 3.27
    if (
      (x > 15 && x < 68 && z > 103 && z < 131) ||
      (z > 0 && abs(x) < 16) ||
      abs(r - 107) < w * 0.94 ||
      !free(x, z, w * 1.09)
    )
      continue
    const y = r > 107 ? 26 : 35,
      h = (7 + rand() ** 2 * 29) * (1.27 - (0.58 * z) / 135)
    occupied.push([x, z, w * 1.07])
    if (rand() > 0.55)
      tower(
        x,
        y - 0.2,
        z,
        w,
        h,
        h > 33 ? 1 : 0,
        rand() > 0.5 ? ivory : 0xa56f4c,
        rand() > 0.28 ? gold : glass,
      )
    else {
      barriers.push([x, z, w * 1.13 + 0.56, y + h + 2])
      k.collapse(x, y, z, 0.12 + rand() * 0.47)
      k.box(
        x,
        y + h * 0.44,
        z,
        w * 1.65,
        h * 0.88,
        w * 1.53,
        rand() > 0.5 ? 0xc29974 : 0x875a47,
        0.26,
        -1,
        [0, a, 0],
      )
      k.cyl(x, y + h * 0.878, z, w * 1.28, 1.24, gold, 0.96, 1, 8)
      k.dome(x, y + h * 0.91, z, w, w * 0.96, rand() > 0.6 ? glass : gold, 0.91, 8)
      k.collapse()
    }
  }
  for (let i = 0; i < 430; i++) {
    const a = rand() * TAU,
      r = rand() > 0.42 ? 129 + rand() * 4 : 102 + rand() * 3
    if (abs(r * sin(a)) < 14 && cos(a) > 0) continue
    if (sin(a) * r > 15 && sin(a) * r < 66 && cos(a) * r > 105) continue
    oak(sin(a) * r, r > 117 ? 26 : 35, r * cos(a), rand() * 4 + 2, rand() < 0.2)
  }
  palace()
  // Four walled islands enclose the city harbour.
  for (const s of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      let x = (161 + j * 74) * s,
        z = [-30, 47, -96][j],
        y = 22 + j * 6,
        r = [41, 50, 71][j]
      terrace(x, y, z, r, y + 1, 40, 34)
      for (let i = 0; i < 32; i++) {
        let a = i * 2.4,
          R = r * sqrt(i / 35)
        const xx = x + R * sin(a),
          zz = z + R * cos(a)
        tower(
          xx,
          y,
          zz,
          2 + rand() * 3.41,
          i === 0 ? 63 : 10 + rand() * (1 - R / r) * 58,
          i === 0 ? 2 : 0,
          ivory,
          rand() > 0.5 ? gold : glass,
        )
      }
      for (let i = 0; i < 56; i++) {
        const a = rand() * TAU
        oak(x + sin(a) * r * 0.958, y, z + cos(a) * r * 0.958, 4 + rand() * 6, rand() > 0.6)
      }
      waterfall(x, y, z, r, -0.35, 0.59)
      waterfall(x, y, z, r, 1.72, 0.42)
    }
    for (let i = 0; i < 3; i++) {
      const a = [v(s * 112, 23, -27), v(s * 173, 22, -4), v(s * 238, 27, 16)][i]
      const b = [v(s * 156, 22, -33), v(s * 218, 28, 38), v(s * 304, 34, -95)][i]
      const len = a.distanceTo(b),
        rot = [0, Math.atan2(b.x - a.x, b.z - a.z), 0]
      k.box((a.x + b.x) / 2, (a.y + b.y) / 2 - 1, (a.z + b.z) / 2, 8, 3, len, ivory, 0.48, 0, rot)
      for (let j = 0; j < len / 11; j++) {
        const pt = a.clone().lerp(b, (11 * j) / len)
        k.cyl(pt.x, pt.y / 2 - 1, pt.z, 2, pt.y + 1, brass, 0.71, 1.12, 8)
      }
    }
  }
}
const emitters = []
const fallMat = shader(basicVertex, fallingWater, {
  transparent: true,
  side: T.DoubleSide,
  depthWrite: false,
})
function waterfall(x, y, z, r, a, spread) {
  emitters.push([x, y, z, r, a, spread])
  const bottom = x === 0 && z === 0 && r < 130 ? (r < 90 ? 35 : 26) : 0
  const g = new T.PlaneGeometry(1, 1, 70, 25)
  const pts = g.attributes.position
  for (let i = 0; i < pts.count; i++) {
    let u = pts.getX(i),
      t = 0.5 - pts.getY(i)
    let ang = a + spread * u * (1 + 0.24 * t),
      rr = r * 1.024 + sqrt(t) * 4 + t * 1.4 + sin(u * 66) * 0.21
    pts.setXYZ(i, x + rr * sin(ang), y + 0.65 - t * (y + 2 - bottom), z + rr * cos(ang))
  }
  mesh(city, g, fallMat)
  for (let i = 0; i < 18; i++) {
    let ang = a + (rand() - 0.5) * spread
    k.glow(
      x + sin(ang) * (r * 1.02 + 6),
      rand() * 1.7,
      z + cos(ang) * (r * 1.02 + 6),
      10 + rand() * 11,
      6 + rand() * 4,
      0x194053,
    )
  }
}
const rainbow = shader(
  `
varying vec2 st;varying vec3 wp;
void main(){
 st=uv;wp=(modelMatrix*vec4(position,1.)).xyz;
 float collapse=smoothstep(.52,.85,uEnd);
 float lane=floor((wp.z-129.)/18.);
 float weight=.6+.4*sin(lane*55.);
 float drop=smoothstep(.49+weight*.21,.825+weight*.17,uEnd);
 wp.y-=drop*33.;
 gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
}`,
  surfaceHeader +
    `
varying vec2 st;varying vec3 wp;
void main(){
 vec4 crystal=sampleSurface(wp.xz*vec2(.161,.092),2.);
 float vein=smoothstep(.596,.84,1.-crystal.z);
 float x=st.x+(crystal.x-.5)*.034;
 float drift=sin(uTime*.37+wp.z*.044);
 vec3 c=.536+.46*cos(6.283*(vec3(.14,.84,.57)+x*.917+drift*.076+uTime*.033));
 float streak=texture2D(uNoise,vec2(x*116.,wp.z*.23+uTime*8.)/256.).x;
 float shine=texture2D(uNoise,vec2(x*21.,wp.z*.049+uTime*1.5)/256.).x;
 c=mix(c,vec3(.49,.81,1.),.205);
 c*=.52+.36*streak+.393*shine;
 c*=.864+crystal.z*.248;
 vec3 view=normalize(cameraPosition-wp);
 float sheen=pow(1.-sat(view.y+(crystal.y-.5)*.27),4.);
 c+=vec3(.61,.81,1.)*(vein*(.073+sheen*.137)+sheen*.147);
 float stripe=abs(fract(st.x*28.)-.5);
 c+=.32*smoothstep(.456,.496,stripe)*(.24+streak)*(1.-smoothstep(.09,.54,28.*fwidth(st.x)));
 float center=abs(x-.5);
 float z=abs(fract((wp.z-6.)/18.)-.5);
 float diamond=abs(z+center-.426);
 float seam=abs(fract((wp.z-6.)/4.5)-.5);
 float width=max(fwidth(wp.z)/4.5,.0035);
 float joint=(1.-smoothstep(.002,.005+width,seam))*min(1.,.014/width);
 c*=1.-joint*.269;
 c+=vec3(.86,.945,1.)*(.33*(1.-smoothstep(.001,.007,diamond))+.52*(1.-smoothstep(.0,.03,center))+.373*pow(2.*center,8.));
 c+=.22*vec3(.58,.85,1.)*pow(.5+.5*sin(wp.z*.14+uTime*4.),8.);
 c=mix(c,vec3(1.,.277,.034),smoothstep(.16,.73,uEnd));
 gl_FragColor=vec4(fogged(c,wp),1.);
}`,
  { side: T.DoubleSide },
)
function bifrost() {
  for (let i = 0; i < 10; i++) {
    const z = 145.68 - i * 1.27
    k.box(0, 21.8 + i * 0.478, z, 15.34, 0.82, 1.38, i % 3 ? ivory : gold, 0.54)
    k.box(0, 22.259 + i * 0.478, z, 6, 0.1, 1.34, 0x97342e, 0.36)
    k.box(0, 22.005 + i * 0.478, z + 0.698, 6, 0.48, 0.08, 0x97342e, 0.36)
  }
  for (let j = 0; j < 2; j++)
    for (const s of [-1, 1]) {
      const x = s * (10.25 + 1.8 * j),
        z = 133 - j * 3
      k.cyl(x, 17, z, 1.92, 33, brass, 0.91, 0.741, 10)
      k.cyl(x, 35, z, 1.4, 7.6, gold, 1, 0, 10)
      k.part('gem', x, 40, z, 0.69, 2.84, 0.69, 0x81eeff, 0.6, 0.87)
      k.glow(x, 40, z, 7, 8, 0x23beff)
      k.rod(v(x, 29.8, z), v(0, 43.5 - j * 1.8, z), 0.61, lightGold, 0.99, 0.14, 0.36, 8)
      k.rod(v(x, 27.8, z), v(0, 43 - j * 1.82, z), 0.24, gold, 0.99, 0.33)
    }
  for (let j = 0; j < 4; j++) {
    k.box(0, 26.52, 133 - j, 19, 0.29, 1.04, 0xa27037, 0.65)
    k.box(0, 26.721, 133 - j, 5.99, 0.095, 1.08, 0x8c2730, 0.15)
  }

  const road = mesh(city, new T.PlaneGeometry(14, 354, 1, 160), rainbow, 0, 22.15, 312)
  road.rotation.x = -PI / 2
  for (let i = 0; i < 20; i++) {
    const z = 138 + i * 18
    k.collapse(0, 21, z, 0.49 + (0.6 + 0.4 * sin(i * 55)) * 0.21)
    k.box(0, 20.7, z, 15.3, 2.51, 18, 0x122c43, 0.74)
    k.box(0, 19.24, z, 14.8, 0.51, 18.01, gold, 1)
    k.box(0, 18.72, z, 12.2, 0.62, 18.03, 0x49ccef, 0.66, 0.56)
    for (const s of [-1, 1]) {
      k.box(7.37 * s, 22.22, z, 0.93, 0.76, 18.01, brass, 0.96)
      k.box(7.17 * s, 22.65, z, 0.263, 0.18, 18.02, lightGold, 0.97, 0.56)
      k.box(7.79 * s, 21.97, z, 0.23, 1.07, 18.02, lightGold, 1)
      k.box(7.77 * s, 20.57, z, 0.19, 0.31, 18.02, 0x82faff, 0.39, 0.91)
      for (let q = -1; q < 2; q++) {
        k.box(s * 7.9, 20.46, z + q * 6, 0.14, 0.286, 5.1, lightGold, 1, 0.31, [q % 2 ? 0.35 : -0.35, 0, 0])
      }
      let x = 8.18 * s
      if (i % 2 === 0) {
        k.cyl(x, 13.65, z, 1.36, 18.1, brass, 0.94, 0.52, 8)
        k.cyl(x, 23.84, z, 1.05, 3.41, gold, 0.96, 0.49, 8)
        k.part('gem', x, 27.42, z, 0.53, 2.24, 0.53, 0xffce65, 0.62, 1.55)
        k.glow(x, 27.25, z, 7, 12, 0xff9636)
        for (const a of [-1, 1]) {
          k.rod(v(x, 24, z), v(s * 8.81, 29.54, z + a * 1.17), 0.34, lightGold, 1, 0, 0)
          k.rod(v(x, 14, z), v(s * 8.7, 24.2, z + a * 2.21), 0.51, gold, 1, 0, 0.15)
        }
        k.cyl(x, 11.6, z, 0.81, 15.2, 0x394958, 0.48, 1, 8)
      } else lamp(s * 7.59, 22.4, z, 0.82)
    }
    if (i % 2 === 0) {
      k.cyl(0, 8.49, z, 4.1, 19.6, slate, 0.51, 0.86, 12)
      k.cyl(0, 16.59, z, 4.1, 5, brass, 0.93, 2.18, 12)
      k.cyl(0, 3.2, z, 6, 6.6, brass, 0.91, 0.72, 12)
      k.cyl(0, 2.2, z, 6.04, 0.65, lightGold, 1, 1, 12, 0.47)
    }
  }
  k.collapse()
}
function observatory() {
  terrace(0, 22, 494, 38, 23, 48, 32)
  k.cyl(0, 22.33, 494, 28, 0.64, slate, 0.6, 1, 48)
  for (let r = 3; r <= 27; r += 3) k.ring(0, 22.68, 494, r, 0.012, gold, 1, undefined, 0.33, 64)
  circle(48, (a, b, ang, i) => {
    k.box(a * 23, 22.714, 494 + b * 23, 0.18, 0.13, 7.53, lightGold, 1, 0.24, [0, ang, 0])
    if (i % 4 === 0 && i !== 24) {
      let x = a * 31,
        z = 494 + b * 31
      barriers.push([x, z, 2.41, 47])
      k.cyl(x, 32, z, 2.68, 20, brass, 0.96, 0.55, 12)
      k.cyl(x, 43, z, 2.01, 5.5, lightGold, 1, 0, 12)
      k.part('gem', x, 47, z, 0.94, 3.72, 0.94, 0x45cbfa, 0.66, 0.79)
      k.glow(x, 47, z, 8, 9, 0x19557b)
    }
  })
  k.ring(0, 39, 497, 17.4, 0.067, brass, 1, [0, 0, 0], 0.13, 72)
  k.ring(0, 39, 497, 18.6, 0.015, lightGold, 1, [0, 0, 0], 0.59, 80)
  for (let i = 0; i < 3; i++) {
    const g = group(city),
      b = new Kit(g)
    g.position.set(0, 39, 497)
    const r = 15.5 - i * 2
    b.ring(0, 0, 0, r, 0.033, lightGold, 1, [0, 0, 0], 0.38, 80)
    b.ring(0, 0, 0, r - 0.79, 0.013, 0x73defc, 1, [0, 0, 0], 0.96, 80)
    for (let j = 0; j < 48; j++) {
      let a = (j * TAU) / 48
      b.box(sin(a) * r, cos(a) * r, 0, 0.18, j % 4 === 0 ? 2.55 : 1.42, 0.38, gold, 1, 0.24, [0, 0, -a])
    }
    b.flush()
    motion.push([g, ['z', 'y', 'x'][i], [0.087, 0.16, -0.216][i]])
  }
  k.part('gem', 0, 39, 497, 2.42, 6.63, 2.42, 0x1783b4, 0.54, 0.84)
  k.glow(0, 39, 498, 31, 31, 0x06445e)
  k.glow(0, 39, 496, 26, 26, 0x214968)
}
function outskirts() {
  for (const s of [-1, 1]) {
    for (let i = 0; i < 13; i++) {
      const x = s * (251 + rand() * 165),
        z = rand() * 366 - 142,
        r = 14 + rand() * 39
      for (let j = 0; j < 8; j++) {
        const u = x + (rand() - 0.5) * r * 1.4,
          w = z + (rand() - 0.5) * r * 1.45,
          h = r * (0.23 + rand() * 0.61)
        barriers.push([u, w, r * 0.655, h * 0.85])
        k.part('stone', u, 0, w, r * 0.67, h, r * 0.64, 0x374153, 0.02, 0, [
          rand() * 0.4,
          rand(),
          rand() * 0.6,
        ])
        for (let n = 0; n < 4; n++)
          oak(u + (rand() - 0.5) * r * 0.61, h * 0.77, w + (rand() - 0.5) * r * 0.42, 4 + rand() * 7, true)
      }
    }
  }
}
export function buildCity() {
  mountains(city)
  ocean(city)
  cityScape()
  for (const s of [-1, 1]) {
    waterfall(0, 26, 0, 134, s * 0.365, 0.31)
    waterfall(0, 26, 0, 134, s * 0.986, 0.36)
    waterfall(0, 35, 0, 107, s * 0.44, 0.33)
    waterfall(0, 48, 0, 72, s * 0.54, 0.53)
    waterfall(0, 26, 0, 134, s * 2.3, 0.68)
  }
  bifrost()
  observatory()
  outskirts()
  splashMist(city, emitters)
  market(k)
  k.flush()
}
