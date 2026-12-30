import * as T from 'three'

// Grayscale gives each small leaf its own value. Alpha keeps gaps between twigs.
function branchMask(pine, rand) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const ctx = canvas.getContext('2d')
  const paint = (t) => 'rgb(' + [t, t, t].join(',') + ')'
  const stem = (x, y, u, v, w) => {
    ctx.strokeStyle = '#666'
    ctx.lineWidth = w
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(u, v)
    ctx.stroke()
  }
  const leaf = (x, y, len, width, angle) => {
    ctx.fillStyle = paint(104 + Math.floor(rand() * 151))
    ctx.beginPath()
    ctx.ellipse(x, y, len, width, angle, 0, Math.PI * 2)
    ctx.fill()
  }
  if (pine) {
    stem(128, 250, 128, 18, 6)
    for (let i = 0; i < 37; i++) {
      const x = 128,
        y = 232 - i * 5.52,
        side = i % 2 ? 1 : -1
      const length = (0.43 + 0.55 * rand()) * Math.min(111, 15 + y * 0.69)
      const u = x + side * length,
        v = y - length * (0.24 + rand() * 0.63)
      stem(x, y, u, v, 2.8)
      for (let t = 0; t < 1; t += 0.047) {
        const a = x + (u - x) * t,
          b = y + (v - y) * t
        for (let s of [-1, 1])
          leaf(a + side * 5, b + 6 * s, 7 + rand() * 14, 1.3 + rand() * 2.6, s * side * 0.88 - 0.5 * side)
      }
    }
  } else {
    for (let i = 0; i < 24; i++) {
      const a = i * 2.4,
        r = 51 + rand() * 53,
        x = 128 + r * Math.cos(a),
        y = 128 + r * Math.sin(a)
      stem(129, 128, x, y, 2.6)
      for (let j = 0; j < 24; j++) {
        const t = 0.28 + rand() * 0.72
        const dx = 128 + (x - 128) * t,
          dy = 128 + (y - 128) * t
        const angle = a + (rand() - 0.5) * 3.4,
          off = rand() * 28
        leaf(
          dx + off * Math.cos(angle),
          dy + off * Math.sin(angle),
          5 + rand() * 8,
          2.75 + rand() * 4,
          angle,
        )
      }
    }
  }
  const map = new T.CanvasTexture(canvas)
  map.premultiplyAlpha = true
  map.anisotropy = 2
  return map
}

// Geometry is shared by every instance. The branches fan out in 3D around the trunk.
export function canopy(pine, rand) {
  const verts = [],
    uv = [],
    idx = []
  const vector = (x, y, z) => new T.Vector3(x, y, z)
  const count = pine ? 38 : 29
  for (let i = 0; i < count; i++) {
    const a = i * 2.39996,
      c = Math.cos(a),
      s = Math.sin(a)
    const t = (i + 0.5) / count
    let center, U, V
    if (pine) {
      const r = (1.03 - 0.86 * t) * (0.75 + 0.33 * rand())
      const w = r * 0.584 + 0.065
      center = vector(c * r * 0.45, t - 0.462, s * r * 0.45)
      U = vector(-s * w, (rand() - 0.5) * 0.061, c * w)
      V = vector(c * r * 0.59, -0.075 + 0.202 * t, s * r * 0.59)
    } else {
      const y = t * 2 - 1,
        r = Math.sqrt(1 - y * y)
      const spread = 0.49 + rand() * 0.25
      center = vector(c * r, y, s * r).multiplyScalar(0.585 + rand() * 0.291)
      U = vector(-s, 0, c).multiplyScalar(spread)
      V = vector(-c * y, r, -s * y).multiplyScalar(spread * (0.84 + 0.39 * rand()))
    }
    for (const [x, y] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      const p = center.clone().addScaledVector(U, x).addScaledVector(V, y)
      verts.push(p.x, p.y, p.z)
      uv.push(0.5 + 0.5 * x, 0.5 + 0.5 * y)
    }
    const n = i * 4
    idx.push(n, n + 1, n + 2, n, n + 2, n + 3)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  return g
}

export function foliageShader(shader, fall, pine, rand) {
  return shader(
    fall +
      `
  attribute vec4 pivot;
  attribute vec3 finish;
  varying vec2 st;
  varying vec3 wp,leaf;
  void main(){
    st=uv;
    mat4 m=modelMatrix*instanceMatrix;
    vec3 p=(m*vec4(position,1.)).xyz;
    wp=falling(p,pivot);
    vec3 side=normalize(mat3(m)*position);
    float daylight=uView>2.5?.713:.715-uNight*.528;
    float light=sat(dot(side,normalize(vec3(-.66,.816,.1))));
    float scatter=.749+.417*light+.347*side.y;
    leaf=instanceColor*(daylight*scatter+finish.y);
    leaf*=vec3(1.04,.985,.855)+vec3(-.13,.056,.26)*(1.-daylight);
    gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
  }`,
    `
  varying vec2 st;
  varying vec3 wp,leaf;
  uniform sampler2D branch;
  void main(){
    vec4 m=texture2D(branch,st);
    float level=clamp(28.*fwidth(st.x),0.,1.);
    if(m.a<mix(.48,.277,level))discard;
    float lum=m.r/max(m.a,.27);
    vec3 col=leaf*(.343+.914*lum);
    col+=vec3(.079,.121,.21)*uNight*float(uView<.5);
    gl_FragColor=vec4(fogged(col,wp),1.);
  }`,
    { side: T.DoubleSide },
    { branch: { value: branchMask(pine, rand) } },
  )
}
