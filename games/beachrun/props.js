import * as T from './vendor/three.module.min.js'
import {Carving,paint,decal,place,random} from './carving.js'
import {ease,clamp} from './track.js'
import {loot} from './run.js'
import {makeCrab} from './actors.js'
import {chamber} from './vault.js'

const brass=0xffbf4b,gold=0xffec94,iron=0x49384a,tar=0x372430,rope=0xc99a67,red=0xcd352a,cream=0xffe6aa
const woods=[0x925034,0xb96b3d,0x854639,0x9c5e40,0xb2613a,0x774035]
const rng=random()
function crate(){
  const m=new Carving()
  for(let i=0;i<7;i++){
    m.box(woods[i%6],(i-3)*.214,.91,0,.209,1.8,1.24)
    for(let j=0;j<4;j++)m.box(woods[(i+j)%6],(i-3)*.214+(rng()-.5)*.17,.4+rng(),.624,.006,.2+rng()*.46,.004)
  }
  for(const a of [-1,1]){
    m.box(0xd89655,0,.91+a*.81,0,1.62,.18,1.35)
    m.box(iron,.68*a,.91,0,.105,1.86,1.39)
    m.box(rope,.76*a,.91,0,.068,1.86,1.38)
    for(let i=0;i<3;i++)m.box(rope,0,1.44+i*.05,0,1.62,.045,1.42)
    for(let i=0;i<3;i++)m.rod(brass,[.68*a,.1+i*.8,.69],[.68*a,.1+i*.8,.73],.039)
    m.box(0xc7824d,0,.92,.72,.166,1.96,.07,0,0,.725*a)
  }
  m.box(red,0,.92,.78,.85,.85,.047,0,0,.785)
  for(const a of [-1,1])m.box(cream,0,.92,.82,.1,.76,.045,0,0,.785*a)
  return m.mesh()
}
function log(){
  const m=new Carving()
  m.rod(0x754136,[-3.15,.25,-.13],[3.3,.33,.13],.25,.305,11)
  for(let i=0;i<56;i++){
    const a=i*2.39,x=(rng()-.5)*5.75
    const p=t=>[t,.29+.012*t+(.27+t*.009)*Math.sin(a),(.27+t*.009)*Math.cos(a)+.04*t]
    m.rod(woods[i%6],p(x-.3),p(x+.3),.015,.026,4)
  }
  for(const k of [-1,1]){
    m.rod(0x774537,[2.52*k,.34,.1],[2.86*k,.79,-.08],.13,.061)
    for(let i=0;i<3;i++){
      const x=k*(2.15+i*.076)
      m.rod(i===1?cream:red,[x,.28,.04*x],[x+.075*k,.28,.04*x],.33)
    }
  }
  for(let i=-1;i<=1;i++)for(const r of [-1,1])m.box(cream,i*2+r*.115,.355,.335+i*.08,.32,.083,.045,0,0,-r*.64)
  return m.mesh()
}
function boom(){
  const m=new Carving()
  m.rod(0x5b3430,[-3.85,0,0],[3.64,0,0],.18,.145,10)
  for(let i=0;i<27;i++){
    let x=-3.6+i*.271
    const h=1.48-.04*x
    m.box(i%2?0xb7342a:0xc24432,x,h*.5-.02,-.05,.275,h,.07+.051*Math.sin(x*5))
    m.tri(i%2?0xcb422c:0xb33832,[x-.139,h-.06,-.11],[x+.14,h-.06,-.11],[x-.03,h+.32*rng(),-.21])
    m.box(0xe4b979,x,.26,.048,.273,.06,.02)
  }
  for(let i=-1;i<=1;i++){
    for(let j=0;j<4;j++) {
      const x=i*2-.15+j*.077
      m.rod(rope,[x,0,0],[x+.065,0,0],.213)
    }
    for(const d of [-1,1]){
      m.box(cream,i*2+d*.19,.758,.07,.53,.133,.05,0,0,.69*d)
      m.box(cream,i*2+d*.19,1.14,.07,.53,.063,.05,0,0,.69*d)
    }
  }
  return m.mesh()
}
function skiff(){
  const m=new Carving()
  for(let i=0;i<5;i++){
    for(const side of [-1,1])m.box(i===3?0x2a6667:woods[i],-4.4+side*(.42+.099*i),.145+i*.21,0,.16,.22,4.2,0,0,-side*.37)
    m.box(woods[i],-4.4,.155+i*.225,2.1,.84+i*.195,.24,.14,.12)
  }
  m.rod(tar,[-3.6,0,0],[-3.72,5.25,.24],.15,.08)
  m.rod(rope,[-3.72,5,.24],[-4,.97,2.1],.028)
  m.rod(rope,[-3.72,5,.24],[3.55,1.4,0],.022)
  m.tri(red,[-3.7,5.22,.24],[-3.7,4.63,.19],[-5,4.65,.43])
  return m.mesh()
}
function marker(d){
  const m=new Carving()
  m.rod(tar,[0,0,0],[0,3.98,0],.07,.05)
  for(let j=0;j<4;j++)m.rod(rope,[0,1.86+j*.07,0],[0,1.92+j*.07,0],.088)
  m.tri(0xee4930,[0,3.86,0],[0,2.42,0],[d*1.98,3.18,0])
  for(let i=0;i<2;i++)for(const h of [-1,1])m.box(cream,d*(i*.38+.29),3.16+.135*h,.05,.39,.107,.04,0,0,-d*h*.78)
  m.ball(brass,0,4,0,.105,.1,.105)
  return m.mesh()
}
function artifact(i){
  const m=new Carving()
  const ring=(x,y,r,w,color=brass)=>m.add(new T.TorusGeometry(r,w,7,30),color,x,y,0)
  if(i===0){
    m.rod(0x144152,[0,0,-.045],[0,0,.045],.399,.399,28)
    ring(0,0,.407,.056);ring(0,.477,.091,.022)
    for(let j=0;j<8;j++){
      const a=j*Math.PI/4,b=a+Math.PI/8,r=j%2?.24:.375
      m.tri(j%2?brass:cream,[0,0,.052],[Math.sin(a)*r,Math.cos(a)*r,.06],[Math.sin(b)*.125,Math.cos(b)*.125,.054])
      m.tri(0xfb901d,[0,0,.052],[Math.sin(a)*r,Math.cos(a)*r,.06],[Math.sin(a-.3927)*.125,Math.cos(a-.3927)*.125,.054])
    }
    m.ball(red,0,0,.085,.077,.077,.077)
  }else if(i===1){
    for(let j=-4;j<=4;j++){
      const a=.263*j
      m.rod(j%2?0xff8551:0xfead5d,[0,-.305,0],[.57*Math.sin(a),.652*Math.cos(a)-.305,0],.065,.104)
    }
    m.ball(0xc5fcff,0,-.06,.174,.259,.26,.26)
    m.ball(0xffffff,-.084,.063,.364,.063,.06,.06)
  }else if(i===2){
    m.ball(0xe74428,-.056,-.124,0,.3,.265,.133)
    m.rod(0xe73c26,[-.27,-.128,0],[-.317,.215,0],.111,.079)
    m.rod(0xe33c1c,[-.317,.215,0],[-.17,.37,0],.079,.012)
    m.rod(0xd72b19,[.074,-.125,0],[.27,.198,0],.16,.093)
    m.rod(0xe33317,[.27,.198,0],[.306,.436,0],.093,.01)
    m.rod(gold,[-.06,-.414,0],[-.06,-.214,0],.093,.253)
    m.rod(brass,[-.06,-.332,0],[-.06,-.274,0],.226)
  }else{
    ring(0,.215,.209,.05)
    m.rod(0x362b4c,[0,.215,-.04],[0,.215,.04],.17,.17,24)
    for(let j=0;j<11;j++){
      const a=.815+j*.423
      m.ball(gold,.109*Math.cos(a),.215+.109*Math.sin(a),.049,.044,.044,.04)
    }
    m.rod(brass,[0,.018,0],[0,-.49,0],.061)
    for(const y of [-.22,-.41])m.box(gold,.101,y,0,.256,.089,.092)
    for(const y of [-.084,-.014])m.rod(cream,[0,y,0],[0,y+.031,0],.096)
  }
  return m.mesh(new T.MeshPhongMaterial({side:T.DoubleSide,vertexColors:true,shininess:33,specular:0xffdd85,emissive:0x5c240b}))
}
function money(type){
  const m=new Carving()
  if(type==='gem'){
    m.add(new T.OctahedronGeometry(1),0x25f8ef,0,0,0,.22,.355,.23)
    m.rod(0xdfffff,[0,-.045,0],[0,.045,0],.213,.21,4)
  } else {
    const r=.236
    m.rod(0xc66a09,[0,0,-.057],[0,0,.057],r,r,16)
    for(const d of [-1,1]){
      m.rod(brass,[0,0,.058*d],[0,0,.071*d],.85*r,.85*r,16)
      m.add(new T.TorusGeometry(r*.94,.022,5,20),gold,0,0,.056*d)
      for(let j=0;j<4;j++){
        const a=j*Math.PI/2
        m.tri(0xfff8ac,[r*.145*Math.cos(a),r*.145*Math.sin(a),.074*d],[r*.71*Math.cos(a+.785),r*.71*Math.sin(a+.785),.075*d],[-r*.145*Math.sin(a),r*.145*Math.cos(a),.074*d])
      }
    }
  }
  return m.mesh(new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,specular:0xffffcf,shininess:18,emissive:type==='gem'?0x0d8278:0xb35c05}))
}
function gangway(s0,s1,sample){
  const m=new Carving(),r=random(224)
  const n=Math.ceil((s1-s0)/.46),ds=(s1-s0)/n
  for(let i=0;i<n;i++){
    const s=s0+(i+.5)*ds,p=sample(s),a=sample(s-ds/2),b=sample(s+ds/2),pitch=Math.atan((b.y-a.y)/ds)
    const rot=new T.Quaternion().setFromEuler(new T.Euler(pitch,-p.a,0,'YXZ'))
    m.box([0xb6734d,0xca9161,0x9e6751,0xab724f,0xcd9164][Math.floor(r()*5)],p.x,p.y-.058,p.z,6.65+.24*r(),.116,ds-.008,rot)
    for(let j=0;j<6;j++){
      const a=sample(s+(r()-.5)*ds*.84,(r()-.5)*4.52)
      m.box(j%2?0xaa6844:0xcf9363,a.x,a.y+.004,a.z,r()*1.97,.003,.01+r()*.02,rot)
    }
    for(const d of [-1,1]){
      const a=sample(s,3*d)
      m.box(iron,a.x,a.y+.01,a.z,.067,.017,.07,rot)
      if(i%8===0){
        m.rod(0x563732,[a.x,a.y-.22,a.z],[a.x,a.y+.79,a.z],.117)
        m.rod(rope,[a.x,a.y+.52,a.z],[a.x,a.y+.69,a.z],.148)
        if(i+8<n){
          const b=sample(s+8*ds,3*d)
          m.rod(rope,[a.x,a.y+.64,a.z],[b.x,b.y+.64,b.z],.028)
        }
      }
    }
  }
  return m.mesh()
}
function finish(last,halo){
  const root=new T.Group(),m=new Carving(),flags=[]
  for(const d of [-1,1]){
    m.rod(tar,[3.32*d,-.1,0],[3.32*d,4.7,0],.12,.07)
    m.ball(brass,3.32*d,4.72,0,.146,.2,.146)
    m.tri(red,[3.32*d,4.72,0],[3.32*d,4,0],[d*5,4.1,-.38])
    const f=new Carving()
    for(let i=0;i<14;i++){
      const x=-d*(i+.5)*3.32/14
      for(let j=0;j<3;j++)f.box((i+j)%2?0x702d34:cream,x,j*.142-.09-.115*x*x/11,0,.239,.149,.032)
      f.tri(cream,[x-.12,-.14-.115*x*x/11,0],[x+.11,-.14-.115*x*x/11,0],[x,-.2-rng()*.17,.03])
    }
    const flag=f.mesh()
    flag.position.set(d*3.32,1.2,0);root.add(flag);flags.push(flag)
  }
  const ropeLine=new Carving()
  for(let i=0;i<15;i++){
    const x=-3+i*6/14,y=4+.044*x*x
    ropeLine.tri([red,cream,brass,0x178783][i%4],[x-.206,y,0],[x+.206,y,0],[x+.15,y-.48,-.17])
    ropeLine.rod(rope,[x-.226,y,0],[x+.226,y,0],.035)
  }
  const banners=ropeLine.mesh()
  root.add(banners)
  let wheel,doors=[],light
  if(last){
    const rock=new T.DodecahedronGeometry(1)
    light=chamber(root,m,rock,halo)
    for(const d of [-1,1])for(let i=0;i<24;i++){
      m.add(rock,[0x342938,0x58414a,0x564350][i%3],d*(5.85+rng()*6),rng()*6,12+rng()*6,1.6+rng(),2+rng()*3,2.6,.1,rng(),.11)
    }
    for(let i=0;i<9;i++)m.add(rock,0x493841,i*1.7-7,7.2+rng(),14,2.5,2.15,3,.1,i,.16)
    m.rod(iron,[0,6.45,17.4],[0,6.45,17.85],1.6,1.54,16)
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4
      m.box(i%2?brass:cream,Math.sin(a)*.67,6.45+Math.cos(a)*.67,17.91,.197,i%2?.71:1.28,.14,0,0,-a)
    }
    const w=new Carving()
    for(const r of [2.22,1.85,.56])w.add(new T.TorusGeometry(r,.118,6,36),brass,0,0,0)
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8
      w.box(0xd98837,2.41*Math.cos(a),2.41*Math.sin(a),0,.41,.29,.26,0,0,a)
      if(i%2===0)w.rod(brass,[.46*Math.cos(a),.46*Math.sin(a),0],[2.18*Math.cos(a),2.18*Math.sin(a),0],.072)
    }
    wheel=w.mesh();wheel.position.set(0,2.8,-10);root.add(wheel)
    for(const d of [-1,1]){
      const door=new Carving()
      for(let i=0;i<18;i++)door.box(i%2?0x4c3340:0x442f3b,d*4,i*.48,-11,8,.476,1.2)
      for(let i=0;i<3;i++){
        const x=d*(.15+i*2.82)
        door.box(brass,x,4,-10.38,.074,8,.068)
        for(let j=0;j<12;j++)door.ball(0xd88640,x,j*.68,-10.32,.081,.081,.08)
      }
      for(let i=0;i<3;i++)door.box(0x935438,3.8*d,.16+i*2.8,-10.37,7.52,.11,.08)
      const g=door.mesh();doors.push(g);root.add(g)
    }
  }
  root.add(m.mesh())
  return {root,update(t,remaining,time){
    flags.forEach((f,i)=>{f.rotation.y=(i?1:-1)*ease(t/.33)*1.69;f.rotation.x=-ease(t/.7)})
    banners.position.y=ease(t/.79)*2.8
    if(wheel){
      light(remaining,t,time)
      wheel.rotation.z=ease(t/1.94)*5.5
      wheel.position.y=2.8+ease((t-1.6)/1.32)*5.65
      doors.forEach((g,i)=>g.position.x=(i?1:-1)*ease((t-1.85)/1.28)*5)
    }
  }}
}

export function scenery(scene,p,sample,shade,mirror){
  const bank={},live=new Set(),last=p.route.index===3
  const halo=paint(64,64,c=>{
    let g=c.createRadialGradient(32,32,1,32,32,32)
    g.addColorStop(0,'#fffed4');g.addColorStop(.24,'#ffb928a0');g.addColorStop(1,'#ffaf1000')
    c.fillStyle=g;c.fillRect(0,0,64,64)
  })
  const end=finish(last,halo)
  scene.add(place(end.root,sample(p.route.length)))
  const decks=p.route.deck.map(([a,b])=>{
    const mesh=gangway(a,b,sample)
    scene.add(mesh);return {a,b,mesh}
  })
  function take(k,create){return (bank[k]??=create()).clone()}
  function add(e){
    const k=e.kind
    let mesh,actor,glow,reflection
    const group=new T.Group()
    let x=e.lane*2
    if(loot.includes(k)){
      mesh=take(k,()=>k==='relic'?artifact(p.route.index):money(k))
      const size=k==='relic'?2.4:.88
      glow=take('light'+size,()=>decal(halo,size,size,.72))
      glow.material.blending=T.AdditiveBlending
      group.add(glow)
    }else if(k==='log'){mesh=take(k,log)}
    else if(k==='crate'){mesh=take(k,crate)}
    else if(k==='boom'){
      mesh=take(k,boom)
      group.add(take('boat',skiff))
    }else if(k==='turn'){
      x=0
      for(const d of [-1,1]){
        const post=take('turn'+e.lane,()=>marker(e.lane))
        post.position.x=d*3.13
        group.add(post)
      }
    }else{
      x=0
      actor=makeCrab(k,e.lane)
      mesh=actor.root
      reflection=mirror(mesh)
    }
    const pos=sample(e.s,x)
    if(mesh)group.add(mesh)
    if(['boom','crate','log'].includes(k))mesh.material=mesh.material.clone()
    scene.add(place(group,pos))
    live.add({group,mesh,actor,reflection,e,glow})
  }
  let index=0
  function update(s,time,win,wet){
    end.root.visible=p.route.length-s<(last?104:61)
    if(end.root.visible)end.update(win,p.route.length-s,time)
    for(const {a,b,mesh} of decks)mesh.visible=s>=a-60&&s<b+10
    while(index<p.events.length && p.events[index].s<s+64)add(p.events[index++])
    for(const item of live){
      const {e,mesh,actor,group,glow,reflection}=item
      const k=e.kind,dist=e.s-s,t=dist/p.speed
      if(dist< -10||e.taken){
        group.visible=false
        if(reflection)reflection.visible=false
        live.delete(item)
        continue
      }
      group.visible=dist<(glow?33:actor?59:51)
      if(!group.visible)continue
      if(mesh&&!glow&&t<-.055&&k!=='vista'){
        const opacity=1-ease((-t-.055)/.225)
        if(!mesh.material.transparent){
          mesh.material.transparent=true
          mesh.material.needsUpdate=true
        }
        mesh.material.opacity=opacity
        mesh.visible=opacity>.01
      }
      if(glow){
        mesh.rotation.y=k==='relic'?.46*Math.sin(time*2.3):time*2.9+e.s*.088
        if(k==='relic')mesh.rotation.z=.14*Math.sin(time*4)
        mesh.position.y=glow.position.y=(e.y??.95)+.045*Math.sin(time*3+e.s)
        group.scale.setScalar(clamp((33-dist)*.33))
        shade(e.s,e.lane*2,.4,.32,.32)
      }else if(actor){
        const shift=ease((2.45-t)/1.15)
        actor.pose({time,eta:t,shift})
        reflection.visible=dist<28&&mesh.visible
        if(k!=='vista'){
          const wide=k==='claw'
          const x=wide?0:e.lane*2*(k==='shift'?1-2*shift:1)
          shade(e.s,x,wide?7.4:2.6,wide?1.7:2.4,wide?.49:.78)
        }
      }else if(k==='boom'){
        mesh.position.y=1.39+(p.route.index===0?0:(1-ease((2.15-t)/1.03))*2.36)
        mesh.rotation.z=p.route.index===0?0:.19*(1-ease((2.15-t)/.9))
        shade(e.s,0,7.42,.89,.54)
      }else if(k==='log')shade(e.s,0,7.3,1,.76)
      else if(k==='crate')shade(e.s-.32,e.lane*2,2.45,2.6,.8)
    }
  }
  return update
}
