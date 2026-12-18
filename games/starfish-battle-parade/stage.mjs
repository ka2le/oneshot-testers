import {reef, fighter} from './art.mjs'
import {perks,markets} from './content.mjs'
import {stats} from './combat.mjs'
import {kit,walkTime} from './run.mjs'
const clamp = (x,hi=1)=>Math.max(0,Math.min(hi,x))
const smooth=x=>clamp(x)**2*(3-2*clamp(x))
const pi=Math.PI, ink='#112e49', butter='#ffdf55', milk='#fffcde', cyan='#82fcff'
const hues={wave:cyan,pearl:'#ffe5fa',upper:butter,dart:'#9affd1',fifth:butter,bounce:'#e6abff',echo:'#e6abff',cleave:milk}
function label(c,txt,x,y,size,color=milk,rot=0){
  c.save()
  c.translate(x,y); c.rotate(rot)
  c.font=size+'px Lilita, sans-serif'
  c.textAlign='center'; c.textBaseline='middle'
  c.lineWidth=Math.max(3,size*.18); c.lineJoin='round'
  c.fillStyle=color; c.strokeStyle=ink
  c.strokeText(txt,0,1.5); c.strokeText(txt,0,0); c.fillText(txt,0,0)
  c.restore()
}
function burst(c,x,y,u,fill,m=9){
  c.beginPath()
  for(let i=0;i<m*2;i++) {
    const a=pi*i/m-.26, r=u*(i%2?.44:(.92+.19*Math.sin(i*12.23)))
    c.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r)
  }
  c.closePath()
  c.fillStyle=fill;c.fill()
}
function bubbles(c,x,y,u,p,m=7,color=cyan){
  if(p>1)return
  c.save()
  c.globalAlpha*=1-p
  c.strokeStyle=milk;c.lineWidth=u*.013
  c.fillStyle=color
  for(let i=0;i<m;i++){
    const a=2*pi*i/m,r=u*(.14+.24*(1-(1-p)**3))*(1+.2*Math.sin(i*4))
    c.beginPath()
    c.arc(x+r*Math.cos(a),y+r*Math.sin(a)-p*p*.34*u,u*(.018+(i%3)*.008),0,2*pi)
    c.fill();c.stroke()
  }
  c.restore()
}
function spell(c,e,a,b,u,age){
  const dart=e.type==='dart',id=e.source,hop=e.type==='bounce'
  const p=clamp(age/(dart?130:hop?120:125)), k=clamp(age/(hop?190:410))
  if(k===1 ||!a||!b)return
  const color=hues[id]||milk
  c.save()
  c.globalAlpha=clamp((1-k)*1.6)
  const x=a.x+(b.x-a.x)*p,y=a.y-a.s*.59+(b.y-b.s*.6-(a.y-a.s*.59))*p
  c.translate(x,y-(hop?u*.47*Math.sin(p*pi):0))
  const size=u*(hop?.63:1)
  c.scale(size/100,size/100)
  c.lineCap=c.lineJoin='round'; c.strokeStyle=ink
  c.lineWidth=2.4; c.fillStyle=color
  if(id==='wave'){
    c.translate(-25,-9)
    c.scale(1-k*.43,1-k*.43)
    c.beginPath()
    c.moveTo(-44,28); c.bezierCurveTo(8,21,5,-57,61,-22)
    c.bezierCurveTo(29,-35,31,16,63,13)
    c.bezierCurveTo(60,48,-10,49,-44,28)
    c.fillStyle='#22bbfc'; c.fill(); c.stroke()
    c.beginPath(); c.moveTo(-34,28); c.bezierCurveTo(8,21,5,-56,61,-22)
    c.strokeStyle=milk; c.lineWidth=6;c.stroke()
    c.beginPath();c.moveTo(20,0);c.bezierCurveTo(17,21,43,35,59,15)
    c.strokeStyle=cyan;c.lineWidth=5;c.stroke()
  } else if(dart){
    c.translate(0,-18*Math.sin(p*pi))
    c.beginPath();c.moveTo(-30,-6);c.lineTo(13,0);c.lineTo(-30,6);c.lineTo(-16,0);c.closePath();c.fill();c.stroke()
  } else if(id==='upper'||id==='fifth'){
    c.translate(0,(1-p)*(id==='upper'?52:-88))
    c.rotate(k*.9)
    burst(c,0,0,24,color,5)
    burst(c,0,0,15,milk,5)
    c.lineWidth=4;c.strokeStyle=milk
    c.beginPath();c.arc(0,2,31,-1,2.4);c.stroke()
  } else {
    c.strokeStyle=color;c.lineWidth=3.5
    c.beginPath();c.arc(0,0,10+32*k,0,pi*2);c.stroke()
    c.beginPath();c.arc(0,0,13*(1-k),0,pi*2);c.fill()
    c.fillStyle='white';c.beginPath();c.arc(-3,-5,4,0,pi*2);c.fill()
  }
  c.restore()
}
function impacts(c,r,actors,u,fast){
  const list=r.events
  const crits=list.filter(e=>e.type==='crit')
  const breaks=list.filter(e=>e.type==='break')
  const labels=[]
  // Multiple spells can land together. Keep each contact, combine the
  // numbers of simultaneous magic hits on one target into a single sum.
  for(const e of list){
    const age=r.t-e.at, b=actors[e.target], a=actors[e.actor]
    if(e.type==='cast'||e.type==='dart')spell(c,e,a,b,u,age)
    if(e.type==='bounce'){
      const prev=list.findLast(ev=>ev.id<e.id&&ev.source==='bounce'&&ev.type==='damage')
      spell(c,e,actors[prev?.target]||a,b,u,age)
    }
    if(!b||age<0||age>(fast?680:900))continue
    const damage=e.type==='damage', heal=e.type==='heal'
    if(!damage&&!heal)continue
    const critical=crits.some(k=>k.id===e.cause)
    const crack=breaks.some(k=>k.cause===e.id)
    const dir=b.hero?1:-1
    const contact=b.x+dir*b.s*.32
    const lowPunch=e.source==='punch'&&a?.hero&&list.some(l=>l.root===e.root&&l.type==='land'&&l.amount%2)
    const eye=lowPunch?a.y-a.s*.37:b.y-b.s*.54
    const tone=heal?'#affb78':critical?butter:e.source==='thorns'?'#ff88ac':!e.amount?cyan:hues[e.source]||(b.hero?'#ff9672':milk)
    const multi=damage&&e.source!=='punch'&&e.source!=='dart'&&e.source!=='thorns'
    const merged=multi&&labels.find(l=>l.multi&&l.b===b&&l.age===age)
    if(merged&&!crack&&!merged.crack){merged.amount+=e.amount;merged.absorbed+=e.absorbed;continue}
    if(age<150 && damage && e.source!=='thorns'){
      c.save()
      c.globalAlpha=clamp(1-age/150)
      burst(c,contact,eye,b.s*(critical||crack?.48:.31),tone)
      burst(c,contact,eye,b.s*.18,'white',6);c.restore()
    }
    if(!fast||critical||crack||heal)bubbles(c,contact,eye,b.s,age/445,crack?12:5,tone)
    if(!e.amount&&!e.absorbed)continue
    labels.push({b,dir,age,tone,heal,multi,crack,critical,source:e.source,amount:e.amount,absorbed:e.absorbed})
  }
  const slots=[], width=c.canvas.clientWidth
  const headroom=c.canvas.clientHeight*(width<640?.32:.22)
  for(const l of labels.reverse()){
    const {b,dir,age,tone,heal,critical,crack,amount,source,absorbed}=l
    const p=age/(fast?680:900)
    const sz=Math.max(16,Math.min(34,u*.115))*(critical?1.12:1)
    const lane=heal?-1:source==='punch'?0:source==='dart'?2:1
    const word=crack?'Break!':(critical?'Crit! ':'')+(heal?'+':source==='thorns'?'Thorns −':b.hero?'−':'')+(amount||absorbed)+(absorbed&&!amount?' ◈':'')
    const half=word.length*sz*.28+5
    let x=Math.max(half,Math.min(width-half,b.x+dir*b.s*(.18-lane*.32+p*.12)))
    let y=b.y-b.s*(1.02+.31*p)-sz*(lane?.55:.1)-5*Math.sin(p*pi)
    for(const slot of slots){
      if(Math.abs(x-slot.x)<half+slot.half&&Math.abs(y-slot.y)<sz*1.14) y=slot.y-sz*1.14
    }
    if(y<headroom){
      // A late burst can fill the space above a crown. Use the outer
      // shoulder before yielding space to the phase warning.
      if(p>.42)continue
      x=Math.max(half,Math.min(width-half,b.x-dir*b.s*.47))
      y=Math.max(headroom,b.y-b.s*.9)
      if(slots.some(slot=>Math.abs(x-slot.x)<half+slot.half&&Math.abs(y-slot.y)<sz*1.12))continue
    }
    slots.push({x,y,half})
    c.save();c.globalAlpha=clamp((1-p)*2.5)
    label(c,word,x,y,sz*(1+.11*Math.sin(pi*clamp(age/180))),tone,dir*.072)
    c.restore()
  }
}
function confetti(c,w,h,t){
  for(let i=0;i<88;i++){
    const z=(t*(.00026+i%5*.00005)+Math.sin(i*8)*5)%1
    c.save()
    c.translate((i*.618%1)*w+30*Math.sin(i+t/580),z*h)
    c.rotate(i+t/390)
    c.fillStyle=[butter,milk,'#ff746f',cyan][i%4]
    c.fillRect(-3,-6,7,12*Math.cos(i+t/165));c.restore()
  }
}
export function stage(canvas){
  const c=canvas.getContext('2d',{alpha:false})
  let lastFloor, lastSize, lastW
  return function paint(s,view,now,dt,ledge,reduce){
    const r=s.run, title=!r, choice=r?.state==='choice', result=r?.state==='result'
    const gym=view==='gym'
    const w=canvas.clientWidth,h=canvas.clientHeight, dpr=Math.min(devicePixelRatio,2,2400/w)
    if(!w||!h)return
    if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
      canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)
    }
    c.setTransform(dpr,0,0,dpr,0,0)
    const t=gym||result||title?now:r.t
    const side=choice && h<=560 && w>h*1.18
    const compact=h<=560&&w>h*1.18
    const wideGym=gym&&(compact||w>820&&w>h)
    const stageW=wideGym?w*(compact?.34:.37):side?w*.50:w
    const narrow=w<=820&&!compact||w<=h
    const n=r?.n||1, zone=Math.floor((n-1)/10)
    const won=r?.wins===30, ko=r?.state==='ko'
    const victory=won&&(ko||result)
    const f=r?.f, walk=r?.state==='walk'
    const actors={}, enemies=title?[{kind:'crab',name:'Lefty',id:'e0',hp:36}]:f.enemies
    const pack=enemies.length, boss=n===30
    let floor=title?h*(narrow?.66:.749):choice?side?h*.73:Math.max(h*.275,Math.min(h*.71,ledge-9)):h*(narrow?.64:.715)
    if(gym)floor=h*(wideGym?.70:.225)
    if(result&&!gym)floor=h*.52
    const room=choice?(floor-(side?128:narrow?166:133))*.95:h*.365
    let u=gym?Math.min(stageW*.59,h*(wideGym?.39:.18)):Math.min(stageW*(title?.41:pack>1?.316:.38),room,h*(title?.346:choice?.304:.365))
    if(result&&!gym)u=Math.min(h*.255,w*.43)
    u=Math.max(57,u)
    const ease=(!lastW||lastW!==w||gym||result||reduce)?1:1-Math.exp(-dt/91)
    lastW=w
    floor=lastFloor=lastFloor===undefined?floor:lastFloor+(floor-lastFloor)*ease
    u=lastSize=lastSize===undefined?u:lastSize+(u-lastSize)*ease
    const gap=Math.min(stageW*(pack>1?.355:.49),u*(title?1.35:1.28))
    const center=stageW/2-(pack-1)*Math.min(u*.135,stageW*.049)
    const hx=gym?stageW*.49:result?stageW*(won?.5:.29):center-gap/2
    const stepDur=walkTime(n)
    const arrive=walk?smooth(r.elapsed/(stepDur*.79)):1
    const stride=walk?Math.sin(arrive*pi):0
    const hro=f?.hero
    actors.hero={x:hx-stride*u*.1,y:floor,s:u,hero:true}
    for(const [i,e] of enemies.entries()){
      const distance=pack>1?Math.min(u*.626,stageW*.159):0
      const x=center+gap/2+i*distance+(walk&&!r.picked&&n>1?(1-arrive)*(stageW*.53):0)
      actors[e.id]={x,y:floor-(i%2)*u*.064,s:u*(boss?1.12:pack===3?.64:pack===2?.77:title?.94:1)}
    }
    const active=enemies.find(e=>e.hp>0)||enemies.at(-1)
    const heroNow=stats(kit(s))
    function pose(e,hero=false){
      const a=actors[e.id]
      const last=type=>r?.events.findLast(ev=>ev.type===type&&(type==='land'?ev.actor:ev.target)===e.id)
      const event=last('land'),damage=last('damage'),defeat=last('defeat')
      const target=hero?(actors[event?.target]||actors[active.id]):actors.hero
      const base=hero?1:-1, speed=heroNow.interval
      const ago=event?r.t-event.at:Infinity
      const cycle=gym?(now%speed):((t+(hero?0:860))%2520)
      const spar=(gym||choice||title)&&hero
      const shadow=spar?(gym?speed:2520)-cycle:Infinity
      const til=spar?shadow:r?.state==='fight'&&e.hp>0?e.next-f.time:Infinity
      const prep=Math.min(e.kind==='champ'&&f.phase===3?670:297,(gym?speed:e.interval||1000)*.43)
      const wind=clamp(1-til/prep)*(1-smooth(1-til/85))
      const age=spar?cycle:ago
      const hurt=!gym&&damage?clamp(1-(r.t-damage.at)/240):0
      const dead=!gym&&e.hp<=0?smooth((defeat?r.t-defeat.at:600)/555):0
      const ext=age<62?1:1-smooth((age-62)/165)
      const hit=Math.max(ext,smooth(1-til/78))*(spar?.86:1)
      const victim=age<225?target:hero?actors[active.id]:actors.hero
      const reach=spar?u*(gym?.89:.72):Math.abs(victim.x-a.x)-victim.s*.24
      const swings=spar?Math.floor(t/(gym?speed:2520)):e.landed||0
      const alt=(swings+Number(til<prep))%2===1
      const proud=(hero&&((ko&&e.hp>0)||title||victory||gym||n>8))||(!hero&&e.hp>0&&ko)
      return {id:e.id,name:e.name,kind:hero?'hero':e.kind,t,x:a.x+base*(hit*.045-hurt*.067)*a.s,y:a.y,size:a.s,reach:Math.max(a.s*.5,reach),
        walk:stride,wind,hit,hurt,dead,panic:e.hp<e.maxHp*.25&&e.hp>0&&!gym,proud,guard:gym?0:e.guard/Math.max(1,e.maxGuard)||0,phase:f?.phase||1,alt}
    }
    const heroPose=pose(hro||{id:'hero',hp:100},true)
    heroPose.style=gym?s.style:r?.build.style||'basic'
    if(victory&&!gym){
      heroPose.guard=0
      heroPose.panic=false
      heroPose.cheer=result?1:smooth((r.elapsed-500)/410)
    }
    const others=enemies.map(e=>pose(e))
    const heavy=Math.max(heroPose.wind,...others.map(a=>a.wind))
    const bell=walk?clamp(1-Math.abs(r.elapsed-stepDur+280)/240):r?.state==='fight'?clamp(1-r.elapsed/180):0
    const shake=reduce||!r||gym?0:r.events.reduce((v,e)=>['break','crit','phase'].includes(e.type)?Math.max(v,clamp(1-(r.t-e.at)/180)):v,0)
    c.save()
    if(shake){c.translate(Math.sin(t*.19)*4*shake,Math.cos(t*.112)*3*shake);c.scale(1.006,1.006)}
    reef(c,{w,h,t,floor,size:u,market:choice&&markets.includes(r.wins),zone:gym?0:zone,scroll:gym?0:(r?.scroll||0)*u*1.25,heavy,n:gym?1:n,bell})
    if(!gym&&(!result||!won)){
      for(const a of others.reverse().sort((a,b)=>a.hit-b.hit)) fighter(c,a)
    }
    if(victory&&result&&!gym){
      c.save()
      c.translate(hx,floor-u*.55)
      c.rotate(reduce?0:t*.00018)
      const glow=c.createRadialGradient(0,0,0,0,0,u*1.35)
      glow.addColorStop(0,'#fff180cf')
      glow.addColorStop(1,'#ffdd5500')
      c.fillStyle=glow
      for(let i=0;i<16;i++){
        c.rotate(pi/8);c.beginPath()
        c.moveTo(0,0);c.lineTo(u*1.38,u*.11);c.lineTo(u*1.38,-u*.11);c.fill()
      }
      c.restore()
    }
    fighter(c,heroPose)
    if(r&&!gym&&!result){
      if(pack>1&&!choice)for(const e of enemies){
        if(!e.hp)continue
        const a=actors[e.id], b=Math.max(30,a.s*.64), x=a.x-b/2,y=a.y+5
        c.fillStyle=ink;c.fillRect(x-2,y-2,b+4,10)
        c.fillStyle='#ff887c';c.fillRect(x,y,b*e.hp/e.maxHp,6)
        if(e.guard){c.fillStyle=cyan;c.fillRect(x,y,b*e.guard/e.maxGuard,3)}
      }
      impacts(c,r,actors,u,s.speed>1||hro.interval<600)
      if(ko&&r.elapsed>220){
        const knockout=r.f.outcome==='win'
        const spot=knockout?actors[active.id]:actors.hero
        const p=clamp((r.elapsed-220)/225)
        const anchor=clamp(spot.x-u*.52,stageW-u*1.04)+u*.52
        label(c,won?'CHAMPION!':'K.O.!',won?stageW/2:anchor,floor-spot.s*.74,Math.min(70,u*.34)*(1+.22*Math.sin(p*pi)),butter,-.127)
        if(knockout&&r.recovered&&r.elapsed>430)label(c,'+'+r.recovered+' HP',hx,floor-u*.97,Math.min(38,u*.18),'#aaff97',-.12)
      }
      if(walk&&r.picked&&r.elapsed<1000){
        c.save();c.globalAlpha=clamp((1000-r.elapsed)/310)
        label(c,perks[r.picked].name+'!',Math.max(hx,Math.min(w*.33,116)),floor-u*1.05,Math.max(19,Math.min(u*.13,w*.05)),butter,-.057)
        bubbles(c,hx,floor-u*.55,u*1.5,clamp(r.elapsed/880),12,butter)
        c.restore()
      }
    }
    if(victory&&!gym&&!reduce)confetti(c,w,h,t)
    c.restore()
  }
}
