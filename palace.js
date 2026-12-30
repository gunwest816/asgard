import { PI, TAU, sin, cos, abs, v, group, rng, Kit } from './engine.js'
import { gold, brass, lightGold, slate, plinth, amber } from './city.js'
import { motes, fire } from './effects.js'
const ebony = 0x181924,
  ruby = 0x831b26,
  blue = 0x11335b
const rand = rng(505)
export const treasures = [
  [
    'Гунгнир',
    'Копьё Одина',
    'Лезвие выдаёт тонкая световая нить. На древке видны три кольца, за которые копьё подвешивают над постаментом.',
  ],
  [
    'Ларец зим',
    'Святыня Йотунхейма',
    'Холод просачивается между металлическими пластинами. Даже под огнём жаровен грани ларца покрыты льдом.',
  ],
  [
    'Тессеракт',
    'Камень Пространства',
    'Свет будто уходит вглубь куба. Его грани остаются на месте, а синее свечение движется, как далёкая туманность.',
  ],
  [
    'Вечный огонь',
    'Пламя Муспельхейма',
    'Пламя не нуждается в топливе. В чаше оно поднимается сквозь золотую решётку и освещает зал медным светом.',
  ],
  [
    'Венец Суртура',
    'Печать Рагнарёка',
    'Своды венца повторяют раздвоенную вершину вулкана. По преданию, его встреча с Вечным огнём сулит Асгарду гибель.',
  ],
]
export const halls = group(),
  vault = group()
const objects = []
export const bases = []
function fixture(k, x, y, z, h, flames) {
  k.cyl(x, y + h * 0.3, z, 0.36 * h, 0.61 * h, 0x46322c, 0.61, 0.72, 10)
  k.cyl(x, y + h * 0.63, z, 0.235 * h, 0.27 * h, brass, 0.94, 1.56, 10)
  k.cyl(x, y + h * 0.82, z, 0.41 * h, 0.15 * h, lightGold, 0.99, 1, 10)
  for (let i = 0; i < 8; i++) {
    const a = (i * TAU) / 8
    k.part(
      'gem',
      x + h * 0.38 * sin(a),
      y + h * 0.89,
      z + h * 0.38 * cos(a),
      0.05 * h,
      0.18 * h,
      0.05 * h,
      gold,
      0.96,
    )
  }
  k.glow(x, y + h * 1.33, z, 4 * h, 3.7 * h, 0xf37828)
  flames.push([x, y + 0.745 * h, z, h * 1.02, h * 1.75])
}
function column(k, x, y, z, h, w = 1) {
  k.cyl(x, y + h * 0.46, z, w, h * 0.92, 0x444054, 0.6, 0.82, 16)
  for (let i = 0; i < 12; i++) {
    let a = (i * TAU) / 12
    k.cyl(
      x + sin(a) * 0.91 * w,
      y + h * 0.48,
      z + cos(a) * 0.91 * w,
      0.105 * w,
      h * 0.94,
      i % 2 ? brass : gold,
      0.94,
      1,
      8,
    )
  }
  for (const level of [0, 0.13, 0.86, 0.96]) {
    k.cyl(x, y + (level + 0.022) * h, z, 1.29 * w, h * 0.044, brass, 0.91, 1, 12)
    k.cyl(x, y + (level + 0.042) * h, z, 1.32 * w, h * 0.009, lightGold, 0.98, 1, 12, 0.15)
  }
  for (const a of [0, PI * 0.5, PI, 1.5 * PI]) {
    k.part(
      'gem',
      x + w * sin(a),
      y + h * 0.24,
      z + w * cos(a),
      0.186 * w,
      h * 0.123,
      0.186 * w,
      lightGold,
      1,
      0.17,
    )
  }
}
function arch(k, x, y, z, r, h, rot = 0) {
  for (const [f, c, d] of [
    [1.03, brass, 0.055],
    [1, lightGold, 0.013],
    [0.96, gold, 0.025],
    [0.919, lightGold, 0.009],
  ]) {
    k.part('arch/36/' + d, x, y, z, r * f, h * f, r * f, c, 1, 0.09, [0, rot, 0])
  }
}
function medallion(k, x, y, z, r, col = gold) {
  for (const size of [1, 0.82, 0.77, 0.4]) k.ring(x, y, z, r * size, 0.023, col, 1, [0, 0, 0], 0.19, 64)
  for (let i = 0; i < 32; i++) {
    const a = (i * TAU) / 32
    k.part(
      'gem',
      x + sin(a) * r * 0.6,
      y + cos(a) * r * 0.6,
      z,
      r * 0.031,
      i % 2 ? r * 0.176 : r * 0.348,
      0.13,
      lightGold,
      0.94,
      0.32,
      [0, 0, -a],
    )
  }
}
function hallRoom(parent, treasury) {
  const k = new Kit(parent),
    flames = []
  k.box(0, -0.37, 0, 36, 0.72, 64, ebony, 0.59)
  for (let i = -6; i <= 6; i++)
    for (let j = -11; j <= 11; j++) {
      k.box(i * 2.6, 0, j * 2.6, 2.58, 0.037, 2.58, (abs(i) + abs(j)) % 2 ? 0x23202e : 0x343047, 0.75)
    }
  k.box(0, 22, 0, 35, 1, 61, 0x2b2131, 0.38)
  for (let j = -3; j <= 3; j++) {
    const z = j * 9
    arch(k, 0, 13.3, z, 9.75, 7.7)
    k.box(0, 21.02, z, 31, 0.64, 0.85, brass, 0.88)
    for (const s of [-1, 1]) {
      column(k, s * 10.3, 0, z, 20.9, 1.05)
      k.box(s * 15.1, 10.6, z, 1.1, 21.7, 1.65, plinth, 0.23)
      if (j < 3) {
        const p = z + 4.5
        k.box(s * 15.93, 10.2, p, 0.81, 22, 9, treasury ? ebony : blue, 0.23, treasury ? 0 : 0.21)
        arch(k, s * 14.74, 12.6, p, 3.64, 5.37, PI / 2)
        for (let i = -3; i <= 3; i++) {
          const h = 16.5 - abs(i) * 0.94
          k.box(s * 15, 1 + h * 0.5, p + i * 0.86, 0.17, h, 0.122, gold, 0.98, 0.25)
          k.box(
            s * 15.33,
            2 + h * 0.37,
            p + i * 0.86,
            0.16,
            h * 0.62,
            0.57,
            treasury ? 0x6a4927 : 0x5499d1,
            0.07,
            treasury ? 0.19 : 1.16,
          )
        }
        if (!treasury) k.glow(s * 13, 10, p, 14, 21, 0x2b5579)
        k.box(s * 10.16, 13.24, p, 0.15, 7.76, 3.02, ruby, 0.3)
        k.box(s * 10.16, 9.38, p, 0.2, 0.18, 3.04, lightGold, 1, 0.15)
        for (const r of [-1, 1]) k.box(s * 10.17, 13.24, p + 1.38 * r, 0.2, 7.76, 0.058, gold, 1, 0.14)
        k.part('gem', s * 10.03, 13.36, p, 0.12, 2.05, 0.93, lightGold, 0.97, 0.22)
      }
      if (!treasury || abs(j) === 2) fixture(k, 6.6 * s, 0, z, 1.88, flames)
    }
  }
  for (const s of [-1, 1]) {
    k.box(0, 10.5, s * 29, 33, 21, 1, ebony, 0.21)
    for (let i = -7; i <= 7; i++) {
      let x = i * 1.82,
        h = 19.08 - abs(x) * 0.57
      k.box(x, h * 0.5, s * 28.37, 1.72, h, 0.2, treasury ? 0x503832 : 0x183c60, 0.3, 0.39)
      k.cyl(x + 0.89, h * 0.5, s * 28.08, 0.14, h, gold, 0.96, 1, 8)
    }
  }
  for (let z = -18; z <= 23; z += 9) {
    const h = 17.1
    k.cyl(0, 19.2, z, 0.125, 5, brass, 0.86, 1, 8)
    k.ring(0, h, z, 2.21, 0.079, brass, 0.97)
    k.ring(0, h + 0.43, z, 2.14, 0.028, lightGold, 0.99, undefined, 0.42)
    for (let i = 0; i < 12; i++) {
      let x = sin((i * PI) / 6) * 2.19,
        a = z + cos((i * PI) / 6) * 2.19
      k.part('gem', x, h + 0.4, a, 0.14, 0.59, 0.14, amber, 0.28, 1.22)
      if (i % 3 === 0) k.rod(v(x, h, a), v(0, 20.32, z), 0.053, gold, 0.91)
    }
    k.glow(0, h, z, 11, 9, 0x9a5725)
  }
  if (!treasury) throne(k, flames)
  else exhibits(k)
  k.flush()
  fire(parent, flames)
  motes(parent, 990, 25, 18, 51, 0.11, 0xffb256, 0.59)
}
function throne(k, flames) {
  for (let i = 0; i < 10; i++) {
    k.box(0, 0.163 + i * 0.323, -18 - i * 0.367, 17.68 - i * 0.59, 0.348, 11.46, plinth, 0.51)
    k.box(0, 0.294 + i * 0.323, -12.24 - i * 0.367, 17.7 - i * 0.59, 0.071, 0.087, gold, 0.99, 0.18)
    k.box(0, 0.355 + i * 0.323, -12.39 - i * 0.367, 4, 0.042, 0.52, ruby, 0.27)
    k.box(0, 0.173 + i * 0.323, -12.164 - i * 0.367, 4, 0.35, 0.075, ruby, 0.27)
  }
  k.box(0, 0.061, 7.45, 4.8, 0.087, 40, ruby, 0.22)
  for (let s of [-1, 1]) {
    for (let x of [1.88, 2.05, 2.31]) k.box(x * s, 0.121, 7.4, 0.054, 0.032, 39.92, lightGold, 0.96, 0.17)
    for (let i = -5; i <= 13; i++) {
      k.box(1.53 * s, 0.12, i * 2, 0.37, 0.032, 0.37, brass, 0.93, 0.25, [0, PI / 4, 0])
    }
    fixture(k, s * 4.91, 3.25, -17.47, 2.31, flames)
    column(k, s * 7.82, 0, -23, 19.8, 0.81)
  }
  medallion(k, 0, 10.87, -27.21, 8.92)
  for (let i = -8; i <= 8; i++) {
    let x = i * 0.379,
      h = 10.1 - abs(x) * 1.61
    k.cyl(x, 3.22 + h * 0.5, -22.87, 0.231, h, i % 2 ? brass : gold, 1, 0.68, 8)
    k.part('gem', x, 3.22 + h, -22.87, 0.22, 1.57, 0.22, lightGold, 1, 0.23)
  }
  k.box(0, 4.17, -21.54, 4.39, 1.83, 2.71, brass, 0.91)
  k.box(0, 5.15, -21.45, 3.64, 0.37, 2.42, ruby, 0.23)
  k.box(0, 7.41, -22.46, 3, 4.34, 0.39, ruby, 0.17)
  for (let j = -3; j <= 3; j++)
    for (let i = 0; i < 6; i++) {
      k.part('gem', j * 0.389, 5.72 + i * 0.65, -22.25, 0.118, 0.195, 0.088, gold, 0.89)
    }
  for (let j = -1; j <= 1; j++) {
    k.box(0, 4.41 + j * 0.371, -20.12, 4.33, 0.11, 0.06, lightGold, 0.94, 0.17)
  }
  for (let s of [-1, 1]) {
    k.box(s * 1.91, 5.62, -21.44, 0.74, 1.14, 3.02, gold, 0.96)
    k.part('gem', s * 1.91, 5.81, -19.91, 0.211, 0.379, 0.19, 0x4bbff1, 0.44, 0.98)
    for (let i = 0; i < 6; i++) {
      k.rod(
        v(s * (1.34 + i * 0.16), 3.24, -22.02),
        v(s * (2.06 + i * 0.52), 12.67 - i * 0.65, -22.27),
        0.299,
        lightGold,
        1,
        0.18,
        0,
        8,
      )
    }
  }
  k.part('gem', 0, 11.31, -22.38, 0.79, 1.76, 0.51, 0x2d9ce5, 0.52, 0.71)
  k.glow(0, 11.34, -21.83, 7, 7, 0x144367)
}
function exhibits(k) {
  medallion(k, 0, 10.21, -27.13, 8.11)
  for (let j = 0; j < 5; j++) {
    const a = (j - 2) * 0.585,
      r = 8.59
    const x = r * sin(a),
      z = 2.32 - r * cos(a)
    bases.push(v(x, 4.21, z))
    for (let u = 0; u <= 3; u++)
      k.cyl(x, u * 0.191 + 0.147, z, 2.53 - u * 0.211, 0.202, u % 2 ? slate : brass, 0.77, 1, 24)
    k.cyl(x, 1.27, z, 1.43, 1.03, blue, 0.55, 0.85, 16)
    k.cyl(x, 1.86, z, 1.66, 0.27, gold, 0.99, 1, 24)
    k.cyl(x, 2.05, z, 1.49, 0.16, 0x499aba, 0.16, 0.94, 32, 0.74)
    k.glow(x, 2.27, z, 5.22, 2.05, 0x225774)
    k.ring(x, 0.041, z, 3.09, 0.018, gold, 1, undefined, 0.44)
    for (let u = 0; u < 12; u++) {
      k.cyl(
        x + 1.41 * sin((u * PI) / 6),
        1.26,
        z + 1.41 * cos((u * PI) / 6),
        0.076,
        1.19,
        lightGold,
        0.96,
        1,
        8,
      )
    }
    const holder = group(vault),
      b = new Kit(holder)
    holder.position.copy(bases[j])
    objects.push(holder)
    if (j === 0) {
      b.cyl(0, -0.21, 0, 0.084, 4.45, brass, 0.96, 1, 12)
      b.part('gem', 0, 2.12, 0, 0.338, 0.994, 0.164, lightGold, 0.89, 0.29)
      b.part('gem', 0, -2.39, 0, 0.16, 0.46, 0.16, lightGold, 0.95)
      for (let y of [0.63, 0.79, 1]) b.ring(0, y, 0, 0.19, 0.12, lightGold, 1, undefined, 0.54, 16)
      b.box(0, 2.03, 0.124, 0.055, 1.81, 0.05, 0x64f8ff, 0.45, 1.21)
      holder.rotation.z = -0.69
    }
    if (j === 1) {
      b.box(0, 0, 0, 3.09, 1.61, 1.84, blue, 0.66, 0.22)
      for (let i = -5; i <= 5; i++) b.box(i * 0.279, 0, 0, 0.092, 1.65, 1.87, 0x6edfff, 0.67, 0.8)
      for (const s of [-1, 1]) {
        b.box(0, 0.817 * s, 0, 3.29, 0.17, 1.99, 0x7eafb5, 0.92, 0.21)
        b.box(1.53 * s, 0, 0, 0.14, 1.76, 1.97, 0x7eafb5, 0.98)
        b.part('gem', 0, 0, s * 0.98, 0.59, 0.77, 0.19, 0x33a9dd, 0.25, 0.88)
      }
    }
    if (j === 2) {
      b.box(0, 0, 0, 2, 2, 2, 0x0848bd, 0.33, 0.81)
      for (let i = 0; i < 3; i++)
        for (let s of [-1, 1])
          for (let t of [-1, 1]) {
            let pos = [s, t]
            pos.splice(i, 0, 0)
            let dims = [0.043, 0.043]
            dims.splice(i, 0, 2.04)
            b.box(...pos, ...dims, 0x63f6ff, 0.61, 1.4)
          }
      for (let s of [-1, 1]) {
        b.glow(0, 0, s * 1.098, 3.43, 3.43, 0x39ffff)
        b.glow(s * 1.098, 0, 0, 3.43, 3.43, 0x39ffff)
      }
      b.glow(0, 0, 0, 8, 8, 0x176eff)
      holder.rotation.x = 0.57
      holder.rotation.z = 0.68
    }
    if (j === 3) {
      b.cyl(0, -0.63, 0, 0.72, 0.97, brass, 0.98, 2, 16)
      b.ring(0, -0.12, 0, 1.44, 0.065, lightGold, 1)
      for (let i = 0; i < 12; i++)
        b.part(
          'gem',
          1.44 * sin((i * PI) / 6),
          -0.07,
          1.44 * cos((i * PI) / 6),
          0.111,
          0.537,
          0.111,
          lightGold,
          0.97,
        )
      b.glow(0, 0.78, 0, 6, 6, 0xff5422)
      fire(holder, [
        [0, -0.6, 0, 3.4, 4.1],
        [0.5, -0.27, 0.35, 1.45, 2.15],
      ])
    }
    if (j === 4) {
      for (let i = 0; i < 3; i++)
        b.ring(
          0,
          -0.55 + i * 0.27,
          0,
          1.16,
          0.136,
          i % 2 ? 0xdf460f : ebony,
          0.74,
          undefined,
          i % 2 ? 0.73 : 0,
        )
      for (let i = 0; i < 12; i++) {
        let a = (i * PI) / 6
        b.part('gem', sin(a) * 1.12, 0.06, cos(a) * 1.12, 0.25, 0.827, 0.293, brass, 0.9)
      }
      for (let s of [-1, 1]) {
        b.rod(v(s * 1.01, -0.32, 0), v(s * 1.92, 1.01, 0), 0.46, plinth, 0.74, 0, 0.64, 8)
        b.rod(v(s * 1.92, 1.01, 0), v(s * 1.53, 2.44, 0), 0.306, brass, 0.86, 0.16, 0, 8)
      }
      b.glow(0, 0.41, 0, 5.6, 4.5, 0xd9300e)
    }
    b.flush()
  }
}
export function buildPalace() {
  hallRoom(halls, false)
  hallRoom(vault, true)
  halls.visible = vault.visible = false
}
export function artifacts(t) {
  objects.forEach((o, j) => {
    o.position.y = bases[j].y + 0.179 * sin(t * 1.19 + j)
    o.rotation.y = t * 0.38 + j * 0.82
  })
}
