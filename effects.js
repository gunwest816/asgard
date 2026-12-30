import { T, U, shader, rng, sin, cos, TAU, group, Kit } from './engine.js'
const rand = rng(8989)
export function motes(parent, n, width, height, depth, level = 0, tint = 0xffcb78, sz = 1, mode = 0) {
  const arr = [],
    seed = []
  for (let i = 0; i < n; i++) {
    arr.push((rand() - 0.5) * width, rand() * height, (rand() - 0.5) * depth)
    seed.push(rand(), rand(), rand())
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(arr, 3))
  g.setAttribute('seed', new T.Float32BufferAttribute(seed, 3))
  const m = shader(
    `
 attribute vec3 seed;
 uniform float high,scale,mode;
 varying float visibleAlpha;
 void main(){
  vec3 p=position;
  float t=uTime*(.42+.57*seed.z);
  p.y=mod(p.y+t*(.86+mode*4.),high);
  p.x+=sin(seed.x*62.+t*.75)*scale*1.22+t*0.;
  p.z+=cos(seed.z*22.+t*.5)*scale;
  if(mode>.5)p.x+=p.y*.27;
  vec4 eye=modelViewMatrix*vec4(p,1.);
  float ratio=scale/max(.6,-eye.z);
  visibleAlpha=(.59+.41*sin(seed.y*54.+t*2.))*(1.-smoothstep(.75,1.,p.y/high))*smoothstep(.0,.09,p.y/high);
  if(mode>.5) visibleAlpha*=smoothstep(.0,.25,uEnd);
  gl_Position=projectionMatrix*eye;
  gl_PointSize=clamp((32.+seed.x*54.)*ratio*uScale,1.,11.);
 }`,
    `
 uniform vec3 color;varying float visibleAlpha;
 void main(){
  float r=length(gl_PointCoord-.5)*2.;
  gl_FragColor=vec4(color,(1.-smoothstep(.04,.95,r))*visibleAlpha);
 }`,
    { transparent: true, depthWrite: false, blending: T.AdditiveBlending },
    {
      high: { value: height },
      mode: { value: mode },
      scale: { value: sz },
      color: { value: new T.Color().setHex(tint, T.LinearSRGBColorSpace) },
    },
  )
  const points = new T.Points(g, m)
  points.position.y = level
  points.frustumCulled = false
  parent.add(points)
  return points
}
export function fire(parent, bursts, destruction = false) {
  const geometry = new T.PlaneGeometry()
  geometry.setAttribute(
    'attr',
    new T.InstancedBufferAttribute(
      new Float32Array(bursts.flatMap((b) => [b[3], b[4], b[5] || 0, rand()])),
      4,
    ),
  )
  const mat = shader(
    `
 attribute vec4 attr;
 varying vec2 st;
 varying vec2 seed;
 varying float mask;
 uniform float event;
 void main(){
   vec4 pos=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
   float surge=smoothstep(attr.z,attr.z+.147,uEnd);
   mask=event>.5?surge:1.;
   seed=attr.zw;
   pos.x+=position.x*attr.x*mask;
   pos.y+=(position.y+.42)*attr.y*mask*(.92+.08*sin(uTime*3.+attr.w*37.));
   st=uv;
   gl_Position=projectionMatrix*pos;
 }`,
    `
 varying vec2 st;varying vec2 seed;varying float mask;
 uniform float event;
 void main(){
   if(mask<.02)discard;
   vec2 p=vec2(st.x*2.-1.,st.y);
   float t=uTime*(1.2+seed.y)+seed.y*35.;
   vec2 uv=vec2(p.x+seed.y*21.,p.y-t*.52);
   float d=fb(uv*vec2(3.4,2.35));
   float b=fb(uv*vec2(7.,3.9)+vec2(d*2.1,0.));
   p.x+=.25*(d-.5)+.28*sin(p.y*4.-t)*p.y;
   float dist=abs(p.x)*.96+p.y;
   float heat=1.03-dist-.46*(.5-b)-.58*(.64-d);
   float plume=smoothstep(.033,.38,heat)*smoothstep(0.,.125,p.y)*(1.-smoothstep(.79,1.,p.y));
   vec3 color=mix(vec3(.95,.093,.008),vec3(1.,.75,.075),smoothstep(.12,.71,heat));
   color+=vec3(.04,.25,.678)*smoothstep(.61,.97,heat);
   float glow=pow(sat(1.-length(vec2(p.x,p.y-.29))),2.)*.48;
   gl_FragColor=vec4(color,mask*sat(plume+glow)*(event>.5?.79:1.));
 }`,
    { transparent: true, depthWrite: false, blending: T.AdditiveBlending },
    { event: { value: destruction ? 1 : 0 } },
  )
  const inst = new T.InstancedMesh(geometry, mat, bursts.length)
  for (const [i, b] of bursts.entries())
    inst.setMatrixAt(i, new T.Matrix4().makeTranslation(...b.slice(0, 3)))
  inst.frustumCulled = false
  inst.renderOrder = 4
  parent.add(inst)
  return inst
}
export function ragnarok(parent) {
  const event = group(parent),
    bursts = []
  for (let i = 0; i < 120; i++) {
    const a = rand() * TAU,
      r = Math.sqrt(rand()) * 142,
      s = 10 + rand() * 33
    bursts.push([
      r * sin(a),
      r < 64 ? 51 : r < 103 ? 33 : 23,
      r * cos(a),
      s,
      s * (1.32 + rand()),
      0.026 + 0.57 * rand(),
    ])
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 23; i++)
      bursts.push([
        side * (143 + rand() * 113),
        20,
        rand() * 84 - 34,
        32,
        28 + rand() * 46,
        rand() * 0.58 + 0.1,
      ])
  }
  for (let i = 0; i < 16; i++)
    bursts.push([(rand() - 0.5) * 17, 0, 130 + rand() * 203, 18, 50, 0.48 + 0.26 * rand()])
  fire(event, bursts, true)
  smoke(event)
  motes(event, 6600, 520, 225, 590, 0.6, 0xff8446, 8, 1).position.z = 131
  const debris = group(event),
    kit = new Kit(debris)
  for (let i = 0; i < 360; i++) {
    const a = rand() * TAU,
      r = rand() * 126
    kit.part(
      'stone',
      r * sin(a),
      r < 65 ? 54 : r < 108 ? 32 : 24,
      r * cos(a),
      rand() * 5 + 3,
      rand() * 12 + 2,
      rand() * 6 + 3,
      rand() > 0.45 ? 0x272332 : 0x784735,
      0.15,
      0,
      [rand(), rand(), rand()],
    )
  }
  kit.flush()
  const g = new T.PlaneGeometry(1, 1)
  const particles = Array.from({ length: 31 }, () => [rand(), rand(), rand(), rand()])
  g.setAttribute('seed', new T.InstancedBufferAttribute(new Float32Array(particles.flat()), 4))
  const trail = shader(
    `
 attribute vec4 seed;
 varying vec2 st;
 void main(){
  float t=fract(uTime*(.11+.17*seed.y)+seed.w);
  vec3 p=vec3((seed.x-.5)*1350.,0.,seed.z*660.-551.);
  p+=vec3(230.,499.,0.)*(1.-t);
  vec4 q=viewMatrix*vec4(p,1.);
  float s=seed.y*.65+.5;
  q.xy+=vec2(position.x*13.+uv.y*58.,uv.y*128.)*s;
  st=uv;
  gl_Position=projectionMatrix*q;
 }`,
    `
 varying vec2 st;
 void main(){
  float glow=pow(sat(1.-abs(st.x*2.-1.)),3.)*(1.-st.y);
  gl_FragColor=vec4(vec3(1.,.24+.64*glow,.55*glow),glow*smoothstep(.0,.16,uEnd));
 }`,
    { transparent: true, depthWrite: false, blending: T.AdditiveBlending },
  )
  const obj = new T.InstancedMesh(g, trail, particles.length)
  obj.frustumCulled = false
  event.add(obj)
  event.visible = false
  return (amount) => {
    event.visible = amount > 0.001 && U.uEra.value !== 2
    debris.position.y = -75 * Math.max(0, 1 - amount * 1.88)
    debris.visible = amount > 0.123
  }
}

// Smoke rises in front of distant mountains. Its height follows the event timeline.
function smoke(root) {
  const count = 38
  const g = new T.PlaneGeometry(1, 1)
  const data = []
  for (let j = 0; j < count; j++) {
    let a = (j * TAU) / count,
      r = 30 + rand() * 110
    data.push(r * sin(a), r < 68 ? 54 : r < 109 ? 32 : 22, r * cos(a), rand() * 0.49 + 0.11)
  }
  g.setAttribute('start', new T.InstancedBufferAttribute(new Float32Array(data), 4))
  const m = shader(
    `
 attribute vec4 start;
 varying vec2 q;varying float id;varying float rise;
 void main(){
  q=uv;id=start.w;
  vec4 p=viewMatrix*vec4(start.xyz,1.);
  rise=smoothstep(id,id+.41,uEnd);
  float d=(.6+id)*rise;
  p.y+=uv.y*d*170.;
  p.x+=(position.x*84.+uv.y*33.)*d;
  gl_Position=projectionMatrix*p;
 }`,
    `
 varying vec2 q;varying float id;varying float rise;
 void main(){
  float y=q.y;
  vec2 v=vec2(q.x*3.,y*4.7-uTime*.37+id*60.);
  float f=fb(v+vec2(fb(v*1.6)*1.93,0.));
  float a=abs(q.x-.5);
  float gate=(1.-smoothstep(.035+y*.19,.26+y*.2,a));
  float plume=smoothstep(.04,.265,y)*(1.-smoothstep(.55,1.,y));
  float alpha=gate*plume*smoothstep(.29,.72,f)*rise;
  vec3 c=mix(vec3(.351,.11,.076),vec3(.079,.063,.091),sat(y*2.+f*.48));
  gl_FragColor=vec4(c,alpha*.83);
 }`,
    { transparent: true, depthWrite: false },
  )
  const o = new T.InstancedMesh(g, m, count)
  o.frustumCulled = false
  o.renderOrder = 1
  root.add(o)
}
