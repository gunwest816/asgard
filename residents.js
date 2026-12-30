import { T, v, U, camera, TAU, PI, group, shader, sin, cos, rgb, rng, clamp } from './engine.js'
import { city } from './city.js'
import { halls } from './palace.js'
import { surfaceHeader } from './materials.js'
import { keepers } from './walk.js'
const batches = [],
  temp = new T.Object3D(),
  rand = rng(2896)
const cloth = 0xffffff,
  leather = 0x573024,
  boots = 0x251927,
  bronze = 0xa26532,
  gold = 0xf4cc78,
  iron = 0x627588,
  linen = 0xf4dbab,
  skin = 0xffad84,
  hair = 0x342126

// The models share their mesh and skeleton. 1/2/3 are thigh, shin and upper arm, 4 the forearm.
// The signed limb number distinguishes left and right. Garment parts follow the hips.
function body(guard, trader, traveller, smith) {
  const position = [],
    normal = [],
    tone = [],
    joint = [],
    index = []
  const object = new T.Object3D()
  const templates = new Map()
  function add(type, x, y, z, w, h, d, col, b = 0, tilt = 0, roll = 0, yaw = 0) {
    if (!templates.has(type)) {
      let g =
        type === 'o'
          ? new T.SphereGeometry(1, 10, 7)
          : type === 'b'
            ? new T.BoxGeometry(1, 1, 1)
            : new T.CylinderGeometry(+type, 1, 1, 10)
      templates.set(type, g)
    }
    const g = templates.get(type)
    object.position.set(x, y, z)
    object.scale.set(w, h, d)
    object.rotation.set(tilt, yaw, roll)
    object.updateMatrix()
    const nm = new T.Matrix3().getNormalMatrix(object.matrix)
    const V = v(),
      off = position.length / 3
    const color = rgb(col)
    const glint = col === bronze || col === gold || col === iron ? 1 : 0
    const mask = col === cloth ? 1 : col === skin ? 2 : col === hair ? 3 : 0
    const attr = g.attributes
    for (let i = 0; i < attr.position.count; i++) {
      V.fromBufferAttribute(attr.position, i).applyMatrix4(object.matrix)
      position.push(V.x, V.y, V.z)
      V.fromBufferAttribute(attr.normal, i).applyMatrix3(nm).normalize()
      normal.push(V.x, V.y, V.z)
      tone.push(color.r, color.g, color.b, glint)
      joint.push(b, mask)
    }
    for (const j of g.index.array) index.push(j + off)
  }
  function round(...args) {
    add('o', ...args)
  }
  function box(...args) {
    add('b', ...args)
  }
  for (let s of [-1, 1]) {
    const X = s * 0.109
    add('1.28', X, 0.697, 0, 0.079, 0.427, 0.092, boots, s)
    round(X, 0.481, 0.01, 0.082, 0.097, 0.094, guard ? bronze : boots, s * 2)
    add('1.16', X, 0.292, 0.001, 0.069, 0.374, 0.078, leather, s * 2)
    add('1.07', X, 0.397, 0.003, 0.084, 0.072, 0.096, guard ? gold : boots, s * 2)
    round(X, 0.087, 0.051, 0.093, 0.091, 0.152, boots, s * 2)
    box(X, 0.042, 0.067, 0.172, 0.059, 0.264, boots, s * 2)
    const u = s * 0.261
    add('1.14', u, 1.252, 0, 0.074, 0.337, 0.081, guard ? iron : cloth, s * 3, 0, -s * 0.074)
    round(u, 1.397, 0, 0.115, 0.087, 0.146, guard ? bronze : cloth, s * 3)
    if (guard) add('1.15', u, 1.38, 0, 0.106, 0.052, 0.142, gold, s * 3)
    add('1.226', s * 0.286, 0.984, 0.059, 0.06, 0.301, 0.069, trader ? linen : leather, s * 4, -0.27)
    add('1', s * 0.286, 0.919, 0.072, 0.064, 0.081, 0.076, guard ? gold : boots, s * 4, -0.27)
    round(s * 0.286, 0.801, 0.104, 0.054, 0.082, 0.065, guard ? leather : skin, s * 4)
  }
  add('1.33', 0, 1.216, 0.02, 0.174, 0.418, 0.128, guard ? iron : cloth)
  round(0, 1.376, 0.008, 0.243, 0.111, 0.157, guard ? bronze : cloth)
  add('.72', 0, 0.894, 0, 0.256, 0.302, 0.187, cloth, 5)
  add('.97', 0, 0.762, 0, 0.255, 0.035, 0.192, bronze, 5)
  add('1', 0, 1.083, 0, 0.203, 0.02, 0.164, bronze)
  add('1.04', 0, 1.042, 0, 0.201, 0.091, 0.163, leather)
  box(0, 1.044, 0.166, 0.121, 0.071, 0.029, gold)
  box(0, 1.222, 0.152, 0.079, 0.424, 0.029, leather, 0, 0, 0.69)
  for (const s of [-1, 1]) {
    round(s * 0.144, 1.39, 0.133, 0.046, 0.044, 0.022, gold)
    if (guard) box(s * 0.104, 1.23, 0.159, 0.147, 0.037, 0.034, gold, 0, 0, 0.3 * s)
  }
  if (trader) {
    box(0, 1.089, 0.179, 0.298, 0.542, 0.035, leather)
    box(0, 1.176, 0.204, 0.156, 0.092, 0.011, bronze)
    if (smith) {
      // Hammer pivot follows right wrist. Axis aligns with the hot billet at impact.
      add('1', 0.286, 0.645, 0.184, 0.024, 0.671, 0.024, leather, 4, -0.476)
      add('1', 0.286, 0.512, 0.251, 0.032, 0.086, 0.032, bronze, 4, -0.476)
      box(0.286, 0.391, 0.314, 0.188, 0.174, 0.306, iron, 4, -0.476)
      box(0.286, 0.391, 0.314, 0.197, 0.184, 0.102, bronze, 4, -0.476)
      box(0.286, 0.329, 0.194, 0.181, 0.168, 0.046, boots, 4, -0.476)
    }
  } else {
    add('.673', 0, 0.974, -0.164, 0.291, 0.828, 0.113, cloth, 6, -0.147)
    add('.97', 0, 0.643, -0.214, 0.285, 0.024, 0.117, gold, 6, -0.147)
    for (let s of [-1, 1]) box(s * 0.055, 1.124, -0.269, 0.022, 0.175, 0.028, gold, 6, -0.14, 0.69 * s)
    add('.91', 0, 0.579, -0.22, 0.288, 0.037, 0.112, guard ? gold : linen, 6, -0.147)
  }
  if (guard) {
    add('0', 0.3, 2.111, 0.15, 0.053, 0.254, 0.056, gold, 4)
    add('1', 0.3, 1.044, 0.15, 0.017, 1.929, 0.018, leather, 4)
    add('1', 0.3, 1.959, 0.15, 0.035, 0.071, 0.035, bronze, 4)
    round(-0.315, 1.084, 0.139, 0.046, 0.323, 0.327, bronze, -4)
    round(-0.352, 1.084, 0.139, 0.041, 0.292, 0.296, cloth, -4)
    round(-0.387, 1.084, 0.139, 0.052, 0.116, 0.116, gold, -4)
  }
  add('1', 0, 1.483, 0, 0.082, 0.173, 0.083, skin)
  round(0, 1.664, 0.01, 0.139, 0.168, 0.138, skin, 7)
  round(0, 1.609, 0.039, 0.117, 0.126, 0.107, skin, 7)
  round(0, 1.643, 0.143, 0.021, 0.034, 0.029, skin, 7)
  for (const s of [-1, 1]) {
    round(s * 0.061, 1.676, 0.136, 0.023, 0.009, 0.009, boots, 7)
    box(s * 0.061, 1.697, 0.135, 0.055, 0.012, 0.012, hair, 7, 0, s * 0.097)
    round(s * 0.139, 1.632, 0, 0.02, 0.043, 0.031, skin, 7)
  }
  box(0, 1.586, 0.14, 0.057, 0.008, 0.008, leather, 7)
  if (guard) {
    round(0, 1.742, -0.006, 0.171, 0.156, 0.161, bronze, 7)
    add('1', 0, 1.711, 0.006, 0.176, 0.052, 0.172, gold, 7)
    box(0, 1.67, 0.158, 0.032, 0.18, 0.037, gold, 7)
    for (const s of [-1, 1]) box(0.123 * s, 1.604, 0.086, 0.049, 0.187, 0.069, gold, 7, 0, 0.116 * s)
    round(0, 1.898, -0.036, 0.034, 0.084, 0.174, cloth, 7)
  } else {
    round(0, 1.761, -0.019, 0.155, 0.097, 0.167, hair, 7)
    round(0, 1.682, -0.079, 0.146, 0.153, 0.109, hair, 7)
    if (traveller) {
      for (let s of [-1, 1]) round(s * 0.124, 1.628, -0.016, 0.057, 0.19, 0.097, hair, 7)
      round(0, 1.593, -0.111, 0.164, 0.218, 0.112, hair, 7)
      add('1', 0, 1.742, 0.008, 0.154, 0.042, 0.157, gold, 7)
    } else {
      round(0, 1.551, 0.05, 0.114, 0.089, 0.114, hair, 7)
      add('2.38', 0, 1.502, 0.076, 0.042, 0.146, 0.046, hair, 7)
      if (trader) round(0, 1.821, -0.016, 0.172, 0.076, 0.157, cloth, 7)
    }
    round(0, 1.474, 0, 0.204, 0.056, 0.182, trader ? cloth : linen)
  }
  const g = new T.BufferGeometry()
  for (const [name, arr, size] of [
    ['position', position, 3],
    ['normal', normal, 3],
    ['tone', tone, 4],
    ['joint', joint, 2],
  ])
    g.setAttribute(name, new T.Float32BufferAttribute(arr, size))
  g.setIndex(index)
  return g
}

const figure = shader(
  `
 attribute vec4 tone;attribute vec2 joint;
 attribute vec4 gait;attribute vec3 dye;
 varying vec3 wp,n,base,lp;varying float metal;
 void hinge(inout vec3 p,inout vec3 dir,vec2 origin,float r){
   float c=cos(r),s=sin(r);mat2 R=mat2(c,s,-s,c);
   p.yz=R*(p.yz-origin)+origin;dir.yz=R*dir.yz;
 }
 void main(){
   lp=position;
   float b=joint.x,k=abs(b);
   float phase=gait.x,motion=gait.y;
   float t=uTime+gait.w*13.;
   float side=sign(b),wave=sin(phase)*motion;
   vec3 p=position;vec3 dir=normal;
   if(k==2.){
     float knee=max(0.,side*cos(phase)+.04)*.77*motion;
     hinge(p,dir,vec2(.484,.015),knee);
   }
   if(k>0.&&k<3.){
     hinge(p,dir,vec2(.89,0.),(-side*wave*.45-.12*motion));
   }else if(k==3.||k==4.){
     bool spear=gait.z==1.&&b>0.;
     if(gait.z==2.&&b>0.){
       float beat=fract(uTime*.78);
       float lift=smoothstep(.06,.755,beat)*(1.-smoothstep(.755,1.,beat));
       if(k==4.)hinge(p,dir,vec2(1.12,.04),-.681-.409*lift);
       hinge(p,dir,vec2(1.397,0.),-.405-1.021*lift);
     }else{
       float hand=gait.z==2.?-.69:gait.z>=3.?-.39-.335*sin(t*1.614):0.;
       if(k==4.)hinge(p,dir,vec2(1.12,.04),spear?0.:hand-.103*motion-.087*sin(t*2.));
       hinge(p,dir,vec2(1.397,0.),spear?.012*wave:side*wave*.346-.071+.037*sin(t*2.+side)+hand*.23);
     }
   }else if(k==5.)p.z*=1.+abs(wave)*.55;
   else if(k==6.)p.z-=(1.42-p.y)*(.064+.12*motion+.059*sin(phase*.65));
   else if(k==7.){
     float a=sin(t*.77)*.21;
     if(gait.z==2.)hinge(p,dir,vec2(1.48,.01),.284+.102*cos(uTime*4.901));
     mat2 R=mat2(cos(a),sin(a),-sin(a),cos(a));
     p.xz=R*p.xz;dir.xz=R*dir.xz;
   }
   p.y+=.012*sin(2.625*t)*smoothstep(.95,1.35,p.y)+.048*abs(wave)*smoothstep(.05,.77,p.y);
   p.x+=.024*sin(phase)*motion*smoothstep(.35,1.57,p.y);
   mat4 mat=modelMatrix*instanceMatrix;
   wp=(mat*vec4(p,1.)).xyz;
   n=normalize(mat3(mat)*dir);
   base=tone.rgb;metal=tone.a;
   if(joint.y==1.)base=dye;
   if(joint.y==2.)base*=.72+.26*gait.w;
   if(joint.y==3.)base*=.84+gait.w;
   gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
 }`,
  surfaceHeader +
    `
 varying vec3 wp,n,base,lp;varying float metal;
 void main(){
  vec3 N=normalize(n);vec3 eye=normalize(cameraPosition-wp);
  vec3 L=normalize(vec3(-.717,.71,.14));
  float direct=sat(.25+.718*dot(N,L));
  float rim=pow(1.-sat(dot(eye,N)),3.);
  float night=uView==0.?uNight:.05;
  float spec=pow(sat(dot(reflect(-L,N),eye)),28.);
  vec2 uv=vec2((lp.x+.61*lp.z)*2.8,lp.y*1.69);
  vec4 weave=sampleSurface(uv,metal>.5?7.:5.);
  float fold=.86+.168*sin(uv.x*41.+lp.y*4.);
  float shade=.81+.19*smoothstep(.1,.97,lp.y);
  vec3 col=base*(vec3(.269,.307,.379)+vec3(.874,.719,.523)*direct*(1.-night*.69));
  col+=vec3(1.,.892,.648)*(spec*metal*.76+rim*(.116+metal*.442));
  if(uRoom>.5){
    float a=uRoom==2.?1.-smoothstep(.23,2.,distance(wp,vec3(.21,1.16,1.56))):0.;
    col*=mix(vec3(.98,.75,.64),vec3(.83,.91,1.1),step(2.5,uRoom));
    col+=vec3(1.,.336,.093)*(a*a+rim*.114)*(.83+.49*exp(-fract(uTime*.78)*18.));
  }
  if(wp.x>18.&&wp.x<59.&&abs(wp.z-115.5)<6.){
    float a=mod(wp.x-22.95+2.96,5.92)-2.96;
    float fire=1.-smoothstep(1.,4.,distance(vec3(abs(a),wp.y,abs(wp.z-115.5)),vec3(2.55,29.72,2.74)));
    col+=vec3(1.,.581,.254)*fire*(base+.081)*.38;
  }
  col*=shade*mix(.614+weave.b*.781,1.,smoothstep(1.47,1.63,lp.y))*mix(fold,1.,max(metal,smoothstep(1.35,1.61,lp.y)));
  gl_FragColor=vec4(fogged(col,wp),1.);
 }`,
)
const contact = shader(
  `
 varying vec2 st;
 void main(){st=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
  `
 varying vec2 st;
 void main(){gl_FragColor=vec4(.023,.012,.03,(1.-smoothstep(.063,.51,length(st)))*.51);}`,
  { transparent: true, side: T.DoubleSide, depthWrite: false },
)
function actors(parent, type, paths, interior = false) {
  const g = body(type === 1, type === 2 || type === 4, type === 3, type === 4)
  const count = paths.length
  const data = new T.InstancedBufferAttribute(new Float32Array(count * 4), 4)
  const dyes = new T.InstancedBufferAttribute(new Float32Array(count * 3), 3)
  const cloths = [0xbf4939, 0x345781, 0x316869, 0x90466c, 0x976e34, 0x297581, 0x552557, 0x879094]
  paths = paths.map(([ax, az, bx, bz, speed, rot = 0, escape = false], i) => {
    const c = rgb(
      type === 1
        ? 0x8a2636
        : interior
          ? type === 4
            ? 0x7d3825
            : type === 3
              ? 0x155181
              : 0x367766
          : cloths[Math.floor(rand() * cloths.length)],
    )
    dyes.setXYZ(i, c.r, c.g, c.b)
    const dist = Math.hypot(bx - ax, bz - az)
    return {
      ax,
      az,
      bx,
      bz,
      speed,
      rot,
      dist,
      offset: rand(),
      skin: rand(),
      scale: type === 1 ? 1.064 : interior ? (type === 4 ? 1.1 : 1.013) : 0.891 + rand() * 0.138,
      escape,
    }
  })
  g.setAttribute('gait', data)
  g.setAttribute('dye', dyes)
  const people = new T.InstancedMesh(g, figure, count)
  const geo = new T.PlaneGeometry(0.916, 1.26)
  geo.rotateX(-PI / 2)
  const shadows = new T.InstancedMesh(geo, contact, count)
  for (const a of [people, shadows]) {
    a.frustumCulled = false
    a.instanceMatrix.setUsage(T.DynamicDrawUsage)
    parent.add(a)
  }
  shadows.renderOrder = 1
  batches.push({ parent, type, paths, people, shadows, data, interior })
}
export function roomResidents(parent, zone) {
  const host = keepers[zone]
  if (!host) return
  const { x, z, yaw } = host
  actors(parent, zone === 'forge' ? 4 : zone === 'library' ? 3 : 2, [[x, z, x, z, 0, yaw]], true)
  if (zone === 'tavern') {
    actors(parent, 3, [[2.54, -4.71, 2.54, -4.71, 0, -0.86]], true)
    actors(parent, 0, [[1.363, -4.11, 1.363, -4.11, 0, 1.957]], true)
  }
}
export function residents() {
  const stalls = []
  for (let side of [-1, 1])
    for (let i = 0; i < 6; i++) {
      if ((side === -1 && i === 1) || (side === 1 && i === 3)) continue
      const x = 22.95 + i * 5.92,
        z = 115.5 + side * 3.912
      stalls.push([x, z, x, z, 0, side < 0 ? 0 : PI])
    }
  actors(city, 2, stalls)
  const guard = [],
    hall = []
  for (let s of [-1, 1]) {
    for (let z of [49.52, 80.75, 106.71, 129, 152, 189, 475])
      guard.push([s * 5.52, z, s * 5.52, z, 0, -s * 0.646])
    guard.push([s * 3.86, 214, s * 3.86, 285, 1.62])
    hall.push(
      [s * 4.21, 14.66, s * 4.21, 14.66, 0, -s * 0.72],
      [s * 3.74, -10.26, s * 3.74, -10.26, 0, -s * 0.718],
    )
  }
  actors(city, 1, guard)
  actors(halls, 1, hall)
  const crowd = [[], []]
  for (let i = 0; i < 9; i++) {
    const x = 26.88 + i * 3.01,
      z = 115.5 + (i % 2 === 0 ? -1 : 1) * 1.84
    if (i === 0 || i === 5) continue
    crowd[i % 2].push([x, z, x, z, 0, z > 115 ? 0 : PI])
  }
  for (let i = 0; i < 4; i++) {
    const z = 115.5 + (i % 2 ? -0.62 : 0.66)
    crowd[i % 2].push([i < 2 ? 20.4 : 37.5, z, i < 2 ? 36.76 : 53.281, z, 1.13 + rand() * 0.41])
  }
  for (let i = 0; i < 19; i++) {
    const x = ((i * 2.871) % 6.66) - 3.33
    const z = i < 11 ? 56 + rand() * 42 : 157 + rand() * 117
    crowd[i % 2].push([x, z, x, z + 29 + rand() * 17, 1.31 + rand() * 0.68])
  }
  for (let i = 0; i < 20; i++) {
    const x = ((i % 5) - 2) * 1.29 + rand() * 0.47
    crowd[i % 2].push([x, 82 + rand() * 47, x * 0.69, 274 + rand() * 104, 3.46 + rand(), 0, true])
  }
  actors(city, 0, crowd[0])
  actors(city, 3, crowd[1])
}
function height(x, z) {
  if (x > 16 && z > 110 && z < 122) return 26.458
  if (z > 467) return 22.715
  if (z > 146.43) return 22.186
  if (z > 133.56) return 22.357 + clamp(Math.round((145.68 - z) / 1.27), 0, 9) * 0.478
  if (z > 131.381) return 26.816
  return 62.756 - clamp(Math.floor((z - 39.69) / 1.433), 0, 63) * 0.559
}
export function moveResidents(t) {
  const flee = U.uEnd.value > 0.091
  for (const { parent, type, people, shadows, data, paths, interior } of batches) {
    if (!parent.visible || (interior && !parent.parent.visible)) continue
    let j = 0
    if (U.uEnd.value < 0.631)
      for (const a of paths) {
        if (a.escape !== flee && !(flee && type === 1)) continue
        const speed = a.speed * (flee && type === 1 ? 1.66 : 1)
        const path = (a.offset + ((t * speed) / Math.max(1, a.dist)) * 0.5) % 1
        const pos = a.escape ? path : 1 - Math.abs(path * 2 - 1)
        const x = a.ax + (a.bx - a.ax) * pos,
          z = a.az + (a.bz - a.az) * pos
        const y = interior ? 0.112 : parent === halls ? 0.052 : height(x, z)
        const range =
          (x - camera.position.x) ** 2 + (z - camera.position.z) ** 2 + (y + 1.252 - camera.position.y) ** 2
        if (range < 0.251 || range > 33856) continue
        const rot = a.dist
          ? Math.atan2(a.bx - a.ax, a.bz - a.az) + (path > 0.5 && !a.escape ? PI : 0)
          : a.rot + (type === 4 ? 0 : 0.084 * sin(t * 0.94 + a.skin * 8))
        temp.position.set(x, y, z)
        temp.rotation.set(0, rot, 0)
        temp.scale.setScalar(a.scale)
        temp.updateMatrix()
        people.setMatrixAt(j, temp.matrix)
        temp.position.y += 0.026
        temp.updateMatrix()
        shadows.setMatrixAt(j, temp.matrix)
        const gesture = type === 1 ? 1 : type === 4 ? 2 : interior ? 3 : 0
        data.setXYZW(
          j,
          t * (a.escape ? 13.2 : Math.max(1.2, speed * 4.57)) + a.skin * 39,
          a.dist ? (a.escape ? 1.46 : 1) : 0,
          gesture,
          a.skin,
        )
        j++
      }
    people.visible = shadows.visible = j > 0
    people.count = shadows.count = j
    people.instanceMatrix.needsUpdate = shadows.instanceMatrix.needsUpdate = data.needsUpdate = true
  }
}
