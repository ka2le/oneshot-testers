import {ZONES,MAIN,SIDE,FUSE,nearest} from './layout.mjs'
import {ITEMS,preview} from './sim.mjs'
import {icon,drawMachines,ready as parts} from './machines.mjs'
import {drawSocket,drawGarage,drawForeground,ready as room} from './garage.mjs'
export const ready=Promise.all([parts,room])
const c=document.querySelector('#board').getContext('2d',{alpha:false})
const ink='#1c1d37',white='#ffefc2',green='#88ffda',gold='#ffd164',red='#ff725e'
let fx=[]
const tau=Math.PI*2
const pen=(color,w)=>{c.lineWidth=w;c.strokeStyle=color;c.stroke()}
function path(pts,color,w,fill){
 c.beginPath()
 for(const [x,y] of pts)c.lineTo(x,y)
 if(fill){c.closePath();c.fillStyle=fill;c.fill()}
 if(color)pen(color,w)
}
function ring(x,y,r,color,w,fill){
 c.beginPath();c.arc(x,y,r,0,tau)
 if(fill){c.fillStyle=fill;c.fill()}
 if(color)pen(color,w)
}
function label(x,y,msg,color=white,size=16){
 c.font='700 '+size+'px Bahnschrift, sans-serif';c.textAlign='center'
 const w=c.measureText(msg).width+18
 x=Math.max(w/2+3,Math.min(x,1197-w/2));y=Math.min(784,Math.max(20,y))
 c.fillStyle=ink;c.beginPath();c.roundRect(x-w/2,y-size*.8,w,size+10,5);c.fill()
 c.fillStyle=color;c.fillText(msg,x,y+size*.32)
}
// Hit testing and paint follow the exact same hanging lead, in board coordinates.
function lead(towers,t){
 const p=towers.find(u=>u.id===t.parent), [x,y]=p?[p.x,p.y]:FUSE
 const u=(x+t.x)/2+(y-t.y)*.125,v=(y+t.y)/2+22
 const shape=new Path2D()
 shape.moveTo(x,y);shape.quadraticCurveTo(u,v,t.x,t.y)
 return shape
}
export function wireAt(towers,{x,y}){
 c.save();c.resetTransform();c.lineWidth=17
 const target=towers.findLast(t=>t.parent!=null&&c.isPointInStroke(lead(towers,t),x,y))
 c.restore()
 return target
}
function cable(towers,t,time,previewing,focused=false){
 if(t.parent==null)return
 const col=t.priority?gold:green, shape=lead(towers,t)
 const stroke=(color,w)=>{c.strokeStyle=color;c.lineWidth=w;c.stroke(shape)}
 if(focused)stroke(white,13)
 stroke(ink,8);stroke('#895541',4)
 c.setLineDash([12,36]);c.lineDashOffset=-time*70
 stroke(col,3);c.setLineDash([]);c.lineDashOffset=0
 if(previewing&&t.shot)label(t.x,t.y+44,(t.sustain*.8).toFixed(2)+'/s',t.flow+.01<t.demand?gold:green)
}
// Clip the actual belt centerlines against each tool's acquisition radius.
// Gold pencil marks show where a held target can be attacked.
function coverage(s,tools){
 for(const route of s.wave>=7?[MAIN,SIDE.slice(0,2)]:[MAIN]){
  for(let i=1;i<route.length;i++){
   const [x,y]=route[i-1],[a,b]=route[i],len=Math.hypot(a-x,b-y)
   const dx=(a-x)/len,dy=(b-y)/len
   const spans=[]
   for(const t of tools){
    const along=(t.x-x)*dx+(t.y-y)*dy
    const cross=(t.x-x)*dy-(t.y-y)*dx
    if(Math.abs(cross)>=t.range)continue
    const half=Math.sqrt(t.range*t.range-cross*cross)
    const start=Math.max(0,along-half),end=Math.min(len,along+half)
    if(end>start)spans.push([start,end])
   }
   const merged=[]
   for(const span of spans.sort((a,b)=>a[0]-b[0])){
    const prev=merged.at(-1)
    if(prev&&span[0]<=prev[1])prev[1]=Math.max(prev[1],span[1])
    else merged.push(span)
   }
   for(const [start,end] of merged){
    const pts=[start,end].map(u=>[x+dx*u,y+dy*u])
    path(pts,ink,9);path(pts,gold,5)
    for(const [u,v] of pts)ring(u,v,4,ink,2,white)
   }
  }
 }
}
function effects(now){
 fx=fx.filter(e=>now-e.born<e.duration)
 for(const e of fx){
  c.save()
  const f=(now-e.born)/e.duration,{type,kind,x,y,x2,y2,range,hits}=e
  c.globalAlpha=1-f
  if(type==='fire'){
   const col=kind==='jammer'?'#ff8bed':kind==='barcode'?green:gold
   if(kind==='rotor'){
    ring(x,y-12,range*(.3+.7*f),col,7*(1-f),col+'14')
    for(let i=0;i<8;i++){
     c.beginPath();c.arc(x,y-12,range*.86,i*.785+f*2,i*.785+.36+f*2);pen(white,4)
    }
   }else{
    const Y=y-({nail:25,jammer:9,barcode:19}[kind])
    for(const [a,b] of hits){
     if(kind==='nail'){
      path([[x,Y],[a,b-12]],'#ff8337',6);path([[x,Y],[a,b-12]],white,2)
     }else{
      path([[x,Y],[(x+a)/2+Math.sin(f*12)*14,(Y+b)/2-18],[a,b-10]],col,2)
      if(kind==='jammer')ring(a,b-10,32*f+12,col,4)
      else label(a,b-42-30*f,'?  ||| |',green)
     }
    }
   }
   for(const [a,b] of hits)ring(a,b-10,6+f*17,white,3,'#ffb44455')
  }else if(type==='laser'){
   c.fillStyle='rgba(255,244,205,'+Math.max(0,.62-f*4)+')';c.fillRect(0,0,1200,800)
   for(const [color,w] of [['#ff523460',75],['#ff7b32',22],['#fffbd9',8]])path([[x,y],[x2,y2]],color,w*(1-f))
   icon(c,'laser',x,y,54)
   if(!hits)label(x,y-38,'MISS',red)
  }else if(type==='repair'||type==='surge'){
   path([[x,y-8],[x2,y2-12]],green,4)
   if(kind==='pack')label(x,y-48-f*20,'+ CELL',green)
  }else if(type==='leak'){
   label(x-35,y-65-f*60,'−'+e.life+' PARTS   −'+e.bounty+' SCRAP',red,19)
  }else if(type==='dry')label(x,y-59-f*28,'EMPTY',red,14)
  else if(type==='audit')label(x,y-59-f*28,'REPRINT',green)
  else if(['bomb','mine','kill','trip','break'].includes(type)){
   const size=type==='kill'||type==='trip'?55:110
   if(type==='bomb'||type==='mine')ring(x,y,size*Math.sqrt(f),gold,10*(1-f),'#ffb03965')
   for(let i=0;i<12;i++){
    const a=2.4*i,r=Math.sqrt(f)*size*(1-.12*(i%4)),u=x+r*Math.cos(a),v=y+r*Math.sin(a)-80*f*(1-f)
    if(type==='mine')ring(u,v,5,white,3)
    else path([[u,v],[u+7*Math.cos(a+f*4),v+7*Math.sin(a+f*4)]],i%3?gold:ink,4)
   }
   if(e.bounty)label(x,y-38-f*48,'+'+e.bounty,gold,15)
   if(type==='bomb'&&!hits)label(x,y-36,'MISS',red)
  }
  c.restore()
 }
}
function guide(s,ui,now){
 const {kind:k,pos:p,origin}=ui,m=ITEMS[k]
 if(!m)return
 const hold=['glue','seal','tape'].includes(k)
 const guns=hold?s.towers.filter(t=>t.damage):[]
 c.save()
 const col=green
 c.setLineDash([18,6,3,7])
 if(m.branches){
  for(const z of ZONES)path(z,col,3,'#41f4d830')
  for(const t of s.towers)ring(t.x,t.y,ITEMS[t.kind].r+2,red,2,red+'42')
  if(k==='reel')ring(...FUSE,265,gold,2)
  for(const t of s.towers)if(t.kind==='reel'&&t.powered)ring(t.x,t.y,k==='reel'?265:t.range,gold,2)
 }else if(k==='pack'){
  for(const t of s.towers)if(t.shot&&!t.pack)ring(t.x,t.y,35,col,4,col+'44')
 }else if(!['laser','bomb'].includes(k)){
  for(const pathPoints of s.wave>=7?[MAIN,SIDE]:[MAIN]){
   c.setLineDash([]);path(pathPoints,green+'45',50);c.setLineDash([8,10]);path(pathPoints,green,3)
  }
  for(const t of s.traps)ring(t.x,t.y,35,red,3)
 }
 c.restore()
 if(guns.length)coverage(s,guns)
 if(!p)return
 const {x,y}=p,a=aim(ui),v=preview(s,a),color=v.ok?green:red
 if(k==='laser'){
  if(origin){
   const pts=[[origin.x,origin.y],[x,y]]
   path(pts,color+'77',76);path(pts,white,3)
  }
  icon(c,k,x,y-18,46)
 }else{
  if(m.range)ring(x,y,m.range,color,2,color+'29')
  if(!m.branches&&!['bomb','pack'].includes(k))ring(x,y,33,color,2)
  ring(x,y,m.r,color,4,ink+'55')
  if(v.net){
   for(const t of v.net)cable(v.net,t,now,true)
   drawSocket(c,s,now)
   if(v.t.shot)coverage(s,[v.t])
  }
  if(hold&&v.ok){
   const spot=nearest(x,y,s.wave>=7)
   const covering=guns.filter(t=>Math.hypot(spot.x-t.x,spot.y-t.y)<=t.range)
   for(const t of covering)ring(t.x,t.y-11,34,gold,3)
   label(x,y>731?y-41:y+48,covering.length?covering.length+' in range':'Outside fire',gold,16)
  }
  icon(c,k,x,y-(m.branches?17:0),m.branches?66:42)
 }
 const t=v.t
 const energy=t?.shot&&k!=='pack'?(t.powered?'Wired':'Cell')+' · '+(t.sustain*.8).toFixed(2)+' shots/s':k==='reel'&&t?(t.powered?'Live · '+(t.load*.8).toFixed(1)+' / '+t.limit*.8+' cells/s':'Out of reach'):m.arm?'Arms in '+(m.arm/.8).toFixed(2)+'s':''
 const hint=v.ok?[energy,'−'+m.cost+'  →  '+(s.scrap-m.cost)+' scrap'].filter(Boolean).join('     '):v.reason
 label(x,y>102?y-78:y+80,hint,color,18)
}
export function aim({pos,origin,kind}){
 return {type:'buy',kind,...(origin||pos),...(origin&&pos?{x2:pos.x,y2:pos.y}:{})}
}
export function paint(s,ui,now){
 const scale=Math.min(2,Math.max(1,Math.ceil(c.canvas.clientWidth*devicePixelRatio/1200)))
 if(c.canvas.width!==1200*scale){c.canvas.width=1200*scale;c.canvas.height=800*scale}
 c.setTransform(scale,0,0,scale,0,0)
 c.lineJoin=c.lineCap='round'
 c.save();drawGarage(c,s,now);c.restore()
 for(const e of s.events){
  const life={fire:e.kind==='nail'?.2:.37,leak:1.55,kill:.6,dry:.95,trip:.4,laser:.64,bomb:.55,mine:.55,repair:.42,break:.55,surge:.35,audit:1.2}[e.type]
  if(life)fx.push({...e,born:now,duration:life})
 }
 for(const p of s.pools){
  c.save();c.globalAlpha=Math.min(1,p.life)
  for(let i=0;i<8;i++)ring(p.x+54*Math.cos(i*.79),p.y+54*Math.sin(i*.79),32+7*Math.sin(i+now),'#dbfc96',1,'#bdf66772')
  for(const e of s.enemies)if(e.slow&&Math.hypot(e.x-p.x,e.y-p.y)<165)
   path([[p.x,p.y],[(p.x+e.x)/2,(p.y+e.y)/2+12],[e.x,e.y]],'#ddff8b',4)
  c.restore()
 }
 const sel=[...s.towers,...s.traps].find(t=>t.id===ui.selected)
 const hover=!sel&&!ui.kind&&ui.pos&&wireAt(s.towers,ui.pos)
 for(const t of s.towers)cable(s.towers,t,now,false,hover===t||sel===t||sel?.id===t.parent)
 drawSocket(c,s,now)
 if(sel?.shot)coverage(s,[sel])
 if(sel)ring(sel.x,sel.y,sel.range||ITEMS[sel.kind].range,green,2,'#7affe830')
 if(ui.kind&&!ui.pos&&ui.kind!=='pack'&&!s.towers.length&&s.wave===1)ring(353,535,30+3*Math.sin(now*6),gold,3)
 drawMachines(c,s,now)
 for(const t of s.towers){
  const {x,y}=t
  if(t.cap){
   c.fillStyle=ink;c.fillRect(x-23,y+17,46,9)
   c.fillStyle=t.status==='dry'?red:t.powered?green:gold;c.fillRect(x-21,y+19,42*t.charge/t.cap,5)
   if(t.shot){c.fillStyle=ink;c.fillRect(x-21+42*t.shot/t.cap,y+18,2,7)}
   if(t.status==='cycling'||t.status==='winding'){
    const progress=t.status==='winding'?t.spin:1-t.cd/t.period
    c.fillStyle=ink;c.fillRect(x-23,y+26,46,5)
    c.fillStyle=white;c.fillRect(x-21,y+26,42*Math.max(0,progress),3)
   }
   if(t.priority)label(x-27,y+20,'★',gold,12)
  }
  if(t.kind==='reel'&&!t.powered)label(x,y+24,'NO FEED',red,13)
 }
 for(const e of s.enemies){
  const w=e.kind==='boss'?82:36,y=e.y-(e.kind==='boss'?59:e.kind==='hover'?45:38)
  if(e.overdrive)path([[e.x-15,y-3],[e.x-8,y-10],[e.x,y-3],[e.x+8,y-10],[e.x+15,y-3]],gold,4)
  c.fillStyle=ink;c.fillRect(e.x-w/2-2,y,w+4,7)
  c.fillStyle=e.open>0?gold:'#ff7260';c.fillRect(e.x-w/2,y+2,w*e.hp/e.max,3)
  if(e.open>0)label(e.x,y-13,'OPEN',gold,11)
 }
 for(const p of s.bombs){
  const f=1-p.delay/.65
  ring(p.x,p.y,95,gold,2)
  icon(c,'bomb',p.x+(1-f)*135,p.y+(1-f)*135-Math.sin(f*Math.PI)*180,50)
 }
 effects(now)
 c.save();drawForeground(c,s,now);c.restore()
 guide(s,ui,now)
 if(hover)label(hover.x,hover.y-55,ITEMS[hover.kind].name+' · inspect',white,15)
 if(ui.keyboard&&ui.pos){const {x,y}=ui.pos;ring(x,y,12,white,3);ring(x,y,16,ink,2)}
 if(ui.flash)label(ui.flash.x,ui.flash.y-60,ui.flash.text,white,17)
}
export function clearEffects(){fx=[]}


