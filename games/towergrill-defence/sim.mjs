import {maps} from './maps.mjs'
import {waves,foods} from './menu.mjs'
export {maps,waves,foods}
export const DT=.05
function tool(name,radius,range,desc,second,a,b) {
 const attack=['Fork','Plancha','Brazier'].includes(name)
 return {name,radius,range,desc,second,a,b,price:80,upgrade:attack?90:70,branch:attack?135:110}
}
export const tools={
 fork:tool('Fork',24,178,'Jabs through a line. Vents corn and pins rolling links.','Coil spring · quicker, deeper strokes',['Long tines','Reach +42 and pierce six in line.'],['Double jab','Hit twice and briefly pin the lead cut.']),
 pan:tool('Plancha',29,136,'Sizzles the whole iron patch. Crowds cool it.','Hot iron · stronger ticks, faster reheat',['Heavy plate','Retain heat through dense crowds.'],['Ridges','Double heat on up to three cuts.']),
 fire:tool('Brazier',27,161,'Sweeps open flame. Pops intact corn into six runners.','Bellows · hotter sweep and embers',['Jet','Narrow, long flame for thick cuts.'],['Rolling flare','Wide sweep and lasting embers.']),
 brush:tool('Brush',24,137,'Glazes a strip. Slows food and boosts the next hot hit.','Thick syrup · stickier, wider strip',['Slow pour','Sticky for longer. Stronger slow.'],['Burnt sugar','Triple caramel bonus on contact.']),
 salt:tool('Salt mill',25,150,'Dries caps, thaws ice and softens thick skins.','Coarse salt · faster, stronger shower',['Dry brine','Soften deeply for fork strokes.'],['Fine mist','Dust the entire patch twice as often.']),
 tongs:tool('Tongs',24,135,'Grips one cut, exposes a new side and stops rolls.','Locking jaws · hold and turn longer',['Even turn','Catch the least cooked. Expose both sides.'],['Quick grip','Snatch the fastest at twice the rate.'])
}
export const globals={
 sharp:{price:185,name:'Honed tips',desc:'All forks cook 28% deeper and reach 12 farther.'},
 iron:{price:210,name:'Seasoned iron',desc:'Planchas and braziers deliver 22% more heat.'},
 insulation:{price:115,name:'Heat shield',desc:'Halve heat loss between tools. Glaze slows more.'},
 drain:{price:90,name:'Grease drain',desc:'Stop fat flares. Sear steaks 18% deeper instead.'}
}
const clamp=(v,l=0,h=1)=>v<l?l:v>h?h:v
const sq=(a,b)=>a*a+b*b
const dist=(a,b)=>sq(a.x-b.x,a.y-b.y)
export function inside(poly,x,y){
 let yes=false
 for(let i=0,j=poly.length-1;i<poly.length;j=i++) {
  const [a,b]=poly[i],[c,d]=poly[j]
  if((b>y)!=(d>y)&&x<(c-a)*(y-b)/(d-b)+a)yes=!yes
 }
 return yes
}
function near(poly,x,y,r,closed){
 const rr=r*r
 for(let i=closed?0:1,j=closed?poly.length-1:0;i<poly.length;j=i++){
  const [x0,y0]=poly[j],[x1,y1]=poly[i],dx=x1-x0,dy=y1-y0
  if(x+r<Math.min(x0,x1)||x-r>Math.max(x0,x1)||y+r<Math.min(y0,y1)||y-r>Math.max(y0,y1))continue
  const p=clamp(((x-x0)*dx+(y-y0)*dy)/(sq(dx,dy)||1))
  if(sq(x-x0-p*dx,y-y0-p*dy)<rr)return true
 }
 return false
}
export function canPlace(s,kind,x,y){
 const m=maps[s.map],r=tools[kind]?.radius
 return !!(r&&Number.isFinite(x)&&Number.isFinite(y)&&m.zones.some(p=>inside(p,x,y)&&!near(p,x,y,r,true))&&
 !m.routes.some(p=>near(p,x,y,r+26,false))&&!s.towers.some(t=>sq(t.x-x,t.y-y)<(t.radius+r+3)**2))
}
export const lengths={}, tracks={}
for(const [key,map] of Object.entries(maps)){
 lengths[key]=[]
 tracks[key]=map.routes.map(route=>{
  const table=[]
  let d=0
  for(let i=1;i<route.length;i++){
   const [x,y]=route[i-1],dx=route[i][0]-x,dy=route[i][1]-y,len=Math.hypot(dx,dy)
   if(!len)continue
   const angle=Math.atan2(dy,dx)
   for(let j=table.length;j<d+len;j++){
    const u=x+dx*(j-d)/len,v=y+dy*(j-d)/len
    table.push({x:u,y:v,angle,shelter:key==='summer'||map.sheltered.some(p=>inside(p,u,v))})
   }
   d+=len
  }
  lengths[key].push(d)
  return table
 })
}
export function point(map,lane,d){
 const t=tracks[map][lane]
 return t[clamp(Math.round(d),0,t.length-1)]
}
export function create(map='summer',seed=42){
 return {map,seed,rng:seed>>>0,wave:0,phase:'prep',tick:0,cash:180,life:16,earned:0,missed:0,base:0,
  towers:[],globals:{},food:[],orders:{},hazards:[],next:1,clock:0,index:0,cooked:0,pops:0,vents:0,leaks:[],history:[]}
}
function random(s){s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0;return s.rng/4294967296}
export function reach(s,t){
 return tools[t.kind].range+(t.kind==='fork'&&s.globals.sharp?12:0)+(t.branch==='a'?(t.kind==='fork'?42:t.kind==='fire'?37:0):0)
}
export function refund(s,t){return t.shots===0&&t.bought===s.tick?t.spent:Math.floor(t.spent*.72)}
export function command(s,a){
 if(s.phase==='won'||s.phase==='lost')return false
 const t=s.towers.find(t=>t.id===a.id),k=a.kind,def=tools[k]
 const buy=n=>{if(!(n<=s.cash))return false;s.cash-=n;return true}
 switch(a.type){
 case 'build':
  if(!canPlace(s,k,a.x,a.y)||!buy(def.price))return false
  s.towers.push({id:s.next++,kind:k,x:a.x,y:a.y,radius:def.radius,bought:s.tick,spent:def.price,
   level:1,branch:null,target:'first',cool:0,aim:0,angle:0,wind:0,fire:0,heat:1,shots:0,damage:0})
  break
 case 'sell':
  if(!t)return false
  s.cash+=refund(s,t);s.towers.splice(s.towers.indexOf(t),1);break
 case 'upgrade':
  if(!t||t.level===3||t.level===2&&!['a','b'].includes(a.branch))return false
  {const cost=t.level===1?tools[t.kind].upgrade:tools[t.kind].branch
   if(!buy(cost))return false
   t.spent+=cost;if(++t.level===3)t.branch=a.branch}
  break
 case 'target':
  if(!t||!['first','strong','fast','last'].includes(a.target))return false
  t.target=a.target;break
 case 'global':
  if(!globals[k]||s.globals[k]||!buy(globals[k].price))return false
  s.globals[k]=true;break
 case 'start':
  if(s.phase!=='prep')return false
  s.phase='run';s.wave++;s.clock=0;s.index=0;break
 default:return false
 }
 return true
}
function emit(s,type,obj,data){if(s.notify)s.notify(type,obj,data)}
// A ticket owns the bounty and life cost through every split. Children never create tickets.
export function spawn(s,kind,lane=0,d=0,parent=null){
 const [name,hp,v,tip]=foods[kind],id=s.next++,order=parent?.order??id
 const boss=kind==='roast'||kind==='kebab'
 if(parent)s.orders[order].left++
 else s.orders[order]={kind,tip,left:1,failed:false,cost:boss?16:1}
 const frozen=s.map==='winter'&&!lane&&!parent
 const scale=1+Math.max(0,s.wave-1)*.201+Math.max(0,s.wave-8)*.21+Math.max(0,s.wave-18)*.23
 const f={id,order,kind,lane,d,end:lengths[s.map][lane],...point(s.map,lane,d),
  hp:hp*scale,baseSpeed:v*(frozen?.94:lane?1.07:1),speed:v,progress:0,heat:0,wet:kind==='mushroom'?1:0,
  frozen:frozen?1:0,pierced:false,rolling:false,hit:0,armor:kind==='roast',stage:0,hold:0,lock:0,
  salt:0,soft:0,turn:0,glaze:0,slow:0,sugar:0,burn:0,burner:0,air:0,done:false,fat:false}
 s.food.push(f);emit(s,'spawn',f);return f
}
function settle(s,f,leak){
 if(f.done)return
 f.done=true
 const o=s.orders[f.order]
 if(leak&&!o.failed){
  o.failed=true;s.life=Math.max(0,s.life-o.cost);s.missed+=o.tip
  s.leaks.unshift({wave:s.wave,kind:o.kind,part:f.kind,lane:f.lane,tip:o.tip,progress:f.progress})
  emit(s,'leak',f,o.tip)
 }
 if(!--o.left){
  if(!o.failed){s.earned+=o.tip;s.cash+=o.tip;s.cooked++}
  delete s.orders[f.order]
 }
 if(!leak)emit(s,'cooked',f,o.left||o.failed?0:o.tip)
}
export function burst(s,f){
 if(f.done||f.pierced||f.kind!=='corn')return
 s.pops++;emit(s,'pop',f)
 // Rearward scatter near the plate keeps a minimum two-second interception window.
 for(let i=0;i<6;i++){
  const offset=(i-2.5)*57+(random(s)-.5)*32
  const d=clamp(Math.min(f.d,f.end-430)+offset,0,f.end-265)
  const k=spawn(s,'kernel',f.lane,d,f)
  k.air=k.flight=.55+random(s)*.54;k.ox=f.x;k.oy=f.y;k.arc=(i%2?1:-1)*(26+random(s)*54)
  k.hp=f.hp*.235;k.progress=f.progress
 }
 settleSplit(s,f)
}
function settleSplit(s,f){f.done=true;s.orders[f.order].left--}
function pin(f,t){if(f.lock<=0){f.hold=t;f.lock=t+1.6;f.rolling=false}}
export function hit(s,t,f,base,mode){
 if(f.done||f.air>0)return
 const k=f.kind,g=s.globals,flame=mode==='fire'||mode==='flare'
 if(k==='corn'&&flame&&!f.pierced){burst(s,f);return}
 const fork=mode==='fork',surface=mode==='pan'||flame
 if(fork&&!f.pierced){
  f.pierced=true;f.rolling=false
  if(k==='corn'){s.vents++;emit(s,'vent',f)}
 }
 if(fork&&t.branch==='b')pin(f,.48)
 let power=base*(fork&&g.sharp?1.28:surface&&g.iron?1.22:1)
 if(surface&&f.sugar){power+=f.sugar;f.sugar=0;emit(s,'sugar',f)}
 if(f.frozen>0){power*=fork?.88:.63;f.frozen=clamp(f.frozen-base/72)}
 if(k==='steak'||k==='potato'||f.armor){
  if(!fork&&!f.pierced&&f.soft<=0&&f.turn<=0)power*=f.armor?.42+.28*f.heat:.64+f.heat*.31
  if(k==='steak'&&g.drain)power*=1.18
 }
 if(k==='pepper'&&f.pierced)power*=1.33
 // Each band of crackling takes a deep sear. Small, cold contacts
 // glance off the skin, but can still build heat for the next stroke.
 if(k==='roast'&&f.armor){
  const bite=base*(fork?1:mode==='pan'?3.4:1.35)
  power*=.14+.86*clamp((bite-27)/19)
  if(fork&&f.soft<=0&&f.turn<=0)power*=.76+.18*f.heat
 }
 if(f.turn>0)power*=1.52
 if(f.soft>0)power*=1+f.salt*(fork?1.45:1)
 if(k==='kebab'&&mode==='pan')power*=1.55
 power*=1+f.heat*.24
 f.heat=clamp(f.heat+base/(fork?180:72));f.hit=1
 if(t)t.damage+=Math.min(power,(1-f.progress)*f.hp)
 f.progress=clamp(f.progress+power/f.hp)
 if(k==='mushroom'&&f.wet&&f.heat>.31){
  f.wet=0;for(const n of s.food)if(!n.done&&dist(n,f)<105**2)n.heat=0
  emit(s,'steam',f)
 }
 if(k==='steak'&&!f.fat&&f.progress>.36&&f.heat>.45&&!g.drain){
  f.fat=true
  if(s.towers.some(a=>a.kind==='fire'&&dist(a,f)<reach(s,a)**2)){
   s.hazards.push({kind:'flare',x:f.x,y:f.y,time:1.55,next:0,id:t?.id});emit(s,'flare',f)
  }
 }
 if(k==='kebab'&&f.progress>=[.22,.48,.72][f.stage]){
  const veg=spawn(s,['pepper','mushroom','onion'][f.stage++],f.lane,Math.min(f.d+46,f.end-250),f)
  emit(s,'shed',veg)
 }
 if(k==='roast'){
  const armor=f.progress%(.34)<.17
  if(f.armor!==armor){
   f.armor=armor;f.pierced=false;f.frozen=armor?1:0
   if(armor){
    // The next layer is a fresh, icy surface. Finished cooking stays intact.
    f.heat=f.soft=f.turn=f.glaze=f.sugar=f.hold=f.burn=0
    f.strip=null
   }
   emit(s,armor?'rind':'crack',f)
  }
 }
 if(f.progress>=1)settle(s,f,false)
}

function metric(t,f){
 if(t.kind==='tongs'&&t.branch==='a')return -f.progress
 switch(t.kind==='tongs'&&t.branch==='b'?'fast':t.target){
 case 'strong':return (1-f.progress)*f.hp
 case 'fast':return f.speed
 case 'last':return f.end-f.d
 default:return f.d-f.end
 }
}
function valid(t,f,rr){
 return !f.done&&f.air<=0&&dist(t,f)<=rr&&
  (t.kind!=='tongs'||f.lock<=0)
}
export function lineHit(t,f,angle,range){
 const dx=f.x-t.x,dy=f.y-t.y,c=Math.cos(angle),v=Math.sin(angle)
 return dx*c+dy*v>0&&Math.abs(dx*v-dy*c)<32&&sq(dx,dy)<=range*range
}
export function halfArc(t){return t.branch==='b'?1.68:t.branch==='a'?.48:1.04}
function stroke(s,t,focus,r){
 const a=t.branch==='a',b=t.branch==='b',up=t.level>=2,k=t.kind,rr=r*r
 const x=focus.x,y=focus.y
 t.angle=Math.atan2(y-t.y,x-t.x);t.fire=1;t.shots++
 emit(s,'stroke',t,focus)
 if(k==='fork'){
  t.cool=up?.82:1.04
  const queue=[]
  for(const f of s.food)if(valid(t,f,rr)&&lineHit(t,f,t.angle,r))queue.push(f)
  queue.sort((u,v)=>dist(t,u)-dist(t,v))
  for(let i=0;i<Math.min(queue.length,a?6:2);i++)hit(s,t,queue[i],(up?32:20)*(a?1.48:b?1.79:1),'fork')
 }else if(k==='pan'){
  t.cool=.25
  const batch=s.food.filter(f=>valid(t,f,rr))
  if(b)batch.sort((u,v)=>metric(t,v)-metric(t,u)).splice(3)
  for(const f of batch)hit(s,t,f,(up?10.6:7.6)*(b?2.5:a?1.63:1)*(.38+.62*t.heat),'pan')
  t.heat=clamp(t.heat-batch.length*(a?.018:up?.055:.075))
 }else if(k==='fire'){
  t.cool=up?.69:.85
  for(const f of s.food)if(valid(t,f,rr)&&Math.cos(Math.atan2(f.y-t.y,f.x-t.x)-t.angle)>=Math.cos(halfArc(t))){
   hit(s,t,f,(up?30:20)*(a?1.86:b?1.21:1),'fire')
   f.burn=b?2.8:1.45;f.burner=t.id;f.ember=up?7:4
  }
 }else if(k==='brush'){
  t.cool=up?1.3:1.65
  s.hazards.push({kind:'strip',x,y,time:a?3.7:1.95,r:up?86:64,slow:a?.49:up?.36:.27,sugar:b?57:up?19:13,id:t.id})
 }else if(k==='salt'){
  t.cool=b?.63:up?1.36:1.75
  for(const f of s.food)if(valid(t,f,rr)&&(b||dist(f,focus)<(up?122:92)**2)){
   f.wet=0;f.frozen=0;f.salt=a?.76:up?.46:.31;f.soft=up?7:4.7
  }
 }else{
  t.cool=b?.61:up?1.24:1.6
  pin(focus,up?1.17:.83);focus.turn=a?6.6:up?4:2.8
  if(a)focus.soft=focus.turn,focus.salt=.32
 }
}
function work(s,t){
 if(t.kind==='pan')t.heat=clamp(t.heat+DT*(t.level>1?.31:.24))
 t.fire=Math.max(0,t.fire-.19)
 if(t.cool>0){t.cool-=DT;if(t.cool>.001)return}
 const r=reach(s,t),rr=r*r
 let best=-Infinity,focus
 for(const f of s.food){
  if(!valid(t,f,rr))continue
  if(t.aim===f.id){focus=f;break}
  const v=metric(t,f)
  if(v>best){best=v;focus=f}
 }
 if(!focus){t.aim=t.wind=0;return}
 if(!t.aim&&t.kind!=='pan'){
  t.aim=focus.id;t.angle=Math.atan2(focus.y-t.y,focus.x-t.x);t.wind=.33;return
 }
 if(t.wind>0&&t.wind<.98){t.wind+=.335;return}
 t.aim=t.wind=0
 stroke(s,t,focus,r)
}
function move(s,f){
 if(f.air>0){f.air-=DT;if(f.air<=0)emit(s,'land',f);return}
 f.hit=Math.max(0,f.hit-.2)
 if(f.hold>0)f.hold-=DT
 if(f.lock>0)f.lock-=DT
 if(f.soft>0)f.soft-=DT
 if(f.turn>0)f.turn-=DT
 if(f.glaze>0){f.glaze-=DT;if(f.glaze<=0)f.sugar=0}
 if(f.burn>0){
  f.burn-=DT
  if(s.tick%5===0)hit(s,s.towers.find(t=>t.id===f.burner),f,f.ember*.25,'ember')
  if(f.done)return
 }
 f.heat=Math.max(0,f.heat-DT*(f.shelter?.065:.38)*(s.globals.insulation?.5:1))
 if(f.kind==='sausage'&&!f.pierced&&f.d>300&&f.lock<=0)f.rolling=true
 const rush=f.rolling?1.43:f.kind==='shrimp'&&f.heat>.19?1.24:1
 f.speed=f.baseSpeed*rush*(f.glaze>0?1-f.slow-(s.globals.insulation?.07:0):1)
 if(f.hold<=0)f.d+=DT*f.speed
 const p=point(s.map,f.lane,f.d)
 f.x=p.x;f.y=p.y;f.angle=p.angle;f.shelter=p.shelter
 if(f.d>=f.end)settle(s,f,true)
}
function hazards(s){
 for(const h of s.hazards){
  h.time-=DT
  if(h.kind==='strip'){
   for(const f of s.food)if(f.air<=0&&!f.done&&dist(h,f)<h.r*h.r){
    if(f.strip!==h.id){f.sugar=h.sugar;f.strip=h.id}
    f.glaze=1.6;f.slow=h.slow
   }
  }else if((h.next-=DT)<=0){
   h.next=.35
   const source=s.towers.find(t=>t.id===h.id)
   for(const f of s.food)if(dist(h,f)<92**2)hit(s,source,f,10,'flare')
  }
 }
 for(let i=s.hazards.length-1;i>=0;i--)if(s.hazards[i].time<=0)s.hazards.splice(i,1)
}
export function step(s){
 if(s.phase!=='run')return
 s.tick++
 const list=waves[s.map][s.wave-1].list
 while(s.index<list.length&&list[s.index].time<=s.clock*DT){
  const n=list[s.index++];spawn(s,n.kind,n.lane)
 }
 s.clock++
 if(s.hazards.length)hazards(s)
 for(const t of s.towers)work(s,t)
 let n=0
 for(const f of s.food){
  if(!f.done)move(s,f)
  if(!f.done)s.food[n++]=f
 }
 s.food.length=n
 if(!s.life)s.phase='lost'
 else if(s.index===list.length&&!n){
  s.phase=s.wave===waves[s.map].length?'won':'prep'
  if(s.phase==='prep'){s.cash+=32;s.base+=32}
  s.hazards.length=0
  for(const t of s.towers){t.cool=t.fire=t.aim=t.wind=0;t.heat=1}
 }
 if(s.phase!=='run'){
  s.history.push({wave:s.wave,life:s.life,cash:s.cash,missed:s.missed,earned:s.earned,tick:s.tick})
  emit(s,s.phase,s)
 }
}




