import {ITEMS,GLOBALS,BOTS,WAVES} from './catalog.mjs'
import {dist,segment,ZONES,fits,move,nearest} from './layout.mjs'
import {grid,configure,recharge} from './power.mjs'
export {ITEMS,GLOBALS,BOTS,WAVES}
export const DT=.05, INCOME=42
export const create=()=>({version:1,wave:1,phase:'plan',tick:0,time:0,scrap:205,life:16,uid:1,
 towers:[],enemies:[],traps:[],pools:[],bombs:[],globals:{},events:[],schedule:[],report:null,
 stats:{bounty:0,missed:0,leaks:0,triggers:0,waste:0,kills:0,spent:0,sales:0}})
const near=(a,b,r)=>(a.x-b.x)**2+(a.y-b.y)**2<=r*r
const point=(x,y)=>Number.isFinite(x)&&x>=0&&x<=1200&&Number.isFinite(y)&&y>=0&&y<=800
const plated=e=>['hauler','supervisor','boss'].includes(e.kind)
export const upgradeCost=t=>(ITEMS[t.kind].cost===150?[0,105,155]:[0,65,95])[t.level]
const make=(s,kind,x,y)=>configure({id:s.uid,kind,x,y,level:1,branch:'',angle:Math.PI,priority:false,spin:0,recoil:0,
 charge:ITEMS[kind].cap,pack:0,cd:0,paid:ITEMS[kind].cost,status:'idle'},s.globals)
export function preview(s,a){
 let {type,kind,x,y,id}=a
 const fail=reason=>({ok:false,reason,cost})
 let cost=0,net,t
 if(s.phase!=='plan'&&s.phase!=='live')return fail('Shift over')
 if(type==='start')return s.phase==='plan'?{ok:true,cost}:fail('Already running')
 if(type==='global'){
  if(!Object.hasOwn(GLOBALS,kind)||s.globals[kind])return fail('Already fitted')
  cost=GLOBALS[kind].cost
 }else if(type==='buy'){
  if(!Object.hasOwn(ITEMS,kind))return fail('Unknown tool')
  const m=ITEMS[kind];cost=m.cost
  if(!point(x,y))return fail('Aim inside the room')
  if(m.branches){
   if(!ZONES.some(z=>fits(z,x,y,m.r)))return fail('Fit the full base inside a mat')
   if(s.towers.some(u=>near(u,a,m.r+ITEMS[u.kind].r+2)))return fail('Bases overlap')
   net=grid([...s.towers.map(u=>({...u})),make(s,kind,x,y)],s.globals)
   t=net.at(-1)
  }else if(kind==='pack'){
   t=s.towers.find(u=>near(u,a,ITEMS[u.kind].r+3))
   if(!t?.shot)return fail('Choose a weapon')
   if(t.pack)return fail('Cells still attached')
  }else if(kind==='laser'||kind==='bomb'){
   if(s.phase!=='live')return fail('Start a shipment first')
   if(kind==='laser'&&(!point(a.x2,a.y2)||dist(x,y,a.x2,a.y2)<70))return fail('Drag to draw a cut')
  }else{
   if(nearest(x,y,s.wave>=7).d>25)return fail('Place on an open conveyor')
   if(s.traps.some(u=>near(u,a,35)))return fail('Leave space between traps')
  }
 }else{
  t=s.towers.find(u=>u.id===id)
  if(!t)return fail('Select a machine')
  if(type==='upgrade'){
   if(t.level===3||!['a','b'].includes(a.branch)||t.branch&&a.branch!==t.branch)return fail('Branch unavailable')
   cost=upgradeCost(t)
   net=grid(s.towers.map(u=>u===t?{...u,level:u.level+1,branch:a.branch}:{...u}),s.globals)
  }else if(type==='sell')cost=-Math.floor(t.paid*.65)
  else if(type!=='priority'||!t.shot)return fail('Select a weapon')
 }
 return {ok:s.scrap>=cost,reason:s.scrap<cost?'Need '+(cost-s.scrap)+' more scrap':'',cost,t,net}
}
export function command(s,a){
 const {ok,cost,t,net}=preview(s,a)
 if(!ok)return false
 const {type,kind,x,y,x2,y2}=a, m=ITEMS[kind]
 s.scrap-=cost
 if(cost>0)s.stats.spent+=cost
 if(cost<0)s.stats.sales-=cost
 if(type==='start'){
  s.phase='live';s.time=0;s.report={wave:s.wave,missed:0,leaks:0,bounty:0,parts:0,escaped:{}}
  s.schedule=WAVES[s.wave-1].groups.flatMap(({count,kind,lane,at,gap})=>Array.from({length:count},(_,i)=>({kind,lane,at:at+i*gap}))).sort((a,b)=>a.at-b.at)
  return true
 }
 if(type==='global')s.globals[kind]=true
 if(type==='priority')t.priority=!t.priority
 if(type==='upgrade'){t.branch=a.branch;t.level++;t.paid+=cost}
 if(type==='sell')s.towers=s.towers.filter(u=>u!==t)
 if(type==='buy'){
  if(m.branches){s.towers.push(t);s.uid++}
  else if(kind==='pack')t.pack=m.charges+Number(!!s.globals.magazine)
  else if(kind==='bomb')s.bombs.push({x,y,delay:.65})
  else if(kind==='laser'){
   let hits=0
   for(const e of s.enemies)if(e.hp>0&&segment(e.x,e.y,[x,y],[x2,y2]).d<=m.range){hurt(s,e,165+7*s.wave,kind);hits++}
   count(s,hits);s.events?.push({type:'laser',x,y,x2,y2,hits})
  }else s.traps.push({kind,id:s.uid++,x,y,angle:nearest(x,y,s.wave>=7).angle,
    charges:m.charges+Number(m.charges>1&&!!s.globals.magazine),arm:m.arm,reset:0,seen:[],
    optical:!!s.globals.optical,adhesive:!!s.globals.adhesive})
 }
 if(type!=='buy'||net)grid(s.towers,s.globals)
 s.events?.push({type:'fit',kind,x:x??t?.x,y:y??t?.y})
 return true
}
function count(s,hits){s.stats.triggers++;if(!hits)s.stats.waste++}
function spawn(s,{kind,lane}){
 const m=BOTS[kind],max=Math.round(m.hp*(kind==="courier"&&s.wave===4?1.19:1)*(1+.07*(s.wave-1)+.008*(s.wave-1)**2))
 const e={id:s.uid++,kind,lane,hp:max,max,speed:m.speed,overdrive:kind==="courier"&&[11,15].includes(s.wave),travel:0,stage:1,hit:0,open:0,slow:0,halt:0,immune:0,orders:0,cd:1.9}
 move(e);s.enemies.push(e);s.events?.push({type:'spawn',kind,x:e.x,y:e.y})
}
function hurt(s,e,d,k){
 if(e.hp<=0)return
 if(['mine','bomb','laser'].includes(k))e.overdrive=false
 if(k!=='seal'&&k!=='laser'){
  if(e.open>0)d*=k==='nail'||k==='jammer'&&plated(e)?1.65:1.27
  else if(plated(e))d*=k==='nail'?1.05:k==='rotor'?.62:.68
  else if(e.kind==='insulated'&&k==='rotor')d*=.28
  else if(e.kind==='hover'&&k==='rotor')d*=1.6
 }
 e.hp-=d;e.hit=1
 if(e.kind==='boss'&&e.stage<3&&e.hp<=e.max*(1-e.stage/3)){
  e.stage++;e.halt=1.5;e.open=7;e.speed=e.stage===2?34:58
  s.events?.push({type:'break',x:e.x,y:e.y})
 }
 if(e.hp<=0){
  const bounty=BOTS[e.kind].bounty
  s.scrap+=bounty;s.stats.bounty+=bounty;s.report.bounty+=bounty;s.stats.kills++
  if(s.globals.regen)for(const t of s.towers)if(near(e,t,160))t.charge=Math.min(t.cap,t.charge+4)
  s.events?.push({type:'kill',kind:e.kind,x:e.x,y:e.y,bounty})
 }
}
function blast(s,p,kind){
 let hits=0
 for(const e of s.enemies)if(e.hp>0&&near(p,e,ITEMS[kind].range)){
  hurt(s,e,(kind==='mine'?80:104)+s.wave*4,kind);hits++
 }
 count(s,kind==='mine'?hits>=2:hits)
 s.events?.push({type:kind,x:p.x,y:p.y,hits})
}
function traps(s){
 for(let i=s.bombs.length-1;i>=0;i--)if((s.bombs[i].delay-=DT)<=0)blast(s,s.bombs.splice(i,1)[0],'bomb')
 for(let i=s.traps.length-1;i>=0;i--){
  const p=s.traps[i]
  if((p.arm-=DT)>0||(p.reset-=DT)>0)continue
  const k=p.kind
  const e=s.enemies.find(u=>u.hp>0&&near(u,p,33)&&!(k==='glue'&&u.kind==='hover')&&
   !(k==='seal'&&(!plated(u)||u.sealed))&&!p.seen.includes(u.id))
  if(!e)continue
  if(k==='mine'){
   if(p.optical&&s.enemies.filter(u=>u.hp>0&&near(u,p,108)).length<3)continue
   blast(s,p,k)
  }else if(k==='seal'){
   e.sealed=true;e.open=14;hurt(s,e,e.max*(e.kind==='boss'?.15:.30),k);count(s,1)
  }else if(k==='glue')s.pools.push({x:p.x,y:p.y,life:p.adhesive?13:9,trail:p.adhesive?6:4,used:false})
  else if(k==='tape'){
   for(const u of s.enemies)if(near(p,u,113)&&!p.seen.includes(u.id)){
    u.overdrive=false;u.halt=Math.max(u.halt,u.kind==='boss'?.75:2.8);p.seen.push(u.id)
   }
   count(s,1)
  }
  p.reset=4;p.charges--
  s.events?.push({type:'trip',kind:k,x:p.x,y:p.y,last:!p.charges})
  if(!p.charges)s.traps.splice(i,1)
 }
 for(let i=s.pools.length-1;i>=0;i--){
  const p=s.pools[i]
  for(const u of s.enemies)if(u.kind!=='hover'&&near(p,u,99)){
   u.overdrive=false;u.slow=Math.max(u.slow,p.trail)
   if(!plated(u))p.used=true
  }
  if((p.life-=DT)<=0){count(s,p.used);s.pools.splice(i,1)}
 }
}
function walk(s,e){
 for(const key of ['slow','open','hit','immune','halt'])if(e[key]>0)e[key]=Math.max(0,e[key]-DT*(key==='hit'?5:1))
 if(e.halt<=0){
  const speed=e.slow?(plated(e)?.88:.22):e.kind==='courier'&&e.travel%475<245?1.52:1
  e.travel+=DT*e.speed*speed*(e.overdrive?1.75:1);move(e)
 }
 if(e.kind==='medic'&&(e.cd-=DT)<=0){
  const target=s.enemies.find(u=>u!==e&&u.hp>0&&u.hp<u.max&&near(e,u,165))
  if(target){
   target.hp=Math.min(target.max,target.hp+15+s.wave*2);e.cd=2
   s.events?.push({type:'repair',x:e.x,y:e.y,x2:target.x,y2:target.y})
  }
 }
 if((e.kind==='supervisor'||e.kind==='boss'&&e.stage===2)&&e.travel>=350+e.orders*680){
  e.orders++;e.open=3;e.halt=1.6
  let i=0
  for(const u of s.enemies)if(u!==e&&near(u,e,180))u.halt=Math.max(u.halt,(i++%5)*.51)
  s.events?.push({type:'audit',x:e.x,y:e.y})
 }
 if(e.left<=0){
  e.hp=0
  const {life,bounty}=BOTS[e.kind]
  s.life=Math.max(0,s.life-life);s.stats.missed+=bounty;s.stats.leaks++
  const r=s.report
  r.missed+=bounty;r.parts+=life;r.leaks++;r.escaped[e.kind]=(r.escaped[e.kind]||0)+1
  s.events?.push({type:'leak',kind:e.kind,x:e.x,y:e.y,life,bounty})
 }
}
function shoot(s,t){
 if(t.cd>0)t.cd-=DT
 if(t.recoil>0)t.recoil=Math.max(0,t.recoil-4*DT)
 const k=t.kind
 if(!t.shot)return
 const group=s.enemies.filter(u=>u.hp>0&&near(t,u,t.range)&&(k!=='barcode'||u.immune<=0))
 if(k==='rotor')t.spin=Math.max(0,Math.min(1,t.spin+(group.length?DT/1.2:-DT/.8)))
 if(!group.length){t.status='idle';return}
 if(k==='rotor'&&t.spin<1){t.status='winding';return}
 let e=group[0]
 if(k==='nail')e=group.find(u=>u.open>0&&plated(u))||group.find(plated)||e
 if(k==='barcode'&&t.b)e=group.find(plated)||e
 t.angle=Math.atan2(e.y-t.y,e.x-t.x)
 if(t.cd>0){t.status='cycling';return}
 if(t.charge<t.shot&&t.pack){
  t.pack--;t.charge=Math.min(t.cap,t.charge+t.shot*3);count(s,1)
  s.events?.push({type:'surge',kind:'pack',x:t.x,y:t.y,x2:t.x,y2:t.y})
 }
 if(t.charge<t.shot){
  if(t.status!=='dry')s.events?.push({type:'dry',x:t.x,y:t.y})
  t.status='dry';return
 }
 t.charge-=t.shot;t.cd=t.period;t.status='cycling';t.recoil=1
 let hits=[]
 if(k==='nail'){
  const dx=Math.cos(t.angle),dy=Math.sin(t.angle)
  const ray=s.enemies.filter(u=>u.hp>0&&near(t,u,t.range+110)&&(u.x-t.x)*dx+(u.y-t.y)*dy>0&&Math.abs((u.x-t.x)*dy-(u.y-t.y)*dx)<24)
  hits=[e,...ray.filter(u=>u!==e)].slice(0,t.pierce)
 }else if(k==='rotor')hits=group
 else if(k==='jammer'){
  const counts={}
  for(const u of group)counts[u.kind]=(counts[u.kind]||0)+1
  const models=Object.keys(counts).sort((a,b)=>counts[b]-counts[a]).slice(0,t.a?2:1)
  // An overdriven radio changes its signature on each gate. A brake restores sync.
  const solo=group.find(u=>u.overdrive)
  hits=s.enemies.filter(u=>u.hp>0&&models.includes(u.kind)&&(!u.overdrive||u===solo)&&near(t,u,t.range+(s.globals.library?155:65)))
  if(t.b===2)for(const u of hits)if(u.immune<=0){u.halt=.45;u.immune=3}
 }else{
  hits=group.filter(u=>near(e,u,t.a?156:90)).slice(0,t.a===2?9:5)
  for(const u of hits){
   u.overdrive=false;u.halt=Math.max(u.halt,u.kind==='boss'?.65:1.8+.8*t.a)
   u.open=Math.max(u.open,3+3*t.b);u.immune=9
  }
 }
 for(const u of hits)hurt(s,u,k==='barcode'&&t.b===2?42:t.damage,k)
 s.events?.push({type:'fire',kind:k,x:t.x,y:t.y,range:t.range,angle:t.angle,hits:hits.map(u=>[u.x,u.y])})
}
export function step(s){
 if(s.phase!=='live')return
 s.tick++;s.time=Math.round((s.time+DT)*20)/20
 while(s.schedule.length&&s.schedule[0].at<=s.time+1e-6)spawn(s,s.schedule.shift())
 for(const e of s.enemies)if(e.hp>0)walk(s,e)
 s.enemies.sort((a,b)=>a.left-b.left||a.id-b.id)
 traps(s);recharge(s,DT)
 for(const t of s.towers)shoot(s,t)
 if(s.enemies.some(e=>e.hp<=0))s.enemies=s.enemies.filter(e=>e.hp>0)
 if(s.life<=0){s.phase='lost';return}
 if(!s.enemies.length&&!s.schedule.length&&!s.bombs.length){
  for(const p of s.pools)count(s,p.used)
  s.pools=[]
  if(s.wave===WAVES.length){s.phase='won';return}
  s.wave++;s.phase='plan';s.scrap+=INCOME
  for(const t of s.towers){t.cd=t.recoil=t.spin=0;t.status='idle'}
  for(const p of s.traps){p.seen=[];p.arm=p.reset=0}
  recharge(s,7)
 }
}




