import { T, group, mesh, camera, v, PI, TAU, sin, cos, rng, shader, clamp, smooth } from './engine.js'
import { city } from './city.js'
import { worlds } from './yggdrasil.js'

const flight = group(),
  aperture = group(city),
  transit = { progress: { value: 0 }, hue: { value: new T.Color() } }
flight.visible = aperture.visible = false
const opening = shader(
  `
 varying vec2 st;
 void main(){
  st=position.xy/12.;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`,
  `
 varying vec2 st;uniform float progress;uniform vec3 hue;
 void main(){
  float r=length(st);float a=atan(st.y,st.x);
  float t=progress*19.;
  float curl=a+.56*log(.09+r)-t*.128;
  vec2 spiral=vec2(cos(curl),sin(curl));
  float wave=fb(spiral*5.2+r*3.-t*.437);
  float grain=noise2(spiral*36.+r*11.-t);
  float ring=1.-smoothstep(.916,.998,r);
  float filament=pow(sat(.5+.5*sin(curl*16.+r*19.+wave*9.-t*1.62)),7.);
  float veins=filament*(.26+1.46*grain)+.247*grain*wave;
  vec3 prism=.43+.36*cos(6.283*vec3(.12,.79,.6)+3.*curl+r*4.7);
  vec3 col=vec3(.013,.031,.105)+mix(prism,hue,.58)*(.21+veins)*(.45+wave*.73);
  col+=vec3(.4,.84,1.)*pow(1.-min(1.,r),6.)*3.2;
  col+=vec3(1.,.681,.201)*(.45+wave)*exp(-abs(r-.93)*29.);
  gl_FragColor=vec4(col,ring*smoothstep(.035,.213,progress)*(.72+.28*smoothstep(.16,.356,progress)));
 }`,
  { transparent: true, depthWrite: false, side: T.DoubleSide },
  transit,
)
mesh(aperture, new T.CircleGeometry(12, 80), opening)
aperture.position.set(0, 39, 491.9)
const warpShader = shader(
  `
 varying vec3 p;varying vec2 st;
 void main(){st=uv;p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
`,
  `
 varying vec3 p;varying vec2 st;
 uniform float progress;uniform vec3 hue;
 void main(){
  float depth=length(cameraPosition-p);
  float a=atan(p.y,p.x)+.003*p.z;
  float t=progress;
  vec2 q=vec2(cos(a),sin(a));
  float noise=fb(q*6.+vec2(.004*p.z+t*18.,t*7.));
  float fiber=pow(noise2(q*137.+vec2(p.z*.015+t*33.,0.)),4.);
  float light=pow(sat(.5+.5*cos(a*33.+noise*9.)),6.);
  vec3 prism=.527+.445*cos(6.283*(vec3(.126,.819,.568)+a*.22+t*.463));
  vec3 col=mix(prism,hue,.31)*(.186+1.04*fiber+.648*light+.333*noise);
  float arc=abs(fract(p.z/45.)-.5);
  col+=vec3(.84,.68,.372)*.59*(1.-smoothstep(.0,.055,arc));
  col+=vec3(.41,.76,1.)*pow(.5+.5*cos(a*7.+noise*2.08+t*8.),5.)*.491;
  col=mix(col,vec3(.86,.95,1.),smoothstep(54.,330.,depth));
  gl_FragColor=vec4(col,1.);
 }`,
  { side: T.DoubleSide },
  transit,
)
const tube = new T.CylinderGeometry(12, 12, 1450, 96, 1, true)
tube.rotateX(PI / 2)
tube.translate(0, 0, -665)
mesh(flight, tube, warpShader)
const start = v(),
  target = v(),
  up = v(0, 1, 0),
  random = rng(3236)
let stars = []
for (let j = 0; j < 430; j++) {
  const a = TAU * random(),
    r = 1.4 + 10.5 * random(),
    x = r * sin(a),
    y = r * cos(a),
    z = -random() * 1270
  stars.push(x, y, z, x, y, z - 6 - random() * 26)
}
const geom = new T.BufferGeometry()
geom.setAttribute('position', new T.Float32BufferAttribute(stars, 3))
flight.add(
  new T.LineSegments(
    geom,
    new T.LineBasicMaterial({
      color: 0xfff8e5,
      opacity: 0.67,
      transparent: true,
      blending: T.AdditiveBlending,
    }),
  ),
)
mesh(flight, new T.CircleGeometry(13, 48), new T.MeshBasicMaterial({ color: 0xf3ffff }), 0, 0, -1042)
const arcMesh = mesh(
  flight,
  new T.TorusGeometry(11, 0.134, 5, 80),
  new T.MeshBasicMaterial({ color: 0xffda79 }),
)
function lens(f) {
  camera.fov = f
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
}
export function stopTravel() {
  flight.visible = aperture.visible = false
  transit.progress.value = 0
  camera.up.copy(up)
}
export function travel(id, p) {
  const u = clamp(p)
  transit.hue.value.setHex(worlds[id].color, T.LinearSRGBColorSpace)
  transit.progress.value = u
  const entry = 0.416
  flight.visible = u >= entry
  aperture.visible = city.visible = !flight.visible
  let white = 0
  if (!flight.visible) {
    const t = smooth(u / entry)
    start.set(-5.32 * (1 - t), 29.6 + 9.4 * t, 438 + 55 * t)
    aperture.scale.setScalar(0.1 + smooth(clamp(u * 3.21)) * 0.996)
    camera.position.copy(start)
    camera.lookAt(0, 39, 497)
    lens(49 + 33 * t * t * t)
    white = smooth(clamp((u - entry + 0.062) / 0.062))
  } else {
    const t = (u - entry) / (1 - entry),
      a = 7 * t
    const z = -(205 * t + 728 * t * t)
    camera.position.set(1.52 * sin(a), 0.871 * cos(a), z)
    camera.lookAt(target.set(1.24 * cos(a), 1.29 * sin(a), z - 27))
    camera.rotateZ(0.11 * sin(a * 1.5))
    lens(82 + 17 * sin(t * PI))
    arcMesh.position.z = z - 9 - (1 - ((t * 9) % 1)) * 147
    white = 1 - smooth(clamp(t / 0.112)) + smooth(clamp((t - 0.84) / 0.16))
  }
  return white
}
