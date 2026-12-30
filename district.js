import { T, U, camera, v, group, Kit, PI, TAU, sin, cos, rng, shader, mesh } from './engine.js'
import { city, gold, brass, lightGold, slate, plinth } from './city.js'
import { halls, vault } from './palace.js'
import { doors, rooms } from './walk.js'
import { fire, motes } from './effects.js'
import { roomResidents } from './residents.js'
const oak = 0x8a472b,
  cedar = 0x513129,
  ebony = 0x23202e,
  iron = 0x343047,
  candle = 0xffbd57,
  velvet = 0x831b26,
  blue = 0x11335b
const sides = [-1, 1],
  cache = new Map(),
  hinges = []
export const extensions = group()
extensions.visible = false
const roof = group(city)
roof.position.y = 8
const crest = (k, x, y, z, r, col) => {
  for (const f of [1, 0.84]) k.ring(x, y, z, r * f, 0.032, col, 0.92, [0, 0, 0], 0.27)
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4
    k.box(x + sin(a) * r * 0.544, y + cos(a) * r * 0.544, z, 0.063 * r, r * 0.611, 0.086, col, 0.88, 0.32, [
      0,
      0,
      -a,
    ])
  }
  k.part('gem', x, y, z + 0.018, r * 0.233, r * 0.366, r * 0.19, 0x72d4fa, 0.76, 1.14)
}
function gate(parent, d, exit = false) {
  const f = group(parent),
    frame = new Kit(f),
    { w, h } = d
  f.position.set(d.x, d.y, d.z)
  f.rotation.y = d.a
  const id = exit ? 'return-' + d.id : d.id
  const stone = d.id === 'hall' || d.id === 'vault' || d.id === 'roof'
  const trim = stone ? lightGold : gold
  frame.box(0, h * 0.5, -0.077, w, h, 0.094, stone ? 0x5387ab : 0x945127, 0.19, 0.9)
  for (let i = 0; i < 12; i++) {
    frame.box(
      ((i - 5.5) * w) / 12,
      h / 2,
      -0.009,
      w / 15,
      h,
      0.04,
      stone ? 0x68ccff : 0xffcb7c,
      0.29,
      1.08 + (i % 3) * 0.1,
    )
  }
  frame.box(0, h, 0.04, w * 1.19, h * 0.069, 0.294, cedar, 0.33)
  frame.box(0, h * 1.052, 0.04, w * 1.26, 0.093, 0.421, trim, 0.96, 0.16)
  frame.box(0, 0.057, 0.22, w * 1.17, 0.111, 0.61, brass, 0.9)
  crest(frame, 0, h * 1.105, 0.196, w * 0.142, trim)
  for (const side of sides) {
    frame.box(side * w * 0.546, h * 0.5, 0.043, w * 0.089, h, 0.26, stone ? iron : cedar, 0.34)
    for (let t of [0.511, 0.58]) frame.box(side * w * t, h * 0.5, 0.184, 0.053, h, 0.074, trim, 1, 0.095)
    const pivot = group(f)
    pivot.position.set(side * (w * 0.5 - 0.01), 0, 0.062)
    const k = new Kit(pivot),
      x = -side * w * 0.249
    k.box(x, h * 0.5, 0, w * 0.494, h, 0.114, stone ? blue : cedar, 0.16)
    for (let i = 0; i < 5; i++)
      k.box(
        -side * w * (0.052 + i * 0.099),
        h * 0.5,
        0.062,
        w * 0.092,
        h * 0.98,
        0.04,
        stone ? blue : i % 2 ? oak : 0x995838,
        0.32,
      )
    for (let i of [0.042, 0.23, 0.76, 0.963])
      k.box(x, h * i, 0.111, w * 0.486, 0.071, 0.061, trim, 0.95, 0.063)
    for (let i of [0.043, 0.458])
      k.box(-side * w * i, h * 0.5, 0.11, 0.051, h * 0.97, 0.047, trim, 0.94, 0.155)
    for (let j of [-1, 1])
      k.box(x, h * (0.49 + j * 0.089), 0.106, w * 0.25, 0.067, 0.04, trim, 0.91, 0.184, [
        0,
        0,
        side * j * 0.68,
      ])
    k.part('gem', x, h * 0.5, 0.149, w * 0.065, h * 0.107, 0.092, trim, 0.91, 0.48)
    k.ring(
      -side * w * 0.416,
      Math.min(1.31, h * 0.41),
      0.15,
      0.119,
      0.177,
      lightGold,
      0.91,
      [0, 0, 0],
      0.17,
      16,
    )
    k.flush()
    hinges.push({ id, pivot, side, root: f })
  }
  frame.glow(0, h * 1.075, 0.439, w * 0.71, w * 0.624, 0x2d91d1)
  frame.flush()
}
export function openDoors(id, amount = 0) {
  for (const a of hinges) {
    a.pivot.rotation.y = a.id === id ? a.side * amount * 1.45 : 0
    a.root.visible =
      camera.position.distanceToSquared(a.root.position) < 8500 &&
      !(a.root.parent === city && U.uEnd.value > 0.426)
  }
}
export function addDistrict() {
  for (const d of doors) gate(d.zone === 'city' ? city : halls, d)
  gate(halls, { id: 'hall', x: 0, y: 0.14, z: 27.53, a: PI, w: 5.25, h: 7.2 }, true)
  gate(vault, { id: 'vault', x: 0, y: 0.04, z: 27.55, a: PI, w: 4.81, h: 6.72 }, true)
  const k = new Kit(roof)
  k.cyl(0, 159.32, -7, 4.42, 12.83, brass, 0.88, 2.51, 32)
  k.cyl(0, 165.59, -7, 10.98, 0.98, gold, 0.88, 1.22, 32)
  k.cyl(0, 176.06, -7, 4.48, 19.38, gold, 0.94, 0.57, 24)
  k.cyl(0, 190.3, -7, 2.86, 9.94, lightGold, 0.989, 0, 16)
  k.cyl(0, 196.88, -7, 0.27, 6.18, gold, 1, 0, 8, 0.24)
  k.glow(0, 199.53, -7, 15, 15, 0xf8ad43)
  for (let i = 0; i < 28; i++) {
    const a = (i * TAU) / 28
    k.rod(
      v(4.4 * sin(a), 146.79, -7 + 4.4 * cos(a)),
      v(13.51 * sin(a), 165.71, -7 + 13.51 * cos(a)),
      0.39,
      lightGold,
      0.957,
      0.067,
      0.99,
      7,
    )
    k.rod(
      v(4.33 * sin(a), 166.15, -7 + 4.33 * cos(a)),
      v(2.28 * sin(a), 186 + 3 * (i % 2), -7 + 2.28 * cos(a)),
      0.249,
      i % 2 ? lightGold : brass,
      0.926,
      0.12,
      0.6,
      7,
    )
  }
  k.cyl(0, 166.046, -7, 13.62, 0.78, brass, 0.94, 1.06, 44)
  k.cyl(0, 166.42, -7, 14.35, 0.077, ebony, 0.51, 1, 60)
  for (const r of [10.26, 10.34, 11.85, 13.41, 13.67, 14.13])
    k.ring(0, 166.501, -7, r, 0.0041, lightGold, 0.94, undefined, 0.33, 80)
  for (let j = 0; j < 64; j++) {
    const a = (TAU * j) / 64,
      x = 14.01 * sin(a),
      z = -7 + 14.01 * cos(a)
    k.cyl(x, 167, z, 0.059, 1.016, gold, 0.87, 1, 6)
    if (j % 8 === 0) {
      k.cyl(x, 167.19, z, 0.156, 1.42, brass, 0.83, 0.55, 10)
      k.part('gem', x, 168.06, z, 0.163, 0.468, 0.163, 0x8dffff, 0.72, 1.29)
      k.glow(x, 168.04, z, 2, 2, 0x3589de)
    }
  }
  for (const h of [166.69, 167, 167.51]) k.ring(0, h, -7, 14.017, 0.004, gold, 0.9, undefined, 0.12, 80)
  k.flush()
}
export function selectExtension(zone) {
  const show = rooms.includes(zone)
  extensions.visible = show
  U.uRoom.value = show ? rooms.indexOf(zone) + 1 : 0
  if (!show) return
  if (!cache.has(zone)) {
    const g = group(extensions)
    cache.set(zone, g)
    decorate(g, zone)
    roomResidents(g, zone)
  }
  for (const [name, g] of cache) g.visible = name === zone
}
export function tickDistrict() {
  roof.visible = U.uEnd.value < 0.506
}
function forgeSparks(g) {
  const r = rng(331),
    vel = []
  for (let i = 0; i < 54; i++) {
    const a = r() * TAU,
      d = 0.64 + 2.43 * r()
    vel.push(sin(a) * d, 1.14 + 2.693 * r(), cos(a) * d)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vel, 3))
  const material = shader(
    `
 varying float heat;
 void main(){
   float t=fract(uTime*.78)/.78;
   vec3 pos=vec3(.21,1.139,1.56)+position*t-vec3(0.,t*t*6.42,0.);
   heat=(1.-smoothstep(.012,.29+position.y*.063,t))*step(.11,pos.y);
   vec4 mv=modelViewMatrix*vec4(pos,1.);
   gl_Position=projectionMatrix*mv;
   gl_PointSize=clamp(14.*uScale*heat/-mv.z,1.,13.);
 }`,
    `
 varying float heat;
 void main(){
   float a=1.-smoothstep(.06,.5,length(gl_PointCoord-.5));
   gl_FragColor=vec4(1.,.21+.56*heat,.052,heat*a);
 }`,
    { transparent: true, depthWrite: false, blending: T.AdditiveBlending },
  )
  const points = new T.Points(geo, material)
  points.frustumCulled = false
  g.add(points)
}
function decorate(g, zone) {
  const k = new Kit(g),
    r = rng(973),
    flames = []
  const timber = ['tavern', 'library', 'chamber'].includes(zone)
  const regal = zone === 'library' || zone === 'chamber'
  const main = regal ? blue : cedar
  const accent = zone === 'library' ? 0x194a62 : velvet
  function lamp(x, y, z, s = 0.9) {
    k.cyl(x, y, z, 0.264 * s, 0.116 * s, gold, 0.9, 1, 8)
    k.cyl(x, y + 0.313 * s, z, 0.207 * s, 0.57 * s, candle, 0.46, 0.76, 8, 1.26)
    k.cyl(x, y + 0.64 * s, z, 0.319 * s, 0.22 * s, brass, 0.96, 0, 8)
    for (const m of sides)
      k.box(x + m * 0.17 * s, y + 0.34 * s, z, 0.05 * s, 0.57 * s, 0.064 * s, brass, 0.92)
    k.glow(x, y + 0.343 * s, z, 3.04 * s, 3.04 * s, 0xdc7635)
  }
  function pillar(x, z) {
    k.cyl(x, 4.23, z, 0.272, 8.4, regal ? ebony : cedar, 0.32, 0.913, 10)
    for (const t of [0.18, 0.61, 3.74, 6.68, 7.84]) k.cyl(x, t, z, 0.34, 0.153, brass, 0.9, 1, 10)
  }
  function windowPanel(x, z, y, rot) {
    const panel = group(g),
      m = new Kit(panel)
    panel.position.set(x, y, z)
    panel.rotation.y = rot
    m.box(0, 0, -0.086, 2.49, 3.67, 0.141, ebony, 0.13)
    for (let d = -2; d <= 2; d++) {
      const h = 3.31 - Math.abs(d) * 0.38
      m.box(
        d * 0.431,
        -1.62 + h * 0.5,
        0.045,
        0.375,
        h,
        0.084,
        regal ? 0x6899ce : 0x577ab2,
        0.18,
        regal ? 1.084 : 0.73,
      )
      m.box(d * 0.431 + 0.207, 0.04, 0.16, 0.04, 3.57, 0.067, gold, 0.94)
    }
    for (const t of [-1.6, -0.11, 1.61]) m.box(0, t, 0.12, 2.45, 0.081, 0.146, gold, 0.93)
    m.box(0, -1.84, 0.172, 2.85, 0.154, 0.55, plinth, 0.42)
    m.glow(0, 0, 0.52, 5, 6, 0x28589b)
    m.flush()
  }
  // Crossbeams, wall panels and alternating floor boards give a sense of scale at eye level.
  k.box(0, -0.18, 0, 16, 0.392, 20, iron, 0.29)
  for (let i = -11; i <= 11; i++)
    for (let j = -2; j <= 2; j++) {
      k.box(
        i * 0.676,
        0.051,
        3.8 * j,
        0.659,
        0.058,
        3.771,
        timber ? [0x995838, 0x875439, 0x8a472b][Math.floor(r() * 3)] : plinth,
        0.24,
      )
    }
  k.box(0, 8.69, 0, 15.8, 0.49, 20, ebony, 0.23)
  for (let s of sides) {
    k.box(s * 7.67, 4.12, 0, 0.46, 8.75, 19.63, main, 0.16)
    k.box(0, 4.12, s * 9.75, 15.96, 8.75, 0.48, regal ? blue : 0x514853, 0.32)
    for (let t of [0.31, 1.54, 4.971, 7.91]) {
      k.box(s * 7.31, t, 0, 0.349, 0.248, 19.1, cedar, 0.39)
      k.box(0, t, s * 9.33, 14.94, 0.234, 0.29, cedar, 0.39)
      k.box(s * 7.122, t + 0.066, 0, 0.033, 0.044, 19.1, gold, 0.96)
    }
    for (let j = -2; j <= 2; j++) {
      const z = j * 4.42
      pillar(s * 6.778, z)
      k.rod(v(6.7 * s, 5.97, z), v(4.11 * s, 8.14, z), 0.179, cedar, 0.25)
      if (s < 0) k.box(0, 8.02, z, 14.19, 0.436, 0.384, cedar, 0.22)
      if (j % 2 === 0) {
        lamp(s * 6.425, 2.59, z, 0.836)
        k.rod(v(s * 6.43, 3.16, z), v(s * 6.43, 6.5, z), 0.024, gold, 0.91)
      }
    }
    for (let j of [-1, 1])
      if (zone !== 'library') windowPanel(s * 7.124, j * 4.31 + 1.48, 3.14, (-s * PI) / 2)
    if (regal) windowPanel(s * 3.81, -9.19, 4.07, 0)
  }
  for (const z of [-4.45, 4.42]) {
    k.cyl(0, 6.433, z, 0.05, 3.28, brass, 0.91, 1, 8)
    k.ring(0, 4.83, z, 1.384, 0.064, gold, 0.928)
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4
      lamp(1.384 * sin(a), 4.68, z + 1.384 * cos(a), 0.59)
      if (i % 2 === 0)
        k.rod(v(1.384 * sin(a), 4.87, z + 1.384 * cos(a)), v(0, 6.179, z), 0.026, brass, 0.89)
    }
  }
  gate(g, { id: zone, x: 0, y: 0.096, z: 9.215, a: PI, w: 3.36, h: 4.55 }, true)
  function cup(x, y, z) {
    k.cyl(x, y + 0.128, z, 0.099, 0.243, gold, 0.846, 1.156, 10)
    k.cyl(x, y + 0.251, z, 0.096, 0.018, cedar, 0.149, 1, 10)
    k.ring(x + 0.106, y + 0.121, z, 0.063, 0.17, brass, 0.961, [0, 0, 0], 0, 10)
  }
  function table(x, z, w, d, top = 1.05) {
    for (let a of sides)
      for (let b of sides)
        k.box(x + a * (w / 2 - 0.174), top / 2, z + b * (d / 2 - 0.162), 0.164, top, 0.162, cedar, 0.226)
    k.box(x, top - 0.074, z, w, 0.148, d, oak, 0.26)
    for (let side of sides) k.box(x, top - 0.09, z + side * d * 0.49, w, 0.046, 0.065, brass, 0.916)
  }
  function pot(x, y, z, c) {
    k.cyl(x, y + 0.204, z, 0.174, 0.402, c, 0.36, 1.31, 12)
    k.cyl(x, y + 0.473, z, 0.229, 0.151, c, 0.36, 0.458, 12)
    k.cyl(x, y + 0.574, z, 0.113, 0.081, gold, 0.92, 1, 10)
  }
  function book(x, y, z, size, open = false) {
    const color = [0x831b26, 0x156171, 0x8a472b, 0x334776][Math.floor(r() * 4)]
    if (open) {
      for (let s of sides) {
        k.box(
          x + s * 0.267 * size,
          y + 0.098 * size,
          z,
          0.535 * size,
          0.151 * size,
          0.754 * size,
          0xe6b78b,
          0.13,
          0.29,
          [0, 0, s * 0.129],
        )
        for (let i = -3; i <= 3; i++)
          k.box(
            x + s * 0.265 * size,
            y + 0.179 * size,
            z + i * 0.061 * size,
            0.334 * size,
            0.008,
            0.013,
            cedar,
            0.06,
            0,
            [0, 0, s * 0.129],
          )
      }
    } else k.box(x, y + 0.058, z, 0.582 * size, 0.116, 0.762 * size, color, 0.16)
  }

  if (zone === 'tavern' || zone === 'forge') {
    const forge = zone === 'forge',
      z = forge ? -7.54 : -8.72
    const w = forge ? 3.1 : 2.44
    k.box(0, 1.669, z, w * 2, 3.48, 1.114, ebony, 0.16)
    for (const s of sides) {
      k.box(s * (w - 0.32), 1.633, z + 0.545, 0.692, 3.27, 1.46, plinth, 0.397)
      k.box(s * (w - 0.32), 0.45, z + 0.545, 0.93, 0.783, 1.68, brass, 0.905)
      k.cyl(s * (w - 0.32), 4.06, z + 0.515, 0.274, 5.49, brass, 0.78, 0.71, 8)
      k.part('gem', s * (w - 0.32), 2.15, z + 1.316, 0.119, 0.523, 0.152, candle, 0.67, 0.92)
    }
    k.box(0, 0.271, z + 0.681, 2 * w, 0.39, 2.15, iron, 0.21)
    k.box(0, 3.345, z + 0.578, 2 * w + 0.444, 0.48, 1.64, gold, 0.85)
    k.cyl(0, 5.974, z + 0.2, 2.56, 5.1, ebony, 0.68, 0.441, 8)
    crest(k, 0, 4.422, z + 2.382, 0.752, gold)
    for (let j = 0; j < 7; j++) {
      const fx = (j - 3) * w * 0.194
      k.cyl(fx, 0.568, z + 0.87, 0.192, 1.075, 0x382823, 0.14, 0.91, 7, 0, 0, [PI / 2, 0, 0.27 * sin(j)])
      flames.push([fx, 0.55, z + 1.024, 0.846 + r() * 0.516, (forge ? 2.36 : 1.48) * (0.76 + r() * 0.53)])
    }
    k.glow(0, 1.364, z + 1.78, w * 3.42, w * 2.52, 0xdb5018)
    const sparks = motes(g, 166, 2.1, 3, 0.71, 0.485, 0xff8132, 0.139)
    sparks.position.z = z + 1.38
  }
  if (zone === 'tavern') {
    k.box(-5.649, 0.746, -2.66, 1.93, 1.38, 8.73, cedar, 0.23)
    k.box(-5.659, 1.462, -2.66, 2.29, 0.147, 8.85, oak, 0.316)
    for (let j = -3; j <= 3; j++) {
      const z = -2.66 + 1.24 * j
      k.box(-4.638, 0.742, z, 0.089, 1.21, 0.101, gold, 0.92)
      cup(-4.91, 1.535, z)
      pot(-5.785, 1.535, z + 0.152, j % 2 ? 0x196861 : 0x8c3240)
    }
    for (let j = 0; j < 5; j++) {
      const z = 1.31 - j * 1.84
      k.cyl(-3.947, 0.393, z, 0.202, 0.687, cedar, 0.223, 1, 8)
      k.cyl(-3.947, 0.762, z, 0.37, 0.098, velvet, 0.14, 1, 16)
    }
    for (let [x, z, w, d] of [
      [-4.43, 4.56, 2.35, 1.65],
      [3.74, 4.71, 3.87, 1.55],
      [4.16, -1.34, 2.72, 3.49],
    ]) {
      table(x, z, w, d)
      lamp(x, 1.074, z, 0.58)
      for (let s of sides) {
        cup(x + s * w * 0.28, 1.05, z + 0.12 * s)
        k.box(x, 0.531, z + s * (d / 2 + 0.39), w - 0.25, 0.176, 0.424, oak, 0.23)
        for (let i of sides)
          k.box(x + i * (w * 0.36), 0.339, z + s * (d / 2 + 0.39), 0.211, 0.49, 0.313, cedar, 0.203)
      }
    }
    for (let j = 0; j < 7; j++) {
      let z = j * 1.69 - 5
      k.box(6.909, 2.09, z, 0.15, 2.62, 0.87, j % 2 ? 0x8c3240 : 0x156171, 0.102)
      k.part('gem', 6.792, 2.09, z, 0.033, 0.71, 0.276, gold, 0.831, 0.151)
    }
  }
  if (zone === 'forge') {
    const x = 0.21,
      z = 1.56
    k.cyl(x, 0.332, z, 0.57, 0.467, cedar, 0.256, 0.85, 12)
    for (const y of [0.194, 0.493]) k.cyl(x, y, z, 0.586 - (y - 0.11) * 0.181, 0.052, brass, 0.84, 1, 12)
    k.box(x, 0.613, z, 1.217, 0.108, 0.631, iron, 0.84)
    k.box(x, 0.796, z, 0.783, 0.267, 0.469, slate, 0.85)
    k.box(x, 0.997, z, 1.366, 0.152, 0.672, iron, 0.94)
    k.rod(v(x - 0.68, 0.99, z), v(x - 1.22, 1.026, z), 0.116, slate, 0.92, 0, 0.03, 8)
    k.box(x, 1.098, z, 1.02, 0.05, 0.164, 0xff7325, 0.58, 1.18)
    k.box(x, 1.124, z, 0.97, 0.004, 0.025, 0x2598d5, 0.44, 0.81)
    k.glow(x, 1.135, z, 1.68, 1.42, 0xfe5424)
    forgeSparks(g)
    table(-4.31, 0, 3.26, 3.7, 1.22)
    for (let j = 0; j < 9; j++) {
      k.box(
        -5 + (j % 3) * 0.542,
        1.34,
        Math.floor(j / 3) * 0.751 - 0.89,
        0.462,
        0.228,
        0.697,
        j % 2 ? brass : slate,
        0.94,
      )
    }
    k.cyl(4.7, 0.734, -0.76, 1.63, 1.387, iron, 0.646, 0.94, 16)
    k.cyl(4.7, 1.436, -0.76, 1.439, 0.04, 0x23667a, 0.61, 1, 16, 0.32)
    for (const h of [0.244, 1.319]) k.ring(4.7, h, -0.76, 1.566, 0.054, gold, 0.95)
    for (let s of sides)
      for (let j = 0; j < 5; j++) {
        const xx = s * (3.881 + 0.561 * j)
        k.box(xx, 2.142, -8.98, 0.092, 3.96, 0.164, brass, 0.893)
        k.part('gem', xx, 4.117, -8.98, 0.224, 0.738, 0.157, 0xebe1bf, 0.883)
      }
  }
  if (regal) {
    k.box(0, 0.097, 0, 4.43, 0.027, 18.19, accent, 0.159)
    for (let s of sides)
      for (let x of [1.91, 2.16]) k.box(s * x, 0.118, 0, 0.044, 0.011, 18.103, lightGold, 0.89)
    crest(k, 0, 4.674, -9.063, 2.51, lightGold)
    for (let j = 0; j < 24; j++) {
      const t = (j * PI) / 12
      k.box(
        2.755 * sin(t),
        4.674 + 2.755 * cos(t),
        -9.068,
        0.067,
        j % 2 ? 0.229 : 0.461,
        0.082,
        brass,
        0.917,
        0.321,
        [0, 0, -t],
      )
    }
    k.glow(0, 4.674, -8.421, 5, 5, 0x2388dc)
  }
  if (zone === 'library') {
    for (const s of sides) {
      for (let j = 0; j <= 9; j++)
        k.box(s * 5.81, 0.316 + j * 0.657, -0.65, 1.02, 0.108, 14.87, cedar, 0.288)
      for (let j = -2; j <= 2; j++) {
        k.box(s * 5.787, 3.49, j * 3.62 - 0.65, 1.02, 6.75, 0.126, oak, 0.24)
        k.box(s * 5.265, 3.48, j * 3.62 - 0.65, 0.065, 6.69, 0.073, lightGold, 0.93)
      }
      const covers = [0x8c2730, 0x225669, 0x995838, 0x334776, 0x8c3240, 0x513129]
      for (let i = 0; i < 9; i++)
        for (let j = -32; j <= 32; j++) {
          if (r() < 0.092) continue
          const z = j * 0.217 - 0.65,
            h = 0.3 + r() * 0.25,
            y = 0.373 + i * 0.657
          k.box(s * 5.617, y + h * 0.5, z, 0.497, h, 0.192, covers[Math.floor(r() * 6)], 0.16, 0.084)
          k.box(s * 5.36, y + h * 0.72, z, 0.023, 0.026, 0.154, lightGold, 0.849, 0.3)
        }
    }
    table(0, -1.2, 4.64, 2.84, 1.181)
    book(0, 1.181, -0.693, 1.48, true)
    for (let s of sides) {
      for (let j = 0; j < 4; j++) book(s * 1.37, 1.181 + j * 0.116, -1.468, 1.39)
      lamp(s * 1.91, 1.181, -0.511, 0.79)
    }
    table(0, -7.76, 4.91, 2.32)
    for (let j = 0; j < 3; j++)
      k.ring(0, 2.22, -7.76, 1.37 - j * 0.194, 0.041, lightGold, 0.94, [0, (j * PI) / 3, 0], 0.286)
    k.part('sphere', 0, 2.22, -7.76, 0.63, 0.63, 0.63, 0x2c7396, 0.756, 0.43)
  }
  if (zone === 'chamber') {
    const x = -4.31,
      z = -4.72
    k.box(x, 0.472, z, 4.54, 0.69, 5.88, cedar, 0.32)
    k.box(x, 0.998, z, 4.29, 0.49, 5.68, 0xe6b879, 0.119)
    k.box(x, 1.216, z + 0.81, 4.312, 0.196, 4.12, velvet, 0.151)
    for (const s of sides) {
      k.box(x + s * 0.969, 1.356, z - 1.981, 1.685, 0.319, 1.043, 0xe6b879, 0.18)
      for (const t of sides) {
        const xx = x + s * 2.108,
          zz = z + t * 2.833
        k.cyl(xx, 2.5, zz, 0.128, 5, gold, 0.92, 0.77, 9)
        k.box(xx, 3.736, zz, 0.786, 3.106, 0.742, velvet, 0.143)
        k.cyl(xx, 2.595, zz, 0.557, 0.176, lightGold, 0.952, 1, 8)
      }
    }
    k.box(x, 5.14, z, 4.885, 0.316, 6.316, velvet, 0.132)
    k.box(x, 4.918, z, 4.856, 0.139, 6.211, gold, 0.903)
    table(5.2, 0.47, 2.83, 5.91)
    book(4.65, 1.057, 0.06, 0.99, true)
    lamp(5.16, 1.072, 1.869, 0.747)
    cup(4.51, 1.05, -1.24)
    k.cyl(0, 0.523, 4.39, 1.176, 0.87, blue, 0.212, 1, 24)
    k.cyl(0, 1.023, 4.39, 1.186, 0.133, lightGold, 0.953, 1, 24)
    k.dome(0, 1.126, 4.39, 1.116, 0.158, velvet, 0.27)
    pot(2.47, 0.11, -7.94, 0x23667a)
  }
  k.flush()
  if (flames.length) fire(g, flames)
  motes(g, 248, 14, 7, 18, 0.42, 0xffc187, 0.116)
}
