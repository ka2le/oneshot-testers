import { MAIN, SIDE, FUSE, ZONES, WIDTH, HEIGHT } from './layout.mjs'

// The room is painted once at 2x scale. All layout, contact shadows and
// articulated parts are in logical floor pixels, independent of display size.
const ink='#201d38', blue='#9ce1fc', honey='#ffc359', mint='#68ffd9', tau=2*Math.PI
const { sin, cos, abs, min, max }=Math
const image=async name=>{
  const img=new Image()
  img.src=new URL('./art/garage-'+name+'.png',import.meta.url)
  await img.decode()
  return img
}
const props=[
  [32,14,380,379], [440,33,380,363], [876,27,333,369],
  [41,411,330,414], [428,425,390,396], [846,444,385,370],
  [23,833,387,415], [439,844,361,401], [852,843,386,384]
]
const structures=[[47,107,1161,325],[15,528,1215,268],[17,854,1223,319]]
let scene,small,socket
export function drawSocket(g,s,t){
  if(!socket)return
  const [x,y]=FUSE, dip=max(0,1-(t-powerDip)*2)
  g.drawImage(socket,x-34,y-40,68,80)
  for(const i of [0,1]){
    const on=i===0||s.globals?.fuse
    const k=on?(dip>.5?honey:mint):'#53403b'
    dot(g,x+9+i*7,y-22,2.7,k)
    if(on)glow(g,x+9+i*7,y-22,9,k+'bd')
  }
}
export const ready=Promise.all(['floor','props','architecture','materials'].map(image)).then(([floor,objects,arch,materials])=>{
  scene=document.createElement('canvas')
  scene.width=WIDTH*2
  scene.height=HEIGHT*2
  const g=scene.getContext('2d')
  g.scale(2,2)
  g.imageSmoothingQuality='high'
  const prop=(i,x,y,w,h)=>g.drawImage(objects,...props[i],x,y,w,h)
  const fixture=(i,x,y,w,h)=>g.drawImage(arch,...structures[i],x,y,w,h)
  g.drawImage(floor,0,-22,WIDTH,HEIGHT+22)
  fixture(0,30,-5,360,104)
  // Narrow hanging workbench with its solder station.
  shadow(g,990,161,188,23)
  fixture(1,801,87,391,88)
  g.save()
  g.globalAlpha=.52
  for(let i=0;i<30;i++)for(let j=0;j<4;j++)dot(g,813+i*11+j*7,165+j*6,1.8-j*.4,ink)
  g.restore()
  prop(1,664,478,177,116)
  for(const [i,z] of ZONES.entries())surface(g,z,i,materials)
  shadow(g,365,486,68,16)
  prop(0,284,368,139,136)
  prop(5,150,632,120,105)
  // Loom under the fuse, with two cable tails.
  const [x,y]=FUSE
  for(const a of [-1,1]){
    const p=[[x+a*8,y+18],[x+a*9,y+47],[x+a*23,y+54],[x+36,y+54],[x+58,y+30]]
    line(g,p,ink,8)
    line(g,p,a<0?'#384064':'#b25e36',4)
  }
  shadow(g,x+4,y+29,41,12)
  socket=document.createElement('canvas')
  socket.width=136
  socket.height=160
  const face=socket.getContext('2d')
  face.imageSmoothingQuality='high'
  face.drawImage(objects,...props[2],0,0,136,160)
  bridge(g)
  const sheet=document.createElement('canvas')
  sheet.width=sheet.height=304
  sheet.getContext('2d').drawImage(materials,8,635,610,610,0,0,304,304)
  const steel=g.createPattern(sheet,'repeat')
  belt(g,SIDE.slice(0,2),true,steel)
  belt(g,MAIN,false,steel)
  // Continue the window light across the lift, belt and mats.
  g.save()
  g.globalCompositeOperation='screen'
  g.beginPath()
  for(const [u,v] of [[48,95],[349,95],[411,146],[401,154],[564,301],[600,309],[772,483],[626,465],[551,412],[422,410],[337,351],[268,346],[170,212],[137,209]])g.lineTo(u,v)
  const sun=g.createLinearGradient(177,95,633,452)
  sun.addColorStop(0,'#ffb07050')
  sun.addColorStop(.4,'#ff93402f')
  sun.addColorStop(1,'#ff914000')
  g.fillStyle=sun
  g.fill()
  g.restore()
  shadow(g,65,788,98,27)
  prop(3,-26,622,135,174)
  prop(4,77,677,146,136)
  shadow(g,454,794,241,18)
  fixture(2,205,733,453,112)
  prop(8,1108,690,117,131)
  shadow(g,1151,696,52,15)
  prop(6,1107,610,90,98)
  prop(7,964,731,79,85)
  phone(g)
  g.fillStyle='#242044'
  g.fillRect(0,791,WIDTH,9)
  g.fillStyle='#615571'
  g.fillRect(0,791,WIDTH,2)
  small=document.createElement('canvas')
  small.width=WIDTH
  small.height=HEIGHT
  const c=small.getContext('2d')
  c.imageSmoothingQuality='high'
  c.drawImage(scene,0,0,WIDTH,HEIGHT)
})

function line(g,pts,k,w=1){
  g.beginPath()
  g.lineJoin='round'
  g.lineCap='round'
  for(const p of pts)g.lineTo(...p)
  g.strokeStyle=k
  g.lineWidth=w
  g.stroke()
}
function oval(g,x,y,w,h,k){
  g.beginPath()
  g.ellipse(x,y,w,h,0,0,tau)
  g.fillStyle=k
  g.fill()
}
const dot=(g,x,y,r,k)=>oval(g,x,y,r,r,k)
function shadow(g,x,y,w,h){
  oval(g,x+6,y+5,w,h,'#221b414d')
  oval(g,x,y,w*.84,h*.78,'#17193188')
}
function glow(g,x,y,r,k){
  const grad=g.createRadialGradient(x,y,0,x,y,r)
  grad.addColorStop(0,k)
  grad.addColorStop(1,k.slice(0,7)+'00')
  dot(g,x,y,r,grad)
}
function surface(g,z,i,materials){
  // Some build zones are simply worn concrete. Keep sunlight and wear visible.
  const wood=[3,7,8].includes(i), clear=[0,5].includes(i)
  const p=new Path2D()
  for (const [x,y] of z)p.lineTo(x,y)
  p.closePath()
  const x0=min(...z.map(a=>a[0])), x1=max(...z.map(a=>a[0]))
  const y0=min(...z.map(a=>a[1])), y1=max(...z.map(a=>a[1]))
  g.save()
  g.lineJoin='round'
  if(clear){
    g.fillStyle='#f8ca9e14'
    g.fill(p)
    g.lineWidth=1.5
    g.strokeStyle='#fff0c451'
    g.setLineDash([12,9,83,4])
    g.stroke(p)
    g.restore()
    return
  }
  g.translate(3,5)
  g.fillStyle='#211c4080'
  g.fill(p)
  g.translate(-3,-5)
  g.lineWidth=4
  g.strokeStyle='#29223b92'
  g.stroke(p)
  const grad=g.createLinearGradient(x0,y0,x1,y1)
  grad.addColorStop(0,wood?'#e79a56d1':i===1?'#dc987c77':'#234555a4')
  grad.addColorStop(1,wood?'#914c3a9c':i===1?'#5134548d':'#292750ad')
  g.fillStyle=grad
  g.fill(p)
  g.clip(p)
  const cutting=i===4||i===2
  const w=x1-x0,h=y1-y0
  g.globalAlpha=wood?.55:i===1?.58:.76
  g.drawImage(materials,wood||cutting?635:8,cutting?635:8,610,610,x0,y0,max(w,h),max(h,w*.74))
  g.globalAlpha=1
  g.lineWidth=7
  g.strokeStyle='#1c173965'
  g.stroke(p)
  for(const [x,y] of z){
    const u=(x0+x1)/2-x,v=(y0+y1)/2-y,d=Math.hypot(u,v)
    dot(g,x+12*u/d,y+12*v/d,3.3,'#211d37ac')
    dot(g,x+12*u/d,y+12*v/d-1,1.9,'#ded0c2ae')
  }
  g.lineWidth=3
  g.strokeStyle='#ffd59870'
  g.stroke(p)
  g.restore()
}
function bridge(g){
  g.save()
  g.translate(750,540)
  g.rotate(Math.atan2(195,-215))
  g.fillStyle=ink
  g.fillRect(-84,-40,164,80)
  for(let x=-83;x<78;x+=11){
    g.fillStyle='#93827a'
    g.fillRect(x,-39,8,78)
    g.fillStyle=honey
    g.fillRect(x,-39,8,5)
    g.fillRect(x,34,8,5)
  }
  g.restore()
}

const arrows=[]
function belt(g,route,side,steel){
  g.save()
  g.translate(4,6)
  line(g,route,'#15183466',69)
  g.translate(-4,-6)
  line(g,route,'#26233d',66)
  line(g,route,'#aea5af',62)
  line(g,route,'#4e4256',59)
  line(g,route,side?'#a87865':'#f1ab53',55)
  line(g,route,'#252137',49)
  line(g,route,steel,43)
  line(g,route,side?'#171621ab':'#1f162867',43)
  line(g,route,'#170c211f',34)
  let offset=0
  for(let i=1;i<route.length;i++){
    const [x,y]=route[i-1],[a,b]=route[i],len=Math.hypot(a-x,b-y),angle=Math.atan2(b-y,a-x)
    g.save()
    g.translate(x,y)
    g.rotate(angle)
    for(let u=30;u<len-28;u+=16){
      line(g,[[u,-21],[u,21]],'#211a3780',2.2)
      line(g,[[u+1,-21],[u+1,21]],'#e4cdba6b',1.2)
      for(const d of [-1,1]){
        line(g,[[u+4,18*d],[u+11,18*d]],'#211a379f',2.5)
        line(g,[[u+4,17*d],[u+11,17*d]],'#e4cdba56',1.2)
      }
      if((u-30)%48===0)for(const d of [-1,1]){
        dot(g,u,29.3*d,2.4,ink)
        dot(g,u-.3,29.3*d-.5,1.2,'#b3b0c1')
      }
    }
    const count=Math.floor(len/85)
    for(let n=0;n<count;n++){
      const u=len*(n+.5)/count
      arrows.push({x:x+u*cos(angle),y:y+u*sin(angle),angle,side,offset:offset+u})
      g.save()
      g.translate(u,0)
      chevron(g,side?'#aaa1ad52':'#f5cb926b')
      g.restore()
    }
    offset+=len
    g.restore()
  }
  g.restore()
}
function chevron(g,k){
  line(g,[[-5,-10],[3,0],[-5,10]],k,4)
}

function phone(g){
  g.save()
  g.translate(938,757)
  g.rotate(-.27)
  g.fillStyle=ink
  g.beginPath()
  g.roundRect(-17,-31,34,62,5)
  g.fill()
  g.fillStyle='#336286'
  g.fillRect(-14,-27,28,49)
  g.fillStyle='#15394b'
  g.fillRect(-14,-2,28,21)
  line(g,[[-14,-21],[-7,-15],[-9,-9],[-6,-10],[-4,-3]],'#ebebffaf',1)
  line(g,[[-7,-15],[3,-17],[9,-14]],'#edeffc8c',1)
  line(g,[[-7,26],[7,26]],'#bbbadd',1)
  g.restore()
}
let lastWave=0,opened=-10,shock=-10,powerDip=-10,alarm=-10
export function drawGarage(g,s,t){
  if(!scene)return
  g.save()
  g.drawImage(g.canvas.width===WIDTH?small:scene,0,0,WIDTH,HEIGHT)
  if(t<shock||t<powerDip||t<alarm||t<opened||s.wave<lastWave){
    shock=powerDip=alarm=opened=-10
  }
  if(s.wave===7&&lastWave!==7)opened=t
  lastWave=s.wave
  for(const e of s.events||[]){
    if(e.type==='spawn'&&e.x<400)shock=t
    if(e.type==='surge')powerDip=t
    if(e.type==='leak')alarm=t
  }
  if(s.enemies?.some(e=>e.left<159))alarm=t
  const sideOpen=s.wave>=7
  if(sideOpen){
    line(g,[SIDE[0],SIDE[1],MAIN[5]],mint+'18',58)
    if(s.wave===7&&s.phase==='plan'){
      g.save()
      g.setLineDash([14,12])
      g.lineDashOffset=-t*66
      line(g,[SIDE[0],SIDE[1],MAIN[5],MAIN[6],MAIN[7]],mint+'c4',3)
      g.restore()
    }
  }
  for(const {x,y,angle,offset,side} of arrows){
    if(side&&!sideOpen)continue
    g.save()
    g.translate(x,y)
    g.rotate(angle)
    g.globalAlpha=.16+.72*max(0,sin(t*3-offset/86))**4
    chevron(g,side?mint:'#fff9b1')
    g.restore()
  }
  barrier(g,sideOpen,t-opened,t)
  const dip=max(0,1-(t-powerDip)*2)
  lamp(g,t,dip)
  // Fine particulate drifting along the shaft of sunlight
  for(let i=0;i<46;i++){
    const f=(t*.085+i*.31)%1,x=79+i*6+f*330+12*sin(i+t), y=68+f*325+46*sin(i*8)
    g.globalAlpha=.9*sin(f*Math.PI)**2
    dot(g,x,y,1+.84*sin(i*6),'#fff7c0')
  }
  g.restore()
}

function barrier(g,open,elapsed,t){
  const k=open?mint:'#ff705b'
  const f=open?min(1,elapsed/.94):0
  g.save()
  g.translate(1173,184)
  g.rotate(-Math.PI/2*f*f*(3-2*f))
  line(g,[[5,4],[5,78]],'#1717337c',17)
  line(g,[[0,0],[0,78]],ink,17)
  line(g,[[0,0],[0,78]],'#ffdbaf',12)
  for(let y=10;y<=70;y+=16)line(g,[[-3,y],[3,y+6]],'#d34136',6)
  g.restore()
  dot(g,1173,184,15,ink)
  dot(g,1173,184,11,'#77728a')
  dot(g,1173,184,7,k)
  glow(g,1173,184,22,k+(sin(t*5)>0?'95':'45'))
  if(!open){
    dot(g,1173,222,15,ink)
    for(const dir of [-1,1])line(g,[[1167,222+dir*6],[1179,222-dir*6]],k,4)
  }
}
function lamp(g,t,dip){
  // Ceiling-mounted anglepoise. The lit cone, hinge and shade sag together.
  g.save()
  g.translate(1033,0)
  g.rotate(-.07+dip*.17+.03*sin(t*1.7))
  const points=[[0,0],[20,35],[-13,69]]
  line(g,points,ink,12)
  line(g,points,'#b67b50',6)
  dot(g,20,35,8,ink)
  dot(g,20,35,4,honey)
  g.translate(-13,70)
  g.rotate(.25)
  g.save()
  g.globalAlpha=1-dip*.82
  const cone=g.createLinearGradient(0,14,0,111)
  cone.addColorStop(0,'#ffd57f92')
  cone.addColorStop(1,'#ffd57f00')
  g.fillStyle=cone
  g.beginPath()
  g.moveTo(-26,12);g.lineTo(26,12);g.lineTo(90,110);g.lineTo(-98,110)
  g.fill()
  glow(g,0,45,98,'#ffb35a45')
  g.restore()
  g.beginPath()
  g.arc(0,11,26,Math.PI,0)
  g.closePath()
  g.fillStyle='#dd5737';g.fill()
  g.lineWidth=4;g.strokeStyle=ink;g.stroke()
  line(g,[[-20,4],[-14,-5],[-5,-8]],'#ffa852',4)
  oval(g,0,12,27,6,ink)
  oval(g,0,12,24,4,dip>.6?'#95694e':'#ffeba0')
  g.restore()
}

function chain(g,t){
  const amp=6*max(0,1-(t-shock)*1.5)
  for(const side of [-1,1]){
    for(let i=0;i<13;i++){
      const x=45+side*6+amp*sin(i*.36)*sin(t*41)
      const y=14+i*7+side*amp*cos(t*41)*.3
      oval(g,x,y,i%2?2:4,5,ink)
      oval(g,x-1,y-1,i%2?1:2,3,i%2?'#bb9d91':'#8c8096')
    }
  }
  const d=amp*sin(12*.36)*sin(t*41),v=amp*cos(t*41)*.3
  const loop=[[39+d,98-v],[45+d,106],[51+d,98+v]]
  line(g,loop,ink,5)
  line(g,loop,honey,2)
}
function cuckoo(g,t){
  const rise=max(0,1-(t-alarm)*.95)
  // Hanging pendulum, followed by a spring-loaded bird.
  g.save()
  g.translate(1151,696)
  g.rotate((.26+rise*.22)*sin(t*4.8))
  line(g,[[0,0],[0,39]],ink,6)
  line(g,[[0,0],[0,39]],honey,3)
  dot(g,0,39,9,ink)
  dot(g,0,39,7,honey)
  dot(g,-2,37,2,'#fff5b4')
  g.restore()
  if(!rise)return
  g.save()
  g.translate(1150,642)
  g.scale(rise,rise)
  g.rotate(.19*sin(t*22))
  line(g,[[0,2],[-7,-1],[-1,-5],[-11,-6],[-10,-10]],ink,4)
  oval(g,-11,-14,12,10,ink)
  oval(g,-11,-15,10,8,'#ffad38')
  oval(g,-14,-19,8,8,ink)
  dot(g,-14,-19,6,'#ffe075')
  dot(g,-16,-20,2.8,ink)
  line(g,[[-20,-18],[-28,-18]],'#ff7347',4)
  line(g,[[-20,-16],[-26,-14+2*sin(t*30)]],'#ff7347',3)
  line(g,[[-8,-14],[4,-16+6*sin(28*t)]],'#c64132',5)
  for(let i=0;i<3;i++)line(g,[[-37,-20+i*4],[-43,-25+i*7]],honey,2)
  g.restore()
}

function sorter(g,t){
  const f=t*.19%1, angle=tau*f, x=1039+29*cos(angle), y=757+10*cos(angle)-9*abs(sin(angle))
  const ax=1060+16*sin(angle), ay=742+8*cos(angle)
  const joint=[[1091,791],[ax,ay],[x,y-9]]
  line(g,joint,ink,13)
  line(g,joint,'#c47243',8)
  line(g,joint,'#f4b757',3)
  dot(g,ax,ay,10,ink)
  dot(g,ax,ay,6,'#697396')
  dot(g,ax-2,ay-1,2,blue)
  const grip=3+3*max(0,-sin(angle))
  if(f<.5)dot(g,x,y+1,4,blue)
  for(const a of [-1,1]){
    const claw=[[x,y-8],[x+7*a,y-5],[x+grip*a,y+2]]
    line(g,claw,ink,6)
    line(g,claw,'#ced4e6',2)
  }
}

export function drawForeground(g,s,t){
  g.save()
  chain(g,t)
  cuckoo(g,t)
  sorter(g,t)
  const eye=s.enemies?.[0]
  g.translate(938,757)
  g.rotate(-.27)
  for(let y=0;y<40;y+=5){
    const shift=(t*20+y)%40
    line(g,[[-13,shift-22],[13,shift-22]],'#87fdff31')
  }
  // Pip's damaged diagnostic screen follows the first intruder's camera.
  if(eye){
    const lean=cos(eye.angle)*5
    for(const dir of [-1,1])line(g,[[dir*10,12],[dir*2+lean,-7]],honey,1.3)
    line(g,[[-3,0],[3,0]],mint,1)
    line(g,[[0,-3],[0,3]],mint,1)
    dot(g,-9,-18,1.9,'#ff8154')
  }else{
    for(const dir of [-1,1])dot(g,dir*5,-1+2*cos(t),2.5,mint)
  }
  g.restore()
}

