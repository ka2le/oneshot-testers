export const step = 1 / 120
export const core = 9
export const speed = 298
export const scenes = ['Lantern Lane', 'Pear Orchard', 'Frozen Pond', 'Bell Square']
export const clamp = (x, min, max) => Math.min(max, Math.max(min, x))
const countDown = (x, delta = step) => Math.max(0, x - delta)
const dist = (a,b) => Math.hypot(a.x-b.x, a.y-b.y)
const stats = () => ({hits:0, scoops:0, caught:0, grazes:0, puffs:0, volleys:0})

function freshPlayer(layers = 2){
  return {x:240,y:685,vx:0,vy:0,layers,pine:false,mint:false,bell:false,immune:0,kick:0,grow:0,
          cooldown:.05,drum:0,roll:0}
}

export function start(scene=0, checkpoint){
  const player=freshPlayer()
  if(checkpoint) Object.assign(player,checkpoint.gear)
  return {
    player, scene, age:0, time:checkpoint?.time || 0, mode:'fight', elapsed:0,
    score:checkpoint?.score || 0, stats:{...(checkpoint?.stats || stats())},
    animals:[], shots:[], bullets:[], drops:[], warnings:[], nextId:1, checkpoint,
    tree:0, boss:false, cue:0, helpIn:0
  }
}
function checkpoint(s){
  const {layers,pine,mint,bell} = s.player
  return {score:s.score,stats:{...s.stats},time:s.time,gear:{layers:Math.max(2,layers),pine,mint,bell}}
}
export function retry(s){
  const res=start(s.scene,s.checkpoint)
  res.player.immune=2.2
  return res
}
export function input(){
  return {keys:new Set(),dx:0,dy:0}
}
export function steer(p,u){
  const has=(a,b)=>u.keys.has(a)||u.keys.has(b)
  const x = has('arrowright','d') - has('arrowleft','a')
  const y = has('arrowdown','s') - has('arrowup','w')
  const stride = speed*step/(Math.hypot(x,y)||1)
  const dx = x*stride + u.dx, dy = y*stride + u.dy
  u.dx=u.dy=0
  const px=p.x,py=p.y
  p.prevX=px;p.prevY=py
  p.x=clamp(px+dx,20,460)
  p.y=clamp(py+dy,462,792)
  p.vx=clamp(p.vx*.896+(p.x-px)*.104/step,-390,390)
  p.vy=clamp(p.vy*.896+(p.y-py)*.104/step,-390,390)
}

// Project the relative path onto the core. Even the fastest flick is
// accounted for in full on the next step, with no slide after release.
function closest(p,q,fromX,fromY){
  const x=p.prevX-fromX,y=p.prevY-fromY
  const dx=p.x-q.x-x,dy=p.y-q.y-y
  const t=clamp(-(x*dx+y*dy)/(dx*dx+dy*dy||1),0,1)
  return Math.hypot(x+t*dx,y+t*dy)
}
// Trace only the first puff that would hit if the snowman held still. Use
// the same swept core, turning arcs and roller timing as the actual fight.
export function nextThreat(s){
  const p=s.player
  if(p.immune>0 || !s.bullets.length)return null
  const held={x:p.x,y:p.y,prevX:p.x,prevY:p.y}
  const roller=s.shots.find(q=>q.kind==='roll')
  let first=null,limit=96
  for(const b of s.bullets){
    if(b.delay>0 || b.gone || b.y>p.y+b.r+core)continue
    const q={x:b.x,y:b.y}
    let vx=b.vx,vy=b.vy
    if(p.y-q.y>vy*step*limit+Math.max(0,b.ay||0)+b.r+core)continue
    for(let i=1;i<=limit;i++){
      const x=q.x,y=q.y,t=i*step
      if(b.life && b.age+t>b.life)break
      if(roller && Math.hypot(roller.x-x,roller.y+roller.vy*t-y)<roller.r+b.r+3)break
      vx+=(b.ax||0)*step;vy+=(b.ay||0)*step
      q.x+=vx*step;q.y+=vy*step
      if(q.x< -70 || q.x>550 || q.y>p.y+b.r+core+vy*step)break
      if(closest(held,q,x,y)<=b.r+core){
        first={b,t,x:q.x,y:q.y}
        limit=i-1
        break
      }
    }
  }
  return first
}
export function makeAPI(s,fx){
  return {
    spawn(kind,x,y,r,hp,extras={}){
      const a={kind,x,y,r,hp,id:s.nextId++,maxHp:hp,vx:0,vy:0,wind:0,hit:0,out:0,shake:0,face:x<240?1:-1,hop:0,...extras}
      s.animals.push(a)
      if(a.boss && !s.boss){s.boss=true; s.cue=1.6;fx('scene')}
      return a
    },
    toss(x,y,vx,vy,r=9,extras={}){
      const b={x,y,vx,vy,r,age:0,...extras}
      s.bullets.push(b)
      fx('throw',0,b)
      return b
    },
    drop(kind,x,y){
      const d={x:clamp(x,30,450),y,kind,age:0,origin:clamp(x,30,450)}
      s.drops.push(d)
      return d
    },
    warn(x,y,dir){s.warnings.push({x,y,dir,life:.84})},
    sound:fx,
    puff(a){
      if(a.out)return
      a.out=.001
      a.wind=0
      a.retreat=a.x<240?-1:1
      a.fromX=a.x;a.fromY=a.y
      fx('poof',0,a)
    },
    next(){
      if(s.mode!=='fight')return
      s.mode=s.scene===3?'midnight':'travel'
      s.elapsed=0
      const sleigh=s.animals.find(a=>a.kind==='sleigh')
      s.sleigh={x:sleigh?.x??240,y:sleigh?.y??216}
      s.animals=[];s.bullets=[];s.shots=[];s.warnings=[]
      s.score+=s.player.layers*250
      fx(s.scene===3?'midnight':'scene')
    }
  }
}

function fire(s,fx){
  const p=s.player
  p.cooldown-=step
  if(p.cooldown>1e-8)return
  p.kick=1
  const n=++p.drum
  p.cooldown+=1/(5.2+.63*(p.layers-1))
  s.stats.volleys++
  function shot(dx,vx,vy,r,kind='snow',side=0){
    if(s.shots.length>=88)return
    s.shots.push({x:p.x+dx,y:p.y-22,vx,vy,r,kind,age:0,side,origin:p.x})
  }
  if(p.layers===1 || p.layers===2 && n%3){
    shot(0,0,-485,5)
  }else if(p.layers===3 || p.layers===2 || n%2){
    for(const side of [-1,1])shot(side*7,side*7,-485,5)
  }else{
    shot(0,0,-495,5)
    for(const side of [-1,1])shot(side*14,side*17,-465,5)
  }
  if(p.pine && n%2===0)for(const side of [-1,1]){
    shot(side*10,side*142,-435,5,'pine')
    if(p.layers>=3)shot(side*12,side*243,-385,4.6,'pine')
  }
  if(p.mint && n%3===1)for(const side of [-1,1])shot(side*24,0,-388,5.6,'mint',side)
  if(p.bell && p.roll<=0){
    p.roll=3.45
    shot(0,0,-294,19,'roll')
    fx('roll')
  }
  fx('shot')
}

function flyShots(s,api,fx){
  s.shots=s.shots.filter(q=>{
    q.age+=step
    q.x+=q.vx*step
    q.y+=q.vy*step
    if(q.kind==='mint')q.x=q.origin+q.side*(24+q.age*26)*Math.cos(q.age*12)
    if(q.y<-25 || q.x<-25 || q.x>505)return false
    const roll=q.kind==='roll'
    if(roll)for(const b of s.bullets){
      if(!b.delay && !b.gone && dist(b,q)<q.r+b.r+3){b.gone=true;fx('crush',0,b)}
    }
    for(const a of s.animals){
      if(a.leave || a.out || a.hp<=0 || a.y<-a.r*.45 || a.x<-a.r*.35 || a.x>480+a.r*.35)continue
      if(a.kind==='sleigh' ?
        Math.hypot((a.x-q.x)/1.48,a.y-q.y)>a.r+q.r :
        dist(a,q)>a.r+q.r) continue
      if(roll){
        q.struck??=[]
        if(q.struck.includes(a.id))continue
        q.struck.push(a.id)
      }
      a.hit=1
      a.hp-=roll?4:1
      fx('hit',0,q)
      s.score+=5
      if(a.hp<=0 && a.boss && !a.lastPhase)a.hp=0
      else if(a.hp<=0){
        api.puff(a)
        s.stats.puffs++
        s.score+=a.boss?500:60
      }
      if(!roll)return false
    }
    return true
  })
}

function catchDrop(s,d,fx){
  const p=s.player
  const scoop=d.kind==='scoop'
  const repeat=scoop?p.layers===4:p[d.kind]
  s.stats.caught++
  s.score+=repeat?250:100
  if(scoop){
    s.stats.scoops++
    p.layers=Math.min(4,p.layers+1)
    p.grow=1
    fx('layer',p.layers,p)
  }else{
    p[d.kind]=true
    if(d.kind==='bell')p.roll=0
    fx('catch',0,d)
  }
  if(repeat){
    // A duplicate is worth chasing into a pattern. Open a small way out.
    for(const b of s.bullets)if(!b.delay && dist(p,b)<98){b.gone=true;fx('crush',0,b)}
  }
  fx('prize',repeat?1:0,d)
}
function fall(s,fx){
  s.drops=s.drops.filter(d=>{
    const x=d.x,y=d.y
    d.age+=step
    d.x=d.origin+Math.sin(d.age*2.35)*11
    d.y+=94*step
    if(closest(s.player,d,x,y)<=34){catchDrop(s,d,fx);return false}
    return d.y<883
  })
}
function hit(s,fx){
  const p=s.player
  s.stats.hits++
  p.immune=2.05
  fx('hurt',0,p)
  if(--p.layers===0){
    s.mode='tumble'
    s.elapsed=0
    s.shots=[];s.bullets=[];s.drops=[];s.animals=[];s.warnings=[]
    p.vx=0;p.vy=0
    fx('tumble')
  }else{
    for(const b of s.bullets)if(dist(p,b)<76)b.gone=true
    if(p.layers===1)s.helpIn=1.35
  }
}
function incoming(s,fx){
  const p=s.player
  for(const b of s.bullets){
    if(b.gone)continue
    if(b.delay>0){b.delay=countDown(b.delay);continue}
    const x=b.x,y=b.y
    b.age+=step
    b.vx+=(b.ax||0)*step;b.vy+=(b.ay||0)*step
    b.x+=b.vx*step;b.y+=b.vy*step
    if(b.x<-70 || b.x>550 || b.y>910 || b.y<-80 || b.life && b.age>b.life){b.gone=true;continue}
    if(p.immune>0)continue
    const gap=closest(p,b,x,y)-b.r-core
    if(gap<=0){
      b.gone=true
      hit(s,fx)
      if(!p.layers)return
    }else if(!b.grazed){
      if(gap<=12)b.close=true
      else if(b.close){
        b.grazed=true
        s.stats.grazes++
        s.score+=25
        fx('graze',0,p)
      }
    }
  }
  s.bullets=s.bullets.filter(b=>!b.gone)
}
function retire(a,fx){
  if(a.out){
    a.out+=step/.96
    const u=a.out
    a.x=a.fromX+a.retreat*(u*u*340)
    const wing=a.kind==='robin'||a.kind==='crow'||a.kind==='thief'
    a.y=a.fromY+(wing?-340*u*u:105*u-53*Math.abs(Math.sin(u*6.28)))
  }
  if(a.shake>=1)fx('shake',0,a)
  a.shake=countDown(a.shake,step*2.3)
  a.hit=countDown(a.hit,step*9)
  return !a.leave && a.out<1
}
export function tick(s,u,stepWaves,fx=()=>{}){
  if(s.mode==='retry' || s.mode==='portrait')return
  s.elapsed+=step
  if(s.mode==='tumble'){
    if(s.elapsed>=1.94 && s.elapsed<1.94+step)fx('rebuild')
    if(s.elapsed>=2.8)s.mode='retry'
    return
  }
  s.time+=step
  const p=s.player
  p.grow=countDown(p.grow,step*2.4);p.kick=countDown(p.kick,step*8)
  p.immune=countDown(p.immune);p.roll=countDown(p.roll)
  if(s.mode==='midnight'){
    s.tree=1
    if(s.elapsed>=4.8)s.mode='portrait'
    return
  }
  steer(p,u)
  if(s.mode==='travel'){
    fall(s,fx)
    if(s.elapsed>=2.4){
      const next=start(s.scene+1,checkpoint(s))
      next.player=p
      next.player.immune=1.1
      delete s.wave
      Object.assign(s,next)
    }
    return
  }
  s.animals=s.animals.filter(a=>retire(a,fx))
  s.cue=countDown(s.cue)
  s.warnings=s.warnings.filter(w=>(w.life-=step)>0)
  const api=makeAPI(s,fx)
  stepWaves(s,step,api)
  s.age+=step
  if(s.mode!=='fight')return
  if(s.helpIn>0 && (s.helpIn-=step)<=0 && p.layers===1 && !s.drops.some(d=>d.kind==='scoop' && d.y<p.y+50)){
    api.drop('scoop',clamp(p.x,70,410),260)
  }
  if(s.scene===3)s.tree=Math.min(1,.08+s.age/151+s.stats.puffs*.0003)
  fire(s,fx)
  flyShots(s,api,fx)
  fall(s,fx)
  incoming(s,fx)
}


