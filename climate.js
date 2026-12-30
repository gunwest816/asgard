import { T, U, camera, v, group, shader, rng, lerp, clamp, sin, cos, TAU } from './engine.js'
import { city } from './city.js'
import { cue } from './acoustics.js'
const r = rng(5752),
  weather = group(city)
let rain,
  ash,
  leaves,
  bolt,
  thunder = -1,
  stormTime = 0
const boltMesh = new T.BufferGeometry()
function discharge() {
  const coords = []
  function branch(p, dx, dy, dz, n, depth) {
    for (let i = 0; i < n; i++) {
      const q = p.clone().add(v(dx + (r() - 0.5) * 12, dy + (r() - 0.5) * 4, dz + (r() - 0.5) * 6))
      coords.push(...p.toArray(), ...q.toArray())
      if (depth && i > 3 && r() > 0.76)
        branch(p, (r() - 0.5) * 14, -3, 2, 2 + Math.floor(r() * 11), depth - 1)
      p = q
    }
  }
  branch(v((r() - 0.5) * 490, 247, -187), -0.7, -5, 1.7, 48, 2)
  const attr = boltMesh.attributes.position
  attr.array.set(coords.slice(0, attr.array.length))
  attr.needsUpdate = true
  boltMesh.setDrawRange(0, Math.min(attr.count, coords.length / 3))
}
function particles(n, leaf = false) {
  const data = new Float32Array(n * 4)
  for (let i = 0; i < data.length; i++) data[i] = r()
  const geo = new T.PlaneGeometry(1, 1)
  geo.setAttribute('seed', new T.InstancedBufferAttribute(data, 4))
  const mat = shader(
    `
  attribute vec4 seed;
  uniform float kind;
  varying vec2 st;varying vec4 shade;
  void main(){
    float t=uTime;
    st=uv*2.-1.;
    vec3 p;
    vec2 offset;
    if(kind<.5){
      float tall=52.;
      float y=mod(seed.y*tall-t*(23.+seed.w*8.)-cameraPosition.y,tall)-tall*.46;
      vec2 base=mod(seed.xz*54.-cameraPosition.xz-(y+cameraPosition.y)*vec2(.109+.125*uStorm,.057),54.)-27.;
      p=cameraPosition+vec3(base.x,y,base.y);
      float size=.52+seed.w*.59;
      vec4 mv=viewMatrix*vec4(p,1.);
      float d=length(p-cameraPosition);
      vec3 fall=mat3(viewMatrix)*vec3(.131+.114*uStorm,-1.,.068);
      offset=vec2(position.x*(.008+.00061*d),0.)+position.y*fall.xy*size;
      float a=(1.-smoothstep(18.,27.,d))*smoothstep(.41,3.,d)*uRain;
      shade=vec4(.77,.872,1.,a*(.156+.291*seed.w));
      gl_Position=projectionMatrix*(mv+vec4(offset,0.,0.));return;
    }else if(kind<1.5){
      vec3 q=vec3(t*(1.2+seed.w*1.21),-t*(.81+seed.x*1.66),cos(t+seed.y*131.)*1.6);
      p=cameraPosition+mod((seed.xyz-.5)*63.+q-cameraPosition,63.)-31.5;
      float size=.045+.119*seed.w;
      offset=position.xy*size;
      shade=vec4(mix(vec3(.88,.781,.69),vec3(1.,.438,.126),step(.83,seed.w)),.81*(1.-smoothstep(16.,32.,distance(cameraPosition,p))));
    }else{
      float a=seed.x*6.283;
      float h=fract(seed.y-t*(.082+.116*seed.w));
      float rad=seed.z>.5?129.:102.;
      vec2 root=vec2(sin(a),cos(a))*rad;
      float base=seed.z>.5?26.25:35.24;
      if(seed.z<.156){
        root=vec2(19.+seed.x*39.,115.+sin(a*45.)*3.);
        base=26.57;
      }
      p=vec3(root.x+(1.-h)*5.4+sin(t*1.56+a*11.),base+7.95*h,root.y+1.36*cos(t*2.+seed.w*56.));
      float phase=seed.w*123.+t*3.;
      offset=mat2(cos(phase),sin(phase),-sin(phase),cos(phase))*vec2(position.x*(.12+.096*sin(phase*.7)),position.y*.295);
      shade=vec4(1.,.21+.56*seed.w,.063,smoothstep(0.,.2,h)*(1.-smoothstep(.76,1.,h))*(1.-uRain*.4));
    }
    vec4 mv=viewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*(mv+vec4(offset,0.,0.));
  }`,
    `
  varying vec2 st;varying vec4 shade;uniform float kind;
  void main(){
    float a=1.-smoothstep(.04,1.,dot(st,st));
    if(kind>1.5)a=1.-smoothstep(.78,1.,abs(st.x)+st.y*st.y);
    gl_FragColor=vec4(shade.rgb,shade.a*a);
  }`,
    { transparent: true, side: T.DoubleSide, depthWrite: false },
    { kind: { value: leaf } },
  )
  const mesh = new T.InstancedMesh(geo, mat, n)
  mesh.frustumCulled = false
  mesh.renderOrder = 6
  mesh.visible = false
  weather.add(mesh)
  return mesh
}
export function createClimate() {
  rain = particles(6400, 0)
  ash = particles(1611, 1)
  leaves = particles(943, 2)
  boltMesh.setAttribute('position', new T.BufferAttribute(new Float32Array(8196), 3))
  bolt = new T.LineSegments(
    boltMesh,
    new T.LineBasicMaterial({ color: 0xe9fcff, transparent: true, opacity: 0, depthWrite: false }),
  )
  bolt.frustumCulled = false
  bolt.visible = false
  weather.add(bolt)
}
export function updateClimate(choice, dt, animate, freezing = false) {
  if (freezing) return
  const active = city.visible && U.uEra.value !== 2
  const wet = active && choice > 0
  const storm = active && choice === 2
  const strength = !active || !animate ? 1 : 1 - Math.exp(-dt * 2.98)
  U.uRain.value = lerp(U.uRain.value, +wet, strength)
  U.uStorm.value = lerp(U.uStorm.value, +storm, strength)
  U.uFlash.value = 0
  if (!city.visible) {
    bolt.visible = false
    return
  }
  rain.visible = U.uRain.value > 0.02
  rain.count = U.uDetail.value === 0 ? 2750 : 6400
  leaves.visible = active && U.uEnd.value < 0.22
  ash.visible = U.uEnd.value > 0.244
  if (!storm || !animate) {
    stormTime = 0
    thunder = -1
    bolt.visible = false
    return
  }
  stormTime += dt
  if (thunder < 0 && stormTime > 0.98) {
    discharge()
    thunder = stormTime
  }
  if (thunder >= 0) {
    const t = stormTime - thunder
    const val = Math.exp(-t * 6.6)
    U.uFlash.value = val * 0.72
    bolt.visible = t < 0.34
    bolt.material.opacity = val
    if (t >= 0.624 && t - dt < 0.624) cue('bolt')
    if (t > 7.3) {
      thunder = -1
      stormTime = -r() * 6.78
    }
  }
}
