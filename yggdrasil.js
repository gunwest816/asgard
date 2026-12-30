import {
  T,
  v,
  PI,
  TAU,
  cos,
  sin,
  pow,
  abs,
  rgb,
  lerp,
  group,
  Kit,
  mesh,
  shader,
  rng,
  dispose,
} from './engine.js'
import { motes } from './effects.js'
import { lightGold } from './city.js'
import { surfaceHeader } from './materials.js'
export const tree = group()
export const worlds = [
  {
    name: 'Асгард',
    spot: [1, 43, 6],
    color: 0xffb54d,
    sky: 0x364679,
    mist: 0xffb973,
    title: 'Золотой город',
    story:
      'Высоко в кроне древа сияют чертоги асов. Радужный мост пересекает внутреннее море и ведёт от городских ворот к обсерватории.',
  },
  {
    name: 'Альвхейм',
    spot: [-51, 30, 10],
    color: 0xf3b1ff,
    sky: 0x513782,
    mist: 0xe6b6e8,
    title: 'Висячие сады',
    story:
      'В мире светлых эльфов сады парят над долиной. Через арки проходит переливчатый свет, а розовые рощи отбрасывают тень на облака.',
  },
  {
    name: 'Ванахейм',
    spot: [50, 30, 9],
    color: 0x78e89f,
    sky: 0x194c63,
    mist: 0x98d9ae,
    title: 'Роща ванов',
    story:
      'Здесь корни гигантских деревьев оплетают святилище ванов. В центре рощи стоит каменный круг, по которому хранители следят за сменой времён года.',
  },
  {
    name: 'Мидгард',
    spot: [-25, 5, 24],
    color: 0x42acfc,
    sky: 0x14477b,
    mist: 0x96b8df,
    title: 'Северная гавань',
    story:
      'Мир людей лежит у ствола Иггдрасиля. Между гор спряталась приморская деревня. Ступенчатая крыша над заливом принадлежит её общему дому.',
  },
  {
    name: 'Йотунхейм',
    spot: [31, 4, 24],
    color: 0x95eaff,
    sky: 0x162757,
    mist: 0x6baccd,
    title: 'Ледяная цитадель',
    story:
      'В земле великанов лёд старше городов. Из трещин под крепостью поднимается синее сияние, а огромные кристаллы служат её стенами.',
  },
  {
    name: 'Свартальвхейм',
    spot: [-58, -20, 4],
    color: 0x9f78d8,
    sky: 0x1a0c39,
    mist: 0x64446e,
    title: 'Разлом тёмных эльфов',
    story:
      'Под тусклым небом возвышаются лезвия чёрного камня. Обелиски сходятся к разлому, где воздух пульсирует фиолетовым светом.',
  },
  {
    name: 'Нидавеллир',
    spot: [59, -19, 6],
    color: 0xffd385,
    sky: 0x1e1733,
    mist: 0x94522c,
    title: 'Звёздная кузница',
    story:
      'Кольца кузницы заключают звёздный жар в узкий луч. На внешних платформах мастера готовят металл, а во внутреннем круге придают ему форму.',
  },
  {
    name: 'Нифльхейм',
    spot: [-21, -40, 7],
    color: 0x7cffee,
    sky: 0x0c253b,
    mist: 0x42878f,
    title: 'Врата туманов',
    story:
      'Здесь туман стелется над холодными источниками. Двойной ряд колонн ведёт к вратам, за которыми очертания вещей теряются в дымке.',
  },
  {
    name: 'Муспельхейм',
    spot: [25, -39, 9],
    color: 0xff5728,
    sky: 0x310d29,
    mist: 0xe34717,
    title: 'Огненная кальдера',
    story:
      'Огненные потоки прорезают камень до самого моря. В жерле вулкана вспыхивает пламя того же цвета, что и Вечный огонь в сокровищнице Асгарда.',
  },
]
const planetVertex = `
 varying vec3 w;varying vec3 n;varying vec2 st;
 void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;n=mat3(modelMatrix)*normal;st=uv;
 gl_Position=projectionMatrix*viewMatrix*p;}`
const planetFragment = `
 uniform vec3 pigment;
 uniform float id;
 varying vec3 w; varying vec3 n;varying vec2 st;
 void main(){
  vec3 N=normalize(n),L=normalize(vec3(-.65,.7,.5)),V=normalize(cameraPosition-w);
  float sun=dot(N,L);
  float rim=pow(1.-max(0.,dot(V,N)),2.44);
  vec2 p=(st-.5)*vec2(14.,8.)+id*8.;
  float tendril=fb(p*1.12+fb(p*2.2)*1.5);
  float land=smoothstep(.44,.605,tendril);
  float cloud=smoothstep(.51,.754,fb(p*2.6+tendril*4.+vec2(-uTime*.047,0.)));
  vec3 dark=pigment*vec3(.349,.39,.52);
  vec3 surface=mix(dark,pigment,land);
  if(id==3.)surface=mix(vec3(.053,.31,.739),vec3(.249,.69,.47),land);
  if(id==8.)surface=mix(vec3(.23,.03,.051),pigment,land*.76+.42*cloud);
  surface=mix(surface,vec3(.92,.99,1.),cloud*.58);
  vec3 color=surface*(max(0.,sun)*.91+.33)+pigment*.068+rim*mix(vec3(1.),pigment,.5)*.805;
  color+=.088*pow(max(0.,dot(V,reflect(-L,N))),21.);
  gl_FragColor=vec4(color,1.);
 }`
const planets = []
const branchMat = shader(
  `
varying vec2 st; varying vec3 n;varying vec3 wp;
void main(){st=uv;n=normal;wp=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
`,
  surfaceHeader +
    `
varying vec2 st;varying vec3 n; varying vec3 wp;
void main(){
 vec4 grain=sampleSurface(st*vec2(4.,2.),4.);
 float fiber=pow(.5+.5*sin(st.y*31.416+st.x*6.+(grain.b-.5)*.91),4.);
 vec3 eye=normalize(cameraPosition-wp);
 float f=pow(sat(1.-abs(dot(eye,normalize(n)))),2.);
 float wave=pow(.5+.5*cos(st.x*15.-uTime*1.6+wp.y*.07),3.);
 vec3 col=mix(vec3(.397,.18,.05),vec3(1.,.784,.339),.33*wave+.43*fiber+.22);
 col*=.645+grain.b*.721;
 col+=vec3(.745,.454,.209)*f;
 gl_FragColor=vec4(col,1.);
}`,
)
let grown = false
export function buildTree() {
  if (grown) return
  grown = true
  const rand = rng(7916),
    k = new Kit(tree)
  const tubes = []
  function branch(pts, width = 1, end = 0.05) {
    const path = new T.CatmullRomCurve3(pts)
    const l = pts.length * 3
    const geo = new T.TubeGeometry(path, l, 1, 7, false)
    const a = geo.getAttribute('position')
    for (let i = 0; i < a.count; i++) {
      let t = Math.floor(i / 8) / l
      const center = path.getPointAt(t),
        scale = lerp(width, end, Math.pow(t, 1.1))
      const vert = v().fromBufferAttribute(a, i).sub(center).multiplyScalar(scale).add(center)
      a.setXYZ(i, vert.x, vert.y, vert.z)
    }
    tubes.push(geo)
  }
  for (let i = 0; i < 14; i++) {
    const a = (TAU * i) / 14,
      h = i % 2 ? 34 : 45
    let pts = []
    for (let j = 0; j <= 10; j++) {
      const t = j / 10,
        r = 4 + Math.pow(Math.abs(0.4 - t), 2) * 32
      pts.push(
        v(
          (r + (t > 0.6 ? 20 * (t - 0.6) : 0)) * sin(a + t * 4.62) + sin(t * 8) * 2,
          -23 + t * h,
          cos(a + t * 4.62) * r - 1,
        ),
      )
    }
    branch(pts, 1.94, 0.33)
  }
  function limb(origin, end, thickness, depth, down = false) {
    const dir = end.clone().sub(origin)
    const pts = [origin]
    for (const t of [0.24, 0.48, 0.68, 0.83]) {
      const u = origin.clone().lerp(end, t)
      u.y += Math.sin(t * PI) * (down ? 4.4 : -4.4) * (depth / 3) + rand() * 2.25
      u.x += rand() * 3.75 - 1.87
      u.z += rand() * 3.91 - 1.94
      pts.push(u)
    }
    pts.push(end)
    branch(pts, thickness, 0.08)
    if (depth > 0)
      for (let j = 0; j < 3; j++) {
        const p = pts[2 + j]
        const side = rand() > 0.5 ? 1 : -1
        const goal = p
          .clone()
          .add(
            v(
              (dir.x * 0.28 + (rand() * 12 + 3) * side) * 0.846,
              (down ? -1 : 1) * (rand() * 10 + 4),
              dir.z * 0.19 + rand() * 17 - 8.5,
            ),
          )
        limb(p, goal, thickness * 0.45, depth - 1, down)
      }
    if (depth === 0)
      for (let j = 0; j < (down ? 3 : 10); j++) {
        const p = end.clone().add(v(rand() * 8 - 4, rand() * 5 - 2.5, rand() * 5 - 2.5))
        let r = 0.22 + rand() * 0.48
        k.part(
          'gem',
          p.x,
          p.y,
          p.z,
          r * 0.56,
          r * 1.27,
          r * 0.63,
          rand() > 0.5 ? 0xeb9b37 : 0xffdc74,
          0.29,
          0.67,
          [0, rand(), rand() * 3],
        )
        if (j === 0) k.glow(p.x, p.y, p.z, 3.24, 3.24, 0xff8147)
      }
  }
  for (let i = 0; i < 11; i++) {
    let a = (i * TAU) / 11
    limb(
      v(sin(a) * 3, 3 + rand() * 9, cos(a) * 3 - 1),
      v(sin(a) * 65, 26 + rand() * 8, cos(a) * 28 - 5),
      1.96,
      2,
    )
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * TAU) / 8
    limb(v(sin(a) * 5, -14, cos(a) * 5 - 2), v(sin(a) * 58, -31 - rand() * 7, cos(a) * 25), 1.83, 2, true)
  }
  for (let i = 0; i < worlds.length; i++) {
    const { spot, color } = worlds[i]
    const p = v(...spot),
      r = i === 0 ? 5.83 : 4.81
    const bottom = i > 4
    const start = v(0, bottom ? -11 : 4, 0)
    limb(start, p, 1.51, 1, bottom)
    const body = mesh(
      tree,
      new T.SphereGeometry(r, 52, 32),
      shader(
        planetVertex,
        planetFragment,
        {},
        {
          pigment: { value: rgb(color) },
          id: { value: i },
        },
      ),
      ...spot,
    )
    planets.push(body)
    k.glow(...spot, 27, 27, color)
    for (let j = 0; j < 2; j++)
      k.ring(
        ...spot,
        r * (1.23 + j * 0.112),
        j ? 0.005 : 0.017,
        j ? color : lightGold,
        0.8,
        [0.4 * j, 0.21, -0.4],
        0.42,
        68,
      )
    k.ring(...spot, r * 1.69, 0.008, color, 1, [1.24, 0.22, -0.34], 0.51, 64)
  }
  const geo = new T.BufferGeometry(),
    idx = [],
    data = { position: [], normal: [], uv: [] }
  for (const t of tubes) {
    const base = data.position.length / 3
    for (let j = 0; j < t.index.count; j++) idx.push(base + t.index.getX(j))
    for (let key in data) data[key].push(...t.attributes[key].array)
    t.dispose()
  }
  for (let key in data) geo.setAttribute(key, new T.Float32BufferAttribute(data[key], key === 'uv' ? 2 : 3))
  geo.setIndex(idx)
  mesh(tree, geo, branchMat)
  for (let i = 0; i < 6; i++) k.glow(rand() * 8 - 4, rand() * 49 - 22, 3, 14, 17, 0xb15f25)
  k.flush()
  motes(tree, 3600, 172, 130, 98, -60, 0xffdb85, 2.84)
}
export function spin(t) {
  for (let i = 0; i < planets.length; i++) planets[i].rotation.y = t * 0.085 + i
}
tree.visible = false
