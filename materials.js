import * as T from 'three'
import wall from './materials/seaworn_stone_tiles.jpg'
import tile from './materials/sandstone_blocks_04.jpg'
import marble from './materials/marble_rock_01.jpg'
import cliff from './materials/marble_cliff_06.jpg'
import timber from './materials/fine_grained_wood.jpg'
import velvet from './materials/quatrefoil_jacquard_fabric.jpg'
import slate from './materials/roof_slates_03.jpg'
import bronze from './materials/metal_plate_02.jpg'
import rock from './materials/rock_face_03.jpg'

const sheets = [wall, tile, marble, cliff, timber, velvet, slate, bronze, rock]
const WALL = 0,
  TILE = 1,
  MARBLE = 2,
  CLIFF = 3,
  WOOD = 4,
  FABRIC = 5,
  ROOF = 6,
  METAL = 7,
  ROCK = 8
const rolls = new Set([
  0x831b26, 0x8c2730, 0x97342e, 0x8c3240, 0x156171, 0xb8592a, 0x334776, 0xa0283b, 0x225669, 0xe6b879,
])
const timberColors = new Set([
  0x8a472b, 0xa15d36, 0x382823, 0x48352c, 0x513129, 0x995838, 0x4f3132, 0x5d3522, 0x4c3333, 0x875439,
  0x87624a, 0x423538,
])
const tileColors = new Set([0x94746b, 0x705869, 0x958276, 0xe6b78b, 0xb27d54, 0xa27037])
const marbleColors = new Set([
  0x181924, 0x23202e, 0x343047, 0x444054, 0x11335b, 0x2b2131, 0x093552, 0x183c60, 0x262638, 0x503832,
  0x3e9da3,
])
const glaze = new Set([0x23667a, 0x41495c])
const coarse = new Set([0x464052, 0x374153, 0x39222c, 0x552827, 0x4e6065, 0x405b4c, 0x231d34])
// The tile pitch is expressed in scene units, independent of object scale.
export function materialData(kind, color, metal, lit, w, h, d) {
  let layer = MARBLE,
    pitch = 4.8,
    amount = 1
  if (kind === 'glow') return [0, 1, 0, 0]
  const shape =
    kind === 'box'
      ? 0
      : kind.startsWith('c/')
        ? 1
        : kind.startsWith('t/') || kind.startsWith('arch/')
          ? 2
          : 3
  if (lit < 0) {
    layer = WALL
    pitch = Math.min(14, Math.max(6.5, w * 1.26))
  } else if (rolls.has(color) && kind !== 'gem') {
    layer = FABRIC
    pitch = color === 0x831b26 ? 2.4 : 2
    if (shape === 1 && kind.split('/')[2] === '0') {
      layer = ROOF
      pitch = 6.6
    }
  } else if (timberColors.has(color)) {
    layer = WOOD
    pitch = 2.31
  } else if (marbleColors.has(color) || (color === 0x514853 && w < 36)) {
    layer = MARBLE
    pitch = w < 13 ? 5.7 : 8.4
  } else if (glaze.has(color)) {
    layer = ROOF
    pitch = 6
  } else if (metal > 0.63) {
    layer = METAL
    pitch = Math.min(7.8, Math.max(1.28, Math.max(w, h, d) * 0.34))
  } else if (tileColors.has(color)) {
    layer = TILE
    pitch = w > 12 ? 5.4 : 3.36
  } else if (
    color === 0x514853 ||
    color === 0xc99365 ||
    color === 0x885144 ||
    color === 0xdfb37c ||
    color === 0x293649
  ) {
    layer = WALL
    pitch = w > 15 ? 13 : 6.6
  } else if (coarse.has(color) || kind === 'stone') {
    layer = ROCK
    pitch = Math.max(4, Math.min(w * 1.2, 22))
  } else if (kind === 'gem') {
    layer = CLIFF
    pitch = Math.max(1.35, h * 0.86)
    amount = 0.6
  } else if (w > 5) {
    layer = TILE
    pitch = 6
  }
  if (lit > 0.5) amount *= 0.24
  if (kind === 'stone' && w < 4.6) amount *= 0.71
  return [layer, 1 / pitch, shape, amount]
}

export const mapUniforms = { uSurface: { value: null }, uDetail: { value: 1 } }
let version = 0
export async function readSurfaces(quality) {
  const serial = ++version
  const sourceSize = 768
  const width = quality === 0 ? sourceSize / 2 : sourceSize
  if (mapUniforms.uSurface.value?.image.width === width) {
    mapUniforms.uSurface.value.anisotropy = quality === 2 ? 4 : quality === 1 ? 2 : 1
    mapUniforms.uSurface.value.needsUpdate = true
    return
  }
  const canvas = document.createElement('canvas')
  canvas.width = sourceSize
  canvas.height = width + sourceSize / 4
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  const stride = width * width * 4
  const packed = new Uint8Array(stride * sheets.length)
  for (let layer = 0; layer < sheets.length; layer++) {
    const image = new Image()
    image.src = sheets[layer]
    await image.decode()
    if (serial !== version) return
    ctx.drawImage(image, 0, 0, sourceSize, sourceSize, 0, 0, width, width)
    // Each row of the packed strip holds two rows of the roughness map.
    // Keep it at native resolution even when downsampling the normal map.
    ctx.drawImage(image, 0, sourceSize, sourceSize, sourceSize / 4, 0, width, sourceSize, sourceSize / 4)
    const bytes = ctx.getImageData(0, 0, width, width).data
    const roughness = ctx.getImageData(0, width, sourceSize, sourceSize / 4).data
    const shift = width === sourceSize ? 1 : 0
    const start = layer * stride
    for (let y = 0; y < width; y++) {
      const src = (width - y - 1) * width * 4
      const rough = ((width - 1 - y) >> shift) * sourceSize * 2
      for (let x = 0, j = src, i = start + y * width * 4; x < width; x++, j += 4, i += 4) {
        packed[i] = bytes[j]
        packed[i + 1] = bytes[j + 1]
        packed[i + 2] = bytes[j + 2]
        packed[i + 3] = roughness[rough + (x >> shift) * 4]
      }
    }
  }
  const map = new T.DataArrayTexture(packed, width, width, sheets.length)
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = quality === 2 ? 4 : quality === 1 ? 2 : 1
  map.generateMipmaps = true
  map.needsUpdate = true
  const previous = mapUniforms.uSurface.value
  mapUniforms.uSurface.value = map
  previous?.dispose()
}
export const surfaceHeader = `
uniform highp sampler2DArray uSurface;
uniform float uDetail;
vec4 sampleSurface(vec2 p, float layer) {
 return texture(uSurface,vec3(p,layer));
}
`
