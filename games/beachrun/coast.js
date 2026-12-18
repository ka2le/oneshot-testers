import * as T from './vendor/three.module.min.js'
import { dressShore } from './coast-detail.js'

const { sin, cos, floor, min, max } = Math
const smooth = t => t * t * (3 - 2 * t)
const sat = x => Math.max(0, Math.min(1, x))
let packed

// A tile of correlated heights plus independent grain, wave slope and foam cells.
// Shared mip levels keep the distant sea calm even on a small, fast-moving view.
function noiseMap() {
  if (packed) return packed
  const side = 256, data = new Uint8Array(side * side * 4)
  let seed = 92461
  const rand = () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296
  const values = Float32Array.from({ length: side * side }, rand)
  const value = (x, y, mask) => values[(x & mask) + ((y & mask) << 8)]
  function noise(x, y, n) {
    const mask = n - 1
    x *= n; y *= n
    const ix = floor(x), iy = floor(y), dx = smooth(x - ix), dy = smooth(y - iy)
    const a = value(ix, iy, mask), b = value(ix + 1, iy, mask)
    const c = value(ix, iy + 1, mask), d = value(ix + 1, iy + 1, mask)
    return (a + (b - a) * dx) * (1 - dy) + (c + (d - c) * dx) * dy
  }
  for (let j = 0; j < side; j++) for (let i = 0; i < side; i++) {
    const index = (j * side + i) * 4
    const x = i / side, y = j / side
    const f = noise(x,y,8)*.49 + noise(x,y,16)*.24 + noise(x,y,32)*.14 + noise(x,y,64)*.08 + noise(x,y,128)*.05
    data[index] = f * 255
    data[index+1] = values[index/4] * 255
    data[index+2] = (noise(x+.24,y-.32,32) * .68 + noise(x,y,64) * .32) * 255
    let r = 1
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const px = floor(x*32)+dx, py = floor(y*32)+dy
      const u = px + .15 + value(px,py,31)*.7 - x*32, v = py + .15 + value(px+13,py+4,31)*.7 - y*32
      r = min(r, u*u+v*v)
    }
    data[index+3] = min(r*440,255)
  }
  const tex = new T.DataTexture(data, side, side)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.generateMipmaps = true
  tex.needsUpdate = true
  packed = tex
  return tex
}

const weather = /* glsl */ `
uniform float clock;
uniform float dusk;
uniform vec3 sun;
uniform sampler2D field;
uniform vec3 mist;
varying vec3 world;
float sat(float v){return clamp(v,0.,1.);}
float peak(float v){return 1./(1.+v*v);}
vec3 afterglow(float h,float side){
  vec3 horizon = mix(vec3(1.,.624,.371),vec3(1.,.42,.34),dusk);
  float nearSun = peak(side*3.1);
  horizon += nearSun*vec3(.12,.106,.064);
  vec3 mid = mix(vec3(.88,.396,.397),vec3(.72,.33,.51),dusk);
  vec3 high = mix(vec3(.16,.42,.65),vec3(.13,.135,.35),dusk);
  vec3 sky = mix(horizon,mid,smoothstep(.018,.28,h));
  sky = mix(sky,high,smoothstep(.10,.51,h));
  float d = length(vec2(side, h-sun.y));
  sky += vec3(.185,.147,.045)*peak(4.5*d);
  return sky;
}
`

// A spherical layer of sunlit cloud, projected onto two different wind planes.
const skyFS = weather + /* glsl */ `
void main(){
  vec3 dir = normalize(world - cameraPosition);
  float h = max(0.,dir.y);
  float side = length(dir.xz - sun.xz);
  float d = length(dir-sun);
  vec3 sky = afterglow(h,side);
  vec2 uv = dir.xz / (h+.158)*.192;
  uv.x += clock*.002;
  vec4 high = texture2D(field,uv*vec2(.52,1.52));
  vec4 low = texture2D(field,uv*vec2(.85,1.68) + vec2(.01,clock*.0007));
  float penumbra = sat((d-.055)*7.);
  float clouds = mix(low.r,high.r,.42) + (low.b-.5)*.064;
  float opacity = smoothstep(.47,.67,clouds) * smoothstep(.025,.155,h);
  vec3 evening = mix(vec3(.50,.28,.40),vec3(.24,.17,.34),dusk);
  vec3 edge = mix(vec3(1.,.88,.62),vec3(1.,.52,.46),sat(h*3.2));
  float lip = texture2D(field,uv*vec2(.85,1.68)*1.045 + vec2(.01,clock*.0007)).r;
  vec3 cloud = mix(edge,evening,sat((clouds-.49)*3.2 + .95*(lip-.49) + h*.7));
  cloud += .08*(high.b-.45);
  sky = mix(sky,cloud,opacity*(.55+.45*penumbra));
  float haze = .26*smoothstep(.53,.73,high.r)*(1.-smoothstep(.19,.76,h));
  sky = mix(sky,vec3(1.,.62,.49),haze);
  float shafts = texture2D(field,vec2(.52*dir.x/(h+.12),clock*.001)).r;
  sky += max(0.,shafts-.45)*.34*vec3(1.,.72,.4)*peak(4.*d);
  sky += vec3(.42,.29,.16)*peak(13.5*d);
  float disc = 1.-smoothstep(.046,.048,d);
  sky = mix(sky,vec3(1.,.995,.87),disc);
  sky += vec3(.05,.045,.23)*peak(17.*d);
  // Tiny lee islands broken by a light channel at the mouth of the bay.
  float az = dir.x*1.1 + dir.z*.19;
  float ramp = smoothstep(.081,.35,side);
  float island = ramp*((texture2D(field,vec2(az*.37,.56)).r-.45)*.26 + .023);
  island += ramp*(texture2D(field,vec2(az*.69,.28)).b-.52)*.026;
  float coast = smoothstep(.0,.004, island-dir.y-.028);
  sky = mix(sky,mist*vec3(.71,.64,.85),coast*smoothstep(-.012,.11,dir.y)*.71);
  sky += (texture2D(field,gl_FragCoord.xy/256.).g-.5)*.006;
  gl_FragColor=vec4(sky,1.);
}
`
const floorVS = /* glsl */ `
uniform float clock;
varying vec3 world;
varying vec2 coord;
void main(){
  coord = uv;
  world = position;
  float u = uv.x, v = uv.y;
  world.y += smoothstep(3.55,9.,u)*(.09*sin(2.17*u+.25*v+clock*2.52)+.08*sin(.9*u-.45*v+clock*1.73)-.12);
  gl_Position = projectionMatrix * viewMatrix * vec4(world,1.);
}
`
const floorFS = weather + /* glsl */ `
uniform sampler2D shade;
uniform float roadLength;
varying vec2 coord;
float tide(float s){
  return 2.62 - dusk*.71 + .87*sin(.19*s+.91*clock) + .58*sin(.64*s-.51*clock) + .82*sin(.077*s+2.6);
}
void main(){
  vec3 ray = world-cameraPosition;
  float dist = length(ray);
  ray /= dist;
  float x=coord.x, s=coord.y;
  vec2 p = world.xz;
  float facing = length(ray.xz-sun.xz);
  float h = abs(ray.y);
  vec3 sandDark = mix(vec3(.63,.345,.258),vec3(.385,.22,.32),dusk);
  vec3 sandLight = mix(vec3(.977,.702,.475),vec3(.80,.46,.39),dusk);

  vec4 rough = texture2D(field,p*.066);
  vec4 grain = texture2D(field,p*.32);
  float edge = x-tide(s) + ((rough.r-.5)*1.35+(grain.r-.5)*.49);
  float wet = smoothstep(-3.9,.26,edge + (rough.r-.51)*2.65 + (grain.r-.5)*.57);
  float soaked = smoothstep(.0,.28,edge);
  float flats = smoothstep(-3.15,-.3,x+(rough.r-.5)*4.7);
  float pool = max(.79*flats,wet);
  float wave = 0.;
  float chop = 0.;
  float crest = 0.;
  float surf = 0.;
  float ripple = 0.;
  float froth = 0.;
  float skin = 0.;
  if(dist<95.){
    vec2 shift = vec2(.034,-.02)*clock;
    vec2 longWave = vec2(p.x*.095,p.y*.46);
    vec4 normalA = texture2D(field,longWave+shift);
    vec4 normalB = texture2D(field,vec2(.155,.92)*p-shift*1.15);
    wave = (.62*normalA.r+.38*normalB.r-.5)*2.15;
    chop = normalA.b*.45 + normalB.b*.55 - .5;
    skin = texture2D(field,p*.665).g-.5;
    ripple = (grain.b-.5)*.7 + .30*(rough.b-.5);
    if(edge>-.52){
      vec2 uv = vec2(x+.37*clock,s*.67);
      // Stretch and break the foam cells as the receding tide pulls at them.
      vec2 turbulence=vec2(rough.b+grain.r,rough.r+grain.b)-1.;
      vec4 cap = texture2D(field,uv*.251+turbulence*.028);
      vec4 spray = texture2D(field,uv*.486-vec2(clock*.05,turbulence.x*.037));
      float wash = (cap.b-.5)*.235 + (grain.b-.5)*.126;
      edge += wash;
      float ring = 1.-smoothstep(.04,.31,abs(edge-.036));
      float roll = sin(x*2.17+s*.25+clock*2.52 + (rough.r-.5)*3.81+1.1*wave);
      crest = smoothstep(.51,.96,roll)*smoothstep(.74,3.3,edge)*smoothstep(.32,.69,rough.r+.086*wave);
      float lace = cap.a*.42+cap.r*.29+cap.b*.098+spray.a*.23+spray.b*.11;
      froth = max(ring,peak(max(0.,edge)*1.9)*.69)*smoothstep(-.075,.09,edge);
      surf = smoothstep(.58,.8,lace+froth*.62+crest*.31)*sat(froth+crest*1.4);
      surf += ring*sat(.25+lace*.57);
      surf += smoothstep(.59,.78,lace)*smoothstep(.17,.5,edge)*peak((edge-.45)*.87)*.41;
      soaked = smoothstep(-.03,.22,edge);
    }
  }
  vec3 sand = mix(sandDark,sandLight,sat(.76+(rough.r-.5)*.52-pool*.71+ripple*.16));
  sand += (skin*.072+(grain.g-.5)*.10+ripple*.11)*(1.-soaked);
  sand += vec3(.13,.093,.05)*smoothstep(.8,1.,grain.a);
  float strength = mix(.23+pool*.46,1.15,soaked);
  float swing = (wave*.58+chop*.57)*strength+ripple*.13;
  float arc = abs(facing + swing*.25);
  float lens = abs(h - sun.y - swing*.88);
  vec3 mirrored = afterglow(max(.018,h*.68+swing*.24),arc);
  vec3 teal = mix(vec3(.035,.46,.49),vec3(.115,.19,.35),dusk);
  vec3 water = mix(teal,mist,(1.-sat(h*6.))* .42);
  water += vec3(.15,.26,.25)*(wave*.43+chop*.29+crest*.37);
  water += .14*vec3(.3,1.,1.)*peak(max(edge,0.)*.64);
  float fresnel = .14+.8*pow(max(0.,1.-h),2.85);
  vec3 base = mix(sand,water,soaked);
  float polish = sat(pool*(fresnel*.68+.095));
  polish = mix(polish,fresnel*.66,soaked);
  base = mix(base,mirrored,polish);
  float sheen = peak(arc*6.2)*peak((h-sun.y)*2.)*(.44*pool+.13);
  base += vec3(.39,.21,.093)*sheen;
  float lobe = peak(arc*19.4)*peak(lens*8.3);
  float glint = smoothstep(.24,.91,lobe + .39*chop + wave*.45 + ripple*.13 - .058);
  base += vec3(.44,.286,.15)*lobe*pool;
  base += vec3(.53,.58,.47)*glint*pool;
  float flecks = max(0.,wave+.74*chop+.06*skin+.12*ripple-.18);
  base += vec3(.72,.58,.39)*flecks*pool*peak(abs(ray.x-sun.x)*7.5);
  vec3 foam = mix(vec3(.982,.843,.711),vec3(.85,.65,.79),dusk);
  foam += vec3(.1,.18,.14)*peak(arc*4.1);
  base = mix(base,foam,sat(surf)*.91);
  float occ = texture2D(shade,vec2(.5+x/24.,(s+20.)/roadLength)).r;
  occ *= (1.-smoothstep(10.,12.,abs(x)));
  base = mix(base,vec3(.19,.139,.23),occ*.67);
  float fade = 1.-exp(-dist*dist*.000136);
  base = mix(base,mix(mist,mirrored,.53),fade);
  gl_FragColor = vec4(base,1.);
}
`

function strand(route,sample){
  const grid = new T.BufferGeometry(), positions=[], coords=[], indices=[]
  const strip = [-320,-40,-20,-12,-9,-7,-5,-4,-1,1,3]
  for(let i=0;i<42;i++) strip.push(3.5+i*.38)
  strip.push(21,25,32,48,80,150,320)
  const step = strip.length
  for(let s=-22;s<=route.length+140;s+=1){
    const c=sample(s,0)
    for(let i=0;i<strip.length;i++){
      const n = positions.length/3, u=strip[i], denom=max(.68,cos(c.a))
      const q = u < -4 ? (u+4)*.24 : 0
      const height = u < -4 ? min(2.6,q*q)*(.64+.17*sin(s*.27)+.14*cos(.31*u+s*.46)) : 0
      positions.push(c.x+u/denom,height,c.z)
      coords.push(u,s)
      if(s>-22 && i)indices.push(n-step-1,n-step,n,n,n-1,n-step-1)
    }
  }
  grid.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  grid.setAttribute('uv',new T.Float32BufferAttribute(coords,2))
  grid.setIndex(indices)
  grid.userData.stride=(step-1)*6
  return grid
}

export function makeCoast(scene, route, sample) {
  const idx=route.index, dusk=[0,.29,.54,1][idx]
  const root = new T.Group()
  const sun = new T.Vector3(.012,[.12,.098,.077,.055][idx],-1).normalize()
  const mist = new T.Vector3(.98-.11*dusk,.625-.20*dusk,.466+.023*dusk)
  const uniforms = {
    clock:{value:0}, sun:{value:sun}, dusk:{value:dusk}, field:{value:noiseMap()}, mist:{value:mist}
  }
  const sky = new T.Mesh(new T.SphereGeometry(130,20,12),new T.ShaderMaterial({
    uniforms, vertexShader: `varying vec3 world;
      void main(){
        world = (modelMatrix*vec4(position,1.)).xyz;
        gl_Position = projectionMatrix*viewMatrix*vec4(world,1.);
        gl_Position.z = gl_Position.w;
      }`,
    fragmentShader:skyFS,side:T.BackSide,depthWrite:false
  }))
  sky.frustumCulled=false
  sky.renderOrder=10
  const beach = new T.Mesh(strand(route,sample),new T.ShaderMaterial({
    uniforms,vertexShader:floorVS,fragmentShader:floorFS,side:T.DoubleSide
  }))
  // Reject hidden fragments before doing the more expensive water shading.
  beach.renderOrder=8
  const hemi = new T.HemisphereLight(idx===3?0xffd5ec:0xffe6dc,0xa8758b,1.62)
  const key = new T.DirectionalLight(0xffc580,2.38)
  key.position.set(.17,.48,-1)
  const bounce = new T.DirectionalLight(0xadceff,1.04)
  bounce.position.set(-.6,.68,.5)
  root.add(sky,beach,hemi,key,bounce)
  scene.add(root)
  const fog = new T.FogExp2(new T.Color().setRGB(mist.x,mist.y,mist.z,T.SRGBColorSpace),.014)
  scene.fog=fog
  const details=dressShore(root,route,sample,uniforms)
  function wet(s,x) {
    const t=uniforms.clock.value
    const edge=x-2.62+dusk*.71-.87*sin(.19*s+.91*t)-.58*sin(.64*s-.51*t)-.82*sin(.077*s+2.6)
    return max(.79*smooth(sat((x+3.15)/2.85)),smooth(sat((edge+3.9)/4.16)))
  }
  function update(s,time,camera){
    uniforms.clock.value=time
    sky.position.copy(camera.position)
    beach.geometry.setDrawRange(max(0,floor(s)+2)*beach.geometry.userData.stride,155*beach.geometry.userData.stride)
    details.update(s,time,camera)
  }
  function dispose() {
    scene.remove(root)
    details.dispose()
    if(scene.fog===fog) scene.fog=null
    const used=new Set()
    root.traverse(obj=>{
      obj.geometry?.dispose()
      if (obj.material&&!used.has(obj.material)){
        used.add(obj.material)
        obj.material.dispose()
      }
    })
  }
  return {update,wet,dispose}
}
