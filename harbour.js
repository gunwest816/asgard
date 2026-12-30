import { T, U, TAU, PI, v, group, shader, mesh, Kit, rng, sin, cos, clamp } from './engine.js'
import { city, brass, gold, lightGold, slate, ivory } from './city.js'
import { surfaceHeader } from './materials.js'
const festival = group(city),
  ruins = group(city),
  ships = [],
  shards = [],
  r = rng(7325)
ruins.visible = false
const sides = [-1, 1],
  jade = 0x18496d,
  oak = 0x875439
const fabric = shader(
  `
 varying vec2 st;varying vec3 wp;uniform float kind;
 void main(){
   st=uv;
   vec3 p=position;
   float time=uTime*(2.4+1.71*uStorm)+modelMatrix[3].x*.44;
   if(kind>.5){
     float fold=sin(st.x*3.14159)*sin(st.y*3.14159);
     p.z+=fold*(.31+.057*sin(time+9.*st.y));
     p.x*=1.-.64*st.y*st.y;
     p.x+=.14*st.y;
   }else{
     float loose=1.-st.y;
     p.z+=loose*(.156*sin(st.x*5.+time+st.y*4.)+.164*sin(st.y*5.65-time))*(1.+.33*uStorm);
     p.x+=loose*loose*.173*sin(time*.55);
     p.y+=.138*abs(st.x-.5)*loose;
   }
   wp=(modelMatrix*vec4(p,1.)).xyz;
   gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
 }`,
  surfaceHeader +
    `
 varying vec2 st;varying vec3 wp;uniform float kind;
 void main(){
   vec2 d=abs(st-.5)*vec2(1.,1.46);
   float edge=min(.5-d.x,min(st.y,1.-st.y));
   float band=min(abs(edge-.035),abs(edge-.071));
   float seal=min(abs(d.x+d.y-.28),abs(d.x+d.y-.184));
   seal=min(seal,abs(d.x-.05)+max(0.,d.y-.35));
   float ink=1.-smoothstep(.006,.015+fwidth(st.y),min(band,seal));
   vec3 n=normalize(cross(dFdx(wp),dFdy(wp)));
   vec3 dye=kind>.5?vec3(.105,.328,.447):vec3(.626,.045,.106);
   vec3 cloth=mix(dye,vec3(1.203,.854,.344),ink);
   vec4 tex=sampleSurface(st*vec2(1.,1.86),5.);
   cloth*=(.74+.55*tex.b)*(.653+.441*abs(dot(n,uSun)));
   cloth*=mix(vec3(1.),vec3(.461,.56,.877),uNight);
   gl_FragColor=vec4(fogged(cloth,wp),1.);
 }`,
  { side: T.DoubleSide },
  { kind: { value: 0 } },
)
const sail = fabric.clone()
sail.uniforms = { ...fabric.uniforms, kind: { value: 1 } }
const linen = new T.PlaneGeometry(1, 1, 10, 16)
function hang(parent, x, y, z, w, h, angle, ship = false) {
  const cloth = mesh(parent, linen, ship ? sail : fabric, x, y, z)
  cloth.rotation.y = angle
  cloth.scale.set(w, h, Math.min(w, h))
}
function vessel() {
  const boat = group(festival),
    k = new Kit(boat)
  // Bow and stern rise out of a narrow keel. Every cross section has a deck and two gunwales.
  const line = (z) => {
    const t = Math.abs(z / 9.22)
    return { w: 0.19 + 2.432 * (1 - t ** 2), y: 0.12 + 1.78 * t ** 3 }
  }
  for (let j = -9; j <= 9; j++) {
    const { w, y } = line(j)
    k.box(0, y, j, w * 2, 0.243, 1.033, oak, 0.28)
    k.box(0, y - 0.286, j, w * 1.79, 0.34, 1.071, jade, 0.713)
    k.box(0, y - 0.627, j, w * 1.32, 0.419, 1.092, brass, 0.967)
    for (const s of sides) {
      k.box(s * (w - 0.15), y - 0.42, j, 0.245, 1.23, 1.135, 0x513129, 0.187, 0, [0, 0, -s * 0.666])
      k.box(s * w, y + 0.167, j, 0.217, 0.222, 1.135, lightGold, 0.984, 0.127)
      if (j % 2 === 0) {
        k.cyl(w * s, y + 0.528, j, 0.05, 0.783, gold, 0.91, 1, 7)
        k.ring((w + 0.086) * s, y - 0.153, j, 0.309, 0.18, lightGold, 0.878, [0, PI / 2, 0], 0.192, 12)
        k.part('gem', (w + 0.163) * s, y - 0.153, j, 0.174, 0.25, 0.237, 0x43cff9, 0.71, 1.22)
      }
      if (j < 9) {
        const next = line(j + 1)
        k.rod(v(s * w, y + 0.863, j), v(s * next.w, next.y + 0.863, j + 1), 0.075, gold, 0.94)
      }
    }
  }
  for (const side of sides) {
    k.rod(v(0, 1.43, side * 8.5), v(0, 4.76, side * 10.72), 0.381, brass, 0.95, 0.041, 0.25, 9)
    k.rod(v(0, 4.66, side * 10.62), v(0, 5.363, side * 9.54), 0.195, lightGold, 0.98, 0.12, 0.46)
    k.ring(0, 4.19, side * 9.91, 0.714, 0.172, gold, 0.91, [0, PI / 2, 0], 0.11, 18)
    k.rod(v(side * 1.44, -0.35, -5), v(side * 7.59, 1.06, -8.5), 0.326, gold, 0.926, 0.144, 0.099, 7)
    for (let i = 0; i < 4; i++) {
      k.rod(
        v(side * 1.887, 0.276, -4 + i * 0.336),
        v(side * (6.8 - i * 0.57), 0.927, -7.541 + i * 1.17),
        0.239,
        lightGold,
        0.9,
        0.16,
        0.1,
      )
    }
    k.glow(side * 1.846, -0.56, -5.68, 4, 2, 0x2289e5)
  }
  for (const [z, h, w] of [
    [1.9, 9.81, 8.1],
    [-4.14, 6.616, 5.81],
  ]) {
    k.cyl(0, h / 2 + 0.13, z, 0.108, h, brass, 0.92, 0.59, 9)
    k.part('gem', 0, h + 0.773, z, 0.109, 0.776, 0.109, lightGold, 0.77, 0.56)
    const angle = -0.97
    hang(boat, 0, h * 0.536, z + 0.165, w, h * 0.79, angle, true)
    for (const side of sides) {
      k.rod(
        v(w * 0.48 * side * cos(angle), 1.38, z - w * 0.48 * side * sin(angle)),
        v(w * 0.18 * side * cos(angle) + 0.59, h * 0.929, z - w * 0.18 * side * sin(angle)),
        0.047,
        lightGold,
        0.94,
        0.282,
      )
      k.rod(v(0, h, z), v(1.71 * side, 0.81, z + 3.05 * side), 0.031, brass, 0.85)
    }
  }
  k.flush()
  boat.traverse((o) => o.layers.disable(2))
  ships.push(boat)
}
function gulls() {
  const n = 55,
    geo = new T.BufferGeometry(),
    centers = []
  const verts = []
  for (const s of sides) {
    verts.push(
      0,
      0,
      -0.1,
      0,
      0,
      0.21,
      0.47 * s,
      0.12,
      -0.08,
      0.47 * s,
      0.12,
      -0.08,
      0,
      0,
      0.21,
      0.51 * s,
      0.12,
      0.13,
      0.47 * s,
      0.12,
      -0.08,
      0.51 * s,
      0.12,
      0.13,
      s,
      0,
      0.058,
    )
  }
  geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
  for (let i = 0; i < n; i++) {
    centers.push((r() - 0.5) * 66, 14 * r(), (r() - 0.5) * 37, r())
  }
  geo.setAttribute('bird', new T.InstancedBufferAttribute(new Float32Array(centers), 4))
  const flock = shader(
    `
 attribute vec4 bird;varying float lit;
 void main(){
   vec3 p=position;
   float a=uTime*.059+bird.w*.195;
   float flap=sin(uTime*(4.55+2.71*bird.w)+bird.w*75.);
   p.y+=flap*pow(abs(p.x),1.573)*.38;
   p*=.746+.733*bird.w;
   float t=a+(bird.w>.687?2.4:0.);
   vec3 c=vec3(129.*sin(t),66.+6.*sin(2.*a),48.+132.*cos(t))+bird.xyz;
   float yaw=t+1.57;
   p.xz=mat2(cos(yaw),-sin(yaw),sin(yaw),cos(yaw))*p.xz;
   c.y+=2.6*sin(2.*bird.w+uTime*.68);
   lit=.69+.31*flap;
   gl_Position=projectionMatrix*viewMatrix*vec4(c+p,1.);
 }`,
    `varying float lit;void main(){gl_FragColor=vec4(mix(vec3(.123,.144,.219),vec3(.953,.797,.597),lit*.71*(1.-uNight*.61)),1.);}`,
    { side: T.DoubleSide },
  )
  const birds = new T.InstancedMesh(geo, flock, n)
  birds.frustumCulled = false
  festival.add(birds)
}
function wisps() {
  const g = new T.PlaneGeometry(1, 1),
    parts = []
  for (let j = 0; j < 57; j++) {
    const a = TAU * r(),
      rad = 86 + r() * 39
    parts.push(
      j < 16 ? 40.71 : sin(a) * rad,
      j < 16 ? 43.8 : 47 + r() * 13,
      j < 16 ? 123 : cos(a) * rad,
      r(),
    )
  }
  g.setAttribute('origin', new T.InstancedBufferAttribute(new Float32Array(parts), 4))
  const mat = shader(
    `
  attribute vec4 origin;varying vec2 st;varying float opacity;
  void main(){
   st=uv;
   float age=fract(origin.w+uTime*.121);
   vec3 p=origin.xyz+vec3(age*age*8.,age*14.,age);
   vec4 mv=viewMatrix*vec4(p,1.);
   mv.xy+=position.xy*(2.7+age*10.);
   gl_Position=projectionMatrix*mv;
   opacity=.17*sin(age*3.14159);
  }`,
    `varying vec2 st;varying float opacity;
  void main(){
   float puff=fb(st*6.+vec2(uTime*.154,-uTime*.428));
   float alpha=(1.-smoothstep(.06,.5,distance(st,vec2(.5))))*opacity*puff;
   gl_FragColor=vec4(mix(vec3(.63,.544,.504),vec3(.137,.206,.291),uNight),alpha);
  }`,
    { transparent: true, depthWrite: false },
  )
  const steam = new T.InstancedMesh(g, mat, parts.length / 4)
  steam.frustumCulled = false
  festival.add(steam)
}

function remains() {
  const k = new Kit(ruins)
  for (let i = 0; i < 267; i++) {
    const a = TAU * r(),
      radius = 18 + r() * 114,
      x = sin(a) * radius,
      z = cos(a) * radius
    if (Math.abs(x) < 11 && z > 23) continue
    const y = radius < 47 ? 62 : radius < 58 ? 55 : radius < 74 ? 48 : radius < 109 ? 35 : 26
    const rad = 1.523 + 3.76 * r(),
      h = 2 + r() ** 3 * 19
    k.part('stone', x, y, z, rad, h * 0.386, rad * 1.143, slate, 0.21, 0, [r(), a, r()])
    if (i % 3 === 0) {
      k.cyl(x, y + h * 0.37, z, rad * 0.61, h, 0x464052, 0.24, 0.91, 9, 0, 0, [
        (r() - 0.5) * 0.346,
        a,
        r() * 0.443,
      ])
      k.box(x, y + h * 0.563, z, rad * 1.314, h * 0.39, rad, brass, 0.656, 0, [r(), a, r()])
    }
    if (i % 6 === 0) k.glow(x, y + 1, z, rad * 4, rad * 3, 0xa73b18)
  }
  for (let i = 0; i < 22; i++) {
    const a = (i * TAU) / 22
    k.part('stone', sin(a) * 18, 65, cos(a) * 18, 4, 6 + r() * 32, 4.87, 0x382b35, 0.39, 0, [
      0.09 * sin(a),
      0,
      0.1 * cos(a),
    ])
  }
  for (let j = 0; j < 14; j++) {
    const z = 152 + j * 23.21
    k.box((r() - 0.5) * 8, 6 + r() * 9, z, 15.21, 2.83, 11.16, slate, 0.713, 0, [
      r() - 0.53,
      0.33 * r(),
      0.67 * r(),
    ])
    k.box((r() - 0.5) * 6, 4 + r() * 5, z, 2, 2, 13.4, brass, 0.963, 0, [r(), r(), r()])
  }
  k.flush()
  for (let j = 0; j < 8; j++) {
    const g = group(ruins),
      pieces = new Kit(g)
    for (let i = 0; i < 8; i++) {
      const s = 0.46 + 1.21 * r()
      pieces.part(
        'stone',
        (r() - 0.5) * 29,
        r() * 16,
        (r() - 0.5) * 31,
        s,
        s * 2.25,
        s * 0.84,
        0x464052,
        0.17,
        0,
        [r(), r(), r()],
      )
    }
    pieces.cyl(0, 2, 0, 1.14, 8.76, brass, 0.941, 0.88, 10, 0, 0, [0.47, 0, 0.7])
    pieces.ring(0.2, 1, 0, 2.636, 0.057, lightGold, 0.97, [0.626, 1, 0.42], 0.178, 23)
    pieces.glow(0.1, 0.1, 0.1, 6, 6, 0x2895df)
    pieces.flush()
    const a = TAU * (0.68 + j * 0.145)
    g.position.set(97 * sin(a), 58 + 36 * r(), 51 + 75 * cos(a))
    shards.push({ g, y: g.position.y, angle: a })
  }
  ruins.traverse((o) => o.layers.disable(2))
}
export function buildHarbour() {
  const k = new Kit(festival)
  for (const s of sides) {
    for (let j = 0; j < 6; j++) {
      const z = 44 + 14.33 * j,
        y = 62.648 - (z - 40) * 0.39
      const x = 11.38 * s
      k.cyl(x, y + 5.481, z, 0.147, 11.56, brass, 0.92, 0.56, 8)
      k.rod(v(x, y + 10.917, z), v(x - 2.66 * s, y + 10.917, z), 0.086, gold, 0.99)
      k.part('gem', x, y + 11.523, z, 0.174, 0.64, 0.174, lightGold, 0.67, 0.38)
      hang(festival, x - 1.29 * s, y + 8.54, z, 2.23, 4.763, 0)
    }
    for (let j = 0; j < 15; j++) {
      const a = s * (0.663 + j * 0.109)
      hang(festival, 138 * sin(a), 21.15, 138 * cos(a), 3.736, 9.934, a)
    }
  }
  k.flush()
  for (let i = 0; i < 3; i++) vessel()
  gulls()
  wisps()
  remains()
}
export function harbour(t) {
  if (!city.visible) return
  festival.visible = U.uEnd.value < 0.67
  ruins.visible = U.uEra.value === 2
  if (ruins.visible)
    for (const { g, angle, y } of shards) {
      g.rotation.set(0.31 * sin(t * 0.114 + angle), angle + t * 0.073, t * 0.052 + angle)
      g.position.y = y + 3.436 * sin(t * 0.312 + angle)
    }
  for (let j = 0; j < ships.length; j++) {
    const o = ships[j],
      a = t * (j === 0 ? 0.039 : 0.047) + (j === 0 ? -0.382 : j === 1 ? 1.141 : 2.48)
    const s = j === 1 ? -1 : 1
    const x = sin(a) * 198,
      z = cos(a) * 132 + 99
    const h = (j === 2 ? 104 : j === 1 ? 78 : 85) + 8 * sin(a * 2.23) + sin(t * 1.22 + j) * 0.49
    o.position.set(x, h, z)
    o.rotation.set(
      0.043 * sin(t * 0.73),
      Math.atan2(198 * cos(a), -132 * sin(a)),
      0.103 * s + 0.033 * sin(t * 0.694),
      'YXZ',
    )
    o.scale.setScalar(j === 0 ? 1.075 : j === 1 ? 0.814 : 0.764)
  }
}
