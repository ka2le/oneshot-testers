import {reinforcements} from './reinforcements.js'

// The score is in seconds. Each scene rehearses its rival's gestures with a
// smaller cast. Crossing a checkpoint always gives the same opening phrase.
const rivalAt = 98
const { sin, cos, PI, atan2 } = Math
const cap = (x,lo,hi) => Math.min(hi,Math.max(lo,x))
const unit = x => cap(x,0,1)
const ease = x => (1-cos(unit(x)*PI))*.5
const mix = (a,b,u) => a+(b-a)*u
const mirror = (x,side) => side>0 ? x : 480-x

function score(scene){
  const events=[]
  const event=(at,kind,data)=>events.push({at,kind,...data})
  const signal=(at,x,y,dir)=>event(at-.64,'signal',{x,y,dir})
  function nut(at,side,y,style='tap'){
    if(at>0)signal(at,mirror(16,side),y,side===1?'right':'left')
    event(at,'squirrel',{side,y,style})
  }
  function line(at,y,xs,count=3,stagger=.36){
    for(const [i,x] of xs.entries()){
      signal(at+.14*i,x,84,'down')
      event(at+.14*i,'robin',{x,y,count,line:at,lag:i*(stagger-.14)})
    }
  }
  function bounce(at,side,y=287){
    signal(at,mirror(16,side),y-42,side===1?'right':'left')
    event(at,'hare',{side,y})
  }
  function flight(at,side,n=3,y=151,returning=true){
    signal(at,mirror(16,side),y,side===1?'right':'left')
    for(let i=0;i<n;i++)event(at+.54*i,'crow',{side,y:y+i*57,slot:i,returning})
  }
  function prizes(kind,marks){
    for(const [at,x] of marks)event(at,'gift',{prize:kind,x})
  }

  if(scene===0){
    // Leave the first catch quiet. Each zigzag pauses just before the throw.
    nut(0,1,196,'first')
    nut(6.6,-1,228)
    nut(11,1,162)
    nut(15.7,-1,249,'double')
    nut(21.3,1,177)
    nut(23,-1,310)
    nut(28.7,-1,207,'turn')
    nut(34.8,1,241,'double')
    nut(36.8,1,142)
    nut(42.4,-1,180,'turn')
    nut(44,1,303)
    nut(49.8,1,231,'turn')
    nut(51.5,-1,149,'double')
    nut(57.5,-1,291)
    nut(57.5,1,172)
    nut(63.5,1,205,'double')
    nut(66.1,1,318)
    nut(70.4,-1,138,'turn')
    nut(72.5,1,254,'double')
    nut(78.1,-1,290,'turn')
    nut(79.4,-1,166,'double')
    nut(86.25,1,162,'double')
    nut(86.7,-1,291,'double')
    nut(89,1,208)
    prizes('scoop',[[4,292],[15,111],[29,344],[42,147],[57,252],[71,350],[85,112],[94,232]])
    prizes('pine',[[20,383],[49,59],[78,291]])
    prizes('mint',[[34,188],[62,404],[91,167]])
  }

  if(scene===1){
    // A single wire, a duet, then counterpoint from the trunks underneath.
    line(1,182,[240],5)
    line(7.5,172,[122,358],3,.68)
    line(14,167,[82,238,394],3,.49)
    nut(16,-1,306)
    line(21.2,173,[168,328],5,.95)
    nut(24.3,1,317,'turn')
    bounce(29.8,-1,316)
    bounce(35.4,1,223)
    line(36.7,148,[88,392],3,.85)
    nut(41.8,-1,280,'double')
    line(43.2,146,[136,303],5,1.3)
    bounce(49,1,316)
    bounce(50.7,-1,236)
    line(56.4,155,[68,182,298,412],3,.36)
    nut(58.5,-1,308,'turn')
    bounce(64.1,-1)
    line(65.5,140,[121,359],5,.6)
    nut(71.3,1,182,'double')
    bounce(72.2,-1,319)
    line(77.8,160,[241],7)
    bounce(80,-1,352)
    line(85.6,154,[94,385],3,1.2)
    bounce(87.2,1,279)
    nut(89.3,-1,353,'double')
    prizes('scoop',[[2,243],[14,312],[28,114],[42,271],[53,376],[68,149],[80,338],[94,240]])
    prizes('mint',[[7,67],[58,305],[86,178]])
    prizes('pine',[[20,391],[46,123],[73,268]])
    prizes('bell',[[33,200],[63,423],[90,64]])
  }

  if(scene===2){
    // One bank, its mirror, then arcs from both sides at different heights.
    flight(1.3,1,2)
    flight(8.7,-1,3)
    flight(16.6,1,4,126)
    flight(24.1,-1,2,132,false)
    flight(25.5,1,2,246,false)
    line(30.3,139,[90,390],3,.7)
    flight(31.3,-1,2,220)
    flight(38.5,1,3,113)
    nut(40.9,-1,337,'double')
    flight(46,-1,4,129)
    flight(54.5,1,2,133)
    bounce(55.7,-1,355)
    line(62.1,148,[123,241,358],3,.63)
    flight(63.4,-1,2,227,false)
    flight(69,1,2,123,false)
    flight(70.4,-1,2,243,false)
    flight(75.9,-1,2,114)
    bounce(77,1,329)
    flight(84.4,1,2,103)
    flight(86.1,-1,2,221,false)
    nut(88.3,-1,332)
    prizes('scoop',[[2,205],[15,122],[27,370],[41,253],[54,126],[67,345],[81,170],[94,260]])
    prizes('bell',[[6,418],[36,82],[73,365]])
    prizes('mint',[[22,61],[58,192],[87,398]])
    prizes('pine',[[10,252],[48,321],[76,83]])
  }

  if(scene===3){
    // Recall a tell from each district before layering them in pairs.
    line(1,159,[89,254,394],3,.32)
    nut(3.2,-1,288,'turn')
    bounce(8.1,1,348)
    flight(9.3,-1,2,116)
    nut(15.8,1,164,'double')
    nut(16.5,-1,298,'double')
    line(22.1,151,[99,381],5,.84)
    flight(23.7,1,2,222,false)
    bounce(29.6,1,316)
    bounce(30.5,-1,232)
    line(36,143,[62,176,304,418],3,.39)
    nut(38.1,-1,288,'turn')
    flight(44,1,2,112)
    bounce(45.4,-1,352)
    nut(52.4,1,130,'double')
    nut(52.4,-1,318,'double')
    flight(55.5,-1,2,187,false)
    line(60.2,152,[150,330],5,1.3)
    bounce(62.2,1,320)
    flight(67.8,1,2,126)
    flight(69.1,-1,2,232,false)
    line(76.4,137,[239],7)
    nut(77.3,-1,202,'double')
    bounce(78.3,1,348)
    flight(84.9,1,2,108)
    bounce(85.8,-1,344)
    nut(88.7,1,207,'turn')
    prizes('scoop',[[1,245],[13,315],[25,125],[38,291],[52,177],[64,361],[77,100],[90,249]])
    prizes('bell',[[5,138],[48,400],[81,202]])
    prizes('mint',[[20,66],[57,305],[86,420]])
    prizes('pine',[[31,376],[70,92],[94,158]])
  }
  signal(rivalAt,240,94,'down')
  return events.sort((a,b)=>a.at-b.at)
}

const scores=[0,1,2,3].map(score)

function enter(s,api,e){
  const {kind,x,y,at,side}=e
  const born={born:at,side,homeY:y}
  switch(kind){
    case 'signal':
      api.warn(x,y,e.dir)
      break
    case 'gift': {
      // A damaged stack gets an easier line, without changing the order of gifts.
      const collect=e.prize==='scoop' && s.player.layers<=2 && at>5
      api.drop(e.prize,collect?mix(x,s.player.x,.62):x,collect?222:113)
      break
    }
    case 'squirrel':
      api.spawn(kind,at?mirror(-43,side):80,y,24,at?4+2*s.scene:6,{...born,style:e.style})
      break
    case 'robin':
      api.spawn(kind,x,-43,23,4+2*s.scene,{...born,line:e.line,lineY:y+19,lag:e.lag,count:e.count})
      break
    case 'hare':
      api.spawn(kind,mirror(-51,side),y,25,5+2*s.scene,born)
      break
    case 'crow':
      api.spawn(kind,mirror(-52,side),y,24,4+2*s.scene,{...born,slot:e.slot,returning:e.returning})
      break
  }
}

// 'aim' is the direction the character actually indicates with its paws.
// Lock before release, so a last-moment change of direction is a real dodge.
const down=PI/2
const bearing=(a,x,y)=>atan2(y-a.y,x-a.x)
function ready(a,t,at,delay,api,key,angle){
  if(t<at-delay || a.lastThrow===key)return false
  if(a.winding!==key){
    a.winding=key
    if(a.boss && a.side!==-1)api.sound('wind')
  }
  a.wind=unit(1-(at-t)/delay)
  a.aim=angle
  if(t<at)return false
  a.lastThrow=key
  return true
}

function fan(api,a,angle,count,space,speed,r=9){
  for(let i=0;i<count;i++){
    const theta=angle+space*(i-(count-1)/2)
    api.toss(a.x,a.y+a.r*.49,cos(theta)*speed,sin(theta)*speed,r)
  }
}

// Keyframes on the trunk, then quick diagonal dashes and a foothold to throw from.
function squirrel(s,a,t,api){
  const first=a.style==='first'
  const turn=a.style==='turn'
  const key=[[0,first?80:-43,0],[.76,first?80:63,0],[1.7,first?80:67,0],
    [2.4,220,53],[3.1,turn?384:164,-13],[3.97,turn?387:168,-13],
    [4.57,turn?175:321,48],[5.01,turn?104:394,0],[6.06,turn?97:400,0],[6.85,turn?-50:530,-48]]
  const i=key.findIndex(pt=>pt[0]>t)
  if(i<1){a.leave=true;return}
  const [t0,x0,y0]=key[i-1], [t1,x1,y1]=key[i]
  const u=ease((t-t0)/(t1-t0))
  a.x=mirror(mix(x0,x1,u),a.side)
  a.y=a.homeY+mix(y0,y1,u)+3*sin(5*t)
  a.face=a.x<240?1:-1
  const cues=first?[1.1,5.55]:[1.46,3.8,5.77]
  for(const [j,mark] of cues.entries()){
    if(t>mark+.05 || t<mark-.68)continue
    if(a.lock!==j){
      a.lock=j
      a.targetX=first && j===0?240:s.player.x
      a.targetY=first && j===0?685:Math.max(544,s.player.y)
    }
    if(!ready(a,t,mark,.67,api,j,bearing(a,a.targetX,a.targetY)))continue
    fan(api,a,a.aim,a.style==='double'?2:1,.255,first && j===0?132:174+15*s.scene)
  }
}

function robin(s,a,t,api){
  a.y=mix(-43,a.homeY,ease(t/.79))-ease((t-5.67)/.88)*(a.homeY+55)
  a.perched=t>=.79 && t<=5.67
  if(t>6.55){a.leave=true;return}
  for(let j=0;j<2;j++){
    const mark=1.72+j*2.35+a.lag
    if(t<mark-.77 || t>mark+.05)continue
    if(a.lock!==j){
      a.lock=j
      a.targetX=j && a.line>7 ? s.player.x : 240+(j?54:-54)
    }
    const theta=bearing(a,a.targetX,704)
    if(ready(a,t,mark,.76,api,j,theta)){
      fan(api,a,a.aim,a.count,a.count===3?.30:.229,125+7*s.scene)
    }
  }
}

// The shadow commits to the destination for the whole jump.
function hop(a,fromX,fromY,toX,toY,time,height){
  const u=unit(time)
  a.hop=sin(PI*u)
  if(u===1)a.hop=0
  a.landX=toX
  a.landY=toY
  a.x=mix(fromX,toX,u)
  a.y=mix(fromY,toY,u)-height*a.hop
}

function hare(s,a,t,api){
  const marks=[-51,128,353,159,545]
  const j=Math.floor(t/2.06)
  if(t>7.3){a.leave=true;return}
  const age=t-j*2.06
  hop(a,mirror(marks[j],a.side),a.homeY,mirror(marks[j+1],a.side),a.homeY,age/1.12,j===3?26:72)
  if(j===3){a.landX=null;return}
  a.face=a.x<240?1:-1
  const theta=down-a.face*(j===1?.415:.568)
  if(!ready(a,age,1.77,.68,api,j,theta))return
  // A low crosscourt toss that curves downward instead of leaving the lane.
  for(const spread of s.scene===1?[-.18,.18]:[-.33,0,.33]){
    const angle=theta+spread
    api.toss(a.x,a.y+12,cos(angle)*188,sin(angle)*153,9,{ay:21})
  }
}

function crow(s,a,t,api){
  const back=a.returning
  const u=unit(t/(back?6.92:4.29))
  const f=back?sin(u*PI):u
  a.x=mirror(back?-52+469*f:-52+584*f,a.side)
  a.y=a.homeY+43*sin(PI*u)+18*u
  a.face=back && u>.5?-a.side:a.side
  if(u>=1){a.leave=true;return}
  const timings=back?[1.51,4.14,5.61]:[1.46,3.05]
  for(const [j,mark] of timings.entries()){
    if(t<mark-.64 || t>mark+.05)continue
    // A snowball sways out with the wing, then comes home on a long arc.
    const curve=a.face*52
    if(a.lock!==j){
      a.lock=j
      a.targetX=mix(s.player.x,130+((a.slot+j)%3)*110,.44)
    }
    const vy=154+s.scene*10
    const time=(665-a.y)/vy
    const vx=(a.targetX-a.x)/time+curve*time*.5
    if(ready(a,t,mark,.63,api,j,atan2(vy,vx))){
      api.toss(a.x,a.y+9,vx,vy,9,{ax:-curve})
    }
  }
}

const rivalKinds=['captain','twin','thief','sleigh']
const sizes=[49,37,48,59]
const phaseHp=[
  [124,135,150],
  [102,112,124],
  [160,168,181],
  [207,217,243]
]
function beginRival(s,w,api){
  w.part=0
  w.since=s.age
  const kind=rivalKinds[s.scene]
  for(const side of s.scene===1?[-1,1]:[0]){
    api.spawn(kind,240+side*91,-104,sizes[s.scene],phaseHp[s.scene][0],{side,boss:true,born:s.age})
  }
}

// A phase ends on a successful volley or at the end of the phrase. The latter
// puts a hard bound on duration even for a player who only dodges.
function changePart(s,w,api,cast){
  w.since=s.age
  w.part++
  for(const a of cast){
    a.shake=1
    a.wind=0
    a.maxHp=a.hp=phaseHp[s.scene][w.part]
    a.lastPhase=w.part===2
    a.anchorX=a.x
    a.anchorY=a.y
    a.hop=0
    a.winding=a.lastThrow=undefined
  }
  for(const a of s.animals)if(a.chorus && !a.out)api.puff(a)
}

function enterRival(a,t,y){
  if(t>1.3)return false
  a.y=mix(-104,y,ease(t/1.3))
  return true
}

function catapult(api,a,target,speed,count){
  const y=a.y+23
  const flight=(635-y)/speed
  // A chunky center with a small answering volley on either side.
  for(let i=-(count>>1);i<=count>>1;i++){
    if(count===5 && i===a.face)continue
    const drift=i*83
    api.toss(a.x,y,(target+drift-a.x)/flight,speed,i===0?13:9)
  }
}

function captain(s,a,part,t,api){
  if(!part && enterRival(a,t,194))return
  const age=t-(part?0:1.3)
  const cycle=[2.42,2.24,2.07][part]
  const j=Math.floor(age/cycle)
  const u=age-j*cycle
  const posts=[[240,89,391,166,337,240],[352,149,264,396,113,220],[171,354,90,246,393,141,309]][part]
  const target=posts[(j+1)%posts.length]
  a.x=mix(j?posts[j%posts.length]:a.anchorX??240,target,ease(u/.84))
  a.y=194+18*sin(PI*unit(u/.91))
  a.face=a.x<240?1:-1
  if(u<.84 || u>1.88)return
  if(a.winding!==j)a.laneX=cap(s.player.x,55,425)
  const theta=bearing(a,a.laneX,635)
  if(!ready(a,u,1.83,.99,api,j,theta))return
  catapult(api,a,a.laneX,148+part*11,part===0?3:5)
}

function corridor(api,x,y,side,part,speed){
  // The inside edges approach one another but never cross. Even at y=792,
  // the passage is over 90px from ball center to ball center.
  const spread=part===2?[-11,14,39,65,91,117]:[-10,22,54,86,118]
  for(const vx of spread)api.toss(x,y,side*vx,speed,9)
}
function twins(a,part,t,api){
  if(!part && enterRival(a,t,265))return
  const age=t-(part?0:1.3)
  const cycle=[2.86,2.65,2.43][part]
  const j=Math.floor(age/cycle)
  const u=age-j*cycle
  const gates=[[240,151,273,329,197,288],[240,327,176,283,150,305,203],[240,161,319,204,328,153,242]][part]
  const gap=gates[(j+1)%gates.length]
  const xStart=j?gates[j%gates.length]+a.side*91:a.anchorX??(240+a.side*91)
  const yStart=j?265:(a.anchorY??265)
  hop(a,xStart,yStart,gap+a.side*91,265,u/1.29,93)
  a.face=-a.side
  if(ready(a,u,1.94,.76,api,j,down-a.side*.25)){
    corridor(api,a.x,a.y+16,a.side,part,137+part*10)
  }
}

// The conductor's opening wings lead each answering toss by one beat.
// Small crows can be snowed over to soften the next response.
function chorus(s,api,w,a,t){
  if(a.chorusEntry!==w.part){
    api.warn(30,214,'right')
    api.warn(450,214,'left')
    a.chorusEntry=w.part
  }
  if(t>.72 && a.chorusStart!==w.part){
    for(const side of [-1,1]){
      api.spawn('crow',240+side*289,211,24,17+4*w.part,{side,chorus:true,born:s.age})
    }
    a.chorusStart=w.part
  }
}
function sing(s,a,t,part,api){
  const age=s.age-a.born
  const side=a.side
  a.face=-side
  const f=ease(age/.89)
  a.x=240+side*mix(289,158+25*cos(age*1.65),f)
  a.y=211+32*sin(age*1.15+side)
  const rhythm=part===0?2.16:1.84
  const j=Math.floor(t/rhythm)
  const beat=t-j*rhythm
  if((j%2?1:-1)!==side)return
  if(!ready(a,beat,rhythm-.08,.68,api,j,down+.38*side))return
  fan(api,a,a.aim,3,.243,141)
}

function thief(s,w,a,t,api){
  chorus(s,api,w,a,t)
  if(!w.part && enterRival(a,t,168))return
  const phase=w.part
  a.x=mix(a.anchorX??240,240+53*sin(1.47*t),ease((t-(phase?0:1.3))/.84))
  a.y=168+16*sin(t*3)*ease((t-(phase?0:1.3))/.56)
  const rhythm=phase===0?2.16:1.84
  const j=Math.floor(t/rhythm)
  const beat=t-j*rhythm
  const side=j%2?1:-1
  a.face=side
  if(!phase && j===0)return
  if(!ready(a,beat,.92,.78,api,j,down-side*.37))return
  const count=phase===2?5:3
  for(let i=-(count>>1);i<=count>>1;i++){
    if(i===side && phase===2)continue
    api.toss(a.x,a.y+18,side*75+i*26,144+phase*6,9,{ax:-side*44})
  }
}

function sleigh(s,a,part,t,api){
  a.board=unit((s.age-a.born-.99)/2.64)
  if(!part && enterRival(a,t,201))return
  const age=t-(part?0:1.3)
  a.x=mix(a.anchorX??240,240+(part===1?73:124)*sin(.93*age),ease(age/.86))
  a.y=mix(a.anchorY??201,195+30*sin(age*1.86),ease(age/.86))
  const cycle=[2.6,2.52,2.2][part]
  const j=Math.floor(age/cycle)
  const u=age-j*cycle
  const side=j%2?1:-1
  const type=[['lane','fan'],['gate','flight','gate'],['flight','lane','fan','gate']][part]
  const pattern=type[j%type.length]
  a.pattern=pattern
  if(pattern==='lane' && u<.48)a.laneX=cap(s.player.x,79,401)
  const theta=pattern==='lane'?bearing(a,a.laneX,635):
    pattern==='flight'?down-side*.4:bearing(a,240,740)
  if(!ready(a,u,1.48,.99,api,j,theta))return
  switch(pattern){
    case 'lane':
      catapult(api,a,a.laneX,171,5)
      break
    case 'gate':
      for(const wing of [-1,1])corridor(api,a.x+wing*86,a.y+22,wing,part,155)
      break
    case 'flight':
      for(let i=-3;i<=3;i++)if(i!==0)api.toss(a.x,a.y+20,side*76+i*23,154,9,{ax:-side*44})
      break
    case 'fan':
      fan(api,a,theta,9,.168,134)
      break
  }
}

function rival(s,w,api){
  if(w.part===undefined)beginRival(s,w,api)
  const cast=s.animals.filter(a=>a.boss && !a.out)
  if(!cast.length){
    for(const a of s.animals)if(a.chorus && !a.out)api.puff(a)
    if(s.scene===3 || !s.animals.some(a=>a.boss))api.next()
    return
  }
  let t=s.age-w.since
  const full=cast.some(a=>a.hp<=0)
  const end=t>=14.4 || full || (s.scene===1 && cast.length===1)
  if(end){
    if(w.part===2){
      for(const a of cast)api.puff(a)
      for(const a of s.animals)if(a.chorus && !a.out)api.puff(a)
      if(s.scene===3)api.next()
      return
    }
    changePart(s,w,api,cast)
    t=0
  }
  if(t>2.65 && w.lastGift!==w.part){
    w.lastGift=w.part
    const x=s.player.x
    api.drop('scoop',s.player.layers<=2?cap(x,67,413):x<240?360:120,210)
  }
  if(t>7 && w.lastPrize!==w.part){
    w.lastPrize=w.part
    const powers=s.scene?['mint','pine','bell']:['pine','mint','pine']
    api.drop(powers[w.part],w.part===1?368:112,180)
  }
}

function move(s,a,api,dt){
  const t=s.age-a.born
  const x=a.x,y=a.y
  const w=s.wave
  const phaseTime=s.age-(w.since??0)
  a.wind=0
  if(a.chorus)sing(s,a,phaseTime,w.part,api)
  else switch(a.kind){
    case 'squirrel': squirrel(s,a,t,api);break
    case 'robin': robin(s,a,t,api);break
    case 'hare': hare(s,a,t,api);break
    case 'crow': crow(s,a,t,api);break
    case 'captain': captain(s,a,w.part,phaseTime,api);break
    case 'twin': twins(a,w.part,phaseTime,api);break
    case 'thief': thief(s,w,a,phaseTime,api);break
    case 'sleigh': sleigh(s,a,w.part,phaseTime,api);break
  }
  a.vx=(a.x-x)/dt
  a.vy=(a.y-y)/dt
}

export function stepWaves(s,dt,api){
  const w=s.wave??={index:0}
  const track=scores[s.scene]
  while(w.index<track.length && track[w.index].at<=s.age){
    enter(s,api,track[w.index++])
  }
  if(s.age>=rivalAt)rival(s,w,api)
  for(const a of s.animals)if(!a.out && !a.leave && a.post==null)move(s,a,api,dt)
  if(s.mode==='fight')reinforcements(s,dt,api)
}


