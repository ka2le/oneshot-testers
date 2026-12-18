// Two quick throwers on the ridge, two moving flankers below them and
// a rotating rush. Each replacement waits for a position to open, so a
// strong volley earns a brief gap without emptying the next formation.
const {sin,cos,hypot,atan2,PI}=Math
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(x,hi))
const ease=u=>.5-.5*cos(PI*clamp(u,0,1))
const mirror=(x,side)=>side===1?x:480-x
const casts=[
  ['squirrel','squirrel','squirrel','squirrel'],
  ['robin','squirrel','hare','robin'],
  ['crow','robin','squirrel','crow'],
  ['crow','squirrel','robin','hare']
]
const chargeCast=[['squirrel'],['hare','squirrel'],['crow','hare'],['hare','crow','squirrel']]

function deploy(s,api,post,i){
  const cycle=post.round++
  const rush=i===4
  const side=rush?(cycle%2?1:-1):(i%2?-1:1)
  const ridge=i<2
  const pack=rush?chargeCast[s.scene]:casts[s.scene]
  const kind=pack[(cycle+(rush?0:i))%pack.length]
  const radius=rush?24:ridge?19:21
  const y=rush?378:ridge?104:275+42*((cycle+i)%2)
  const hp=(rush?12:ridge?8:9)+s.scene*2
  const a=api.spawn(kind,mirror(-36,side),y,radius,hp,{
    post:i,cycle,born:s.age,homeY:y,side,face:side,
    beat:0,mark:rush?1.63:1.28+((cycle+i)%3)*.153,
    style:rush?'rush':ridge?'quick':'cross'
  })
  post.id=a.id
  post.warned=false
}

// Anticipate crossings with the main cast. The nearer flankers give way
// to the creatures on the ridge, and all give way to an active charge.
function makeRoom(s,a){
  if(a.charging)return
  for(let pass=0;pass<6;pass++){
    let clear=true
    for(const other of s.animals){
      if(other===a||other.out||other.leave||other.post>a.post&&!other.charging)continue
      const dx=a.x-other.x,dy=a.y-other.y
      const stretch=other.kind==='sleigh'?1.58:1
      const gap=hypot(dx/stretch,dy)||.01
      const space=a.r+other.r+4-gap
      if(space>0){
        a.x+=dx/gap*space
        a.y=clamp(a.y+dy/gap*space,86,a.style==='rush'?401:371)
        clear=false
      }
    }
    if(clear)return
  }
}

function steerTo(a,x,y,dt){
  const d=hypot(x-a.x,y-a.y)||1
  const f=Math.min(1,dt*9,dt*215/d)
  a.x+=(clamp(x,27,453)-a.x)*f
  a.y+=(clamp(y,91,380)-a.y)*f
}
function crossing(a,x,y,dt){
  // Follow the entry/exit curve from the actual position after a detour.
  const f=Math.min(1,dt*640/(hypot(x-a.x,y-a.y)||1))
  a.x+=(x-a.x)*f
  a.y+=(y-a.y)*f
}

function runIn(s,a,api,t){
  const u=t-a.mark
  if(u<0){
    if(u>=-.86){
      if(a.goalX==null){
        a.goalX=s.player.x
        a.goalY=s.player.y
        api.sound('wind')
      }
      a.wind=1+u/.86
      a.aim=atan2(a.goalY-a.y,a.goalX-a.x)
      a.face=cos(a.aim)>0?1:-1
    }
    return
  }
  if(!a.charging){
    a.charging=true
    const angle=atan2(a.goalY-a.y,a.goalX-a.x)
    a.dx=cos(angle);a.dy=sin(angle)
    a.startX=a.x;a.startY=a.y
    const distance=hypot(a.goalX-a.x,a.goalY-a.y)
    const speed=clamp((distance-45)/.36,95,274+21*s.scene)
    a.duration=distance/speed
    a.speed=speed
    // The snow in front is the only dangerous part. A roller can clear it.
    api.toss(a.x+a.dx*27,a.y+a.dy*27,a.dx*speed,a.dy*speed,15,{charge:true})
  }
  const along=Math.min(u,a.duration)*a.speed
  const peel=ease((u-a.duration)/.88)
  a.x=(a.startX+a.dx*along)*(1-peel)+mirror(542,a.side)*peel
  a.y=a.startY+a.dy*along+peel*85-37*sin(peel*PI)
  a.peel=peel
  if(peel===1)a.leave=true
}

function volley(s,a,api,t){
  const quick=a.style==='quick'
  const wind=quick?.51:.66
  if(t<a.mark-wind)return
  if(!a.locked){
    a.locked=true
    a.goalX=s.player.x
    a.goalY=s.player.y
    a.multi=(a.cycle+a.beat+a.post)%3
  }
  a.wind=clamp(1+(t-a.mark)/wind,0,1)
  const y=a.y+10
  a.aim=atan2(a.goalY-y,a.goalX-a.x)
  a.face=cos(a.aim)>0?1:-1
  if(t<a.mark)return
  // Alternate a fast, aimed dart with a split that catches habitual sidesteps.
  // Lower flankers alternate slow fans and a pair crossing from the far side.
  const gates=s.boss && (s.scene===1 || s.scene===3)
  const offsets=gates?[0]:quick?(a.multi===1?[-49,49]:[0]):a.multi===2?[-64,64]:[-91,0,91]
  const speed=quick?238+17*s.scene:151+10*s.scene
  for(const offset of offsets){
    const targetX=clamp(a.goalX,offset?85:20,offset?395:460)+offset
    const theta=atan2(a.goalY-y,targetX-a.x)
    api.toss(a.x,y,cos(theta)*speed,sin(theta)*speed,9,{fast:quick})
  }
  a.locked=false
  a.beat++
  a.mark+=(quick?1.49:2.08)-.1*s.scene+.12*sin(2.4*a.beat+a.post)
}

function move(s,a,api,dt){
  const t=s.age-a.born,oldX=a.x,oldY=a.y
  const quick=a.style==='quick',rush=a.style==='rush'
  const width=rush?142+53*(a.cycle%3):quick?74:58
  const phase=a.cycle*2.7+a.post*1.3
  a.wind=0
  if(t<.68){
    crossing(a,mirror(-36+(width+36)*ease(t/.68),a.side),a.homeY-23*sin(PI*t/.68),dt)
  }else if(!rush && t>7.45){
    if(!a.exiting){a.exiting=true;a.exitX=a.x;a.exitY=a.y}
    const u=ease((t-7.45)/.72)
    crossing(a,a.exitX+(mirror(-42,a.side)-a.exitX)*u,a.exitY-46*u,dt)
    a.face=-a.side
    if(u>=1&&(a.x<=-30||a.x>=510||t>8.6))a.leave=true
  }else{
    if(!a.locked&&!a.charging&&(!rush||a.goalX==null)){
      const wander=rush?0:(quick?106:82)*(.5+.5*sin(2.01*t+phase))
      const y=rush?380:a.homeY+(quick?11:33)*sin(2.54*t+phase)
      steerTo(a,mirror(width+wander,a.side),y,dt)
    }
    if(rush&&a.y<378)a.y=Math.min(378,a.y+dt*320)
    makeRoom(s,a)
    if(rush)runIn(s,a,api,t)
    else volley(s,a,api,t)
  }
  if(t<.68||a.exiting)makeRoom(s,a)
  a.vx=(a.x-oldX)/dt
  a.vy=(a.y-oldY)/dt
}

export function reinforcements(s,dt,api){
  const w=s.wave
  if(!w.posts){
    const times=s.scene?[.08,.46,.91,1.77,2.52]:[.96,1.76,3.27,5.04,6.17]
    w.posts=times.map((at,i)=>({at:s.age>0?Math.max(at,s.age+.65+i*.37):at,round:0}))
  }
  for(const [i,post] of w.posts.entries()){
    if(post.id){
      const a=s.animals.find(b=>b.id===post.id)
      if(a&&!a.out&&!a.leave){
        move(s,a,api,dt)
        continue
      }
      post.id=0
      post.at=s.age+(i===4?2.45-.43*s.scene:1.01-.09*s.scene)+.24*sin(i+post.round)**2
    }
    if(s.age<post.at-.6)continue
    if(!post.warned){
      const side=i===4?(post.round%2?1:-1):(i%2?-1:1)
      api.warn(mirror(16,side),i===4?378:i<2?104:275+42*((post.round+i)%2),side>0?'right':'left')
      post.warned=true
    }
    if(s.age>=post.at)deploy(s,api,post,i)
  }
}

