import * as T from 'three'
import { materialData, mapUniforms, surfaceHeader } from './materials.js'
import { canopy, foliageShader } from './foliage.js'
export { T }
export const PI = Math.PI,
  TAU = PI * 2,
  { sin, cos, sqrt, abs, pow, min, max } = Math
export const clamp = (a, b = 0, c = 1) => min(c, max(b, a)),
  lerp = (a, b, t) => a + (b - a) * t
export const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
export const smooth = (t) => t * t * (3 - 2 * t)
export function rng(seed = 23) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
export function rgb(hex) {
  return new T.Color().setHex(hex, T.LinearSRGBColorSpace)
}
export const world = new T.Scene(),
  camera = new T.PerspectiveCamera(46, 1, 0.13, 4200)
export const U = {
  ...mapUniforms,
  uRoom: { value: 0 },
  uRain: { value: 0 },
  uStorm: { value: 0 },
  uFlash: { value: 0 },
  uEra: { value: 0 },
  uProbe: { value: null },
  uProbeWeight: { value: 0 },
  uFloor: { value: null },
  uFloorSpace: { value: new T.Matrix4() },
  uTime: { value: 0 },
  uNight: { value: 0 },
  uDay: { value: 0 },
  uEnd: { value: 0 },
  uView: { value: 0 },
  uRegion: { value: 0 },
  uMirror: { value: 0 },
  uSky: { value: rgb(0x284772) },
  uMist: { value: rgb(0xffc390) },
  uSun: { value: v(-0.76, 0.55, -0.39).normalize() },
  uHue: { value: rgb(0x78defe) },
  uNoise: { value: null },
  uScale: { value: 1 },
  uDepth: { value: null },
  uLightVP: { value: new T.Matrix4() },
}
const noise = new Uint8Array(256 * 256 * 4),
  random = rng(9)
for (let i = 0; i < noise.length; i++) noise[i] = random() * 256
const tex = (U.uNoise.value = new T.DataTexture(noise, 256, 256))
tex.wrapS = tex.wrapT = T.RepeatWrapping
tex.minFilter = tex.magFilter = T.LinearFilter
tex.needsUpdate = true
export const header = `
uniform float uTime,uNight,uDay,uEnd,uView,uMirror,uScale,uRegion;
uniform float uRoom,uRain,uStorm,uFlash,uEra;
uniform vec3 uSky,uMist,uHue,uSun;
uniform sampler2D uNoise;
const float pi=3.14159265;
float sat(float a){return clamp(a,0.,1.);}
float noise2(vec2 p){
 vec2 q=fract(p);q=q*q*(3.-2.*q);
 return texture2D(uNoise,(floor(p)+q+.5)/256.).x;
}
float fb(vec2 p){
 mat2 m=mat2(1.65,-1.21,1.21,1.65);
 return noise2(p)*.5+noise2(m*p)*.25+noise2(m*m*p)*.15+noise2(m*m*m*p)*.1;
}
vec3 mistColor(vec3 d){
 vec3 c=mix(vec3(.99,.705,.53),vec3(.69,.856,.96),uDay);
 c=mix(c,vec3(.21,.32,.53),uNight);
 if(uView>1.5) c=uMist;
 return mix(c,vec3(.92,.246,.105),smoothstep(.02,.8,uEnd));
}
vec3 fogged(vec3 col,vec3 p){
 vec3 dp=p-cameraPosition;
 float d=length(dp);
 float h=exp(-max(0.,p.y)*.009);
 float f=1.-exp(-.00050*d*(.46+h*1.2)*(.54+.46*smoothstep(240.,840.,d)));
 vec3 mist=mistColor(dp/d);
 mist=mix(mist,vec3(.67,.56,.63),.25*(1.-uDay)*(1.-uNight)*(1.-uEnd));
 if(uView>.5&&uView<1.5){ f=1.-exp(-.004*d); mist=vec3(.306,.193,.125);}
 if(uView>1.5&&uView<2.5){ f=1.-exp(-.0007*d); mist=vec3(.15,.25,.38);}
 if(uView>2.5) f=1.-exp(-.002*d);
 return mix(col,mist,sat(f));
}
`
export function shader(vertex, fragment, opts = {}, extras = {}) {
  return new T.ShaderMaterial({
    uniforms: { ...U, ...extras },
    vertexShader: header + vertex,
    fragmentShader: header + fragment,
    ...opts,
  })
}
export const basicVertex = `
varying vec3 wp; varying vec2 st;
void main(){
 st=uv;wp=(modelMatrix*vec4(position,1.)).xyz;
 gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
}`
export const fall = `
vec3 falling(vec3 p,vec4 pivot){
 if(uEnd<=0.||pivot.w<.001) return p;
 float t=smoothstep(pivot.w,pivot.w+.29,uEnd);
 vec3 d=p-pivot.xyz;
 float side=sign(sin(pivot.x*1.73+pivot.z*.84+11.));
 float a=side*t*1.23;
 d.xy=mat2(cos(a),-sin(a),sin(a),cos(a))*d.xy;
 d.y-=t*t*(50.+abs(d.y)*.91);
 d.z+=t*8.;
 return pivot.xyz+d;
}`
const buildingMat = shader(
  fall +
    `
attribute vec4 pivot;
attribute vec3 finish;
attribute vec4 mapping;
varying vec3 wp,vn,tint,surface;
varying vec2 st, tileUV;
flat varying vec3 material;
varying vec3 local;
void main(){
 mat4 m=modelMatrix*instanceMatrix;
 mat3 n=mat3(m);
 vec3 scale=vec3(length(n[0]),length(n[1]),length(n[2]));
 vec3 nor=normal/(scale*scale);
 vn=normalize(n*nor);
 vec3 orig=(m*vec4(position,1.)).xyz;
 wp=falling(orig,pivot);
 if(uEnd>0.&&pivot.w>.001)vn=normalize(falling(orig+vn,pivot)-wp);
 st=uv;tint=instanceColor;surface=finish;
 vec3 p=position*scale;
 local=position;
 float freq=mapping.y;
 material=vec3(mapping.x,mapping.z,mapping.w);
 vec2 coord=uv;
 if(mapping.z<.5){
  vec3 an=abs(normal);
  coord=an.y>.6?p.xz:(an.x>.6?p.zy:p.xy);
  if(mapping.x==4.&&scale.y>max(scale.x,scale.z))coord=coord.yx;
  coord*=freq;
  if(mapping.x==5.)coord=(an.y>.6?orig.xz:an.x>.6?orig.zy:orig.xy)*freq;
  else coord+=fract(m[3].xz*vec2(.623,.391)+m[3].y*.148);
 }else if(mapping.z<1.5){
  float repeatX=max(1.,floor(2.*pi*scale.x*freq+.5));
  coord=abs(normal.y)>.999?p.xz*freq:vec2(st.x*repeatX,st.y*scale.y*freq);
  coord+=fract(m[3].xz*.432);
 }else if(mapping.z<2.5){
  coord=uv*vec2(max(1.,floor(2.*pi*scale.x*freq)),1.);
 }else{
  coord=uv*max(vec2(1.),floor(scale.xy*freq*vec2(3.46,1.55)+.5));
 }
 tileUV=coord;
 gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
}`,
  surfaceHeader +
    `
varying vec3 wp,vn,tint,surface;
varying vec2 st,tileUV;
flat varying vec3 material;
varying vec3 local;
uniform sampler2D uFloor;uniform mat4 uFloorSpace;
uniform samplerCube uProbe;uniform float uProbeWeight;
uniform mat4 uLightVP;
uniform sampler2D uDepth;
float occlusion(vec3 n,vec3 sun){
 if(uView!=0.&&(uView!=3.||uRegion==6.))return 1.;
 vec3 q=(uLightVP*vec4(wp+.175*n,1.)).xyz*.5+.5;
 float sig=smoothstep(.475,.498,max(abs(q.x-.5),abs(q.y-.5)));
 if(sig>.998)return 1.;
 float bias=.00011+.00018*(1.-sat(dot(n,sun)));
 float a=0.;
 vec2 px=vec2(uView==3.?.00079:.00032);
 float width=(uDetail>1.5?1.69:1.18);
 for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++){
  vec2 tap=mat2(.866,.5,-.5,.866)*vec2(float(x),float(y));
  float z=textureLod(uDepth,q.xy+tap*px*width,0.).r;
  a+=smoothstep(-.000045,.000045,z-q.z+bias)/9.;
 }
 return mix(.154+.846*a,1.,max(sig,smoothstep(.03,.25,uEnd)));
}
// Use the projected grain to vary the actual direction of reflected light.
vec3 bumped(vec3 n,vec2 coord,vec2 slope){
 vec3 dX=dFdx(wp),dY=dFdy(wp);
 vec2 dx=dFdx(coord),dy=dFdy(coord);
 vec3 dp2perp=cross(dY,n);
 vec3 dp1perp=cross(n,dX);
 vec3 t=dp2perp*dx.x+dp1perp*dy.x;
 vec3 b=dp2perp*dx.y+dp1perp*dy.y;
 float inv=inversesqrt(max(1e-12,max(dot(t,t),dot(b,b))));
 return normalize(n+(t*slope.x+b*slope.y)*inv);
}
float facet(float phase,float width){
 return 1.-smoothstep(.0,width,abs(phase));
}
vec3 gilding(vec3 r,float rough,vec3 base,float nv,vec3 sun,float visibility,bool hall){
 float softness=rough*rough;
 float horizon=smoothstep(-.13-softness,.085+softness,r.y);
 vec3 daylight=mix(vec3(.92,.664,.41),vec3(.64,.774,.92),uDay);
 vec3 sky=mix(daylight,vec3(.096,.181,.39),uNight);
 sky=mix(sky,vec3(.96,.195,.043),uEnd);
 if(hall)sky=vec3(.39,.388,.427);
 vec3 ground=hall?vec3(.102,.097,.156):vec3(.107,.113,.174);
 float angle=atan(r.z,r.x);
 float row=sin(10.*angle+r.y*2.51)+.61*cos(15.*angle-r.y*4.3);
 float stripe=pow(sat(.5+.35*row),3.)*(1.-rough);
 float facade=smoothstep(.05,.58,r.y+sin(angle*7.)*.29+row*.18);
 vec3 env=mix(ground,sky,horizon);
 env*=.97-.54*facade;
 env+=mix(vec3(.83,.715,.528),vec3(.75,.492,.23),uNight)*(.37*stripe+.11)*(.82+.18*visibility);
 env+=vec3(.84,.63,.337)*pow(sat(dot(r,normalize(vec3(.8,.28,-.64)))),mix(42.,5.,rough))*.83;
 env+=vec3(1.,.84,.52)*pow(sat(dot(r,normalize(vec3(-.55,.34,.29)))),mix(30.,7.,rough))*.79;
 if(hall){
  float shaft=pow(sat(cos(angle*8.+.23*r.y)),5.);
  env+=vec3(.79,.595,.33)*shaft*(1.-rough)*sat(.9-.56*r.y);
  env+=vec3(.32,.51,.79)*pow(sat(-cos(angle*5.)),8.)*.59;
 }
 if(uProbeWeight>.5){
   vec3 actual=textureCube(uProbe,r).rgb;
   float surface=.27+.417*(1.-rough);
   env=mix(env,actual*1.29,surface);
 }
 vec3 fres=mix(base,vec3(.993,.944,.851),pow(1.-nv,4.));
 return env*fres*(.74+.26*visibility);
}
void main(){
 bool hall=uView>.5&&uView<1.5;
 if(uMirror>.5&&wp.y<(hall?.25:-.1))discard;
 vec3 faceN=normalize(vn)*(gl_FrontFacing?1.:-1.);
 vec3 e=normalize(cameraPosition-wp);
 float dist=length(cameraPosition-wp);
 float night=uNight,day=uDay;
 vec3 l=uSun;
 bool tree=uView>1.5&&uView<2.5;
 if(hall||tree){night=.22;day=0.;l=normalize(vec3(-.64,.75,.28));}
 if(uView>2.5){night=.19;day=.1;l=normalize(vec3(-.6,.65,.1));}
 float layer=material.x;
 float gain=material.z;
 vec4 tex=sampleSurface(tileUV,layer);
 float rough=clamp(tex.a,.115,.98);
 if(uView<.5)rough*=1.-.37*uRain;
 float tone=(tex.b-.5)*gain;
 float bump=gain*(uDetail<.5?.65:.91);
 vec3 n=bumped(faceN,tileUV,(tex.xy-.5)*(1.82*bump));
 float nv=sat(dot(n,e));
 float edge=pow(1.-nv,3.);
 float exposure=sat(.5+.5*n.y);
 float visibility=occlusion(faceN,l);
 float light=sat(dot(n,l))*visibility;
 vec3 h=normalize(l+e);
 float glint=pow(sat(dot(n,h)),mix(122.,6.,smoothstep(.05,1.,rough)));
 float metal=layer==7.?sat(surface.x+.067):layer==2.?.125:layer==6.?.23:.03;
 float occl=mix(.735,1.,sat(st.y*4.7))*(.73+.27*exposure);
 vec3 cool=mix(vec3(.343,.408,.555),vec3(.48,.579,.702),day);
 vec3 sun=mix(vec3(1.24,.901,.553),vec3(.99,.935,.86),day);
 cool=mix(cool,vec3(.139,.205,.36),night);
 sun=mix(sun,vec3(.29,.443,.73),night);
 sun=mix(sun,vec3(1.35,.32,.12),uEnd);
 if(hall){cool=vec3(.345,.325,.404);sun=vec3(.867,.72,.46);}
 vec3 albedo=tint*clamp(1.+tone*1.69,.27,1.67);
 if(layer==2.) {
   float filament=smoothstep(.093,.36,-tone);
   if(tint.b>tint.r||max(tint.r,tint.g)<.35) {
    albedo=tint*(1.07+tone*.52)+vec3(.489,.461,.419)*filament*.84;
   }else albedo*=1.-filament*.34;
 }
 if(layer==5.) {
   albedo*=vec3(1.16,1.09,1.07)*(.97+.94*tone);
   albedo+=vec3(.27,.125,.064)*edge;
   bool runner=hall?wp.y<3.61&&wp.z<-12.11&&abs(wp.x)<2.01:
               uView<.5&&wp.z>38.&&wp.z<147.&&abs(wp.x)<3.01;
   if(runner){
     float across=abs(wp.x)-(hall?1.63:2.51);
     float repeatLength=hall?.69:1.07;
     float along=abs(fract((wp.z-wp.y)/repeatLength)-.5)*repeatLength;
     float border=abs(abs(across)-.211);
     float lozenge=abs(abs(across)+.56*along-.144);
     float aa=max(.005,.52*fwidth(across));
     float gilt=(1.-smoothstep(.016,.028+aa,min(border,lozenge)))*min(1.,.045/aa);
     albedo=mix(albedo,vec3(1.19,.72,.292)*(.93+tone),gilt*.91);
   }
 }
 if(layer==4.)albedo*=vec3(1.013,.95,.9);
 vec3 col=albedo*(cool*(.73+.57*exposure)+light*sun)*occl;
 vec3 refl=reflect(-e,n);
 if(layer==7.){
  float age=smoothstep(.058,.31,-tone);
  float groove=fract(tileUV.y*2.);
  float mask=1.-smoothstep(.02,.085,fwidth(tileUV.y));
  float lip=facet(groove-.09,.018)*mask;
  float trim=facet(groove-.132,.024)*mask;
  vec3 alloy=mix(albedo,vec3(.201,.19,.119),age*.35);
  alloy=mix(alloy,vec3(.91,.789,.54),.09);
  vec3 env=gilding(refl,rough,alloy,nv,sun,visibility,hall);
  col=col*.638+env*(hall?.713:.751);
  col*=vec3(.907,.983,1.135);
  col*=1.-lip*.43;
  col+=alloy*trim*.257;
  col+=alloy*edge*.13;
 }
 else if(layer==2.||layer==6.){
  col+=(.09+edge*.12)*(1.-rough)*mix(cool,sun,visibility)*exposure;
 }
 col+=sun*glint*(.056+1.25*metal)*(1.-.47*rough)*visibility;
 col+=pow(sat(dot(-e,l)),5.)*vec3(1.,.63,.28)*(.062+.37*edge)*(1.-night);
 if(surface.y>0.)col+=tint*surface.y*((hall?.679:.86)+.44*night+.09*sin(uTime*1.5+surface.z*14.)+tone*.42);
 if(surface.y<-.5&&abs(faceN.y)<.76){
  vec2 grid=vec2(st.x*surface.z,wp.y*.23);
  vec2 f=fract(grid);
  float x=abs(f.x-.5);
  float arc=.694+sqrt(max(.0,.033-x*x));
  float outer=max(x-.19,max(.236-f.y,f.y-arc));
  float trim=facet(outer,.049);
  float window=1.-smoothstep(-.034,.0,outer);
  float grille=facet(x,.015)+facet(f.y-.66,.021);
  float power=step(.35,fract(sin(dot(floor(grid),vec2(2.7,3.82)))*2323.));
  col=mix(col,col*.48,window);
  col+=vec3(.972,.636,.293)*window*(.51+.63*night)*(.38+.64*power)*(1.-sat(grille)*.47);
  col+=vec3(.86,.654,.367)*trim*.29;
 }
 if(hall){
  float lamp=pow(sat(1.-length(vec2(abs(wp.x)-6.6,mod(wp.z+4.5,9.)-4.5))*.185),2.)*sat(1.3-abs(wp.y-3.)*.14);
  col+=vec3(1.,.531,.191)*lamp*.54*(1.+tone);
  col+=vec3(.28,.19,.091)*sat(1.-length(wp-vec3(0.,6.,-21.))*.085)*(1.+tone);
  if(uRoom>.5){
    float still=uRoom==2.?1.:0.;
    float pulse=.927+.05*sin(uTime*5.4)+.023*sin(11.34*uTime+.8);
    vec3 wool=mix(vec3(1.,.562,.236),vec3(1.,.342,.098),still);
    float fire=sat(1.-distance(wp,vec3(0.,1.14,-7.9))*.127);
    vec3 lighting=wool*(.235+still*.46)*(fire*fire*2.3)*pulse;
    vec3 point=vec3(3.74-abs(wp.x),3.08-wp.y,mod(2.-wp.z,5.)-2.);
    lighting+=vec3(1.,.64,.34)*(.21+.34*sat(dot(n,normalize(point))))*exp(-length(point)*.46)*pulse;
    float ice=uRoom>=3.?1.:0.;
    lighting+=vec3(.159,.357,.754)*exp(-abs(wp.z+8.9)*.23)*ice;
    col=col*vec3(.83,.799,.82)+lighting*(.26+albedo*.97)*(1.+tone*.71);
  }
  if(uMirror<.5&&wp.y<.048&&faceN.y>.75&&uDetail>.5&&uRoom<.5) {
   vec4 ref=uFloorSpace*vec4(wp,1.);
   vec2 q=ref.xy/ref.w*.5+.5;
   vec2 uv=clamp(q+(n.xz-faceN.xz)*.022,.004,.996);
   vec3 img=texture2D(uFloor,uv).rgb;
   float shine=(.19+.37*edge)*sat(1.08-rough);
   col=mix(col,img+col*.68,shine);
  }
 }
 if(hall){col=mix(col,vec3(.74)+.286*(1.-exp(-max(col-.74,0.)*3.55)),step(.74,col));}
 if(uEnd>.0&&uEra<1.5) col+=vec3(.99,.321,.04)*uEnd*sat(1.-(wp.y*.014))*(.75+.23*sin(wp.z*1.23+uTime*2.));
 if(uView>2.5) {
   col*=.71+.29*visibility;
   col+=uMist*.09*(1.-visibility);
   if(uRegion==8.){
     col+=vec3(.9,.175,.019)*sat((.89-n.y)*.73)*sat(1.-wp.y*.031);
     if(surface.y>1.){
       vec2 p=vec2((wp.x-.78*wp.z)*.153,wp.y*.215+.48*uTime);
       vec4 heat=sampleSurface(p,8.);
       float flow=smoothstep(.203,.81,heat.b*.81+noise2(p*4.)*.35);
       col=mix(vec3(.434,.041,.011),vec3(1.27,.365,.026),flow);
       col+=vec3(.42,.65,.28)*pow(flow,3.);
     }
   }
   if(uRegion==4.)col+=vec3(.043,.134,.298)*pow(sat(1.-abs(dot(n,e))),2.);
   if(uRegion==7.)col=mix(col,uMist,sat(.7-wp.y*.075)*.63);
 }
 if(uView<.5){
   col*=.82+.18*visibility;
   col+=vec3(.016,.045,.086)*(1.-visibility);
   // The two rows of hanging lanterns are evenly spaced along the artisans' street.
   if(wp.x>15.&&wp.x<59.&&abs(wp.z-115.5)<6.&&wp.y>25.&&wp.y<34.){
     float along=mod(wp.x-22.95+2.96,5.92)-2.96;
     vec3 delta=vec3(sign(along)*2.55-along,29.72-wp.y,sign(wp.z-115.5)*2.74+115.5-wp.z);
     float d2=dot(delta,delta);
     vec3 ld=delta*inversesqrt(max(d2,.001));
     float falloff=(1.-smoothstep(14.,33.,d2))/(1.+.238*d2);
     falloff*=smoothstep(15.,20.4,wp.x)*(1.-smoothstep(55.1,59.,wp.x));
     float diffuse=sat(dot(n,ld));
     float spec=pow(sat(dot(n,normalize(e+ld))),mix(88.,8.,rough));
     vec3 radiance=vec3(1.,.587,.259)*falloff*(.79+.36*night);
     col+=radiance*(albedo*(.212+diffuse*1.37)+spec*(.56+metal));
   }
   if(uRain>.01){
     col*=mix(vec3(1.),vec3(.61,.71,.844),uRain);
     if(faceN.y>.74&&layer!=5.){
       float water=fb(wp.xz*.36)+.19*(tex.b-.5);
       float pool=smoothstep(.415,.634,water)*uRain;
       vec2 tile=fract(wp.xz*1.73)-.5;
       float seed=noise2(floor(wp.xz*1.73));
       float time=fract(uTime*1.97+seed*33.);
       float drips=exp(-abs(length(tile)-time*.525)*62.)*(1.-time);
       vec3 normal=normalize(mix(n,faceN,.92*pool)+vec3(tile.x,0.,tile.y)*drips*.13);
       vec3 rr=reflect(-e,normal);
       vec3 sky=mix(vec3(.272,.349,.46),vec3(.061,.084,.177),night);
       if(uProbeWeight>.5)sky=textureCube(uProbe,rr).rgb;
       col=mix(col,sky,.15*uRain*edge+pool*(.21+.58*edge));
       col+=drips*.251*pool*vec3(.72,.856,1.);
     }
     col+=vec3(.44,.62,.937)*uFlash*(.28+.42*exposure);
   }
   if(uEra>1.5){
     float soot=dot(col,vec3(.29,.58,.13));
     col=mix(col,soot*vec3(.84,.794,.841),.79)*(.72+.16*exposure);
     col+=vec3(.087,.057,.061)*smoothstep(1.,39.,wp.y);
   }
   col=mix(col,vec3(.78)+.28*(1.-exp(-max(col-.78,0.)*3.61)),step(.78,col));
   col+=vec3(.05,.048,.064)*smoothstep(235.,475.,length(cameraPosition-wp));
  }
 gl_FragColor=vec4(fogged(col,wp),1.);
}`,
  { side: T.DoubleSide },
)
const spriteMat = shader(
  fall +
    `
attribute vec4 pivot;attribute vec3 finish;varying vec2 st;varying vec3 tint;
void main(){
 vec4 p=(modelMatrix*instanceMatrix)*vec4(0.,0.,0.,1.);
 p.xyz=falling(p.xyz,pivot);
 vec4 c=viewMatrix*p;
 c.xy+=position.xy*finish.xy;
 st=uv*2.-1.;
 tint=instanceColor*(.93+.07*sin(finish.z*15.+uTime*2.))*smoothstep(.1,2.3,-c.z);
 gl_Position=projectionMatrix*c;
}`,
  `
varying vec2 st;varying vec3 tint;
void main(){
 float d=length(st);
 gl_FragColor=vec4(tint,pow(max(0.,1.-d),3.2)*.82+exp(-d*23.));
}`,
  { transparent: true, blending: T.AdditiveBlending, depthWrite: false },
)
const leaves = {
  crown: foliageShader(shader, fall, false, rng(236)),
  fir: foliageShader(shader, fall, true, rng(643)),
}
const geos = {
  crown: () => canopy(false, rng(490)),
  fir: () => canopy(true, rng(983)),
  box: () => new T.BoxGeometry(1, 1, 1),
  stone: () => new T.DodecahedronGeometry(1, 0),
  sphere: () => new T.SphereGeometry(1, 24, 16),
  gem: () => new T.OctahedronGeometry(1),
  glow: () => new T.PlaneGeometry(),
}
const base = new Map()
function shape(k) {
  if (base.has(k)) return base.get(k)
  const [kind, a, b, c] = k.split('/'),
    n = +a || 12
  let g
  if (geos[k]) g = geos[k]()
  else if (kind === 'c') g = new T.CylinderGeometry(+b, 1, 1, n, 1, false)
  else if (kind === 't') g = new T.TorusGeometry(1, +b, 6, n, +c || TAU)
  else if (kind === 'd') g = new T.SphereGeometry(1, n, 8, 0, TAU, 0, PI / 2)
  else if (kind === 'arch') g = new T.TorusGeometry(1, +b, 5, n, PI)
  else throw Error(k)
  base.set(k, g)
  return g
}
const tmp = new T.Object3D(),
  vertical = v(0, 1, 0)
export class Kit {
  constructor(parent) {
    this.parent = parent
    this.batches = new Map()
    this.anchor = [0, 0, 0, 0]
    this.index = 0
  }
  collapse(x = 0, y = 0, z = 0, when = 0) {
    this.anchor = [x, y, z, when]
  }
  part(kind, x, y, z, w, h, d, col, metal = 0, lit = 0, rot = null, div = 0) {
    if (!this.batches.has(kind)) this.batches.set(kind, { m: [], c: [], p: [], f: [], uvInfo: [] })
    const a = this.batches.get(kind)
    tmp.position.set(x, y, z)
    tmp.scale.set(w, h, d)
    if (lit < 0 && kind === 'box') div = max(2, Math.round(w * 0.65))
    if (rot?.isQuaternion) tmp.quaternion.copy(rot)
    else if (rot) tmp.rotation.set(...rot)
    else tmp.rotation.set(0, 0, 0)
    tmp.updateMatrix()
    a.m.push(...tmp.matrix.elements)
    a.c.push(...rgb(col).toArray())
    a.p.push(...this.anchor)
    a.uvInfo.push(...materialData(kind, col, metal, lit, w, h, d))
    a.f.push(...(kind === 'glow' ? [w, h] : [metal, lit]), div || (++this.index * 0.7951) % 1)
  }
  box(x, y, z, w, h, d, col, m = 0, l = 0, r = null) {
    this.part('box', x, y, z, w, h, d, col, m, l, r)
  }
  cyl(x, y, z, r, h, col, m = 0, top = 1, n = 12, lit = 0, div = 0, rot = null) {
    this.part('c/' + n + '/' + top, x, y, z, r, h, r, col, m, lit, rot, div)
  }
  dome(x, y, z, r, h, col, m = 0, n = 16, l = 0) {
    this.part('d/' + n, x, y, z, r, h, r, col, m, l)
  }
  ring(x, y, z, r, th, col, m = 1, rot = [PI / 2, 0, 0], l = 0, n = 40) {
    this.part('t/' + n + '/' + th, x, y, z, r, r, r, col, m, l, rot)
  }
  glow(x, y, z, w, h, col = 0xffa655) {
    this.part('glow', x, y, z, w, h, 1, col)
  }
  rod(a, b, r, col, m = 0, l = 0, top = 1, n = 6) {
    const dir = v().subVectors(b, a),
      len = dir.length()
    if (len < 0.0001) return
    const q = new T.Quaternion().setFromUnitVectors(vertical, dir.normalize())
    this.cyl((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, r, len, col, m, top, n, l, 0, q)
  }
  flush() {
    for (const [k, { m, c, p, f, uvInfo }] of this.batches) {
      const g = shape(k).clone(),
        count = c.length / 3
      g.setAttribute('pivot', new T.InstancedBufferAttribute(new Float32Array(p), 4))
      g.setAttribute('mapping', new T.InstancedBufferAttribute(new Float32Array(uvInfo), 4))
      g.setAttribute('finish', new T.InstancedBufferAttribute(new Float32Array(f), 3))
      const mesh = new T.InstancedMesh(g, leaves[k] || (k === 'glow' ? spriteMat : buildingMat), count)
      mesh.instanceMatrix.array.set(m)
      mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(c), 3)
      mesh.name = k
      if (k !== 'glow') mesh.layers.enable(2)
      if (k === 'glow') mesh.frustumCulled = false
      this.parent.add(mesh)
    }
    this.batches.clear()
  }
}
export function group(parent = world) {
  const g = new T.Group()
  parent.add(g)
  return g
}
export function mesh(p, g, m, x = 0, y = 0, z = 0) {
  const o = new T.Mesh(g, m)
  o.position.set(x, y, z)
  p.add(o)
  return o
}
export function dispose(group) {
  group.removeFromParent()
  group.traverse((o) => {
    o.geometry?.dispose()
    if (o.isInstancedMesh) o.dispose()
    if (
      o.material !== buildingMat &&
      o.material !== spriteMat &&
      o.material !== leaves.crown &&
      o.material !== leaves.fir &&
      !o.material?.userData.shared
    )
      o.material?.dispose()
  })
}
const shadows = []
let active = -1
export function bakeShadows(renderer) {
  const secondary = U.uView.value === 3
  const slot = secondary ? 1 : 0,
    key = secondary ? U.uRegion.value : 0
  if (active === key) return
  active = key
  const target = secondary ? v(0, 13, 0) : v(0, 36, 54)
  const l = secondary ? v(-0.6, 0.65, 0.1).normalize() : U.uSun.value
  const n = Math.min(secondary ? 1280 : 3072, renderer.capabilities.maxTextureSize)
  const cache = (shadows[slot] ??= {
    key: -1,
    rt: new T.WebGLRenderTarget(n, n, { depthTexture: new T.DepthTexture(n, n, T.UnsignedIntType) }),
    vp: new T.Matrix4(),
  })
  if (cache.key !== key) {
    const s = secondary ? 74 : 270
    const light = new T.OrthographicCamera(
      -s,
      s,
      s * 0.933,
      -s * 0.933,
      secondary ? 8 : 20,
      secondary ? 340 : 1030,
    )
    light.layers.set(2)
    light.position
      .copy(l)
      .multiplyScalar(secondary ? 173 : 539)
      .add(target)
    light.lookAt(target)
    light.updateMatrixWorld()
    cache.vp.multiplyMatrices(light.projectionMatrix, light.matrixWorldInverse)
    const mat = new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide })
    world.overrideMaterial = mat
    renderer.setRenderTarget(cache.rt)
    renderer.render(world, light)
    renderer.setRenderTarget(null)
    world.overrideMaterial = null
    mat.dispose()
    cache.key = key
  }
  U.uLightVP.value.copy(cache.vp)
  U.uDepth.value = cache.rt.depthTexture
}
