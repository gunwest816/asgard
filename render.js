import { T, U, world, camera, bakeShadows, min, v } from './engine.js'
import { mapUniforms, readSurfaces } from './materials.js'
import { drawMirror, setMirror } from './sky.js'
import { captureProbe } from './reflection.js'
const screen = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
const screenScene = new T.Scene(),
  plane = new T.Mesh(new T.PlaneGeometry(2, 2))
plane.frustumCulled = false
screenScene.add(plane)
const pass = (fragment, uniforms) =>
  new T.ShaderMaterial({
    uniforms,
    vertexShader: 'varying vec2 p; void main(){p=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: 'varying vec2 p;uniform sampler2D src;uniform vec2 d;' + fragment,
    depthTest: false,
    depthWrite: false,
  })
const src = { value: null },
  d = { value: new T.Vector2() }
const extract = pass(
  `
void main(){
 vec3 col=vec3(0.);
 for(int y=0;y<2;y++)for(int x=0;x<2;x++){
  vec3 t=texture2D(src,p+(vec2(float(x),float(y))-.5)*d).rgb;
  float l=dot(t,vec3(.27,.56,.17));
  col+=t*smoothstep(.59,.975,l)*.25;
 }
 gl_FragColor=vec4(col,1.);
}`,
  { src, d },
)
const soften = pass(
  `
void main(){
 vec3 c=texture2D(src,p).rgb*.196;
 c+=(texture2D(src,p+d*1.41).rgb+texture2D(src,p-d*1.41).rgb)*.279;
 c+=(texture2D(src,p+d*3.31).rgb+texture2D(src,p-d*3.31).rgb)*.108;
 c+=(texture2D(src,p+d*5.13).rgb+texture2D(src,p-d*5.13).rgb)*.015;
 gl_FragColor=vec4(c,1.);
}`,
  { src, d },
)
const solar = v(),
  direction = v()
export const grade = new T.Vector4(0, 1, 1, 0)
export const lens = new T.Vector2(0, 0)
let composing = false
const finish = pass(
  `
uniform sampler2D aura;
uniform float night,fire;
uniform sampler2D distanceMap;
uniform vec4 grade;
uniform vec2 lens,clip;
uniform vec3 sun;
float distanceAt(vec2 pos){
 float a=texture2D(distanceMap,pos).r;
 return clip.x*clip.y/(clip.y-a*(clip.y-clip.x));
}
void main(){
 vec3 u=texture2D(src,p).rgb;
 vec3 glow=texture2D(aura,p).rgb;
 if(lens.y>.001){
   float focus=lens.x<.1?distanceAt(vec2(.5)):lens.x;
   float depth=distanceAt(p);
   float coc=clamp(abs(focus-depth)/max(.1,depth),0.,1.);
   vec2 radius=vec2(d.x/d.y,1.)*coc*lens.y*.0155;
   vec2 blade=vec2(0.,1.);
   vec3 total=u;
   float weight=1.;
   for(int i=0;i<21;i++){
     blade=mat2(-.737,-.675,.675,-.737)*blade;
     vec2 uv=clamp(p+radius*blade*sqrt((float(i)+.5)/21.),.001,.999);
     float z=distanceAt(uv);
     float a=smoothstep(.03,.33,abs(focus-z)/max(.01,z))+.17;
     total+=texture2D(src,uv).rgb*a;
     weight+=a;
   }
   u=total/weight;
 }
 if(sun.z>.001){
   vec2 toward=(sun.xy-p)*.049;
   vec2 q=p;float sum=0.;
   for(int j=0;j<13;j++){
     q+=toward;
     float light=dot(texture2D(aura,q).rgb,vec3(.368,.522,.11));
     sum+=light*smoothstep(.29,.85,light)*(.9-.052*float(j));
   }
   float fade=1.-smoothstep(.04,.53,length((p-sun.xy)*vec2(1.44,1.)));
   u+=vec3(1.,.715,.394)*.043*sun.z*sum*fade;
 }
 u+=glow*(.42+.15*night+fire*.18)*(1.-.71*u);
 u=(u-.35)*1.084+.35;
 u=mix(vec3(dot(u,vec3(.25,.621,.129))),u,1.078);
 u+=vec3(-.012,.007,.036)*(1.-u);
 u=pow(max(u,0.),vec3(1.))*exp2(grade.x);
 u=(u-.39)*grade.y+.39;
 u=mix(vec3(dot(u,vec3(.253,.639,.108))),u,grade.z);
 u*=vec3(1.+.246*grade.w,1.+.041*grade.w,1.-.248*grade.w);
 float mask=length((p-.5)*vec2(1.,1.09));
 u*=1.-.23*smoothstep(.311,.728,mask);
 u+=(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00583))))-.5)*.008;
 gl_FragColor=vec4(u,1.);
}`,
  {
    src,
    d,
    aura: { value: null },
    night: U.uNight,
    fire: U.uEnd,
    grade: { value: grade },
    lens: { value: lens },
    clip: { value: new T.Vector2(camera.near, camera.far) },
    distanceMap: { value: null },
    sun: { value: solar },
  },
)
const low = () => new T.WebGLRenderTarget(2, 2, { depthBuffer: false })
const temp = low(),
  bloom = low()
let sceneTex,
  renderer,
  quality = 1,
  scale = 1,
  invalid = true
export function createRenderer(canvas, q = 1) {
  renderer = new T.WebGLRenderer({
    canvas,
    alpha: false,
    antialias: false,
    powerPreference: 'high-performance',
  })
  renderer.setClearColor(0x080d15)
  bakeShadows(renderer)
  setQuality(q)
}
export function setQuality(q) {
  quality = q
  mapUniforms.uDetail.value = q
  if (mapUniforms.uSurface.value)
    readSurfaces(q).catch((err) => console.error('Ошибка карт материалов', err))
  sceneTex?.dispose()
  sceneTex = new T.WebGLRenderTarget(2, 2, {
    samples: Math.min(renderer.capabilities.maxSamples, [0, 4, 4][q]),
    depthTexture: new T.DepthTexture(2, 2, T.UnsignedIntType),
  })
  resize()
}
export function resize(exportWidth = 0) {
  const portrait = innerHeight > innerWidth
  const wide = portrait ? 9 / 16 : 16 / 9
  const w = composing ? Math.min(innerWidth, innerHeight * wide) : innerWidth,
    h = composing ? w / wide : innerHeight,
    area = w * h
  scale = Math.min(
    [1, 1.4, 2][quality],
    devicePixelRatio,
    Math.sqrt([920000, 2220000, 4290000][quality] / area),
  )
  if (quality === 0) scale *= 0.89
  if (exportWidth) scale = exportWidth / w
  let x = Math.round(w * scale),
    y = Math.round(h * scale)
  U.uScale.value = scale
  renderer.setSize(x, y, false)
  camera.aspect = w / h
  camera.updateProjectionMatrix()
  sceneTex.setSize(x, y)
  bloom.setSize(Math.ceil(x / 4), Math.ceil(y / 4))
  temp.setSize(bloom.width, bloom.height)
  setMirror(x, y, exportWidth ? 2 : quality)
  invalid = true
}
function post(mat, source, target, x, y) {
  src.value = source.texture
  d.value.set(x, y)
  plane.material = mat
  renderer.setRenderTarget(target)
  renderer.render(screenScene, screen)
}
export function render(t, still = false) {
  bakeShadows(renderer)
  if (!still) captureProbe(renderer, t, quality)
  drawMirror(renderer, t, invalid)
  invalid = false
  renderer.setRenderTarget(sceneTex)
  renderer.render(world, camera)
  post(extract, sceneTex, bloom, 2 / sceneTex.width, 2 / sceneTex.height)
  post(soften, bloom, temp, 1.14 / bloom.width, 0)
  post(soften, temp, bloom, 0, 1.14 / bloom.height)
  finish.uniforms.aura.value = bloom.texture
  finish.uniforms.distanceMap.value = sceneTex.depthTexture
  solar.z = 0
  if (quality && U.uView.value === 0 && document.body.dataset.mode !== 'travel') {
    const dir = direction.set(-0.38, 0.148 + 0.41 * U.uDay.value, -1).normalize()
    solar.copy(dir).multiplyScalar(1988).add(camera.position).project(camera)
    const visible = solar.z < 1 && Math.abs(solar.x) < 1.1 && Math.abs(solar.y) < 1.13
    solar.set(
      solar.x * 0.5 + 0.5,
      solar.y * 0.5 + 0.5,
      visible ? (1 - U.uNight.value) * (1 - U.uEnd.value) * (1 - U.uRain.value) : 0,
    )
  }
  post(finish, sceneTex, null, 1 / sceneTex.width, 1 / sceneTex.height)
}
export function frameCamera(active) {
  composing = active
  resize()
}
export async function photograph(t, size) {
  const portrait = innerHeight > innerWidth
  const w = portrait ? (size * 9) / 16 : size
  const canvas = renderer.domElement,
    prev = sceneTex.samples
  if (
    size > renderer.capabilities.maxTextureSize ||
    size > renderer.getContext().getParameter(renderer.getContext().MAX_RENDERBUFFER_SIZE)
  )
    throw new Error('resolution')
  let png
  try {
    sceneTex.samples = 0
    resize(w)
    render(t, true)
    if (canvas.width !== w || canvas.height !== (portrait ? size : (size * 9) / 16))
      throw new Error('resolution')
    png = new Promise((resolve, reject) =>
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('no png'))), 'image/png'),
    )
  } finally {
    sceneTex.samples = prev
    resize()
    render(t, true)
  }
  return await png
}
