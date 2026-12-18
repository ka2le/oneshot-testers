// Artwork registered in 1200x800 floor coordinates. Ground contact is the unit's x,y.
// Source rectangles in pixels. Original alpha masks control occlusion.
const sheets = {
  home: {
    drill: [3,83,410,262], rotor:[454,30,341,389], jammer:[832,0,422,419],
    reel:[22,412,375,420], bank:[438,425,390,402], barcode:[850,421,369,402],
    legs:[25,855,371,376], blades:[409,842,408,380], friend:[855,848,361,388]
  },
  factory: {
    screw:[90,41,251,357], courier:[448,39,358,354], hauler:[852,34,376,365],
    medic:[54,424,338,378], hover:[447,434,363,379], scout:[914,429,240,380],
    insulated:[41,841,353,378], supervisor:[450,824,357,399], boss:[827,826,412,410]
  },
  parts:{
    mine:[15,38,289,267], glue:[339,11,266,295], seal:[644,10,260,300], pack:[949,22,305,282],
    tape:[9,350,301,267], bomb:[323,308,288,310], laser:[631,342,290,271], stamp:[943,315,300,314],
    wheel:[2,630,311,304], clip:[330,642,268,273], magnet:[637,646,274,263], coil:[939,657,315,246],
    mixtape:[3,992,309,212], cone:[323,952,292,280], split:[630,953,303,272], dish:[969,935,273,319]
  }
}

const parts = new Map()
export const ready = Promise.all(Object.entries(sheets).map(async ([name,rects])=>{
  const atlas = new Image()
  atlas.src = new URL('./art/machine-'+name+'.png',import.meta.url)
  await atlas.decode()
  // Downsample once to twice the largest expected display size for sharp edges at game scale.
  for(const [kind,[x,y,w,h]] of Object.entries(rects)){
    const c=document.createElement('canvas'), scale=(kind==='friend'||kind==='boss'?180:108)/Math.max(w,h)
    c.width=Math.round(w*scale)
    c.height=Math.round(h*scale)
    const p=c.getContext('2d')
    p.imageSmoothingQuality='high'
    p.drawImage(atlas,x,y,w,h,0,0,c.width,c.height)
    // Clip low-alpha atlas bleed around free-standing components, preserving graded edges.
    if(name==='parts'){
      const mask=p.getImageData(0,0,c.width,c.height)
      for(let i=3;i<mask.data.length;i+=4)
        mask.data[i]=Math.max(0,mask.data[i]-100)*255/155
      p.putImageData(mask,0,0)
    }
    parts.set(kind,c)
    if(name==='factory'){
      const tint=document.createElement('canvas')
      tint.width=c.width
      tint.height=c.height
      const h=tint.getContext('2d')
      h.drawImage(c,0,0)
      h.globalCompositeOperation='source-atop'
      h.fillStyle='#ffddb5'
      h.fillRect(0,0,c.width,c.height)
      parts.set(kind+'Hit',tint)
    }
  }
}))

const ink='#201d38', ice='#91fff9', amber='#ffce55', red='#ff574b', TAU=Math.PI*2
const {cos,sin}=Math
const pose=new WeakMap()

// Visual moving parts stay outside the serialized simulation. Angular displacement
// is integrated so a change of RPM cannot jump the shaft or rewind a belt.
function bearings(t,clock,speed){
  const p=pose.get(t)||{at:clock,a:0,heading:t.angle||0}
  const dt=Math.max(0,clock-p.at)
  p.a+=dt*speed
  p.dt=dt
  p.at=clock
  pose.set(t,p)
  return p
}
function steer(p,angle,rate){
  const diff=angle-p.heading
  p.heading+=Math.atan2(sin(diff),cos(diff))*Math.min(1,p.dt*rate)
  return p.heading
}
function plate(g,key,x,y,size,px=.5,py=.5) {
  const part=parts.get(key)
  if (!part) return
  const k=size/Math.max(part.width,part.height), w=k*part.width,h=k*part.height
  g.drawImage(part,x-px*w,y-py*h,w,h)
}

function oval(g,x,y,w,h,color) {
  g.fillStyle=color
  g.beginPath()
  g.ellipse(x,y,w,h,0,0,TAU)
  g.fill()
}
function shadow(g,r,hover=0) {
  oval(g,r*.32,3+hover*.1,r*1.1,r*.48,'#29204352')
  oval(g,0,1,r*.87,r*.4,hover?'#1e193647':'#1e193697')
}
function line(g,color,w,x,y,u,v){
  g.strokeStyle=color
  g.lineWidth=w
  g.beginPath()
  g.moveTo(x,y)
  g.lineTo(u,v)
  g.stroke()
}
function beacon(g,x,y,r,color) {
  oval(g,x,y,2.1*r,2*r,color+'40')
  oval(g,x,y,r,r,color)
  oval(g,x-.18*r,y-.25*r,.38*r,.38*r,'#fffada')
}
export function icon(g,kind,x,y,size){
  g.save()
  g.translate(x,y)
  if(kind==='nail'){
    plate(g,'legs',0,size*.14,size*.72)
    plate(g,'drill',0,-size*.16,size)
  } else if (kind==='rotor'){
    plate(g,'rotor',0,size*.08,size*.84)
    g.scale(1,.58)
    plate(g,'blades',0,-size*.22,size,.5,.54)
  } else if (kind==='boss'){
    plate(g,'boss',0,0,size*.74)
    plate(g,'stamp',size*.28,-size*.08,size*.38,.17,.19)
  } else plate(g,kind,0,0,size)
  g.restore()
}
function nail(g,t,clock){
  const r=t.recoil||0
  const p=bearings(t,clock,t.status==='dry'?0:r>0?27:t.status==='cycling'?10:1)
  const idle=t.status==='idle'?.12*sin(clock*1.6+t.id):0
  const a=r>0?(p.heading=t.angle):steer(p,t.angle+idle,20)
  g.save()
  g.translate(-cos(a)*8,0)
  line(g,ink,6,0,-12,-cos(a)*(20+r*9),8)
  line(g,amber,2,0,-12,-cos(a)*(20+r*9),8)
  g.restore()
  plate(g,'legs',0,-8,44)
  g.save()
  g.translate(0,-25)
  g.scale(1,.82)
  g.rotate(a)
  if(cos(a)<0)g.scale(1,-1)
  g.translate(-6*r,0)
  g.strokeStyle=ink
  g.lineWidth=3
  g.beginPath()
  g.moveTo(-14,-4)
  g.quadraticCurveTo(-40+15*r,21-r*8,-7,26-r*8)
  g.stroke()
  plate(g,'drill',0,0,58,.38,.54)
  if(t.a){
    g.save()
    g.translate(-13,4)
    g.rotate(p.a*.57)
    plate(g,'wheel',0,0,t.a===1?18:24)
    g.restore()
    if(t.a===2)line(g,'#ffffdf',3,20,0,40,0)
  }
  if(t.b){
    plate(g,'clip',-12,12-r*4,20)
    if(t.b===2)plate(g,'clip',-12,-12+r*4,20)
  }
  // Chuck rings and machining flutes advance toward the barrel.
  for(let i=0;i<5;i++){
    const spin=p.a+TAU*i/5
    if(cos(spin)>0) line(g,'#fbd296',1,12,8*sin(spin),18,7*sin(spin))
  }
  g.restore()
}
function rotor(g,t,clock){
  plate(g,'rotor',0,-10,52)
  const speed=t.status==='dry'?.24:.55+(t.spin||0)*(10+3*(t.b||0))
  const p=bearings(t,clock,speed)
  if(t.b)plate(g,'coil',-18,0,t.b===1?20:29)
  g.save()
  g.translate(0,-22)
  g.scale(1,.64)
  g.rotate(p.a)
  plate(g,'blades',0,0,t.a?77:66,.5,.541)
  if(t.a)for(let i=0;i<3;i++){
    g.rotate(TAU/3)
    plate(g,'magnet',0,-28,t.a===2?18:12)
  }
  if(t.b===2){
    g.rotate(Math.PI/3)
    plate(g,'blades',0,0,49,.5,.541)
  }
  beacon(g,0,0,2,t.status==='dry'?red:t.spin?ice:amber)
  g.restore()
}
function home(g,t,clock) {
  shadow(g,26)
  if(t.kind==='nail') nail(g,t,clock)
  else if(t.kind==='rotor') rotor(g,t,clock)
  else if(t.kind==='jammer'){
    const beat=t.recoil*6
    plate(g,'jammer',0,-14,61)
    if(t.a)plate(g,'mixtape',0,-21,23)
    if(t.a===2)plate(g,'mixtape',0,-32,23)
    for (const i of [-1,1]){
      if(t.b)plate(g,'cone',i*20,-4,(t.b===1?17:23)+beat)
      else if(beat)oval(g,i*20,-4,beat,beat,'#ffecb3ac')
      const a=clock*3
      line(g,ice,1.3,i*4.3,-4,i*4.3+2*cos(a),-4+2*sin(a))
    }
  } else if(t.kind==='barcode'){
    const lift=t.recoil*4
    g.save()
    g.translate(0,-lift)
    plate(g,'barcode',0,-14,61)
    const sx=-9+9*sin(clock*4)
    line(g,'#ff8b89',2,sx,-28,sx+3,-22)
    if(t.a){
      plate(g,'seal',-17,-6+t.recoil*4,17)
      if(t.a===2)plate(g,'seal',-5,-11+t.recoil*5,15)
    }
    if(t.b){
      g.translate(11,-38)
      g.rotate(.22*sin(clock*3))
      plate(g,'dish',0,0,t.b===1?22:30)
    }
    g.restore()
  } else if(t.kind==='reel'){
    plate(g,'reel',0,-14,61)
    if(t.powered){
      const motor=bearings(t,clock,.7+t.load*.44)
      line(g,amber,2,6,-11,6+5*cos(motor.a),-11+5*sin(motor.a))
      beacon(g,6,-11,2+sin(clock*6)*.6,ice)
    }
    if(t.a)plate(g,'coil',-16,-29,t.a===1?24:33)
    if(t.b)plate(g,'split',13,-10,t.b===1?21:31)
  } else if(t.kind==='bank'){
    plate(g,'bank',0,-12,59)
    if(t.a)plate(g,'pack',-14,-12,t.a===1?20:28)
    if(t.b)plate(g,'split',12,-10,t.b===1?21:30)
    beacon(g,-17,-26,2,t.charge>=t.cap?ice:amber)
  }
  if(t.pack){
    g.fillStyle=ink
    g.fillRect(-3-t.pack*3,3,t.pack*6+5,14)
    for(let i=0;i<t.pack;i++){
      const x=-t.pack*3+i*6+1
      g.fillStyle=ice;g.fillRect(x,5,4,10)
      g.fillStyle='#fffee0';g.fillRect(x,4,4,2)
    }
  }
}
function friend(g,phase,clock,wonAt){
  g.save()
  g.translate(1040,685)
  shadow(g,45)
  const awake=phase==='won', time=clock-wonAt
  const lift=awake?Math.min(1,time*1.6):0
  if(awake){
    for(let i=0;i<12;i++){
      const a=i/12*TAU+clock*.33,r=54+sin(clock*4+i)*4
      line(g,i%2?amber:ice,3,r*cos(a),r*sin(a)-22,(r+10)*cos(a),(r+11)*sin(a)-22)
    }
    // Both arms telescope upwards and wave independently on waking.
    for(const dir of [-1,1]){
      const angle=lift*(1.9+.32*sin(time*6+dir))
      const x=dir*(31+sin(angle)*31), y=-12+cos(angle)*31
      line(g,ink,11,dir*22,-18,x,y)
      line(g,amber,6,dir*22,-18,x,y)
      g.save()
      g.translate(x,y)
      g.rotate(dir*(angle-Math.PI/2))
      plate(g,'magnet',0,-2,26,.5,.5)
      g.restore()
    }
    g.translate(0,-lift*(5+sin(clock*3)*3))
  }
  plate(g,'friend',0,-18,96)
  g.translate(-2,-32)
  for(const side of [-1,1]){
    const x=side*10
    if(awake&&time>.15&&time%3>.14){
      line(g,ice,6,x,-4*lift,x,3*lift)
      beacon(g,x,-3*lift,3,ice)
    }else if(phase==='lost'){
      line(g,red,2.1,x-3,-3,x+3,3)
      line(g,red,2.1,x-3,3,x+3,-3)
    }else{
      g.globalAlpha=.72+.27*sin(clock*1.9)
      line(g,ice,2,x-4,0,x+4,0)
    }
  }
  if(awake&&time>.45){
    g.beginPath()
    g.arc(0,3,5,.3,Math.PI-.3)
    g.strokeStyle=ice
    g.lineWidth=2
    g.stroke()
  }else if(phase==='live'||phase==='plan'){
    const z=(clock*.42)%1
    g.globalAlpha=Math.min(1,3*z,3-3*z)
    g.fillStyle='#ffffdb'
    g.strokeStyle=ink
    g.lineWidth=2.4
    g.font='italic 700 16px sans-serif'
    g.strokeText('z',33+z*13,-20-22*z)
    g.fillText('z',33+z*13,-20-22*z)
  }
  g.restore()
}

const sizes={screw:38,courier:43,hauler:52,medic:45,hover:46,scout:37,insulated:45,supervisor:54,boss:77}
function inspector(g,e,clock) {
  // Attach at the two red shoulder sockets, lose one counterweight at each break.
  for(const side of [-1,1]){
    g.save()
    g.scale(side,1)
    g.translate(29,-5)
    if(side===1){
      g.rotate(-.27+.25*sin(clock*3))
      plate(g,'stamp',0,0,42,.22,.21)
    }else if(e.stage<3){
      g.rotate(.25*sin(clock*2))
      plate(g,'coil',8,-3,27)
    }
    if(e.stage===1) plate(g,'wheel',1,0,17)
    else beacon(g,0,0,3,e.stage===3?red:amber)
    g.restore()
  }
  if(e.stage===3){
    line(g,red,2,-17,-24,8,-17)
    line(g,red,2,-4,-20,1,-29)
    beacon(g,0,-5,4+sin(clock*10),red)
  }
}
function factory(g,e,clock){
  const k=e.kind,w=sizes[k]
  const a=steer(bearings(e,clock,0),e.angle,23)-Math.PI/2
  const lift=k==='hover'?9+sin(clock*6)*2:0
  shadow(g,w*.45,lift)
  if(e.slow>0&&k!=='hover'){
    g.save()
    g.rotate(a)
    for(const dir of [-1,1]){
      const x=dir*w*.22
      const end=-w*(.68+.46*sin(e.travel*.04+dir))
      g.strokeStyle='#e6ff85'
      g.lineWidth=2
      g.beginPath()
      g.moveTo(x,4)
      g.quadraticCurveTo(x-3*dir,-7,x+2*dir,end)
      g.stroke()
      oval(g,x+dir*2,end,3,4,'#c7ff58bd')
    }
    g.restore()
  }
  g.translate(0,-lift-w*.125)
  // Wheeled machines steer with the tape. Tall heads balance upright on their castors.
  const caster=k==='screw'||k==='scout'||k==='medic'||k==='hover'||k==='boss'
  if(caster) g.rotate(.10*sin(a))
  else g.rotate(a)
  if(e.hit>0){
    g.translate(0,-e.hit*4)
    g.rotate(.13*e.hit*(e.id%2?1:-1))
  }
  if(k==='courier'){
    // Fold-out rear fins open for a sprint; braking retracts both.
    const sprint=e.travel%475<245&&!e.halt&&!e.slow
    for(const side of [-1,1]){
      g.save()
      g.scale(side,1)
      g.translate(10,-6)
      g.rotate(sprint?.62:.17)
      line(g,ink,6,0,0,0,-13)
      line(g,'#ff7b32',3,0,0,0,-14)
      g.restore()
    }
  }
  plate(g,k,0,0,w)
  if(e.hit>0){
    g.save()
    g.globalAlpha*=e.hit*.72
    plate(g,k+'Hit',0,0,w)
    g.restore()
  }
  if(k==='screw'){
    // A metal cross rotates inside the polished top rim.
    g.save()
    g.translate(0,-10)
    g.scale(1,.67)
    g.rotate(.06*e.travel)
    oval(g,0,0,9,9,'#d7c8df')
    line(g,ink,3.8,-7,0,7,0)
    line(g,ink,3.8,0,-7,0,7)
    g.restore()
  } else if(k==='hover'){
    g.strokeStyle='#9feaff'
    g.lineWidth=2
    g.beginPath()
    g.ellipse(0,15,16,5,0,clock*5,clock*5+2)
    g.stroke()
  } else if(k==='medic'){
    beacon(g,0,-18,e.cd<.35?3.5:2,'#90ff7b')
    for(const i of [-1,1]){
      line(g,ink,2.4,i*15,18,i*(16+3*sin(clock*4)),22)
    }
  } else if(k==='scout'){
    const x=3*sin(clock*4)
    oval(g,x,-10,3.1,3.1,ink)
    beacon(g,x,-10,2,ice)
  } else if(k==='boss'){
    inspector(g,e,clock)
  } else if(k==='supervisor'){
    beacon(g,0,-1,e.halt?4:2,red)
  } else if(k==='insulated'){
    for(let i=0;i<3;i++)beacon(g,i*4-4,14,1.5,ice)
  }
  // Individually moving tread marks tied to actual travel stop when the unit queues.
  if(k==='courier'||k==='hauler'||k==='boss'||k==='supervisor'){
    for(const side of [-1,1]){
      const x=w*side*(k==='courier'?.39:.35)
      for(let j=0;j<3;j++){
        const y=w*(.088+((e.travel/6+j)%3)*.10)
        line(g,'#b1b1d59d',1.25,x-w*.046,y,x+w*.046,y)
      }
    }
  }
  if(e.open>0){
    const y=k==='hauler'?-13:-7
    oval(g,0,y,8,7,ink)
    beacon(g,0,y,4+sin(clock*10),red)
    // Hinge and bright ceramic hatch
    line(g,ink,5,-8,y-4,-11,y-10)
    line(g,'#ffedcb',3,-7,y-4,-11,y-10)
    line(g,'#ffedcb',3,7,y-4,11,y-10)
  }
}

function device(g,t,clock){
  shadow(g,16)
  const k=t.kind, waiting=t.arm>0||t.reset>0
  if(k==='tape'){
    g.save()
    g.rotate(t.angle)
    const sag=t.reset>0?Math.min(1,t.reset/2)*10:0
    g.lineWidth=3
    g.strokeStyle=ink
    g.beginPath()
    g.moveTo(0,-26)
    g.quadraticCurveTo(sag*2,0,0,26)
    g.stroke()
    g.lineWidth=1.2
    g.strokeStyle=waiting?'#fe8064':'#ffce55'
    g.stroke()
    for(const dir of [-1,1])beacon(g,0,dir*26,2,waiting?red:amber)
    g.restore()
    plate(g,k,0,t.reset>3.7?-3:0,35)
    g.save()
    g.rotate(t.reset>3.7?(t.reset-3.7)*6:0)
    oval(g,0,0,8,8,ink)
    g.font='900 13px sans-serif'
    g.textAlign='center'
    g.textBaseline='middle'
    g.fillStyle=waiting?'#ffac72':'#fff'
    g.fillText(String(t.charges),0,1)
    g.restore()
  } else if(k==='mine'){
    plate(g,k,0,-2,34)
    if(t.optical)plate(g,'dish',-11,-9,16)
    beacon(g,0,-6,2+sin(clock*7),waiting?amber:red)
  } else if(k==='glue'){
    plate(g,k,0,13,35+1.6*sin(clock*6),.5,1)
    if(t.adhesive)beacon(g,8,-4,2,ice)
  } else{
    plate(g,k,0,0,32)
    const shine=clock%2
    if(shine<.3)line(g,'#fffada',2,-12+shine*59,-9,-8+shine*59,4)
  }
  if(waiting){
    g.strokeStyle=amber
    g.lineWidth=3
    g.beginPath()
    g.arc(0,0,18,-Math.PI/2,-Math.PI/2+TAU*(1-(t.reset>0?t.reset/4:t.arm/(k==='tape'?1:.8))))
    g.stroke()
  }
}


const productions=new WeakMap()
function beginFrame(s,clock){
  let state=productions.get(s)
  if(!state){
    state={seen:new WeakSet(),fx:[],wonAt:null}
    productions.set(s,state)
  }
  if(s.phase==='won'&&state.wonAt===null)state.wonAt=clock
  for(const event of s.events||[]){
    if(state.seen.has(event))continue
    state.seen.add(event)
    const {type,kind}=event
    if(type==='kill'&&kind==='boss'||type==='leak'||type==='break'||type==='surge'&&kind==='pack'){
      const cells=kind==='pack'&&s.towers.find(t=>t.x===event.x&&t.y===event.y)?.pack
      state.fx.push({...event,cells,start:clock})
    }
  }
  state.fx=state.fx.filter(event=>clock-event.start<(event.type==='kill'?2.9:event.type==='leak'?1.55:.64))
  return state
}
function vignette(g,event,clock){
  const u=clock-event.start
  g.save()
  if(event.type==='kill'){
    // The inspector rejects itself on a printed order at the crash site.
    g.translate(Math.max(69,Math.min(1130,event.x)),event.y-10)
    g.rotate(-.16)
    g.globalAlpha*=Math.min(1,(2.9-u)*2)
    g.fillStyle='#fffae3'
    g.fillRect(-57,-20,114,50)
    for(let i=0;i<20;i++)line(g,ink,1+i%3,-46+i*4.8,19,-46+i*4.8,27)
    if(u>.46){
      g.strokeStyle='#c83026'
      g.lineWidth=2.3
      g.strokeRect(-53,-17,106,32)
      g.fillStyle='#c83026'
      g.font='900 18px sans-serif'
      g.textAlign='center'
      g.textBaseline='middle'
      g.fillText('REJECTED',0,0)
    }
    const drop=Math.min(1,Math.abs(.46-u)*2.6)
    if(u<1)plate(g,'stamp',0,-2-drop*72,69,.67,.85)
  }else if(event.type==='leak'){
    const p=Math.min(1,u/1.55)
    g.translate(1040+p*p*218,660-p*140-27*sin(p*Math.PI))
    g.rotate(.20)
    const shift=sin(clock*18)
    line(g,ink,3,-7,-13,0,9)
    line(g,ink,3,7,-13,0,9)
    plate(g,'wheel',0,10,26)
    plate(g,'hover',0,-20,39)
    for(const dir of [-1,1])line(g,ice,2,dir*16,-20,dir*(25+shift*4),-20)
  }else{
    const p=u/.64
    g.translate(event.x+p*58,event.y-p*(1-p)*174)
    g.rotate(p*7)
    g.globalAlpha*=1-p
    if(event.cells){
      line(g,ink,8,0,-5,0,5)
      line(g,ice,4,0,-4,0,4)
    }else plate(g,event.type==='break'?'coil':'pack',0,0,24)
  }
  g.restore()
}
export function drawMachines(g,s,clock) {
  g.save()
  g.lineCap='round'
  const state=beginFrame(s,clock)
  for(const t of s.traps){
    g.save()
    g.translate(t.x,t.y)
    device(g,t,clock)
    g.restore()
  }
  const units=[...s.towers,...s.enemies].sort((a,b)=>a.y-b.y||a.id-b.id)
  for(const t of units){
    g.save()
    g.translate(t.x,t.y)
    if(sizes[t.kind]) factory(g,t,clock)
    else home(g,t,clock)
    g.restore()
  }
  friend(g,s.phase,clock,state.wonAt)
  for(const event of state.fx)vignette(g,event,clock)
  g.restore()
}

