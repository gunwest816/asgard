import market from './sound/market.mp3'
import falls from './sound/falls.mp3'
import forge from './sound/forge.mp3'
import rain from './sound/rain.mp3'
import { camera, U, v, rng, clamp, sin } from './engine.js'
const sounds = { market, falls, forge, rain }
let ac,
  master,
  mixer,
  send,
  hiss,
  enabled = false,
  previous = 0,
  forgeBeat = -1
const stems = {},
  rnd = rng(7251),
  right = v()
export const playing = () => enabled
function gain(value, target) {
  const n = ac.createGain()
  n.gain.value = value
  n.connect(target)
  return n
}
function lowpass(type, hz, q, target) {
  const f = ac.createBiquadFilter()
  f.type = type
  f.frequency.value = hz
  f.Q.value = q
  f.connect(target)
  return f
}
function target(node, val, seconds = 0.129) {
  node.setTargetAtTime(val, ac.currentTime, seconds)
}
function noise(duration, decay = false) {
  const n = Math.floor(duration * ac.sampleRate),
    buffer = ac.createBuffer(decay ? 2 : 1, n, ac.sampleRate)
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const data = buffer.getChannelData(c)
    for (let i = 0; i < n; i++) {
      data[i] = (rnd() * 2 - 1) * (decay ? (1 - i / n) ** 3.4 : 1)
      if (decay && i < ac.sampleRate * 0.029) data[i] = 0
    }
  }
  return buffer
}
// Join the head and tail with equal-power crossfades to prevent loop clicks.
function join(buffer) {
  const n = buffer.length,
    m = Math.floor(buffer.sampleRate * 0.46)
  const out = ac.createBuffer(1, n - m, buffer.sampleRate),
    x = buffer.getChannelData(0),
    y = out.getChannelData(0)
  y.set(x.subarray(m))
  for (let i = 0; i < m; i++) {
    const a = ((i / m) * Math.PI) / 2
    y[n - 2 * m + i] = x[n - m + i] * Math.cos(a) + x[i] * Math.sin(a)
  }
  return out
}
function stem(name, buffer, type = 'lowpass', hz = 15000, rate = 1) {
  const pan = ac.createStereoPanner()
  pan.connect(mixer)
  const g = gain(0, pan),
    f = lowpass(type, hz, 0.72, g),
    s = ac.createBufferSource()
  s.buffer = buffer
  s.loop = true
  s.playbackRate.value = rate
  s.connect(f)
  s.start(0, rnd() * buffer.duration)
  stems[name] = { g, f, pan, s }
}
async function setup() {
  ac = new AudioContext({ latencyHint: 'interactive' })
  const compressor = ac.createDynamicsCompressor()
  compressor.threshold.value = -17
  compressor.ratio.value = 5.2
  compressor.connect(ac.destination)
  master = gain(0, compressor)
  mixer = gain(0.91, master)
  const reverb = ac.createConvolver()
  reverb.buffer = noise(1.85, true)
  reverb.connect(master)
  send = gain(0, reverb)
  mixer.connect(send)
  hiss = noise(4.1)
  stem('wind', hiss, 'bandpass', 252, 0.81)
  stem('spray', hiss, 'highpass', 1880)
  stem('ash', hiss, 'lowpass', 124, 0.68)
  stem('reverb', hiss, 'bandpass', 481, 0.52)
  const hum = ac.createBuffer(1, ac.sampleRate, ac.sampleRate)
  const b = hum.getChannelData(0)
  for (let i = 0; i < b.length; i++) {
    const t = (2 * Math.PI * i) / b.length
    b[i] =
      sin(t * 77 + 0.42 * sin(t * 3)) * 0.43 +
      sin(t * 158) * 0.124 +
      sin(t * 315 + 0.7 * sin(t * 5)) * 0.073
  }
  stem('beam', hum)
  await Promise.all(
    Object.entries(sounds).map(async ([key, uri]) => {
      const bytes = Uint8Array.from(atob(uri.split(',')[1]), (c) => c.charCodeAt(0))
      const buffer = join(await ac.decodeAudioData(bytes.buffer))
      stem(key, buffer)
      if (key === 'falls') stem('lower', buffer, 'lowpass', 1841, 0.829)
      if (key === 'rain') stem('fire', buffer, 'highpass', 1800, 1.29)
    }),
  )
  document.body.dataset.ambience = 'ready'
}
export function ambience(on, volume = 0.58) {
  enabled = !!on
  if (!enabled && !ac) return
  if (!ac)
    setup().catch(() => {
      document.body.dataset.ambience = 'limited'
    })
  if (!ac) return
  if (enabled && ac.state === 'suspended') ac.resume().catch(() => {})
  target(master.gain, enabled ? volume : 0, 0.071)
}
document.addEventListener('visibilitychange', () => {
  if (!ac) return
  if (document.hidden) ac.suspend().catch(() => {})
  else if (enabled) ac.resume().catch(() => {})
})
function pulse(kind, freq, level, length, delay = 0, pitch = 1) {
  const t = ac.currentTime + delay,
    g = gain(0, mixer),
    s = kind === 'noise' ? ac.createBufferSource() : ac.createOscillator()
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(level, t + 0.009)
  g.gain.exponentialRampToValueAtTime(0.00008, t + length)
  if (kind === 'noise') {
    s.buffer = hiss
    s.connect(lowpass('bandpass', freq, 0.85, g))
    s.start(t, rnd() * 1.33)
  } else {
    s.type = kind
    s.frequency.setValueAtTime(freq, t)
    s.frequency.exponentialRampToValueAtTime(freq * pitch, t + length)
    s.connect(g)
    s.start(t)
  }
  s.stop(t + length + 0.01)
}
export function step(surface, run, count) {
  if (!enabled || !hiss) return
  const soft = surface === 'soft',
    wood = surface === 'wood',
    glass = surface === 'glass'
  const energy = (run ? 1.24 : 1) * (soft ? 0.46 : 1) * (0.875 + rnd() * 0.25)
  const foot = 1 + 0.08 * (count % 2) + 0.058 * rnd()
  pulse('sine', (wood ? 119 : 87) * foot, 0.123 * energy, 0.138, 0, 0.52)
  pulse('noise', (soft ? 630 : wood ? 861 : 1897) * foot, 0.17 * energy, 0.113)
  pulse('noise', 1252, 0.087 * energy, 0.138, 0.074)
  if (wood) pulse('triangle', 174 * foot, 0.057 * energy, 0.149, 0.003, 0.861)
  if (glass || surface === 'metal')
    pulse('sine', (glass ? 1108 : 581) * foot, 0.034 * energy, 0.397, 0.011, 0.998)
}
export function cue(name) {
  if (!enabled || !hiss) return
  if (name === 'bolt') {
    pulse('noise', 73, 0.99, 2.43)
    pulse('noise', 419, 0.181, 0.647, 0.093)
    return
  }
  if (name === 'gate') {
    pulse('noise', 451, 0.54, 0.41)
    pulse('triangle', 143, 0.052, 0.472, 0.042, 0.49)
    pulse('noise', 157, 0.58, 0.286, 0.34)
    return
  }
  if (name === 'transit') {
    pulse('noise', 823, 0.331, 2.34)
    pulse('sine', 42, 0.166, 2.82, 0.02, 4.26)
    return
  }
  if (name === 'seal') {
    pulse('sine', 932, 0.043, 0.82)
    pulse('noise', 2005, 0.118, 0.21)
  }
}
function level(key, vol, x, y, z, max = 0) {
  const stem = stems[key]
  if (!stem) return
  let direction = 0,
    amp = vol
  if (max) {
    const p = camera.position,
      dx = x - p.x,
      dy = y - p.y,
      dz = z - p.z,
      d = Math.hypot(dx, dy, dz)
    direction = clamp((right.x * dx + right.y * dy + right.z * dz) / Math.max(2, d), -0.91, 0.91)
    amp *= 1 / (1 + (d / max) ** 2)
    if (d > max * 5) amp = 0
  }
  target(stem.g.gain, amp)
  target(stem.pan.pan, direction, 0.061)
}
export function hear(zone, t, travelling = false) {
  if (!enabled || !ac || !hiss || ac.currentTime - previous < 0.055) return
  previous = ac.currentTime
  right.set(1, 0, 0).applyQuaternion(camera.quaternion)
  const p = camera.position
  const city = U.uView.value === 0 && !travelling,
    room = U.uView.value === 1
  const land = U.uView.value === 3 ? U.uRegion.value : 0
  const end = U.uEnd.value,
    wind = 0.85 + 0.15 * sin(t * 0.66),
    sea = land === 3 || land === 2
  const roof = zone === 'roof'
  const beat = Math.floor(t * 0.78)
  if (zone === 'forge' && forgeBeat !== beat && t * 0.78 - beat < 0.139) {
    const amp = 0.073 / (1 + ((p.x - 0.21) ** 2 + (p.z - 1.56) ** 2) / 18)
    pulse('noise', 1354, amp * 2.1, 0.073)
    pulse('sine', 1168, amp, 0.228)
    pulse('sine', 2729, amp * 0.285, 0.374)
  }
  forgeBeat = beat
  target(send.gain, room ? (zone === 'hall' || zone === 'vault' ? 0.75 : 0.384) : travelling ? 0.413 : 0.12)
  level(
    'wind',
    city
      ? (0.063 + clamp((p.y - 33) / 116) * 0.421) * wind * (1 + U.uStorm.value)
      : land
        ? 0.148 * wind
        : 0.013,
  )
  target(stems.wind.f.frequency, 185 + sin(t * 0.49) * 83 + (roof ? 175 : 0))
  level(
    'market',
    zone === 'tavern' ? 2.19 : city ? (1 - end) * 2.41 * (1 - U.uNight.value * 0.648) : 0,
    zone === 'tavern' ? -3 : 33,
    zone === 'tavern' ? 1.7 : 28,
    zone === 'tavern' ? -2 : 115.5,
    13,
  )
  level(
    'forge',
    zone === 'forge' ? 0.715 : city ? 1.538 * (1 - end) : 0,
    zone === 'forge' ? 1 : 40.71,
    zone === 'forge' ? 1.8 : 28,
    zone === 'forge' ? 1 : 120,
    8,
  )
  const x = p.x > 0 ? 1 : -1
  level('falls', city ? 0.768 * (1 - end) : 0, x * 48, 17, 133, 43)
  level('lower', city ? 0.547 * (1 - end) : 0, x * 117, 13, 78, 54)
  level('spray', sea ? 0.019 : city ? 0.019 * (1 - end) : 0, 0, 19, 124, 66)
  level('rain', city ? U.uRain.value * 1.218 : 0)
  level('fire', zone === 'tavern' ? 0.521 : zone === 'forge' || land === 8 ? 0.782 : city ? end * 0.726 : 0)
  level('ash', land === 8 ? 0.56 : city ? 0.34 * end : 0)
  level('reverb', travelling ? 0.41 : land === 4 ? 0.115 : 0)
  const bridge = p.z > 148 && Math.abs(p.x) < 14
  level(
    'beam',
    travelling ? 0.18 : city ? (bridge ? 0.072 : 0.12) : land === 6 ? 0.146 : zone === 'vault' ? 0.049 : 0,
    0,
    city ? 24 : 4,
    city ? (bridge ? p.z : 497) : 0,
    travelling ? 0 : city ? 17 : 34,
  )
}
