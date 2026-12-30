import { T, TAU, rng, sin, cos, shader } from './engine.js'

// A periodic spectrum avoids swimming white noise and keeps the distant sea stable.
export function waterNormals() {
  const n = 256,
    mask = n - 1,
    r = rng(921)
  const field = new Float32Array(n * n)
  const data = new Uint8Array(n * n * 4)
  let cs = new Float32Array(n)
  for (let i = 0; i < n; i++) cs[i] = cos((TAU * i) / n)
  for (let j = 0; j < 53; j++) {
    const freq = 2 + r() ** 1.57 * 41,
      angle = (r() - 0.5) * 2.32
    const dx = Math.round(freq * sin(angle)),
      dy = Math.round(freq * cos(angle))
    const phase = Math.floor(r() * n),
      gain = (1 + r() * 0.28) / freq
    for (let y = 0; y < n; y++)
      for (let x = 0, i = y * n; x < n; x++, i++) field[i] += cs[(x * dx + y * dy + phase) & mask] * gain
  }
  const pack = (x) => Math.min(255, Math.max(0, Math.round(128 + x)))
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = y * n + x
      data[4 * i] = pack(199 * (field[y * n + ((x + 1) & mask)] - field[y * n + ((x - 1) & mask)]))
      data[4 * i + 1] = pack(181 * (field[((y + 1) & mask) * n + x] - field[((y - 1) & mask) * n + x]))
      data[4 * i + 2] = pack(49 * field[i])
      data[4 * i + 3] = 255
    }
  const texture = new T.DataTexture(data, n, n)
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.generateMipmaps = true
  texture.minFilter = T.LinearMipmapLinearFilter
  texture.magFilter = T.LinearFilter
  texture.anisotropy = 2
  texture.needsUpdate = true
  return texture
}
export const seaShader = `
varying vec2 st;varying vec3 wp;
uniform sampler2D scene;
uniform sampler2D uSwells;
uniform mat4 mirrorSpace;
void main(){
 vec3 V=normalize(cameraPosition-wp);
 vec2 p=wp.xz;
 float dist=length(cameraPosition-wp);
 float t=uTime;
 mat2 turn=mat2(.808,-.589,.589,.808);
 vec3 A=texture2D(uSwells,p*.019+vec2(-.005,.024)*t).rgb-.5;
 vec3 B=texture2D(uSwells,turn*p*.043+vec2(.019,-.028)*t+A.xy*.009).rgb-.5;
 vec3 C=texture2D(uSwells,vec2(-p.y,p.x)*.086+vec2(-.032,.056)*t+B.xy*.006).rgb-.5;
 vec2 slope=A.xy+vec2(B.x*.81+B.y*.59,B.y*.81-B.x*.59)*.84+vec2(C.y,-C.x)*.48;
 float swell=A.z+B.z*.47+C.z*.16;
 float radius=length(p);
 float coast=abs(radius-134.);
 float theta=abs(atan(p.x,p.y));
 float width=min(abs(theta-.365)-.155,abs(theta-.986)-.174);
 width=min(width,abs(theta-2.3)-.34);
 float ring=abs(radius-142.65);
 float churn=(1.-smoothstep(.0,.052,width))*(1.-smoothstep(.0,11.,ring))*(1.-smoothstep(.71,1.,uEnd));
 vec2 side=vec2(abs(p.x),p.y);
 float c1=abs(length(side-vec2(161.,-30.))-41.);
 float c2=abs(length(side-vec2(235.,47.))-50.);
 float c3=abs(length(side-vec2(309.,-96.))-71.);
 coast=min(min(min(c1,c2),c3),coast);
 coast=min(coast,abs(length(p-vec2(0.,494.))-38.));
 float piers=length(vec2(p.x,mod(p.y-120.,36.)-18.));
 if(p.y>132.&&p.y<461.)coast=min(coast,abs(piers-6.));
 float shore=1.-smoothstep(.0,21.,coast);
 slope*=1.+uRain*.55;
 vec3 N=normalize(vec3(slope.x*.285,1.,slope.y*.255));
 vec4 shell=mirrorSpace*vec4(wp,1.);
 vec2 uv=shell.xy/shell.w*.5+.5;
 float bendFactor=mix(1.21,.51,smoothstep(15.,535.,dist));
 vec2 bend=(slope.xy+vec2(.073,.27)*swell)*vec2(.013,.067)*bendFactor*(1.+1.87*churn);
 vec2 uv0=clamp(uv+bend,.002,.998);
 vec3 image=texture2D(scene,uv0).rgb;
 vec2 spread=vec2(.0005,.0028)*(1.+swell);
 image=mix(image,(texture2D(scene,uv0+spread).rgb+texture2D(scene,uv0-spread).rgb)*.5,.48);
 float nv=sat(dot(V,N));
 float fresnel=pow(1.-nv,4.);
 vec3 deep=mix(vec3(.013,.117,.177),vec3(.018,.296,.368),uDay);
 deep=mix(deep,vec3(.006,.045,.111),uNight);
 deep=mix(deep,vec3(.136,.032,.047),uEnd);
 deep+=vec3(.012,.169,.158)*(shore*.44+churn*.88)*(1.-uNight*.56);
 vec3 col=mix(deep,image,.21+fresnel*.72);
 vec3 L=normalize(vec3(-.38,.148+.41*uDay,-1.));
 vec3 reflected=reflect(-V,N);
 float shimmer=max(0.,dot(reflected,L));
 float spec=pow(shimmer,940.)*1.39+pow(shimmer,116.)*.22;
 col+=vec3(1.,.695,.377)*spec*(1.-uNight)*(1.-uEnd*.85);
 col+=vec3(.038,.158,.223)*(swell*.74+max(0.,slope.y*.29))*(1.-uEnd*.82);
 col+=vec3(.075,.127,.214)*uNight*pow(max(0.,dot(reflected,normalize(vec3(.302,.293,-1.)))),77.);
 float foamSurface=texture2D(uSwells,p*.118+vec2(t*.029,swell*.042)).z;
 float fronts=cos(coast*2.37+uTime*1.61+3.1*swell)*.068;
 float disturbed=(1.-smoothstep(.12,4.7,coast))*.68+churn;
 float foam=smoothstep(.71,1.28,disturbed*(1.+fronts)+foamSurface*.47+.38*swell);
 vec3 froth=mix(vec3(.644,.853,.911),vec3(.175,.435,.627),uNight);
 froth=mix(froth,vec3(.847,.324,.172),uEnd);
 col=mix(col,froth,sat(foam*.88+.2*churn));
 col+=vec3(.26,.387,.461)*pow(churn,3.)*(.7+swell);
 float edge=smoothstep(447.,1340.,dist);
 col=mix(col,mistColor(V),edge);
 col=mix(col,col*vec3(.66,.799,.877)+vec3(.036,.047,.084),uRain);
 col+=vec3(.135,.179,.253)*uFlash;
 if(uEra>1.5)col=col*vec3(.54,.74,.89)+vec3(.017,.023,.047);
 gl_FragColor=vec4(col,1.);
}
`

export const fallingWater = `
varying vec2 st;varying vec3 wp;
void main(){
 float x=st.x;
 float drop=1.-st.y;
 float t=sqrt(max(0.,drop)+.028);
 float t1=t-uTime*.457;
 float t2=t-uTime*.587;
 float warp=noise2(vec2(x*15.,t1*3.7));
 float drift=(warp-.5)*drop*.046;
 float u=x+drift;
 float gaps=noise2(vec2(39.*x,1.2*t+uTime*.084));
 float x1=noise2(vec2(62.*u,6.31*t1));
 float x2=noise2(vec2(187.*u+7.*warp,11.78*t2));
 float x3=noise2(vec2(388.*u,21.6*t1));
 float footprint=fwidth(st.x);
 x1=mix(x1,.5,smoothstep(.66,2.9,62.*footprint));
 x2=mix(x2,.5,smoothstep(.59,2.44,187.*footprint));
 x3=mix(x3,.5,smoothstep(.52,2.18,388.*footprint));
 float edge=min(x,1.-x);
 float flowMask=smoothstep(.0,.127,edge+.035*(gaps-.65)+.027*drop);
 float channel=smoothstep(.098,.56,.71*gaps+.29*x1);
 float white=sat(.12+.49*x1+.27*x2+.17*x3+.23*gaps);
 white=sat(white+.121*pow(1.-drop,3.)+.32*pow(drop,3.));
 float a=(.39+.47*white+.19*x2)*(.29+.71*channel);
 a*=flowMask*(1.-smoothstep(.73,1.,uEnd));
 vec3 color=mix(vec3(.024,.209,.326),vec3(.895,.962,1.),white*white);
 color+=vec3(.077,.129,.167)*x3;
 color=mix(color,color*vec3(.23,.593,.891),.87*uNight);
 color=mix(color,vec3(.97,.376,.144),uEnd*.56);
 if(wp.y<1.48)color+=vec3(.21,.253,.269);
 gl_FragColor=vec4(fogged(color,wp),a);
}
`
export function splashMist(parent, emitters) {
  const arr = []
  const random = rng(9331)
  for (const [x, y, z, r, angle, spread] of emitters) {
    const n = Math.floor(spread * r * 0.73)
    for (let i = 0; i < n; i++) {
      const a = angle + spread * (random() - 0.5)
      const rad = 1.025 * r + 4.7 + random() * 3.3
      arr.push(
        x + rad * sin(a),
        x === 0 && z === 0 && r < 130 ? (r < 90 ? 35.37 : 26.37) : 0.31,
        z + rad * cos(a),
        random(),
      )
    }
  }
  const geo = new T.PlaneGeometry()
  geo.setAttribute('base', new T.InstancedBufferAttribute(new Float32Array(arr), 4))
  const mat = shader(
    `
 attribute vec4 base;
 varying vec2 q;
 varying float fade,seed;
 void main(){
 q=uv;seed=base.w;
 float t=fract(uTime*(.19+.12*seed)+seed*14.);
 vec3 origin=base.xyz+vec3(sin(116.*seed)*t,t*3.8,cos(73.*seed)*t*1.74);
 vec4 pos=viewMatrix*vec4(origin,1.);
 float terrace=step(8.,base.y);
 pos.xy+=position.xy*vec2(13.,6.1)*(.731+seed*.52+t*.57)*(1.-.43*terrace);
 fade=(1.-smoothstep(.52,1.,t))*smoothstep(.0,.16,t)*(1.-smoothstep(.68,1.,uEnd));
 fade*=smoothstep(3.+18.*terrace,16.+27.*terrace,-pos.z)*(1.-.49*terrace);
 gl_Position=projectionMatrix*pos;
 }`,
    `
 varying vec2 q;
 varying float fade,seed;
 void main(){
 float a=1.-smoothstep(.025,.49,length(q-.5));
 float w=texture2D(uNoise,(q*5.4+vec2(93.*seed,-uTime*1.49))/256.).g;
 vec3 col=mix(vec3(.773,.902,.966),vec3(.18,.366,.606),uNight);
 gl_FragColor=vec4(col,a*w*fade*.335);
 }`,
    { transparent: true, depthWrite: false },
  )
  const spray = new T.InstancedMesh(geo, mat, arr.length / 4)
  spray.frustumCulled = false
  spray.renderOrder = 3
  parent.add(spray)
}
