import {
  T,
  shader,
  basicVertex,
  world,
  camera,
  U,
  mesh,
  v,
  PI,
  TAU,
  rng,
  sin,
  cos,
  abs,
  max,
  min,
  clamp,
} from './engine.js'
import { waterNormals, seaShader } from './water.js'
import { surfaceHeader } from './materials.js'
const skyMat = shader(
  `
varying vec3 ray;
void main(){
 ray=position;
 vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
 gl_Position=clip.xyww;
}`,
  `
varying vec3 ray;
uniform float uDetail;
float density3(vec3 p){
  vec2 a=p.xz+floor(p.y)*vec2(39.,71.);
  float f=fract(p.y);
  return mix(noise2(a),noise2(a+vec2(39.,71.)),f*f*(3.-2.*f));
}
vec2 cloudLayer(vec3 d,vec3 sun,float rain){
  float depth=0.,light=0.;
  vec3 view=d/max(.067,d.y+.067);
  vec3 base=vec3(cameraPosition.x*.0011,0.,cameraPosition.z*.0011)+vec3(.008,0.,.003)*uTime;
  for(int i=0;i<5;i++){
    float y=(float(i)+.5)/5.;
    vec3 p=base+view*(.82+y*.316);
    p.y=y*.91;
    float big=density3(p);
    float small=density3(p*3.91+big*.77);
    float mass=smoothstep(.5-.22*rain,.785-.108*rain,big*.72+small*.28-abs(y-.52)*.105);
    float hit=mass*(1.-depth)*.589;
    float shaded=density3(p+sun*.21);
    light+=hit*sat(.39+2.73*(big-shaded)+.277*y);
    depth+=hit;
  }
  return vec2(depth,light/max(.001,depth));
}
float points(vec2 p,float power){
 vec2 cell=floor(p);
 vec4 r=texture2D(uNoise,(cell+.5)/256.);
 vec2 center=fract(p)-(.18+.64*r.rg);
 return step(power,r.b)*sat(1.-length(center)*6.)*(.38+.62*r.a)*(.86+.14*sin(r.g*32.+uTime*2.));
}
void main(){
 vec3 d=normalize(ray);
 float y=max(0.,d.y),fire=smoothstep(0.,.7,uEnd);
 float cosmic=step(1.5,uView)*(1.-step(2.5,uView));
 float other=step(2.5,uView);
 float night=max(uNight,cosmic),day=uDay;
 vec3 sun=normalize(vec3(-.38,.148+.41*day,-1.));
 float sd=length(d-sun);
 vec2 uv=vec2(atan(d.x,-d.z),asin(d.y));
 float band=smoothstep(.0,.48,y);
 vec3 high=mix(vec3(.078,.156,.337),vec3(.115,.405,.723),day);
 high=mix(high,vec3(.012,.029,.12),night);
 high=mix(high,vec3(.186,.039,.079),fire);
 vec3 horizon=mistColor(d);
 if(other>.5)high=uSky;
 if(cosmic>.5) {high=vec3(.023,.029,.106);horizon=vec3( .067,.109,.218);}
 vec3 mid=mix(vec3(.606,.415,.483),vec3(.373,.658,.891),day);
 mid=mix(mid,vec3(.056,.129,.276),night);
 mid=mix(mid,vec3(.601,.11,.097),fire);
 mid=mix(mid,mix(uSky,uMist,.35),other);
 mid=mix(mid,vec3(.049,.076,.17),cosmic);
 vec3 col=mix(horizon,mid,smoothstep(-.054,.215,y));
 col=mix(col,high,smoothstep(.055,.351,y));
 col*=1.-smoothstep(.45,1.,y)*.55;
 float radiant=exp(-sd*3.)*(1.-.65*other)*(1.-cosmic);
 col+=vec3( .615,.229,.092)*radiant*(1.-day*.77)*(1.-night);
 vec2 gal=vec2(d.x+d.z*.42,d.y-.42*d.x+.1*d.z)*4.;
 float gas=fb(gal+vec2(.001*uTime,2.));
 float dust=fb(gal*2.5+gas*3.);
 float neb=pow(sat(1.-abs(gal.y-1.+gas)*.64),2.)*(.74*dust+.4*gas);
 float celestial=max(night,max(cosmic,other*.68));
 col+=mix(vec3(.182,.14,.41),vec3(.096,.457,.601),gas)*neb*(celestial+.16);
 float stars=points(uv*94.,.92)+points(uv*212.+99.,.875)*.83+points(uv*37.,.952)*1.32;
 col+=mix(vec3(1.,.85,.61),vec3(.55,.84,1.),gas)*stars*mix(.7,1.,night)*sat(y*1.23+celestial)*(1.-day*.91);
 if(cosmic<.5){
  vec3 lunar=normalize(vec3(.302,.293,-1.));
  float rad=.085;
  if(other>.5){rad=.172;lunar=normalize(vec3(.38,.26,-1.));}
  vec3 lright=normalize(cross(lunar,vec3(0.,1.,0.)));
  vec3 lup=cross(lright,lunar);
  vec2 t=vec2(dot(d,lright),dot(d,lup))/rad;
  float dl=length(t);
  if(dot(d,lunar)>.0&&dl<2.35){
   float disk=sqrt(max(0.,1.-dl*dl));
   float diffuse=sat(dot(vec3(t,disk),normalize(vec3(-1.,.32,-.25))));
   vec3 moon=mix(vec3(.165,.229,.37),vec3(.973,.845,.704),diffuse);
   moon+=.26*pow(sat(dl),7.)*vec3(.68,.76,.99);
   moon+=(fb(t*6.)-.55)*(.16+.35*diffuse);
   float op=(1.-.7*day)*(1.-fire);
   col+=vec3(.211,.318,.546)*pow(sat(1.-abs(dl-1.)),6.)*.5*op;
   col=mix(col,moon,(1.-smoothstep(.99,1.,dl))*op*(.52+.4*night));
   vec2 r=mat2(.933,-.36,.36,.933)*t;
   float ring=length(r*vec2(1.,6.));
   float mask=smoothstep(1.17,1.22,ring)*(1.-smoothstep(1.7,1.82,ring));
   if(r.y<.0||dl>1.) col+=vec3(.989,.778,.641)*mask*(.104+.053*sin(ring*128.))*op;
  }
  if(night>.02){
   vec2 sky=vec2(uv.x*1.37,uv.y);
   float w=fb(vec2(sky.x*2.+uTime*.043,1.));
   float bot=.12+.173*sin(sky.x*3.+.09*uTime)+w*.4;
   float line=sky.y-bot;
   float fine=noise2(vec2(sky.x*85.,uTime*.25));
   float curtain=exp(-max(line,0.)*8.)*smoothstep(-.03,.02,line)*(.34+.42*fine+.3*w);
   col+=mix(vec3(.043,.96,.783),vec3(.594,.203,.965),sat(line*5.))*curtain*night*(1.-fire);
  }
  vec2 p=d.xz/(y+.083);
  p.x+=uTime*.009;
  float cloud=fb(p*.81+2.6);
  float detail=fb(p*3.8+cloud);
  float f=cloud*.76+detail*.24;
  float opacity=smoothstep(.41-fire*.16,.655,f)*smoothstep(.0,.102,y)*(1.-smoothstep(.55,.86,y));
  vec3 dark=mix(vec3(.249,.228,.385),vec3(.628,.746,.865),day);
  dark=mix(dark,vec3(.023,.061,.179),night);
  dark=mix(dark,vec3(.095,.038,.085),fire);
  dark=mix(dark,uSky,other*.8);
  vec3 highlight=mix(vec3(1.,.726,.523),vec3(.975,.987,1.),day);
  highlight=mix(highlight,vec3(.145,.262,.488),night);
  highlight=mix(highlight,vec3(.996,.293,.064),fire);
  vec3 skyCloud=mix(dark,highlight,sat(1.61-f*2.+radiant*.85+.14*detail));
  col=mix(col,skyCloud,opacity*(.595-.21*night));
  vec3 sc=mix(vec3(1.,.818,.54),vec3(1.,.975,.89),day);
  float disc=1.-smoothstep(.03,.0318,sd);
  col+=sc*(disc*.95+exp(-sd*22.)*.81+exp(-sd*4.)*.13)*(1.-night)*(1.-fire*.81)*(1.-.55*other);
  if(uView<.5){
    float storm=uRain*.64+uStorm*.36;
    if(y>.021&&uDetail>.5){
      vec2 puff=cloudLayer(d,sun,storm);
      vec3 cloudColor=mix(dark*.91,highlight*1.09,puff.y);
      float weight=puff.x*smoothstep(.021,.155,y)*(.616+storm*.372);
      col=mix(col,cloudColor,weight*(1.-.58*night));
    }
    vec3 overcast=mix(vec3(.118,.161,.274),vec3(.551,.613,.704),sat((1.-f)*1.36));
    overcast*=1.-.54*night-.24*uStorm;
    col=mix(col,overcast,storm*.81);
    col+=vec3(.598,.769,1.)*uFlash;
    if(uEra>1.5){
       float smoke=fb(p*.66+vec2(uTime*.011,.32));
       vec3 cinder=mix(vec3(.085,.087,.153),vec3(.665,.395,.327),sat(.91-2.3*y+.48*smoke));
       col=mix(col,cinder,.843);
       col+=vec3(.342,.222,.096)*(disc+.63*exp(-sd*15.));
    }
  }
 }
 if(d.y<.0&&cosmic<.5)col=mix(col,horizon,sat(-d.y*4.));
 gl_FragColor=vec4(col,1.);
}`,
  { side: T.BackSide, depthWrite: false, depthTest: false },
)
const sky = mesh(world, new T.BoxGeometry(2, 2, 2), skyMat)
sky.frustumCulled = false
sky.renderOrder = -1000
const terrainMaterial = shader(
  `
 varying vec3 wp,vn;
 void main(){
 wp=position;vn=normal;
 gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
 }
`,
  surfaceHeader +
    `
 varying vec3 wp,vn;
 void main(){
  if(uMirror>.5&&wp.y<-.04)discard;
  vec3 base=normalize(vn);
  if(!gl_FrontFacing)base=-base;
  float dist=length(cameraPosition-wp);
  vec3 weights=pow(abs(base),vec3(3.));
  weights/=max(.01,dot(weights,vec3(1.)));
  vec3 q=wp/91.;
  vec4 yz=sampleSurface(q.zy,3.);
  vec4 xz=sampleSurface(q.xz,3.);
  vec4 xy=sampleSurface(q.xy,3.);
  vec4 detail=sampleSurface((q.xy+vec2(.58,-.39)*q.z)*3.49,8.);
  float mineral=dot(vec3(yz.b,xz.b,xy.b),weights);
  vec3 facets=vec3(0.,yz.g-.5,yz.r-.5)*weights.x+
              vec3(xz.r-.5,0.,xz.g-.5)*weights.y+
              vec3(xy.r-.5,xy.g-.5,0.)*weights.z;
  vec3 n=normalize(base+facets*1.42+vec3(detail.rg-.5,0.)*.63);
  vec2 field=wp.xz*.017+wp.y*.0034;
  float bank=fb(field);
  float strata=pow(sat(.5+(.32*(detail.b-.5)+mineral-.5)),1.23);
  bool land=uView>2.5;
  float altitude=wp.y-(.133*length(wp.xz)+10.)+(bank-.5)*66.+(detail.b-.5)*46.;
  if(land)altitude+=uRegion==3.?13.:-95.;
  float snow=smoothstep(-26.,30.,altitude)*smoothstep(.143,.61,n.y+(mineral-.5)*.73);
  vec3 granite=mix(vec3(.083,.088,.151),vec3(.503,.451,.438),strata);
  vec3 ice=mix(vec3(.49,.584,.728),vec3(.99,.962,.913),.19+strata*.71);
  vec3 rock=mix(granite,ice,snow);
  vec3 sky=mix(vec3(.498,.51,.726),vec3(.627,.726,.81),uDay);
  vec3 sunshine=mix(vec3(1.2,.73,.426),vec3(1.04,.941,.815),uDay);
  float lit=sat(dot(n,normalize(vec3(-.79,.46,-.13))));
  vec3 col=rock*(sky*(.68+max(base.y,0.)*.36)+sunshine*lit);
  col*=mix(vec3(1.),vec3(.201,.327,.579),uNight);
  col*=mix(vec3(1.),vec3(1.25,.54,.273),uEnd);
  vec3 mist=mistColor(normalize(wp-cameraPosition));
  mist=mix(mist,mix(vec3(.232,.282,.475),vec3(.318,.563,.738),uDay),.61*(1.-uEnd)*smoothstep(3.,124.,wp.y));
  float vapor=smoothstep(0.,1.,fb(field*.57+uTime*.0015));
  float depth=1.-exp(-dist*(.000781+exp(-max(wp.y,0.)*.023)*(.00147+vapor*.00136)));
  if(land){
    mist=uMist;
    if(uRegion==2.)col=col*vec3(.54,.89,.69)+vec3(.019,.095,.064)*smoothstep(-.22,.53,n.y);
    if(uRegion==3.)col=mix(col*vec3(.716,.884,1.11),uMist,.19);
    if(uRegion==7.)col*=vec3(.22,.52,.64);
    if(uRegion==8.)col=col*vec3(.723,.269,.17)+vec3(.59,.135,.021)*exp(-max(0.,wp.y)*.076);
    depth=1.-exp(-dist*(.00156+exp(-max(wp.y,0.)*.063)*(.0027+vapor*.00278)));
  }
  if(!land){
    mist=mix(mist,vec3(.239,.312,.452)*(1.-.59*uNight),.76*uRain);
    col*=1.-.26*uRain;
    depth=min(1.,depth+.31*uRain);
    if(uEra>1.5){col=vec3(.178,.119,.137)+min(vec3(.195),col*.326);mist=vec3(.571,.336,.293);}
  }
  col=mix(col,mist,min(.969,depth));
  gl_FragColor=vec4(col,1.);
 }`,
  { side: T.DoubleSide },
)
terrainMaterial.userData.shared = true
export function mountains(parent, realm = 0) {
  const rand = rng(436 + realm * 957),
    g = new T.BufferGeometry(),
    verts = [],
    idx = []
  // Continuous radial ridges with small gullies running down each face.
  for (let row = 0; row < (realm ? 2 : 3); row++) {
    const n = realm ? 462 : [814, 641, 508][row],
      m = realm ? 18 : [28, 24, 20][row],
      radius = [502, 793, 1170][row],
      phase = row * 2.287
    const heights = Array.from({ length: n }, () => rand() - 0.5)
    function sample(a, f, seed = 0) {
      const k = (((a * f + seed) % f) + f) % f,
        j = Math.floor(k),
        d = k - j
      const at = (i) => heights[(Math.floor((i * n) / f) + f * 47 + 79 * row) % n]
      return at(j % f) * (1 - d) + at((j + 1) % f) * d
    }
    const start = verts.length / 3
    for (let i = 0; i < n; i++) {
      const w = i / n,
        a = w * TAU
      const rr = radius + max(0, -cos(a)) ** 3 * 310 + 39 * sin(5 * a + phase) + 21 * sin(14 * a + phase)
      const shape = realm
        ? 0.91 + 0.14 * sin(3 * a + phase)
        : (0.43 + 0.57 * clamp((abs(sin(a)) - 0.035) * 3.06)) * (cos(a) > 0.55 && row === 0 ? 0.42 : 1)
      const ridge =
        0.668 +
        0.154 * sin(a * 8 + phase) +
        0.104 * cos(a * 16 + phase) +
        0.065 * sin(28 * a - phase) +
        sample(w, 43) * 0.227
      const ridgeY = [150, 221, 313][row] * shape * (1 - 0.215 * Math.pow(Math.max(0, cos(a + 0.29)), 19))
      const shift = sample(w, 10) * 0.27
      for (let j = 0; j <= m; j++) {
        const u = j / m,
          s = 1 - abs(2 * u - 1)
        const x = w + 0.004 * sin(u * 4 + 2 * a) + shift * 0.013 * (1 - s)
        const creases =
          0.127 * sample(x, 86) + 0.097 * sample(x, 164) + 0.069 * sample(x, 339) + 0.033 * sample(x, 421)
        const fluting = abs(sample(x + sin(u * 4) * 0.0017, 65)) * 0.187
        const grain = (rand() - 0.5) * 0.022
        const h =
          ridgeY *
            (s ** 1.36 * (ridge + creases * 0.73) +
              s * (fluting + grain) +
              sin(s * PI) * (0.32 * sample(x, 31) + creases + 0.09)) -
          9
        const r = rr + (u - 0.55) * radius * 0.42 + (rand() - 0.5) * 1.8
        const scale = realm ? 0.398 : 1
        verts.push(sin(a) * r * scale, h * scale, -cos(a) * r * scale)
        if (j < m) {
          const o = start + i * (m + 1) + j,
            b = start + ((i + 1) % n) * (m + 1) + j
          idx.push(o, b, o + 1, b, b + 1, o + 1)
        }
      }
    }
  }
  g.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  mesh(parent, g, terrainMaterial)
}
const mirror = new T.PerspectiveCamera()
const rt = new T.WebGLRenderTarget(800, 448, { depthBuffer: true })
const refl = new T.Matrix4()
const seaMat = shader(
  basicVertex,
  seaShader,
  { side: T.DoubleSide },
  { scene: { value: rt.texture }, mirrorSpace: { value: refl }, uSwells: { value: waterNormals() } },
)
let sea
export function ocean(parent) {
  sea = mesh(parent, new T.PlaneGeometry(4300, 4300), seaMat)
  sea.rotation.x = -PI / 2
}
let lastMirror = -1,
  quality = 1
const oldEye = v(),
  oldRot = new T.Quaternion()
export function setMirror(w, h, q) {
  quality = q
  let l = Math.min(w, q === 0 ? 384 : q === 1 ? 784 : 1100)
  rt.setSize(Math.round(l), Math.round((l * h) / w))
  lastMirror = -1
}
export function drawMirror(renderer, time, force = false) {
  const hall = U.uView.value === 1
  if (!hall && (!sea || !sea.parent.visible || U.uView.value !== 0)) return
  if (hall && (quality === 0 || U.uRoom.value > 0.5)) return
  const changed = hall !== !!U.uFloor.value
  const moved =
    oldEye.distanceToSquared(camera.position) > 0.00002 || oldRot.angleTo(camera.quaternion) > 0.0001
  if (
    !force &&
    !changed &&
    lastMirror >= 0 &&
    !moved &&
    Math.abs(time - lastMirror) < (hall ? 0.126 : quality === 0 ? 0.25 : 0.09)
  )
    return
  oldEye.copy(camera.position)
  oldRot.copy(camera.quaternion)
  lastMirror = time
  camera.updateMatrixWorld()
  const dir = camera.getWorldDirection(v())
  dir.y *= -1
  mirror.position.copy(camera.position)
  mirror.position.y *= -1
  if (hall) mirror.position.y += 0.038
  mirror.up.set(0, 1, 0).applyQuaternion(camera.quaternion)
  mirror.up.y *= -1
  mirror.up.multiplyScalar(-1)
  mirror.lookAt(dir.add(mirror.position))
  mirror.projectionMatrix.copy(camera.projectionMatrix)
  mirror.updateMatrixWorld()
  refl.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse)
  U.uMirror.value = 1
  U.uFloor.value = null
  sea.visible = false
  renderer.setRenderTarget(rt)
  renderer.render(world, mirror)
  renderer.setRenderTarget(null)
  U.uMirror.value = 0
  if (hall) {
    U.uFloor.value = rt.texture
    U.uFloorSpace.value.copy(refl)
  }
  sea.visible = true
}
