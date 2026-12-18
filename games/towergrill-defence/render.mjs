import {maps,waves,point,lengths,canPlace,reach,tools,lineHit,halfArc} from './sim.mjs'
import {boardSvg,drawAmbience} from './map-art.mjs'
import {loadSprites,drawTool,drawFood} from './sprites.mjs'
const boards={},paths={},posters={},restAngles=new WeakMap()
const ink='#361c26',mint='#83ffe4',butter='#fff3bb'
const sq=(a,b)=>a*a+b*b
const TAU=Math.PI*2
export async function ready(){
 await Promise.all([loadSprites(),document.fonts.load('40px Lilita'),document.fonts.load('20px Baloo'),...Object.keys(maps).map(async map=>{
  const img=new Image()
  img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(boardSvg(map))
  await img.decode()
  const b=document.createElement('canvas');b.width=1800;b.height=975
  b.getContext('2d').drawImage(img,0,0,b.width,b.height);boards[map]=b
  const card=document.createElement('canvas');card.width=1080;card.height=585
  card.getContext('2d').drawImage(img,0,0,1080,585);posters[map]=card
  const p=new Path2D()
  for(const z of maps[map].zones){
   p.moveTo(...z[0]);for(const pair of z.slice(1))p.lineTo(...pair);p.closePath()
  }
  paths[map]=p
 })])
}
function at(c,x,y,fn,scale=1){c.save();c.translate(x,y);c.scale(scale,scale);fn();c.restore()}
function circle(c,x,y,r,color,border,width=2){
 c.beginPath();c.arc(x,y,r,0,TAU)
 if(color){c.fillStyle=color;c.fill()}
 if(border){c.strokeStyle=border;c.lineWidth=width;c.stroke()}
}
function stroke(c,x,y,u,v,color,width){
 c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
}
function label(c,text,x,y,color=butter,size=17){
 c.save();c.textAlign='center';c.textBaseline='middle';c.lineJoin='round'
 c.font=size+'px Lilita';c.lineWidth=5;c.strokeStyle=ink;c.fillStyle=color
 c.strokeText(text,x,y);c.fillText(text,x,y);c.restore()
}
export function icon(canvas,kind,scale=1){
 const c=canvas.getContext('2d')
 c.clearRect(0,0,canvas.width,canvas.height)
 at(c,canvas.width/2,canvas.height/2,()=>tools[kind]?drawTool(c,{kind,angle:-.55,heat:1,level:1}):drawFood(c,{kind,wet:kind==='mushroom',armor:kind==='roast'}),canvas.width/(tools[kind]?73:kind==='kebab'||kind==='roast'?101:58)*scale)
}
export function postcard(canvas,key,time){
 const c=canvas.getContext('2d'),cold=key==='winter'
 c.save();c.scale(canvas.width/1200,canvas.width/1200)
 c.drawImage(posters[key],0,0,1200,650)
 drawAmbience(c,key,time)
 const t=(time*67)%1330
 const lineup=cold?['onion','roast','pepper','shrimp','mushroom','steak']:['corn','sausage','onion','mushroom','steak','pepper']
 for(let j=0;j<lineup.length;j++){
  const d=(t+180*j+245)%1330+61,lane=cold?j%2:0
  const p=point(key,lane,d)
  const scale=Math.min(1,(d-61)/84,(1391-d)/84)
  at(c,p.x,p.y,()=>drawFood(c,{...p,kind:lineup[j],id:j+1,d,frozen:cold&&!lane?.7:0},time),1.85*scale)
 }
 for(const [x,y,kind,angle] of cold?[[518,213,'fire',1],[711,419,'pan',-1]]:[[426,283,'fork',-.76],[884,219,'fire',-.5]]){
  at(c,x,y,()=>drawTool(c,{kind,angle,heat:1,level:2},time),1.7)
 }
 c.restore()
}
export function tableau(canvas,s){
 const c=canvas.getContext('2d')
 c.scale(2,2)
 const win=s.phase==='won'
 const rim=s.map==='winter'?'#367698':'#c4472b'
 c.lineWidth=3
 for(const [w,h,y,color,stroke] of [[181,39,68,ink+'5a',null],[182,40,61,'#dbad73',ink],[182,40,56,'#fff6d8',ink],[171,34,56,'#ffe9b6',rim],[150,27,56,'#f1cb92','#d59564']]){
  c.beginPath();c.ellipse(190,y,w,h,0,0,TAU);c.fillStyle=color;c.fill()
  if(stroke){c.strokeStyle=stroke;c.stroke()}
 }
 for(let i=0;i<5;i++){
  const kind=win?(s.map==='winter'?['shrimp','steak','roast','onion','pepper']:['onion','corn','kebab','mushroom','steak'])[i]:s.leaks[i]?.part
  if(!kind)continue
  at(c,58+i*66,59-Math.sin(i*.8)*9,()=>drawFood(c,{kind,stage:0,progress:win?1:0}),i===2?1.39:1.08)
 }
}
export function preview(s,p){
 const r=reach(s,p),valid=canPlace(s,p.kind,p.x,p.y)
 let best=Infinity,angle=0
 const dots=[]
 for(const [lane,end] of lengths[s.map].entries()){
  for(let d=0;d<end;d+=8){
   const q=point(s.map,lane,d),dd=sq(q.x-p.x,q.y-p.y)
   if(dd>r*r)continue
   dots.push(q)
   const score=Math.abs(Math.sqrt(dd)-r*.91)+(lane?1:0)
   if(score<best){best=score;angle=Math.atan2(q.y-p.y,q.x-p.x)}
  }
 }
 return {...p,r,valid,dots,angle}
}
function guides(c,s,p,placing,t){
 const {x,y,r,dots,kind,angle}=p,color=placing&&!p.valid?'#ff7461':mint
 if(placing){
  c.fillStyle='#fffbda28';c.fill(paths[s.map])
  c.setLineDash(s.map==='winter'?[21,6]:[3,7]);c.lineDashOffset=-t*8
  c.lineWidth=4;c.strokeStyle='#fff9cecb';c.stroke(paths[s.map]);c.setLineDash([])
 }
 circle(c,x,y,r,color+'20',color,2.4)
 for(const q of dots)circle(c,q.x,q.y,5.5,color+'cd')
 if(kind==='fork'){
  const u=x+r*Math.cos(angle),v=y+r*Math.sin(angle)
  stroke(c,x,y,u,v,'#ffec7447',54);stroke(c,x,y,u,v,'#fff89c',3)
  for(const q of dots)if(lineHit(p,q,angle,r))circle(c,q.x,q.y,6,'#ffe160')
 }
 if(kind==='fire'){
  c.beginPath();c.moveTo(x,y);c.arc(x,y,r,angle-halfArc(p),angle+halfArc(p));c.closePath()
  c.fillStyle='#ff992547';c.fill();c.strokeStyle='#ffd994';c.stroke()
 }
 circle(c,x,y,tools[kind].radius,ink+'65',color,4)
 if(placing){
  at(c,x,y,()=>drawTool(c,{...p,heat:1,level:1},t))
  const status=!p.valid?'Needs clear counter':!dots.length?'Out of reach':tools[kind].name+'  $80'
  label(c,status,x,Math.max(20,y>58?y-49:y+51),!p.valid||!dots.length?'#ffb986':mint,19)
 }
}
export class Renderer{
 constructor(canvas,sound){
  this.canvas=canvas;this.c=canvas.getContext('2d',{alpha:false})
  this.sound=sound;this.fx=[];this.t=0
 }
 reset(s){
  this.fx=[];this.t=s.tick*.05
  s.notify=(type,obj,data)=>{
   const {x,y,kind}=obj
   const fx=(life,more={})=>{
    const e={life,t:0,x,y,kind,type,...more}
    if(type!=='stroke'){
     let dy=0
     for(let i=0;i<4;i++){
      if(!this.fx.some(a=>a.type!=='stroke'&&a.t/a.life<.8&&a.dy!=null&&Math.abs(a.x-x)<90&&Math.abs(a.y-a.dy-(y-dy))<24))break
      dy+=25
     }
     if(dy<=75&&y-dy>67)e.dy=dy
    }
    this.fx.push(e)
   }
   if(type==='stroke'){
    fx(kind==='pan'?.19:.33,{angle:obj.angle,r:reach(s,obj),arc:halfArc(obj),u:data.x,v:data.y,heat:obj.heat})
    this.sound.attack(kind,x,obj.heat)
   }
   if(type==='cooked'||type==='leak'){
    const end=point(s.map,obj.lane,obj.end)
    fx(type==='leak'?1.5:.65,{food:{...obj},end,tip:data})
    this.sound.finish(type==='leak',end.x,data)
   }
   if(type==='pop'||type==='vent'||type==='steam'||type==='sugar'||type==='flare'||type==='shed'||type==='crack'||type==='rind'){
    fx(1.05);this.sound.react(type,x)
   }
   if(type==='land')this.sound.kernel(x)
   if(type==='won'||type==='lost')this.sound.cadence(type==='won')
  }
 }
 draw(s,ui,dt,lag=0){
  this.t+=dt
  const t=this.t,c=this.c,scale=this.canvas.width/1200
  c.setTransform(scale,0,0,scale,0,0)
  c.drawImage(boards[s.map],0,0,1200,650)
  drawAmbience(c,s.map,t)
  for(const h of s.hazards){
   if(h.kind==='strip'){
    circle(c,h.x,h.y,h.r,'#aa4b1270','#ffba41ac')
    for(let i=0;i<8;i++)circle(c,h.x+Math.cos(i*3)*h.r*.72,h.y+Math.sin(i*3)*h.r*.72,3+Math.sin(t*7+i),'#ffdf78')
   }else{
    circle(c,h.x,h.y,87,'#ff87294d')
    for(let i=0;i<12;i++){
     const x=h.x+Math.cos(i*3.8)*65,y=h.y+Math.sin(i*3.8)*53
     stroke(c,x,y,x+8,y-18-11*Math.sin(t*20+i),'#ff8b21',9)
     stroke(c,x,y,x+4,y-11,'#fff76a',4)
    }
   }
  }
  if(ui.ghost)guides(c,s,ui.ghost,true,t)
  else if(ui.selected){
   const a=s.towers.find(a=>a.id===ui.selected)
   if(a){const p=preview(s,a);if(a.shots||a.wind)p.angle=a.angle;guides(c,s,p,false,t)}
  }
  for(const e of this.fx)if(e.type==='stroke')shot(c,e)
  for(const a of s.towers){
   if(!restAngles.has(a))restAngles.set(a,preview(s,a).angle)
   const tool=a.shots||a.wind?a:{...a,angle:restAngles.get(a)}
   at(c,a.x,a.y,()=>drawTool(c,tool,t))
   if(a.kind==='pan'&&a.heat<.97)bar(c,a.x,a.y+26,a.heat,27,'#ffb235')
   if(a.level>1){
    for(let i=0;i<a.level;i++)circle(c,a.x+8*i-(a.level-1)*4,a.y-25,3.8,'#ffdb4d',ink,2)
   }
  }
  if(s.phase==='prep'){
   const list=waves[s.map][s.wave].list
   for(let lane=0;lane<maps[s.map].routes.length;lane++){
    const {x,y}=point(s.map,lane,0),f=list.find(v=>v.lane===lane)
    if(f)at(c,x,y+3*Math.sin(t*3),()=>drawFood(c,{kind:f.kind,frozen:!lane&&s.map==='winter'?1:0},t),1.1)
   }
  }
  for(const f of s.food){
   if(f.air>0){
    const p=Math.min(1,1-(f.air-lag)/f.flight)
    circle(c,f.x,f.y,7+p*4,ink+'82','#ffe290',1.8)
    at(c,f.ox+(f.x-f.ox)*p+f.arc*Math.sin(Math.PI*p),f.oy+(f.y-f.oy)*p-(112+f.arc*.5)*Math.sin(Math.PI*p),()=>drawFood(c,f,t))
    continue
   }
   c.save()
   const pos=point(s.map,f.lane,f.d+(f.hold>0?0:lag*f.speed))
   c.translate(pos.x-f.x,pos.y-f.y)
   const boss=f.kind==='kebab'||f.kind==='roast'
   at(c,f.x,f.y,()=>drawFood(c,f,t))
   if(f.progress||boss){
    const y=f.y-(boss?49:f.kind==='kernel'?18:31)
    bar(c,f.x,y,f.progress,boss?82:f.kind==='kernel'?19:36,'#98ee80')
    if(f.heat>.03)bar(c,f.x,y-5,f.heat,boss?82:28,'#ff9b2e',2.4)
   }
   if(f.hold>0)label(c,'Ⅱ',f.x,f.y+26,mint)
   if(f.kind==='corn'&&!f.pierced&&s.towers.some(a=>a.kind==='fire'&&sq(a.x-f.x,a.y-f.y)<(reach(s,a)+108)**2))label(c,'Pop!',f.x,f.y-43,'#ffbc5f',18)
   c.restore()
  }
  for(const e of this.fx){if(e.type!=='stroke')effect(c,e);e.t+=dt}
  if(s.phase==='won'){
   const palette=s.map==='winter'?['#ffe68d','#89e1ed','#fff6e8']:['#ffc645','#f24c29','#fffba4','#61cca5']
   for(let i=0;i<76;i++){
    const a=46*i+t*(1+i%3)
    const x=(i*317.2+20*Math.sin(a))%1200,y=(i*125.81+t*(62+7*(i%9)))%694-25
    stroke(c,x,y,x+Math.sin(a)*8,y+Math.cos(a)*11,palette[i%palette.length],6)
   }
  }
  this.fx=this.fx.filter(e=>e.t<e.life)
 }
}
function bar(c,x,y,p,w,color,h=4){
 stroke(c,x-w/2,y,x+w/2,y,ink,h+3)
 stroke(c,x-w/2,y,x-w/2+p*w,y,color,h)
}
function shot(c,e){
 const {x,y,kind,angle:a,r,u,v}=e,p=e.t/e.life
 c.save();c.globalAlpha=1-p
 if(kind==='fork'){
  at(c,x,y,()=>{
   c.rotate(a)
   const l=r*(.92+.08*Math.sin(p*Math.PI))
   stroke(c,26,0,l-18,0,ink,8);stroke(c,26,0,l-18,0,'#aedce1',5)
   for(const dy of [-5,5])stroke(c,l-24,dy,l,dy,'#fff8d5',3)
  })
 }else if(kind==='pan'){
  circle(c,x,y,r*(.86+.14*p),e.heat>.44?'#ff9c201c':'#adfaff12',e.heat>.44?'#ffc56594':'#bdeeff70',2)
 }else if(kind==='fire'){
  c.globalAlpha*=.72
  const grad=c.createRadialGradient(x,y,20,x,y,r)
  grad.addColorStop(0,'#fffc9d');grad.addColorStop(.55,'#ff8a17c9');grad.addColorStop(1,'#ff481b00')
  c.fillStyle=grad;c.beginPath();c.moveTo(x,y);c.arc(x,y,r,a-e.arc,a+e.arc);c.closePath();c.fill()
  for(let i=0;i<14;i++){
   const h=a+(i/7-1)*e.arc,l=(.21+p*.46+.29*Math.sin(i*39)**2)*r
   stroke(c,x+Math.cos(h)*l,y+Math.sin(h)*l,x+Math.cos(h)*(l+22),y+Math.sin(h)*(l+22),'#ffe460',3+3*Math.sin(i)**2)
  }
 }else if(kind==='tongs'){
  for(const d of [-1,1])stroke(c,x,y,u-d*Math.sin(a)*18,v+d*Math.cos(a)*18,'#bbede0',4)
 }else{
  for(let i=0;i<13;i++)circle(c,x+(u-x)*p+Math.sin(i*74)*p*45,y+(v-y)*p+Math.cos(i*27)*p*34-35*Math.sin(p*3.14),kind==='salt'?3:5,kind==='salt'?'#fffeed':'#ffb22c',ink,1)
 }
 c.restore()
}
function effect(c,e){
 const {x,y,type,end,tip}=e,p=e.t/e.life
 c.save();c.globalAlpha=Math.min(1,(1-p)*3)
 if(type==='cooked'||type==='leak'){
  const fly=type==='cooked',u=fly?Math.min(1,p*1.35):1
  const tx=x+(end.x-x)*u,ty=y+(end.y-y)*u-128*Math.sin(u*Math.PI)
  at(c,tx,ty,()=>{c.rotate(fly?u*Math.PI*2:-.24);drawFood(c,e.food)},fly?.8-.25*u:1)
  if(tip&&e.dy!=null)label(c,fly?'+$'+tip:'Raw  −$'+tip,fly?x:end.x,(fly?y:end.y)-34-26*p-e.dy,fly?'#ffe570':'#ff9e7f',fly?19:23)
 }else{
  const steam=type==='vent'||type==='steam'
  for(let i=0;i<9;i++){
   const d=i*TAU/9
   circle(c,x+Math.sin(d)*(10+p*48),y-38*p+Math.cos(d)*37*p,steam?6+p*10:4,steam?'#fff9de76':'#ffca44')
  }
  if(e.dy!=null)label(c,({vent:'Vented',steam:'Steam',sugar:'Caramel',pop:'×6',flare:'Fat flare',shed:'Loose!',crack:'Tender',rind:'Rind'})[type],x,y-41-22*p-e.dy,steam?mint:butter,20)
 }
 c.restore()
}
