import {ITEMS} from './catalog.mjs'
import {dist,FUSE} from './layout.mjs'
export function configure(t,g){
 const k=t.kind,m=ITEMS[k], a=t.branch==='a'?t.level-1:0,b=t.branch==='b'?t.level-1:0
 Object.assign(t,{range:m.range,cap:m.cap,damage:m.damage,period:m.period,shot:m.shot,drip:m.drip,a,b})
 if(k==='nail'){
  t.pierce=2+2*a
  t.damage*=a?[1,1.55,2.25][a]:b===2?1.3:1
  t.period*=[1,.65,.48][b]
  t.shot+=a*2-(b?2:0)
 }
 if(k==='rotor'){
  t.range+=[0,40,64][a]
  t.damage*=a?[1,1.32,1.8][a]:[1,1.1,1.35][b]
  t.period*=[1,.65,.5][b]
  t.shot+=a+b
 }
 if(k==='jammer'){
  t.damage*=a?[1,1.2,1.75][a]:[1,1.7,2.45][b]
  t.shot+=2*(a+b)
 }
 if(k==='reel'){
  t.range+=[0,70,145][a];t.lead=t.range+38;t.limit=[10,16,23][b]
 }
 if(k==='bank'){
  t.range+=[0,60,90][b];t.cap+=a===2?75:0
  t.out=a?[10,18,26][a]:[10,14,20][b]
 }
 if(g.bearings)t.shot=Math.round(t.shot*8)/10
 t.demand=t.shot?Math.max(0,t.shot/t.period-t.drip):k==='bank'?5:0
 return t
}
const distance=(a,b)=>dist(a.x,a.y,b.x,b.y)
// Smallest number of live hops, shortest cable, then stable ID. A link can only point upstream.
export function grid(towers,g){
 const reels=towers.filter(t=>t.kind==='reel'),supply=g.fuse?26:15
 for(const t of towers){
  configure(t,g)
  Object.assign(t,{parent:null,root:null,powered:false,flow:0,depth:0,load:0})
  if(t.kind==='reel'&&dist(t.x,t.y,...FUSE)<=t.lead)
   Object.assign(t,{parent:0,powered:true,depth:1,root:t.id})
 }
 const closest=(t,options)=>options.sort((a,b)=>distance(t,a)-distance(t,b)||a.id-b.id)[0]
 for(let depth=1;depth<=reels.length;depth++){
  for(const t of reels) if(!t.powered){
   const p=closest(t,reels.filter(r=>r.depth===depth&&distance(r,t)<=t.lead))
   if(p)Object.assign(t,{parent:p.id,powered:true,depth:depth+1,root:p.root})
  }
 }
 const loads=towers.filter(t=>t.kind!=='reel')
 for(const t of loads){
  const r=closest(t,reels.filter(r=>r.powered&&distance(t,r)<=r.range))
  if(r)Object.assign(t,{powered:true,parent:r.id,root:r.root,flow:t.demand})
 }
 // Each consumer has a fixed share. Apply branch and mains caps proportionally.
 function share(group,limit){
  const total=group.reduce((n,t)=>n+t.flow,0)
  if(total<=limit)return
  const priority=group.reduce((n,t)=>n+(t.priority?t.flow:0),0)
  const ratio=limit/(total+priority)
  const high=Math.min(1,ratio*2)
  const low=priority===total?0:(limit-high*priority)/(total-priority)
  for(const t of group)t.flow*=t.priority?high:low
 }
 const byId=new Map(reels.map(r=>[r.id,r]))
 for(const r of reels.sort((a,b)=>b.depth-a.depth)){
  const group=loads.filter(t=>{for(let p=t.parent;p;p=byId.get(p).parent)if(p===r.id)return true;return false})
  share(group,r.limit)
 }
 share(loads,supply)
 for(const t of loads){
  for(let p=t.parent;p;p=byId.get(p).parent)byId.get(p).load+=t.flow
  t.sustain=t.shot?Math.min(1/t.period,(t.drip+t.flow)/t.shot):0
 }
 return towers
}
export function recharge(s,dt){
 for(const t of s.towers){
  const old=t.charge
  t.charge=Math.min(t.cap,t.charge+dt*(t.drip+t.flow))
  if(t.kind==='bank'&&old<t.cap&&t.charge===t.cap)s.events?.push({type:'full',x:t.x,y:t.y})
 }
 for(const bank of s.towers)if(bank.kind==='bank'&&bank.charge>0){
  let sum=0
  for(const t of s.towers){
   t.need=t.shot&&t.charge<t.shot*1.5&&distance(t,bank)<=bank.range?(t.priority?bank.a?5:2:1):0
   sum+=t.need
  }
  if(!sum)continue
  const share=Math.min(bank.charge,dt*bank.out)/sum
  for(const t of s.towers)if(t.need){
   const n=Math.min(share*t.need,t.cap-t.charge)
   t.charge+=n;bank.charge=Math.max(0,bank.charge-n)
   if(s.tick%8===0)s.events?.push({type:'surge',x:bank.x,y:bank.y,x2:t.x,y2:t.y})
  }
 }
}
