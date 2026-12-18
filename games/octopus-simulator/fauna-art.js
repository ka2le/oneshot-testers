import * as T from 'three'
import { causticGLSL } from './light.js'
import { floor } from './world.js'
const {cos,sin,PI,pow,abs,max,min,sqrt}=Math
const TAU=2*PI
const ink=0x101531, ivory=0xffefc6, pupil=0x060b1e, aqua=0x48f4e3, orange=0xff801a
const blend=(a,b,t)=>new T.Color(a).lerp(new T.Color(b),min(1,max(0,t)))
const V=(x,y,z)=>new T.Vector3(x,y,z)

// The body, fins, eyes and limbs of an animal share a single indexed mesh.
// A pair of vertex attributes tags the mobile parts and their attachment points.
class Sculpt {
  xyz=[]; rgb=[]; tags=[]; index=[]
  patch(m,n,evaluate,tag=0,weight=0,closed=false) {
    const start=this.xyz.length/3, count=n+(closed?0:1)
    for(let i=0;i<=m;i++) for(let j=0;j<count;j++){
      const [x,y,z,c,t=tag,w=weight]=evaluate(i/m,j/n)
      this.xyz.push(x,y,z)
      const color=c.isColor?c:new T.Color(c)
      this.rgb.push(color.r,color.g,color.b)
      this.tags.push(t,w)
      if(i===m || j===n) continue
      const a=start+i*count+j, b=a+1-(j+1===count?count:0)
      this.index.push(a,b,a+count,b,b+count,a+count)
    }
  }
  bulb(x,y,z,rx,ry,rz,color,tag=0,weight=0,m=7,n=10){
    this.patch(m,n,(u,v)=>{
      const h=sin((u-.5)*PI), r=max(.001,sin(u*PI))
      const q=cos(v*TAU), k=sin(v*TAU)
      return [x+rx*h,y+ry*r*q,z+rz*r*k,typeof color==='function'?color(h,q*r,k*r):color]
    },tag,weight,true)
  }
  // Along the path, project the previous radial axis back into the new
  // cross-section to keep a continuous frame around elbows and shell spirals.
  tube(path,color,tag=0,weight=0,n=7) {
    let a=V(.11,1,.04)
    const rings=path.map(([x,y,z,r],i)=>{
      const prev=path[max(0,i-1)], next=path[min(path.length-1,i+1)]
      const axis=V(next[0]-prev[0],next[1]-prev[1],next[2]-prev[2]).normalize()
      a=a.clone().addScaledVector(axis,-axis.dot(a)).normalize()
      return {x,y,z,r,a,b:axis.clone().cross(a)}
    })
    this.patch(path.length-1,n,(u,v)=>{
      const {x,y,z,r,a,b}=rings[Math.round(u*(path.length-1))]
      const s=cos(v*TAU)*r, h=sin(v*TAU)*r
      const c=typeof color==='function'?color(u,v):color
      return [x+a.x*s+b.x*h,y+a.y*s+b.y*h,z+a.z*s+b.z*h,c,tag,typeof weight==='function'?weight(u):weight]
    },tag,0,true)
  }
  eye(x,y,z,s,r,rim=ivory,tag=0){
    this.bulb(x,y,z,r,r,.82*r,ink,tag)
    this.bulb(x+.12*r,y+.05*r,z+s*r*.29,r*.86,r*.86,.72*r,rim,tag)
    this.bulb(x+.24*r,y+.14*r,z+s*r*.61,.66*r,.66*r,.53*r,pupil,tag)
    this.bulb(x+.43*r,y+.47*r,z+s*r*1.03,r*.20,r*.20,r*.16,0xffffff,tag,0,4,6)
  }
  geometry(){
    const geo=new T.BufferGeometry()
    geo.setIndex(this.index)
    geo.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(this.rgb,3))
    geo.setAttribute('part',new T.Float32BufferAttribute(this.tags,2))
    geo.computeVertexNormals()
    geo.computeBoundingSphere()
    geo.boundingSphere.radius+=.35
    return geo
  }
}

function fish(g,gold) {
  const scale=gold?1:.73
  const side=gold?0xffbe13:0x168fd1, back=gold?0xe7530b:0x133781
  const accent=gold?0xff8423:0xffbd18
  // Round bream forehead, compact peduncle and a forked, rayed caudal fan.
  const profile=u=>{
    const f=pow(max(0,4*u*(1-u)),.58)*(.45+.93*u)
    return [.91*u-.48, (.263*(gold?1:.69)*f+.045*(1-u)), .13*f+.026*(1-u)]
  }
  g.patch(gold?66:34,24,(t,v)=>{
    const q=cos(TAU*v), z=sin(TAU*v)
    // Let vertices follow the edges of the two bands on the convex flank.
    const sway=.053*q*min(1,max(0,1-abs(t-.317)*5.5))
      -(.064*q*q+.032*q)*min(1,max(0,1-abs(t-.648)*4.5))
    const u=gold?t+sway:t
    const [x,h,w]=profile(u)
    const y=.028*sin(PI*u)+q*h
    let c=blend(side,back,q*.88)
    c=blend(c,ivory,-q*1.58-.18)
    if(gold) {
      // The blue bars split behind the cheek and taper towards the belly.
      const band=abs(t-.648), spot=abs(t-.317)
      if((band<.093 && q>-.72) || (spot<.084 && q>-.25)) c=new T.Color(ivory)
      if((band<.051 && q>-.64) || (spot<.044 && q>-.14)) c=blend(0x062748,0x126778,q)
      if(q>-.36 && q<.65 && band>.116 && spot>.09 && u<.53 && (Math.floor(u*65)+Math.floor(v*24))%3===0) c.lerp(new T.Color(ivory),.27)
    } else {
      if(q<.20 && q>-.26) c=new T.Color(0x0b2056)
      if(q<.44 && q>.12) c=new T.Color(aqua)
      if(u<.19) c=new T.Color(0xf9aa28)
    }
    return [x,y,w*z,c]
  },0,0,true)
  g.patch(12,28,(u,v)=>{
    const spread=v*2-1, fork=abs(spread)
    const x=-.445-u*(.13+.135*fork)
    const y=spread*(.044+.152*u)
    const c=blend(accent,ivory,(u>.89 ? .78 : .08)+.15*cos(v*TAU*13))
    return [x,y,.019*sin(v*PI)*sin(u*PI),fork>.91?back:c]
  })
  for(const s of [-1,1]){
    g.patch(22,6,(u,v)=>{
      const [x,h]=profile(.155+.65*u)
      const y=.027*sin(u*PI)+s*(h*.82+v*pow(sin(u*PI),.64)*(.127+.03*sin(u*TAU*2))*(s<0 ? .69 : 1))
      const c=blend(accent,ivory,v>.82 ? .9 : .15+.14*sin(u*TAU*8))
      return [x-.126*v,y,0,v>.94?ink:c]
    })
    g.patch(9,12,(u,v)=>{
      const x=.096-u*(.158+.093*sin(v*PI)),y=.004-.055*v-.16*u*v
      return [x,y,s*(.109+.119*u),blend(accent,ivory,u>.87 ? .96 : .2+.21*cos(v*TAU*6)),1,s*u]
    })
    const eyeY=gold ? .091 : .064
    g.eye(.259,eyeY,s*.097,s,gold ? .074 : .068,gold?0xffec6a:aqua)
    g.tube([[.405,.009,s*.043,.008],[.364,-.012,s*.081,.007],[.328,-.006,s*.092,.002]],ink)
  }
  g.bulb(.406,.011,0,.043,.033,.059,accent)
  for(let i=0;i<g.xyz.length;i++) g.xyz[i]*=scale
}

function crab(g,hermit){
  const shell=hermit?0xae4034:0x18449c
  const joint=hermit?0xff9f28:0x00b8cc
  const limb=hermit?0xf27a24:0x153782
  const bodyX=hermit ? .105 : 0
  g.bulb(bodyX,0,0,hermit ? .143 : .213,.131,hermit ? .149 : .289,(x,y,z)=>{
    const base=blend(shell,joint,abs(z)*.88-y*.3)
    return y>.45 && cos(z*21)*sin(x*15)>.44?ivory:base
  },0,0,15,24)
  for(const s of [-1,1]) {
    const e=hermit ? .20 : .141
    const base=e-.038
    g.tube([[base,.052,s*.085,.042],[e,.14,s*.106,.025],[e,.174,s*.109,.028]],joint)
    g.eye(e,.172,s*.11,s,.041,ivory)
    for(let i=0;i<(hermit?3:4);i++){
      const q=i*.097
      const k=hermit ? .78 : 1
      const x=bodyX+.107-q, z=k*(.397-.023*i)
      g.tube([[x,.01,s*.1,.034],[x-.01,-.026,s*(z-.114),.036],
        [x+.041-q*.38,.027,s*z,.028],[x+.034-q*.61,-.077,s*(z+.049),.023],
        [x+.015-q*.61,-.16,s*(z+.072),.004]],
        u=>u<.2?limb:u>.9?ivory:joint,2,s*(i+1),8)
    }
    // Palm with an opposed articulated pincer.
    const cz=s*(hermit ? .181 : .305), cx=hermit ? .306 : .265, r=s===1?1:.88
    g.tube([[cx-.213,0,s*.088,.039],[cx-.164,-.021,cz*1.16,.054],[cx,.031,cz,.047]],limb,3,s)
    g.bulb(cx,.04,cz,.116*r,.071*r,.072*r,(x,y)=>blend(joint,ivory,-y*.9),3,s)
    for(const dir of [-1,1]){
      g.tube([[cx+.05,.041+dir*.024,cz,.045*r],
        [cx+.119*r,.047+dir*.053,cz-s*.02,.032*r],
        [cx+.171*r,.059+dir*.033,cz-s*.064,.014*r],
        [cx+.181*r,.052+dir*.019,cz-s*.073,.002]],
        u=>blend(orange,ivory,u*u),4,s*dir)
    }
    if(!hermit) for(let j=0;j<4;j++) g.tube([[.097-j*.058,.049,s*.215,.043],[.097-j*.058,.073,s*(.31-j*.009),.002]],joint)
  }
  if(hermit){
    // Nautilus spiral continues into a fluted rim over the soft abdomen.
    g.bulb(-.085,.087,0,.211,.218,.204,(x,y,z)=>blend(0xbd522f,0xffdb94,.45+.54*sin(Math.atan2(y,x)*10+z*2)),9,0,22,32)
    for(const s of [-1,1]){
      const path=[]
      for(let j=0;j<=96;j++){
        const a=j*.146, r=.212*expFall(j)
        path.push([-.091+r*cos(a),.089+r*sin(a),s*(.071+.142*sqrt(1-expFall(j)**2)),.006+.047*expFall(j)])
      }
      g.tube(path,(u,v)=>blend(0xa83c2a,0xffda8c,.48+.4*cos(v*TAU)+.14*sin(u*154)),9,0,9)
    }
  }
}
function expFall(i){return Math.exp(-i*.021)}

function shrimp(g) {
  const rose=0xd51b4b
  const path=[]
  for(let j=0;j<=32;j++){
    const u=j/32
    path.push([-.297+.626*u,.106*sin(u*PI)-.044,.0,.064*sin(u*PI)+.032])
  }
  g.tube(path,(u,v)=>u<.73 && (u*6)%1<.27?ivory:blend(rose,0xffac66,-cos(v*TAU)*.7),0,0,16)
  g.tube([[.22,.034,0,.052],[.343,.068,0,.027],[.466,.124,0,.002]],rose)
  for(const s of [-1,1]){
    g.eye(.265,.071,s*.048,s,.045,0xffd998)
    g.tube([[.291,.013,s*.039,.011],[.392,.139,s*.052,.009],[.57,.246,s*.121,.007],[.74,.202,s*.208,.004],[.803,.127,s*.224,.002]],ivory,5,s)
    for(let i=0;i<6;i++) {
      const x=.248-i*.066
      g.tube([[x,.03,s*.03,.016],[x+.03,-.084,s*.089,.013],[x+.095,-.141,s*.101,.005]],i%2?ivory:rose,2,s*(i+1),5)
    }
    g.patch(8,8,(u,v)=>{
      const x=-.26-u*(.118+.071*sin(v*PI))
      return [x,-.041-u*(.103-.067*v),s*(.015+.138*u*v),u>.81?ivory:rose]
    })
  }
}

function eel(g){
  const dark=0x101646
  const cross=u=>pow(max(.00001,sin(PI*u)),.37)*(.061+.109*u)
  g.patch(74,16,(u,v)=>{
    const x=u*1.69-1.11, r=cross(u), y=cos(TAU*v)
    const dots=(cos(u*152+sin(v*18))*cos(v*41))
    let c=blend(dark,0x8d79dd,-y*.76)
    if (y<-.51) c=blend(c,ivory,-y-.18)
    if (u<.85 && dots>.46) c=new T.Color(aqua)
    return [x,r*y,r*.85*sin(TAU*v),c]
  },0,0,true)
  g.patch(58,5,(u,v)=>{
    const w=.85*u
    return [w*1.69-1.11-.047*v,cross(w)*(.87+v*.54)+v*.008*cos(u*91),0,
            v>.79?0xffdc50:blend(0x467cbb,aqua,v)]
  })
  for(const s of [-1,1]){
    g.eye(.442,.048,s*.076,s,.037,aqua)
    g.tube([[.572,-.012,0,.009],[.542,-.033,s*.079,.01],[.467,-.046,s*.091,.004]],ink)
  }
}

const parts={
  gold:g=>fish(g,true), shoal:g=>fish(g,false), shrimp, eel,
  crab:g=>crab(g,false), hermit:g=>crab(g,true)
}

const gestures={
  fish:`
    float tail = clamp((.17-position.x)*1.13,0.,1.);
    float flex = (.087+.157*force)*tail*tail;
    float wave = beat+position.x*5.;
    transformed.z += sin(wave)*flex;
    float slope = cos(wave)*5.*flex-2.26*tail*(.087+.157*force)*sin(wave);
    objectNormal.x -= slope*objectNormal.z;
    if (part.x==1.) {
      transformed.z += part.y*cos(beat*.77)*.062;
      transformed.y += abs(part.y)*sin(beat*.77)*.085;
    }
  `,
  eel:`
    float wave=beat+5.45*position.x;
    float flex=(.112-.097*position.x);
    transformed.z += sin(wave)*flex;
    objectNormal.x -= (cos(wave)*5.45*flex-.097*sin(wave))*objectNormal.z;
    transformed.y += .027*sin(wave*.58);
  `,
  legs:`
    if(part.x==2.) {
      float tip=clamp((.015-position.y)*6.,0.,1.);
      float stepPhase=beat+part.y*2.35;
      transformed.z += tip*sin(stepPhase)*.07*force;
      transformed.y += tip*max(0.,cos(stepPhase))*.09*force;
      transformed.x += tip*sign(part.y)*.03*sin(stepPhase);
    }
    if(part.x==3.||part.x==4.) {
      transformed.y+=clamp(position.x*3.,0.,1.)*(.172*guard+.018*sin(beat*.42+position.z*7.));
      if(part.x==4.) transformed.y += part.y*sign(position.z)*guard*.039;
    }
  `,
  hermit:`
    if (part.x!=9.) transformed=mix(transformed, vec3(-.084,.07,0.)+transformed*.29,guard);
  `,
  shrimp:`
    if (part.x==5.) transformed.y += (.45-position.x)*.18*sin(beat*.5+position.z*11.);
    if (position.x<0.) {
      float a=position.x*(guard*2.+.48*sin(beat));
      mat2 tail=mat2(cos(a),-sin(a),sin(a),cos(a));
      transformed.xy=tail*transformed.xy;
      objectNormal.xy=tail*objectNormal.xy;
    }
  `
}

function animalMaterial(kind,params) {
  const mat=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,specular:0x505568,shininess:33})
  const move=kind==='eel'?gestures.eel:kind==='shoal'||kind==='gold'?gestures.fish:
      gestures.legs+(gestures[kind]||'')
  mat.customProgramCacheKey=()=>move
  mat.onBeforeCompile=shader=>{
    shader.uniforms.life={value:params}
    const vary='varying vec3 vLife; uniform vec4 life;\n'
    shader.vertexShader=vary+'attribute vec2 part;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','')
      .replace('#include <beginnormal_vertex>',`
        #include <beginnormal_vertex>
        #include <begin_vertex>
        float beat=life.x, force=life.y, guard=life.z;
        ${move}
        vLife=(modelMatrix*vec4(transformed,1.)).xyz;
      `)
    shader.fragmentShader=vary+causticGLSL+shader.fragmentShader
      .replace('#include <opaque_fragment>',`
        float lightBand=caustic(vLife,life.w);
        float rim=pow(max(0.,1.-abs(dot(normal,normalize(vViewPosition)))),3.);
        outgoingLight=outgoingLight*(.96+.49*lightBand)+diffuseColor.rgb*(.106+.18*lightBand)
          +vec3(.11,.18,.23)*rim;
        #include <opaque_fragment>
      `)
  }
  return mat
}

const shadowSize={
  gold:[1.41,.63], shoal:[1.04,.5], crab:[.94,1.14],
  hermit:[.97,.79], eel:[2.38,.83], shrimp:[1.07,.47]
}

function shadowMap(){
  const data=new Uint8Array(32*32*4)
  for(let i=0;i<1024;i++){
    const x=((i%32)-15.5)/15.4,y=(Math.floor(i/32)-15.5)/15.4
    data.set([255,255,255,Math.round(244*pow(max(0,1-x*x-y*y),1.85))],i*4)
  }
  const map=new T.DataTexture(data,32,32)
  map.magFilter=map.minFilter=T.LinearFilter
  map.needsUpdate=true
  return map
}
export function makeAnimalDisplay(scene){
  const models=new Map(), map=shadowMap()
  function add(f){
    if(!models.has(f.kind)) {
      const g=new Sculpt()
      parts[f.kind](g)
      models.set(f.kind,g.geometry())
    }
    const params=new T.Vector4()
    const model=new T.Mesh(models.get(f.kind),animalMaterial(f.kind,params))
    const shade=new T.Mesh(new T.PlaneGeometry(1,1,7,4),new T.MeshBasicMaterial({
      color:0x102f45,map,transparent:true,opacity:.46,depthWrite:false,side:T.DoubleSide
    }))
    shade.frustumCulled=false
    f.display={model,shade,params}
    scene.add(model,shade)
    pose(f,0)
  }
  function remove(f) {
    const {model,shade}=f.display
    scene.remove(model,shade)
    model.material.dispose()
    shade.material.dispose()
    shade.geometry.dispose()
  }
  function pose(f,t) {
    const {model,shade,params}=f.display
    params.set(f.phase,f.action,f.defense,t)
    model.position.copy(f.pos)
    model.rotation.set(f.roll,f.yaw,f.pitch,'YZX')
    const s=f.size*f.scale
    model.scale.setScalar(s)
    const h=max(0,f.pos.y-floor(f.pos.x,f.pos.z))
    const [width,depth]=shadowSize[f.kind]
    const c=cos(f.yaw), d=sin(f.yaw)
    const {position,uv}=shade.geometry.attributes
    for(let j=0;j<position.count;j++){
      const u=(uv.getX(j)-.5)*s*(width+.34*h)-(f.kind==='eel' ? .23 : 0)
      const v=(.5-uv.getY(j))*s*(depth+.59*h)
      const x=f.pos.x+c*u+d*v+h*.22, z=f.pos.z-d*u+c*v+h*.19
      position.setXYZ(j,x,floor(x,z)+.011,z)
    }
    position.needsUpdate=true
    shade.material.opacity=.61/(1+2.6*h)*f.scale
  }
  return {add,remove,pose}
}
