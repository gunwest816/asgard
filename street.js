import { v, PI, sin, rng } from './engine.js'
const gold = 0xe1a653,
  wood = 0x8a472b,
  bright = 0xffda79,
  stone = 0x958276,
  dark = 0x262638,
  glow = 0xffae4c
export function market(k) {
  const r = rng(428)
  const lane = 115.5
  // A series of arcaded workshops following the outer terrace.
  for (let j = 0; j < 31; j++) {
    const x = 17 + j * 1.34
    for (let i = 0; i < 7; i++) {
      k.box(x, 26.331, lane + (i - 3) * 1.41, 1.317, 0.172, 1.39, (j + i) % 2 ? 0x94746b : 0x705869, 0.36)
    }
    for (const side of [-1, 1]) {
      k.box(x, 26.43, lane + side * 3.66, 1.347, 0.059, 0.12, gold, 0.97, 0.11)
      k.box(x, 26.449, lane + side * 0.394, 1.347, 0.063, 0.076, gold, 0.94)
    }
    if (j % 2 === 1) k.box(x, 26.46, lane, 0.482, 0.058, 0.482, gold, 0.92, 0.16, [0, PI / 4, 0])
  }
  for (let side of [-1, 1]) {
    for (let j = 0; j < 6; j++) {
      const x = 22.95 + 5.92 * j,
        z = lane + side * 7.57,
        face = z - side * 2.94
      const h = 8 + r() * 6.34,
        base = 26.2
      const paint = [0x8c3240, 0x156171, 0xb8592a, 0x334776][(j + (side + 1)) % 4]
      const c = [0xc99365, 0x885144, 0xdfb37c][j % 3]
      k.collapse(x, 26, z, 0.22 + j * 0.052)
      k.box(x, base + h * 0.5, z, 5.72, h, 5.69, c, 0.22)
      for (let q of [4.63, h - 0.65]) {
        k.box(x, base + q, z, 5.93, 0.54, 6.06, wood, 0.37)
        k.box(x, base + q + 0.23, z, 5.99, 0.128, 6.092, gold, 0.91)
      }
      for (let s of [-1, 1]) {
        const xx = x + s * 2.55
        k.cyl(xx, base + 2.24, face, 0.211, 4.48, stone, 0.31, 1, 8)
        k.cyl(xx, base + 0.344, face, 0.34, 0.688, wood, 0.31, 1, 8)
        k.cyl(xx, base + 4.1, face, 0.381, 0.42, gold, 0.85, 1, 8)
        k.box(xx, base + 4.43, face - side * 1.12, 0.13, 0.14, 2.4, wood, 0.55)
        k.rod(v(xx, base + 3.56, face), v(xx, base + 4.47, face - side * 1.94), 0.084, gold, 0.91)
        k.rod(
          v(xx, base + 4.37, face - side * 1.89),
          v(xx, base + 3.81, face - side * 1.89),
          0.035,
          wood,
          0.87,
        )
        k.part('gem', xx, base + 3.52, face - side * 1.89, 0.19, 0.35, 0.19, glow, 0.64, 0.96)
        k.glow(xx, base + 3.51, face - side * 1.95, 2.41, 2.74, 0xed7e27)
        k.box(x + s * 1.11, base + 6.19, face, 1.3, 1.94, 0.2, dark, 0.35)
        for (let i = -1; i <= 1; i++)
          k.box(
            x + s * 1.11 + i * 0.38,
            base + 6.16,
            face - side * 0.138,
            0.28,
            1.65,
            0.045,
            glow,
            0.23,
            0.583,
          )
        k.part('arch/14/.1', x + s * 1.11, base + 7.1, face, 0.77, 0.75, 0.73, gold, 0.96)
      }
      if ((j === 1 && side === -1) || (j === 3 && side === 1)) {
        k.box(x, base + 1.96, face, 4.38, 3.91, 0.17, 0x181924, 0.34)
        k.box(x, base + 4.18, face - side * 0.21, 4.73, 0.27, 0.65, gold, 0.91, 0.2)
        k.cyl(x, base + h + 1.46, z, 4.19, 3.9, paint, 0.72, 0, 4, 0, 0, [0, PI / 4, 0])
        if (side === 1) k.cyl(x + 1.43, base + h + 2.79, z, 0.48, 6.15, 0x464052, 0.21, 1, 8)
        continue
      }
      k.box(x, base + 1.89, face, 4.12, 3.18, 0.15, dark, 0.32)
      for (let b = -3; b <= 3; b++) {
        k.box(
          x + b * 0.578,
          base + 2.39,
          face - side * 0.1,
          0.559,
          1.92,
          0.084,
          (b + j) % 3 ? 0xa15d36 : wood,
          0.19,
          0.13,
        )
      }
      for (const y of [1.82, 2.94, 3.4]) {
        k.box(x, base + y, face - side * 0.167, 4.21, 0.112, 0.08, 0x513129, 0.22)
        for (const s of [-1, 1])
          k.box(x + 1.89 * s, base + y, face - side * 0.226, 0.092, 0.092, 0.045, bright, 0.84)
      }
      k.box(x, base + 1, face - side * 0.84, 4, 0.98, 1.52, wood, 0.37)
      for (const y of [0.58, 1.348]) k.box(x, base + y, face - side * 1.617, 4.04, 0.056, 0.085, gold, 0.8)
      for (let b = -2; b <= 2; b++) {
        k.box(x + b * 0.78, base + 0.953, face - side * 1.618, 0.069, 0.714, 0.078, 0x513129, 0.19)
        k.box(x + b * 0.78, base + 0.953, face - side * 1.674, 0.115, 0.115, 0.037, bright, 0.91, 0.06, [
          0,
          0,
          PI / 4,
        ])
      }
      k.box(x, base + 1.5, face - side * 0.86, 4.27, 0.15, 1.67, stone, 0.47)
      for (let b = 0; b < 9; b++) {
        let xx = x + (b - 4) * 0.58
        k.box(xx, base + 4.63, face - side * 1.098, 0.58, 0.098, 2.58, b % 2 ? paint : 0xe6b879, 0.14, 0, [
          -side * 0.27,
          0,
          0,
        ])
        k.box(xx, base + 4.14, face - side * 2.339, 0.58, 0.36, 0.099, b % 2 ? paint : 0xe6b879, 0.12)
      }
      for (let b = 0; b < 6; b++) {
        const xx = x + (b - 2.5) * 0.545,
          zz = face - side * (0.71 + r() * 0.55)
        let height = 0.22 + r() * 0.41
        const jar = (b + j) % 3
        const body = jar === 0 ? gold : jar === 1 ? 0x23667a : 0x885144
        const rad = jar === 0 ? 0.144 : 0.117
        k.cyl(
          xx,
          base + 1.579 + height * 0.267,
          zz,
          rad,
          height * 0.534,
          body,
          jar === 0 ? 0.84 : 0.44,
          1.39,
          12,
        )
        k.cyl(
          xx,
          base + 1.579 + height * 0.767,
          zz,
          rad * 1.39,
          height * 0.466,
          body,
          jar === 0 ? 0.84 : 0.44,
          0.673,
          12,
        )
        k.cyl(xx, base + 1.579 + height * 0.535, zz, rad * 1.415, 0.035, bright, 0.97, 1, 12)
        k.cyl(xx, base + 1.59 + height, zz, rad * 0.74, 0.092, gold, 0.96, 0.91, 12)
        k.cyl(xx, base + 1.642 + height, zz, rad * 0.88, 0.031, bright, 0.96, 0.97, 12)
      }
      k.cyl(x, base + h + 1.46, z, 4.19, 3.9, paint, 0.72, 0, 4, 0, 0, [0, PI / 4, 0])
      k.cyl(x, base + h + 3.52, z, 0.126, 2.426, gold, 0.98, 0, 8)
    }
  }
  k.collapse()
  for (let j = 0; j < 4; j++) {
    let x = 26.1 + j * 6.42,
      base = 34 + sin(j * 3) * 0.53
    k.rod(v(x, base, lane - 5.22), v(x, base, lane + 5.22), 0.037, gold, 0.97)
    for (let q = -4; q <= 4; q++) {
      k.part(
        'gem',
        x,
        base - 0.41,
        lane + q * 0.984,
        0.045,
        0.64,
        0.41,
        q % 2 ? 0xa0283b : 0x225669,
        0.29,
        0.16,
      )
      k.part('gem', x + 0.048, base - 0.55, lane + q * 0.984, 0.049, 0.226, 0.11, bright, 0.96, 0.21)
    }
  }
  const x = 56.3
  k.cyl(x, 26.67, lane, 2.3, 0.73, stone, 0.48, 1, 16)
  k.cyl(x, 27.14, lane, 2.35, 0.25, gold, 0.91, 1, 16)
  k.cyl(x, 27.29, lane, 2.18, 0.057, 0x3e9da3, 0.76, 1, 22, 0.41)
  k.cyl(x, 28.38, lane, 0.87, 2.21, 0xba8140, 0.92, 0.32, 12)
  for (let i = 0; i < 3; i++)
    k.ring(x, 30.97, lane, 1.76 - i * 0.328, 0.052, bright, 0.97, [0.4 * i, PI * 0.5 + i * 0.62, 0], 0.22)
  k.part('gem', x, 31, lane, 0.41, 1.23, 0.41, 0x55cce9, 0.88, 0.64)
  k.glow(x, 31, lane, 6, 6, 0x246488)
}
