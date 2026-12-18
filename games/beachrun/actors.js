import * as T from './vendor/three.module.min.js'

// All coordinates in a part are local to its pivot. Bake the bind pose once,
// including ambient occlusion, stitching and surface variation, into one draw.
// The detached rig can also drive the inverted copy on the wet sand.
const {sin, cos, PI, sqrt, abs, min, max} = Math, TAU=2*PI
const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z), mix=(a,b,t)=>a+(b-a)*t
const clamp=t=>max(0,min(1,t)), ease=t=>clamp(t)**2*(3-2*clamp(t))
const geometryBySeed=new Map()
const materials=new Map()
// Generate a tile once in bind space. Mineral flecks follow the shell through
// the sidestep; the cloth gets a subtler weave under the same grazing light.
function actorSurface(crab) {
  if(materials.has(crab)) return materials.get(crab).clone()
  const n=128, data=new Uint8Array(n*n*4)
  let state=11451
  const rnd=()=>((state=Math.imul(state,16807)>>>0)/4294967296)
  for(let y=0;y<n;y++) for(let x=0;x<n;x++){
    const u=x*TAU/n,v=y*TAU/n,i=(x+y*n)*4
    const vein=sin(5*u+3*cos(v*3))+cos(7*v-4*sin(u*3))+sin(19*u+2*cos(11*v))*.62
    let c=crab?.841+.053*vein+.167*(rnd()-.5):.945+.022*cos(52*u)*sin(52*v)+.075*(rnd()-.5)
    if(crab&&rnd()<.055)c-=.31
    data[i]=255*clamp(c)
    data[i+1]=255*clamp(c+(crab?.074*vein:0))
    data[i+2]=255*clamp(c)
    data[i+3]=255
  }
  const tile=new T.DataTexture(data,n,n)
  tile.wrapS=tile.wrapT=T.RepeatWrapping
  tile.generateMipmaps=true
  tile.minFilter=T.LinearMipMapLinearFilter
  tile.magFilter=T.LinearFilter
  tile.needsUpdate=true
  const mat=new T.MeshPhongMaterial({vertexColors:true,map:tile,color:new T.Color().setScalar(crab?1.19:1.06),specular:crab?0x614748:0x24212a,shininess:crab?28:15})
  materials.set(crab,mat)
  return mat.clone()
}
function sunsetRim(shader){
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    float rim = 1.0 - clamp(dot(normalize(vViewPosition), normal),0.0,1.0);
    outgoingLight += vec3(.72,.267,.083) * (rim*rim*rim) * smoothstep(-.8,.65,normal.y);
    #include <opaque_fragment>`)
}
function rig(seed) {
  const key=seed,cached=geometryBySeed.get(key)
  function random() {seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const vertices=[], indices=[], colors=[], ids=[], weights=[], bones=[]
  const offsets=[], palette=new Map()
  function joint(parent,x=0,y=0,z=0) {
    const b=new T.Bone()
    b.position.set(x,y,z)
    if(parent)parent.add(b)
    offsets.push((parent?offsets[parent.slot].clone():vec()).add(b.position))
    b.slot=bones.length
    bones.push(b)
    return b
  }
  function point(b,p,c,shade=1,w=0) {
    let col=palette.get(c)
    if(!col){col=new T.Color(c);if(typeof c==='number')palette.set(c,col)}
    const v=p.add(offsets[b.slot])
    vertices.push(v.x,v.y,v.z)
    colors.push(col.r*shade,col.g*shade,col.b*shade)
    ids.push(b.slot,w?b.parent.slot:0,0,0)
    weights.push(1-w,w,0,0)
  }
  // Loft y-oriented sections [y, radius X, radius Z, center X, center Z,
  // local light multiplier, parent bone weight]. Rounded-square sections for gear.
  function loft(b,c,rings,n=12,power=1,fn) {
    const pow=v=>Math.sign(v)*abs(v)**power
    for(let i=0;i<rings.length;i++) {
      const [y,rx,rz=rx,x=0,z=0,light=1,w=0]=rings[i]
      const first=vertices.length/3
      for(let j=0;j<n;j++){
        const a=j*TAU/n
        const v=vec(x+rx*pow(sin(a)),y,z+rz*pow(cos(a)))
        const t=fn?.(v,a,i)??1
        point(b,v,c,t*light,w)
        if(i) {
          const k=first+j,l=first+(j+1)%n
          indices.push(k-n,l-n,k,k,l-n,l)
        }
      }
      if(i===0||i===rings.length-1)
        for(let j=1;j<n-1;j++)indices.push(first, first+j+(i?0:1), first+j+(i?1:0))
    }
  }
  function oval(b,c,x,y,z,rx,ry,rz,n=10,k=6,roll=0,tilt=0) {
    const rows=[]
    for(let i=0;i<=k;i++){
      const a=PI*(i/k-.5),r=max(.035,cos(a))
      rows.push([ry*sin(a),rx*r,rz*r,0,0,.91+.11*sin(a)])
    }
    const e=new T.Euler(tilt,0,roll),p=vec(x,y,z)
    loft(b,c,rows,n,1,v=>{v.applyEuler(e).add(p)})
  }
  // Tapered, circular or elliptical sweep. The first transverse axis is
  // projected perpendicular to the spine, then carried along it.
  function tube(b,c,rows,n=8,axis=[0,0,1],fn) {
    const u=vec(...axis)
    for(let i=0;i<rows.length;i++){
      const [x,y,z,ru,rv=ru,light=1]=rows[i],p=vec(x,y,z)
      const dir=vec(...rows[min(rows.length-1,i+1)]).sub(vec(...rows[max(0,i-1)])).normalize()
      if(abs(u.dot(dir))>.992)u.set(0,1,0)
      u.addScaledVector(dir,-u.dot(dir)).normalize()
      const v=dir.clone().cross(u)
      const first=vertices.length/3
      for(let j=0;j<n;j++) {
        const a=j*TAU/n, q=p.clone().addScaledVector(u,ru*cos(a)).addScaledVector(v,rv*sin(a))
        point(b,q,c,light*(fn?.(q,a,i)??1))
        if(i) {
          const k=first+j,l=first+(j+1)%n
          indices.push(k-n,l-n,k,k,l-n,l)
        }
      }
      if(!i||i===rows.length-1)
        for(let j=1;j<n-1;j++)indices.push(first, first+j+(i?0:1), first+j+(i?1:0))
    }
  }
  function geometry(){
    const g=new T.BufferGeometry(),uv=[], scale=key===5392?2.54:.55
    for(let i=0;i<vertices.length;i+=3)
      uv.push((vertices[i]+.37*vertices[i+2])*scale,(vertices[i+1]+.63*vertices[i+2])*scale)
    g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    g.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4))
    g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
    g.setIndex(indices)
    g.computeVertexNormals()
    geometryBySeed.set(key,g)
    return g
  }
  function bake(radius){
    const base=bones[0]
    base.updateMatrixWorld(true)
    const skeleton=new T.Skeleton(bones)
    const mat=actorSurface(key!==5392)
    mat.onBeforeCompile=sunsetRim
    const root=new T.SkinnedMesh(cached||geometry(),mat)
    root.bindMode=T.DetachedBindMode
    root.bind(skeleton,new T.Matrix4())
    root.boundingSphere=new T.Sphere(vec(),radius)
    return {root,refresh:()=>base.updateMatrixWorld(true)}
  }
  const skip=()=>{}
  return cached?{joint,loft:skip,oval:skip,tube:skip,bake,random}:{joint,loft,oval,tube,bake,random}
}

const skin=0xbf7043,skinLight=0xdc8e59, linen=0xfff1cb, seam=0xe6c9a0, sash=0xe32a1a, vermilion=0xff5221
const pants=0x203042, trim=0x344354, hair=0x27171d, umber=0x42242a
const brass=0xfebc4d, brassShade=0xb16024, buckle=0xfce6a0, leather=0x58251b,hide=0x933e20

function pack({joint,tube,loft,oval,random},body){
  tube(body,leather,[
    [-.15,.095,.123,.025,.031],[-.068,.2,.125,.014,.032],
    [.014,.32,.151,.012,.032],[.112,.45,.106,.014,.032],
    [.15,.51,.063,.018,.033],[.164,.527,.003,.035,.02],
    [.157,.50,-.06,.023,.028],[.08,.38,-.144,.012,.031],[-.05,.23,-.131,.013,.031],[-.15,.10,-.100,.018,.031]
  ],10)
  tube(body,hide,[[-.093,.204,.137,.004],[-.003,.329,.163,.004],[.087,.453,.124,.004],[.128,.515,.075,.004]])
  const bag=joint(body,-.115,.131,.163)
  loft(bag,leather,[[-.124,.126,.041],[-.1,.145,.05],[.058,.145,.05],[.081,.13,.042]],20,.38)
  loft(bag,0xc2833b,[[-.115,.127,.046,0,.006,.6],[-.083,.143,.05,0,.006],[.01,.148,.053,0,.006,.55],[.067,.142,.054,0,.006,.81]],20,.38,()=>.83+.3*random())
  loft(bag,hide,[[-.036,.123,.02,0,.052],[-.017,.144,.027,0,.05],[.058,.155,.05,0,.02],[.084,.146,.052,0,.011]],20,.34)
  loft(bag,0xedac5a,[[-.029,.11,.015,0,.059],[-.009,.143,.02,0,.061],[.046,.151,.025,0,.051],[.077,.141,.032,0,.038]],20,.38,()=>.75+.32*random())
  for(const s of [-1,1]){
    tube(bag,leather,[[s*.108,-.113,.048,.014,.011],[s*.108,-.03,.076,.008,.013],[s*.109,.028,.082,.008,.012],[s*.11,.075,.066,.01,.013]])
    oval(bag,brass,s*.109,-.038,.082,.014,.016,.005,7,3)
    for(let j=1;j<5;j++)oval(bag,seam,s*j*.021,-.021,.078,.007,.002,.003,5,3)
  }
  tube(bag,leather,[[0,-.091,.056,.005,.009],[0,-.075,.061,.007,.028],[0,-.022,.083,.01,.028],[0,.032,.086,.009,.021]])
  oval(bag,brassShade,0,-.03,.094,.035,.035,.005)
  oval(bag,brass,0,-.026,.098,.031,.03,.008)
  oval(bag,0x166977,0,-.026,.103,.019,.019,.005)
  oval(bag,buckle,0,-.026,.107,.005,.018,.003,6,3,-.55)
  const scroll=joint(bag,0,.112,.027)
  const end=.203
  tube(scroll,0xffdb8a,[[-end,0,0,.035],[-.15,0,0,.033],[-.11,.002,0,.036],[.09,0,0,.034],[.16,-.003,0,.035],[end,0,0,.039]],16)
  for(const s of [-1,1]){
    tube(scroll,leather,[[s*.073,0,0,.038],[s*.095,0,0,.038]],12)
    tube(scroll,brass,[[s*.084,0,0,.039],[s*.09,0,0,.039]],12)
    tube(scroll,brassShade,[[s*.165,0,0,.037],[s*.17,0,0,.037]],12)
    tube(scroll,0xbb6d30,[[s*.202,0,0,.028],[s*.205,0,0,.027]],10)
    oval(scroll,leather,s*.205,0,0,.003,.014,.014)
  }
  return {bag,scroll}
}
function face({joint,loft,oval,tube,random},body) {
  const b=joint(body,0,.576,-.018)
  oval(body,skin,0,.554,-.018,.061,.088,.062)
  loft(b,skinLight,[[-.009,.039,.037,0,-.059,.65],[.016,.063,.062,0,-.035],[.079,.089,.088,0,-.021],[.129,.087,.091,0,-.014],[.18,.076,.079,0,-.009],[.206,.02,.025]],16)
  oval(b,skinLight,0,.066,-.11,.014,.029,.017)
  for(const s of [-1,1]){
    oval(b,skin,s*.089,.067,-.007,.014,.028,.017)
    oval(b,brass,s*.096,.039,-.005,.009,.012,.009)
    oval(b,hair,s*.036,.091,-.1,.014,.006,.005)
    oval(b,hair,s*.037,.103,-.101,.022,.005,.006,8,4,s*.15)
  }
  oval(b,0x812d29,0,.037,-.094,.021,.005,.003)
  oval(b,hair,0,.122,.016,.105,.116,.111,14,9)
  oval(b,umber,0,.05,.058,.081,.052,.054)
  for(let i=0;i<14;i++){
    const a=TAU*i/14
    oval(b,random()>.5?hair:umber,.074*sin(a),.156+random()*.026,.013+.076*cos(a),
      .038,.052+random()*.023,.034,9,6,-.24-.4*sin(a),.31+.5*cos(a))
  }
  // Rust silk headscarf, knotted against the gusts
  loft(b,sash,[[.088,.108,.122,0,.014],[.103,.114,.125,0,.014],[.121,.111,.124,0,.014],[.148,.109,.117,0,.014]],22,1,(v,a)=>{
    v.y+=.012*sin(a*2)-.018*cos(a)
    return .94+.12*sin(4*a)
  })
  loft(b,vermilion,[[.101,.116,.128,0,.014],[.111,.115,.128,0,.014]],22,1,(v,a)=>{v.y+=.009*sin(a*2)-.017*cos(a)})
  oval(b,sash,-.065,.096,.117,.037,.036,.035)
  for(const s of [-1,1])
    tube(b,hair,[[.08*s,.14,-.069,.023],[.091*s,.09,-.061,.014],[.096*s,.03,-.049,.011],[.099*s,-.011,-.019,.001]])
  const knot=joint(b,0,.158,.102)
  oval(knot,hair,.002,.013,.028,.069,.059,.068)
  for(let i=0;i<7;i++){
    const x=(i-3)*.014
    tube(knot,i%2?hair:umber,[[x*.68,0,.057,.024],[x,-.045,.086,.031],[x+.013,-.106,.094,.026],[x+.028,-.133-random()*.031,.13,.015],[x+.033,-.156-random()*.033,.165,.002]])
  }
  return {head:b,knot}
}

function streamer({joint,tube},base,x,y,z,size) {
  const ribbon=joint(base,x,y,z)
  const tail=joint(ribbon,0,0,.158*size)
  const mid=.16*size,r=.031*size
  tube(ribbon,sash,[[0,0,0,r*.55,.008],[.005,-.01,mid*.44,r,.009],[0,.009,mid,r*.82,.006]],7,[1,0,0])
  tube(tail,sash,[[0,.009,-.007,r*.82,.005],[.002,.023,mid*.43,r*.96,.005],[-.008,.013,mid,.001,.002]],7,[1,0,0])
  return (t,yaw,pitch)=>{
    ribbon.rotation.set(pitch+.22*sin(t*16),yaw+.1*sin(t*9),.48*cos(t*11))
    tail.rotation.set(.37*sin(t*19+1),.23*cos(t*14),.44*sin(t*11))
  }
}
function leg({joint,loft,tube,oval},hips,s) {
  const thigh=joint(hips,s*.103,0,0),shin=joint(thigh,0,-.432,0),foot=joint(shin,0,-.437,0)
  loft(thigh,pants,[[-.446,.056,.055,0,0,.92],[-.405,.074,.081,0,0,.79],[-.371,.077,.081,0,0,.84],[-.338,.071,.089,0,0,.68],[-.321,.082,.09],[-.278,.081,.088],[-.204,.093,.106],[-.1,.102,.122,0,.008],[-.048,.106,.114,0,.016,.79,.19],[.04,.089,.092,0,.014,.85,.58],[.071,.066,.059,0,.009,.5,.75]],14,1,(v,a,i)=>{
    const f=.009*sin(a*3+9*v.y)*sin(i*.67)
    v.y+=f
    return 1+f*10
  })
  tube(thigh,trim,[[s*.069,-.368,0,.004],[s*.085,-.318,0,.005],[s*.097,-.197,0,.005],[s*.106,-.09,.009,.005]])
  loft(shin,skin,[[-.42,.041,.046,0,.006,.88],[-.35,.037,.039,0,.008],[-.245,.049,.048,0,.012],[-.168,.064,.061,0,.022],[-.1,.062,.058,0,.017],[-.036,.058,.054], [.003,.06,.062,0,0,.88,.4],[.035,.056,.051,0,0,.58,.6]],12)
  oval(shin,pants,0,-.008,0,.072,.077,.079)
  loft(shin,trim,[[-.102,.066,.064,0,.009],[-.092,.075,.075,0,.011],[-.068,.078,.073,0,.011],[-.06,.074,.072,0,.009,.82],[-.044,.078,.076,0,.008],[-.031,.076,.073,0,.004]],14,1,(v,a)=>{v.y+=s*.007*sin(2*a)})
  // Bare heel, instep, arches, toes and a sailor's anklet
  loft(foot,skin,[[-.086,.034,.096,0,-.048,.6],[-.071,.049,.106,0,-.049],[-.05,.049,.101,0,-.047],[-.026,.041,.085,0,-.036],[.009,.036,.051,0,-.009],[.034,.034,.037,0,.001]],12,.69)
  oval(foot,skinLight,0,-.05,-.113,.057,.032,.054)
  for(let i=0;i<5;i++)
    oval(foot,skinLight,s*(.021*i-.041),-.069,-.154+.007*i,.014-.001*i,.015,.029-.001*i,6,4)
  if(s<0)loft(shin,brass,[[-.385,.041,.044,0,.01],[-.369,.042,.044,0,.01]],12)
  return (z,y,pitch,out)=>{
    const d=min(.868,sqrt(z*z+y*y))
    const knee=-Math.acos(clamp((d*d-.432**2-.437**2)/(.864*.437)*.5+.5)*2-1)
    const hip=Math.atan2(-z,y)-Math.atan2(.437*sin(knee),.432+.437*cos(knee))
    thigh.rotation.set(hip,0,s*out,'ZXY')
    shin.rotation.x=knee
    foot.rotation.set(pitch-hip-knee,-s*.074,-s*out*.55)
  }
}

function arm({joint,loft,tube,oval},body,s) {
  const arm=joint(body,s*.205,.438,-.007),lower=joint(arm,0,-.306,0)
  loft(arm,skin,[[-.309,.047,.046],[-.263,.054,.054],[-.223,.066,.065,0,-.002],[-.179,.068,.066,0,0,.72],[-.131,.064,.068]],12)
  loft(arm,linen,[[-.196,.073,.075,0,.002,.68],[-.161,.076,.076],[-.129,.085,.081],[-.102,.086,.084],[-.076,.084,.085],[-.056,.087,.088],[-.024,.09,.092,0,0,.85,.1],[.031,.081,.084,-s*.006,0,1,.28],[.063,.055,.061,-s*.018,0,1,.43],[.075,.029,.031,-s*.029,0,.9,.52]],13,1,(v,a,i)=>{
    v.x+=s*.007*sin(i*1.7)
    return 1+.08*sin(i*2+a*3)
  })
  loft(arm,seam,[[-.21,.074,.071,0,.003,.84],[-.196,.083,.081],[-.169,.083,.084],[-.163,.075,.079,0,0,.74],[-.151,.081,.081],[-.139,.083,.083]],14,1,(v,a)=>{v.y+=.008*sin(a*2)})
  loft(lower,skinLight,[[-.257,.033,.031],[-.204,.037,.033],[-.129,.046,.039],[-.076,.057,.051,0,-.004],[0,.046,.049,0,0,.88,.16],[.029,.041,.042,0,0,.66,.5]],12)
  oval(lower,skin,0,-.001,.008,.047,.05,.046)
  loft(lower,leather,[[-.247,.039,.037],[-.23,.041,.039],[-.185,.045,.04],[-.177,.043,.039]],12)
  loft(lower,brass,[[-.24,.041,.039],[-.232,.042,.041]],12)
  oval(lower,skinLight,0,-.297,-.013,.044,.069,.047)
  for(let i=0;i<4;i++)oval(lower,skin,-s*.014,-.332,-.042+.02*i,.028,.034,.014,7,4)
  oval(lower,skinLight,-s*.027,-.297,-.05,.019,.041,.018,8,4,s*.39)
  return (swing,bend,spread,turn)=>{
    arm.rotation.set(swing,s*turn,s*spread,'YXZ')
    lower.rotation.x=bend
  }
}

// Periodic ankle trajectory. Strike at 0, stance at world speed, lift at .21,
// heel recovery, then reach for the ground. Positions relative to hips.
const stride=[
 [0,-.42,.088,.18],[.078,-.081,.086,0],[.15,.233,.12,-.27],[.204,.467,.218,-.91],
 [.282,.58,.435,-1.47],[.39,.446,.706,-1.94],[.49,.163,.708,-1.59],
 [.607,-.157,.54,-.891],[.721,-.427,.411,-.26],[.838,-.611,.319,.19],[.924,-.598,.19,.25],[1,-.42,.088,.18]
]
function sample(p,k){
  let j=0
  while(j<stride.length-2&&p>stride[j+1][0])j++
  const a=stride[j],b=stride[j+1],u=stride[j===0?stride.length-2:j-1],v=stride[j===stride.length-2?1:j+2]
  const h=b[0]-a[0],t=(p-a[0])/h
  const p0=h*(b[k]-u[k])/(b[0]-u[0]+(j===0?1:0))
  const p1=h*(v[k]-a[k])/(v[0]-a[0]+(j===stride.length-2?1:0))
  return mix(a[k],b[k],ease(t))+t*(1-t)*((1-t)*p0-t*p1)
}
export function makeHunter(){
  const r=rig(5392)
  const {joint,loft,tube,oval,bake}=r
  const hips=joint(null),body=joint(hips)
  oval(hips,pants,0,.007,.012,.193,.123,.132,16,8)
  loft(body,linen,[
    [.044,.142,.096,0,.002,.61],[.085,.149,.111,0,.009,.77],[.124,.171,.12,0,.012],[.139,.159,.113,0,.009,.82],
    [.163,.154,.11,0,.003,.89],[.205,.151,.112],[.277,.17,.118,0,-.005],[.336,.192,.141,0,-.009],
    [.386,.199,.137,0,-.009],[.431,.216,.116,0,-.003],[.471,.206,.098],[.505,.139,.081],[.527,.069,.052]
  ],24,1,(v,a,i)=>{
    const f=sin(9*a-v.y*8)+.53*cos(6*a+v.y*8)
    v.z+=.009*cos(a)*f;v.y+=.005*f
    return 1+.09*f
  })
  loft(body,seam,[[.492,.117,.102,0,-.01],[.514,.089,.082,0,-.01],[.551,.104,.096,0,-.01]],16,.85,(v,a)=>{v.y-=.036*sin(a)**2})
  loft(body,sash,[[.011,.188,.137,0,.009,.82],[.04,.178,.139,0,.009],[.054,.165,.13,0,.009,.79],[.091,.167,.128,0,.009],[.106,.155,.118,0,.009,.92]],22,1,(v,a,i)=>{v.y+=.009*sin(a*2+i)})
  loft(body,leather,[[-.009,.197,.138,0,.012],[.032,.193,.144,0,.01]],22,1,(v,a)=>{v.y-=.024*sin(a)})
  oval(body,brass,.162,-.009,.076,.021,.029,.022)
  const legs=[leg(r,hips,-1),leg(r,hips,1)], arms=[arm(r,body,-1),arm(r,body,1)]
  const {head,knot}=face(r,body),{bag,scroll}=pack(r,body)
  const flag=streamer(r,head,-.065,.096,.117,1.15),tie=streamer(r,head,-.065,.096,.117,.72)
  const bow=streamer(r,body,.156,.063,.071,1.56)
  const {root,refresh}=bake(2.2)
  function pose({time:t=0,phase:p=0,jump=0,slide=0,bank=0,slope=0,fall=0,idle=false,land=0}={}){
    const air=sin(PI*clamp(jump)),u=ease(air*1.85)
    const run=(idle?0:1)*(1-slide)*(1-fall)*(1-u)
    const beat=TAU*p, footfall=cos(2*beat-1.11)
    const sway=sin(beat), torque=cos(beat-.4)
    const breath=.005*sin(3*t)
    const contact=.5+.5*cos(2*beat)
    const runningHeight=.886-.045*footfall-.044*land+(.43*min(0,slope)-.016)*contact**2
    const h=mix(mix(mix(idle?.935+breath:runningHeight,.94,u),.186,slide),.143,fall)
    hips.position.set(.03*sway*run+.068*bank,h,0)
    body.position.y=breath
    const bankLean=-.35*bank*(1-.79*slide)
    const tilt=mix(mix(idle?-.035:-.23+.053*footfall*run-.11*land+.41*slope,1.15+slope,slide),-1.36,fall)
    body.rotation.set(tilt,.175*torque*run+.18*bank-.13*slide,.061*sway*run+bankLean-.069*slide,'ZXY')
    head.rotation.set(-tilt*.62+.035*run*sin(beat*2),-.106*torque*run-.47*bank+(idle?.23*sin(t*.9):0),-.4*bankLean)
    knot.rotation.set(.16*sin(t*12)+.53*run-.29*slide,.24*sin(t*9),.25*run*sway)
    bag.position.set(-.115-.079*slide,.131,.163-.048*slide)
    bag.rotation.set(-.04+.093*footfall*run,.17+.103*sway*run+.511*slide,-.124+.097*torque*run)
    scroll.rotation.set(0,.1,.041*sin(t*13)-.053)
    flag(t,-.69,.06+.19*slide)
    tie(t+.31,-.27,.39)
    bow(t+.93,.45+.37*slide,.54-1.85*slide)
    for(let i=0;i<2;i++){
      const s=i*2-1,q=(p+i*.5)%1
      const curl=s<0
      let z=idle?s*.09:sample(q,1),y=idle?.086:sample(q,2),pitch=idle?0:sample(q,3)
      z=mix(z,curl?-.385:.423,u)
      y=mix(y,curl?.251+.192*air:.285+.281*air,u)
      pitch=mix(pitch,curl?-.338:-1.48,u)
      z=mix(mix(z,curl?-.852:-.592,slide),curl?.69:.844,fall)
      y=mix(mix(y,.091,slide),curl?.475:.192,fall)-Math.tan(slope)*z*(1-air)
      pitch=mix(mix(pitch,curl?.98:.31,slide),-1.58,fall)+slope
      legs[i](z,h-y,pitch,.014+.25*slide*(curl?.04:1)+fall*.21)
      let swing=idle?-.156-.037*s*sin(t*2):.718*s*cos(beat+.71)-.47
      let bend=idle?.34:1.415+.171*s*torque
      swing=mix(swing,curl?-1.35:1.13,u)
      bend=mix(bend,curl?.62:.87,u)
      swing=mix(mix(swing,curl?-2.07:-1.06,slide),2.38,fall)
      bend=mix(mix(bend,curl?.22:1.29,slide),.49,fall)
      arms[i](swing,bend,(idle?.163:.205)+.51*slide+.31*u+.41*fall+.31*max(0,s*bank),.111+.11*run)
    }
    refresh()
  }
  pose()
  return {root,pose}
}

// The scarlet reef crab. Profiled chelae have a flattened lower edge so the
// clearance the hunter sees is maintained even on the outside lane.
const shell=0xee3d17, red=0xb42218, belly=0x8c2530,tip=0x351b36, cream=0xffce81, amber=0xff832e
function chela(r,parent,mini=false){
  const {joint,loft,tube,oval,random}=r
  const palm=joint(parent), finger=joint(palm,2.52,.38,0)
  function enamel(v,a,i) {
    return (.94+.12*random())*(1+.14*sin(a)+.045*cos(3*a+i*.35))
  }
  // Wrist shield, immovable finger, bite teeth and dark nail
  tube(palm,shell,[
    [-.15,0,0,.26,.38,.48],[.08,.015,0,.49,.61,.8],[.54,.06,0,.66,.82],[1.23,.09,0,.84,1],
    [1.8,.092,0,.91,1.016],[2.43,.04,0,.852,.96],[2.96,-.081,0,.72,.84],[3.32,-.35,0,.609,.55],
    [3.77,-.471,0,.45,.421],[4.58,-.579,0,.352,.327],[5.3,-.634,0,.291,.266],[5.85,-.654,0,.246,.226],
    [6.22,-.58,0,.193,.18]
  ],mini?8:16,[0,0,1],enamel)
  tube(palm,tip,[[5.65,-.649,0,.278,.26],[6.02,-.64,0,.238,.218],[6.31,-.576,0,.198,.185],[6.58,-.45,0,.114,.117],[6.83,-.292,0,.018,.016]],10)
  tube(palm,cream,[[5.52,-.65,0,.284,.26],[5.66,-.653,0,.283,.264]],10)
  tube(palm,amber,[[.068,.022,0,.516,.664],[.15,.016,0,.57,.707]],14)
  for(let i=0;i<6;i++) {
    const x=3.51+.394*i,y=-.008-.083*i,r=.195-.016*i
    tube(palm,i>3?tip:cream,[[x,y-.122,0,r*.96,r],[x+.009,y,0,r*.87,r*.84],[x+.09,y+r*.94,0,.032]],7)
  }
  // Dactyl, raised open against the sky
  tube(finger,red,[
    [-.26,.07,0,.43,.325,.6],[.093,.218,0,.676,.554],[.55,.29,0,.635,.539],[1.03,.346,0,.502,.45],
    [1.53,.357,0,.42,.36],[2.16,.31,0,.364,.31],[2.71,.19,0,.292,.283],[3.25,.04,0,.225,.21]
  ],mini?8:14,[0,0,1],enamel)
  tube(finger,cream,[[2.72,.19,0,.31,.294],[2.88,.141,0,.297,.274]],11)
  tube(finger,tip,[[2.84,.151,0,.286,.275],[3.15,.052,0,.267,.241],[3.49,-.091,0,.197,.183],[3.75,-.266,0,.119,.122],[3.94,-.5,0,.019,.018]],11)
  for(let i=0;i<5;i++){
    const x=1+i*.388,y=.058+i*.029,r=.198-.014*i
    tube(finger,i>2?tip:cream,[[x,y,0,r],[x+.009,y-r*.65,0,r*.86],[x+.11,y-r*1.72,0,.02]],6)
  }
  for(let i=0;i<4;i++){
    const x=.21+i*.56,y=.66-i*.021,h=.38-.04*i
    tube(finger,shell,[[x,y,0,h*.66],[x-.06,y+.11,0,h*.58],[x-.21,y+h,0,.025]],7)
  }
  if(!mini) {
    for(let i=0;i<4;i++){
      const x=.5+i*.48,y=.66+.09*i
      tube(palm,red,[[x,y,0,.244],[x-.082,y+.25,0,.17],[x-.23,y+.52,0,.025]],7)
    }
    for(const s of [-1,1]){
      tube(palm,amber,[[.19,-.25,s*.51,.054],[.78,-.392,s*.593,.087],[1.52,-.552,s*.603,.09],[2.28,-.642,s*.54,.085],[3,-.63,s*.44,.054],[3.95,-.691,s*.35,.013]],7)
      for(let i=0;i<28;i++){
        const x=.54+random()*2.2,y=.14+random()*.52,a=.034+.105*random()
        const z= (.903-.172*(x-1.72)**2)*sqrt(1-((y-.087)/.96)**2)
        oval(palm,i%4===0?cream:i%3===0?red:amber,x,y,s*z,a,.85*a,.64*a,6,3)
      }
      for(let i=0;i<8;i++){
        const x=.48+i*.272
        oval(finger,amber,x,.476-.026*i,s*(.63-.052*i),.111-.008*i,.08,.055,6,3)
      }
    }
  }
  return {palm,finger}
}
function carapace(r,base){
  const {joint,tube,loft,oval,random}=r
  const thorax=joint(base)
  loft(thorax,belly,[[-1.11,1.1,.58],[-.81,1.77,1.12],[-.44,2.28,1.37],[.024,2.59,1.52],[.27,2.45,1.48]],22,.83)
  for(let i=0;i<4;i++){
    oval(thorax,i%2?red:amber,0,-.96+i*.197,.77+i*.17,.77+.042*i,.163,.261,13,4)
  }
  loft(thorax,shell,[[-.109,2.59,1.51,0,0,.57],[.052,2.74,1.73],[.27,2.55,1.68],[.547,2.17,1.46],[.82,1.64,1.12],[1.05,.915,.64],[1.12,.26,.24]],28,.89,(v,a,i)=>{
    v.y+=.091*sin(a*7)**2
    return .94+.13*sin(a*4+i*.44)+.05*random()
  })
  loft(thorax,amber,[[-.065,2.709,1.705],[.041,2.789,1.765],[.097,2.731,1.749]],28,.89,(v,a)=>{v.y+=.071*sin(a*7)**2})
  for(let i=0;i<15;i++){
    const a=TAU*i/15,x=sin(a),z=cos(a),h=.31+.55*random()
    tube(thorax,red,[[x*2.39,.083,z*1.51,.281],[x*2.64,.24,z*1.731,.208],[x*(2.68+h*.67),.081+h,z*(1.74+h*.59),.022]],7,[1,0,0])
  }
  const eyes=[]
  for(const s of [-1,1]){
    for(let i=0;i<9;i++){
      const a=i/8*1.4
      oval(thorax,i%3?amber:cream,s*(.66+1.47*sin(a)),.359+.117*sin(i*8),1.52*cos(a)+.075,.152,.113,.146,7,3)
    }
    const stalk=joint(thorax,s*.814,.12,1.39)
    eyes.push(stalk)
    tube(stalk,red,[[0,-.14,0,.351],[s*.079,.368,.176,.288],[s*.189,.697,.263,.257],[s*.197,.826,.271,.339]],10)
    oval(stalk,tip,s*.196,.969,.288,.314,.366,.284,12,7)
    oval(stalk,amber,s*.182,.944,.477,.237,.241,.124)
    oval(stalk,0x211432,s*.149,.954,.535,.143,.186,.096)
    oval(stalk,0xfffcde,s*.128,1.046,.606,.059,.059,.046,7,4)
    tube(thorax,red,[[s*.576,-.19,1.52,.267],[s*.315,-.461,1.71,.216],[s*.07,-.681,1.847,.015]],9)
    tube(thorax,red,[[s*.223,.05,1.732,.064],[s*.421,.326,1.952,.04],[s*.754,.568,2.449,.031],[s*.957,.59,2.91,.013]],6)
  }
  return {thorax,eyes}
}

function walkingLegs({joint,tube,oval},base){
  const legs=[]
  for(const s of [-1,1]){
    for(let i=0;i<4;i++){
      const z=1.08-.71*i,far=1-i/1.5
      const leg=joint(base,s*1.871,-.429,z)
      legs.push(leg)
      const x=s*(i===0?1.115:1.75),k=.98*far
      tube(leg,red,[[0,0,0,.329],[x*.33,.186,k*.34,.464],[x*.81,.923,k*.71,.382],[x,1.286,k,.29]],9)
      oval(leg,belly,x,1.235,k,.319,.338,.319,8,4)
      tube(leg,shell,[[x,1.25,k,.254],[x*1.112,1.04,k*1.177,.412],[x*1.361,.297,k*1.485,.286],[x*1.456,-.37,k*1.636,.153]],9)
      tube(leg,cream,[[x*1.361,.297,k*1.485,.294],[x*1.396,.112,k*1.52,.264]],9)
      tube(leg,tip,[[x*1.446,-.269,k*1.618,.186],[x*1.533,-.85,k*1.79,.153],[x*1.591,-2.16,k*1.92,.025]],8)
      for(let j=0;j<3;j++)
        tube(leg,shell,[[x*(.96+j*.11),1.21-j*.253,k,.172],[x*(1.07+j*.161),1.73-j*.272,k,.023]],6)
    }
  }
  return legs
}
const X=vec(1,0,0)
function bracer({joint,tube,oval},base){
  const b=joint(base)
  tube(b,red,[[0,0,0,.291],[.14,0,0,.458],[.27,0,0,.59],[.62,0,0,.493],[.89,0,0,.368],[1,0,0,.294]],11)
  tube(b,amber,[[.73,0,0,.474],[.79,0,0,.439]],11)
  for(let i=0;i<4;i++){
    const x=.172+i*.167
    tube(b,shell,[[x,.347,0,.111,.193],[x,.551,0,.082,.141],[x+.067,.932-i*.089,0,.014]],7)
  }
  const dir=vec()
  return (from,to)=>{
    b.position.copy(from)
    dir.subVectors(to,from)
    b.scale.x=dir.length()
    b.quaternion.setFromUnitVectors(X,dir.normalize())
  }
}
export function makeCrab(kind='claw',lane=0){
  const r=rig(8767),{joint,tube,oval,bake}=r
  const base=joint(null),{thorax,eyes}=carapace(r,base),legs=walkingLegs(r,base)
  const {palm,finger}=chela(r,base),other=chela(r,thorax,true)
  const upper=bracer(r,base),lower=bracer(r,base)
  const shoulder=vec(),elbow=vec()
  const cap=joint(base)
  oval(cap,belly,0,0,0,.489,.481,.467)
  oval(cap,shell,0,.126,.136,.542,.432,.482)
  tube(thorax,red,[[1.157,-.391,.72,.415],[2.004,-.16,1.31,.605],[2.62,.381,1.91,.352]],9)
  other.palm.position.set(2.62,.381,1.91)
  other.palm.scale.setScalar(.54)
  const raised=kind==='claw',vista=kind==='vista',shifted=kind==='shift'
  const {root,refresh}=bake(20)
  // Measured lowest points relative to the surface are independent of
  // breathing and idle movement, to keep the visual opening reliable.
  function pose({time:t=0,eta=0,shift=0}={}){
    const rising=ease((2.45-eta)/1.35)
    const impact=shifted?1-ease((shift-.8)*5):ease((eta-1.5)/.43)
    const scuttle=shifted?sin(PI*shift):0
    const bob=.081*sin(1.92*t)+.18*scuttle*sin(29*shift)
    const x=vista?10.5:shifted?9.73-1.34*shift*lane:8.48
    const y=2.24+bob
    thorax.position.set(x,y,-3.22)
    thorax.rotation.set(.078*sin(t*1.43),-.33+.103*cos(1.92*t),-.047+scuttle*.12)
    eyes.forEach((b,i)=>b.rotation.z=.105*sin(t*2.87+i)+.078*(i?1:-1))
    other.palm.rotation.set(.45,-1.03,.52+.2*sin(t*1.242))
    other.finger.rotation.z=.26+.212*cos(t*3.23)
    for(let i=0;i<8;i++){
      const b=legs[i],p=i%4,s=i<4?-1:1,step=shift*14+p*PI+(i<4?0:PI)
      b.position.set(x+s*1.871,y-.429,-3.22+1.08-.71*p)
      b.rotation.set(.07*sin(t*1.162+p)+.37*scuttle*sin(step),.071*s+.13*scuttle*cos(step),s*(.047*sin(t*3.17+p)+.27*scuttle*max(0,sin(step))))
    }
    shoulder.set(x-1.733,y-.161,-2.711)
    if(raised||vista) {
      const lift=vista?.729+.333*sin(1.59*t):rising
      const f=1-lift,extra=vista?7.19:0
      palm.position.set(3.355+extra,1.043+lift*1.09,-.002)
      palm.rotation.set(.144*f,PI-.065*f,-.009*f,'YXZ')
      finger.rotation.z=.143+.211*lift+.062*sin(t*2.84)
      elbow.set(4.12+extra,1.563+lift*.925,-.47)
    } else {
      const d=shifted?1-2*shift:1
      const lift=shifted?(.63*impact+.85*scuttle):.98*impact
      palm.position.set(2*lane*d,3.737+lift,0)
      palm.scale.set(.55,.704,.727)
      palm.rotation.set(0,.176*scuttle,-PI*.5)
      finger.rotation.z=.012+.084*impact
      elbow.set(4.17,4.413+.43*lift,-1.27)
    }
    upper(shoulder,elbow)
    lower(elbow,palm.position)
    cap.position.copy(elbow)
    refresh()
  }
  pose()
  return {root,pose}
}
