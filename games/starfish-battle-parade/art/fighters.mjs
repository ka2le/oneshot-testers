import {ink,paper,gilt,brush,local,shape,line,oval,dot,grad,burst,mix,sin,cos,abs,min,max,PI,hypot,atan2} from './draw.mjs'

// The same rivals keep their colours and fin patterns on return visits.
const livery={
  Lefty:['#ff95bb','#d23b8b','#793897'],
  'Old Buoy':['#ffd780','#e27f53','#a0465f'],
  Mittens:['#ffb88d','#f45578','#b51a68'],
  Knuckle:['#e4beff','#8654e2','#4a348d'],
  Snips:['#3af8df','#23b2ba','#2570a0'],
  Scoop:['#98ebff','#378dd6','#4040a6'],
  Flip:['#ffb583','#f85854','#9d275e'],
  Flop:['#cdbbff','#9460f2','#5352c4'],
  Dot:['#9ffff0','#45caae','#4175a0'],
  Dash:['#e5b9ff','#a076fe','#5d4297'],
  Gibraltar:['#d0f0ff','#519cca','#385b91'],
  Ruby:['#ff8dac','#ee257f','#8a286f'],
  Pip:['#d494ff','#ae3abb','#692789'],
  Pin:['#59ffdf','#276ecc','#242a7c'],
  Bramble:['#ff96f2','#c3379a','#541452'],
  Needles:['#ffdf95','#fb7756','#bb3d6b']
}
// A whole eye pair deforms with the facial expression. +X is always toward the opponent.
function eyes(c,p,x,y,z=1,monster=false,white=paper){
  const {t,hurt,dead,hit,wind,panic,proud}=p
  const squeeze=max(0,(cos(t*.0021+p.blink)-.981)*52)
  local(c,x,y,0,z)
  for(const s of [-1,1]){
    local(c,s*7.7,s*.25,-.04*s,s>0?.89:1,1)
    if(dead>.24){
      line(c,'M-4 -5L4 5M4 -5L-4 5',3.3)
    }else if(hurt>.37||squeeze>.72){
      line(c,`M${s*5} -4Q${-s*2} -2 ${-s*4} 0L${s*6} 4`,2.8)
    }else{
      c.scale(1,1-.75*squeeze-.28*hit-.2*wind)
      const tilt=(monster||proud?.29:.12)+hit*.1
      oval(c,0,0,8.5,11.8,white,1.9,ink,s*tilt)
      const r=panic?2.3:4.7
      oval(c,2,0,r,r*1.53,ink)
      dot(c,.9,-3.3,min(1.7,r*.55),'#fff')
      if(!panic) dot(c,3.8,3, .85,'#9ccfff')
    }
    const a=panic?-4:monster||proud?6:3
    if(dead<.24 && hurt<.4)
      shape(c,`M${-s*7} ${-10+a} Q${s*2} ${-12-a} ${s*12} ${-11-a*.8} Q${s*3} -10 ${-s*5} ${-7+a}Z`,ink,1)
    c.restore()
  }
  c.restore()
}
function grin(c,p,x,y,z=1,sharp=false){
  local(c,x,y,0,z)
  if(p.hurt>.3 || p.dead>.2){
    line(c,'M-7 1Q-3 -3 0 0T7 -1',2.2)
  }else if(p.panic||p.hit>.5){
    oval(c,1,1,4,5,ink)
    oval(c,1,3,2.4,1.5,'#ff7786')
  }else if(sharp || p.proud){
    shape(c,'M-10 -2Q-4 0 9 -3Q7 6 -2 5Q-8 5 -10 -2',ink,1.6)
    shape(c,sharp?'M-8 -1L-5 3L-2 -.8L2 3L4 -1L6 1L8 -2':'M-8 -.6Q-1 0 7 -1.5L5 1Q-2 2 -7 1',paper)
    if(!sharp)oval(c,-.7,3.7,3,.94,'#ff7b96')
  }else{
    line(c,'M-8 -2Q-5 3 6 -1M-9 0L-7 -3',2)
    shape(c,'M-6 .1L-5 4Q-2 6 0 4L.5 1Z',paper,1.25)
  }
  c.restore()
}
function mitt(c,x,y,z,angle,flash,style){
  const heavy=style==='crack',quick=style==='jab'
  local(c,x,y,angle,z)
  // Wide leather cuff, stitched piping and thumb.
  shape(c,'M-10 -7Q-9 -10 -4 -9L3 -8L4 9L-6 10Q-9 10 -9 7Z',grad(c,0,-8,0,10,'#fffbe6',gilt,'#f58925'),2.3)
  line(c,'M-6 -6L-6 6',1.8,paper)
  shape(c,'M-1 -8C-5 -19 13 -21 19 -15Q24 -10 23 0Q23 12 13 13Q6 14 2 10L0 8Q-4 9 -6 5Q-9 0 -1 -4Z',grad(c,0,-17,9,13,...(heavy?['#fff4a8','#ffa619','#c04a38']:quick?['#bcffbf','#14db9f','#07718b']:['#6dffed','#13bfdc','#2352bc'])),2.8)
  shape(c,'M0 -3Q5 -7 9 -1Q10 3 6 6Q10 2 12 5Q16 10 21 3Q20 11 13 12Q5 13 2 8L0 7Q5 3 4 0Q4 -2 0 -3',heavy?'#9c3438':quick?'#08738b':'#213f97')
  line(c,'M-2 -3Q7 -7 7 0M2 7Q4 6 5 4',1.55)
  line(c,'M2 -11Q4 -15 12 -14',3,'#eafff8')
  dot(c,16,-12,1.4,'#cfffff')
  line(c,'M-4 1Q-3 -1 -1 -1',1.6,'#a1fff1')
  if(heavy){
    shape(c,'M13 -14Q22 -11 22 1L20 8L14 10Q18 0 11 -10Z','#9166ac',1.85)
    for(const [a,b] of [[15,-9],[18,-2],[18,5]])dot(c,a,b,1.66,paper,.82)
  }else if(quick){
    shape(c,'M9 -11L17 -10L13 -4L18 -5L11 7L13 -1L8 0Z',paper,1.3,'#006975')
  }
  if(flash)burst(c,15,-11,6)
  c.restore()
}
function star(c,p){
  const {t,wind,walk,hit,reach,hurt,dead,alt,step,bob,proud,panic}=p
  const a=step*walk, l=max(0,a), r=max(0,-a)
  const quick=p.style==='jab', heavy=p.style==='crack'
  const stance=quick?.86:heavy?1.13:1
  const spread=heavy?4:quick?-3:0
  const lean=(heavy?12:8)*hit-(heavy?11:9)*wind-8*hurt+1.4*step*walk+(quick?3:0)
  const x=lean*.55,y=bob+3*wind+2*hurt-(proud?2:0)+(heavy?4:quick?2.5*sin(t*.019):0)
  const back=-29-14*a-4*wind-spread, front=29+14*a+4*wind+spread
  const peak=lean*1.7-(panic?28:proud?-4:12)+3*sin(t*.004)+9*wind
  const high=-99+y+15*hurt+7*wind+(panic?10:0)
  const far=alt?0:hit, near=alt?hit:0
  const arm=alt?0:wind, arm2=alt?wind:0
  const cheer=p.cheer||0
  const lift=cheer*(35+6*sin(t*.014))
  const fx=mix(lean+34-10*arm+4*a,reach-22*stance,far)+11*cheer
  const fy=mix(y-50+2*sin(t*.011)-11*arm,-53,far)-lift
  const nx=mix(lean-31-arm2*9+5*a,reach-22*stance,near)-11*cheer
  const ny=mix(y-42+4*cos(t*.01)+5*a+arm2*10,-36,near)-lift-6*cheer
  function limb(sx,sy,ex,ey,k){
    const path=`M${sx} ${sy} Q${mix(sx,ex,.38)-8*(1-k)} ${ey+20*(1-k)+k*(sx<0?15:0)} ${ex} ${ey}`
    line(c,path,18-5*k)
    line(c,path,13-5*k,'#ec4637')
    local(c,0,-2.5)
    line(c,path,7-4*k,'#ff9441')
    c.restore()
  }
  limb(x+13,y-46,fx,fy,far)
  mitt(c,fx,fy,stance,(1-far)*(-.63-arm*.65+.1*step-.53*cheer),arm>.8,p.style)
  local(c,lean,-68+y,.03*step)
  shape(c,'M-14 -1Q-28 -21 -46 -10L-40 -8L-46 -3Q-34 -8 -29 -3Q-38 -3 -46 7Q-38 4 -35 10Q-30 4 -14 5Z',gilt,2.2)
  line(c,'M-34 -9L-23 -4M-23 0L-31 2',2,'#ee7528')
  c.restore()
  // The head and the two planted feet share a continuous silhouette.
  const body=`M${lean-28} ${y-56}
    C${lean-15} ${y-65} ${peak-9} ${high} ${peak} ${high}
    C${peak+11} ${high} ${lean+12} ${y-68} ${lean+23} ${y-63}
    Q${lean+35+hurt*5} ${y-57} ${x+24} ${y-34}
    C${x+18} ${y-25} ${front+12} ${-6-10*r} ${front} ${-2-10*r}
    C${front-12} ${2-10*r} ${x+8} -18 ${x} -18
    C${x-8} -18 ${back+9} ${2-10*l} ${back} ${-2-10*l}
    C${back-13} ${-5-10*l} ${x-14} ${y-30} ${x-25} ${y-40}
    Q${lean-34} ${y-49} ${lean-28} ${y-56}Z`
  c.save()
  c.clip(shape(c,body,grad(c,0,high,0,-6,'#ffaf36','#ff6738','#ee3941')))
  local(c,x,y)
  oval(c,4,-26,20,12,'#ffb759')
  oval(c,2,-27,9,4,'#ffdc7f')
  c.restore()
  local(c,peak,high)
  line(c,'M-6 12Q-5 6 -2 5',3,'#ffeb8e')
  dot(c,3,11,2.4,'#e54d2e')
  dot(c,-2,18,3.3,'#e54d2e')
  dot(c,7,18,1.6,'#e54d2e')
  c.restore()
  for(let i=0;i<3;i++){
    dot(c,front-3-i*4,-7-i*4-10*r,1.5+i*.39,'#d42d39')
    dot(c,back+2+i*4,-7-i*4-10*l,1.5+i*.39,'#d42d39')
  }
  c.restore()
  line(c,body,2.8)
  local(c,lean,y)
  shape(c,'M-23 -68Q-3 -78 19 -70L24 -63Q5 -69 -28 -57Z',gilt,2.1)
  line(c,'M-18 -66Q-7 -70 4 -70',2.4,'#fff29a')
  dot(c,-25,-63,5,'#ffb02d',1.9)
  const wob=hurt*3.4*sin(t*.07)
  oval(c,-13-wob,-42,7.2,4.2+wob*.5,'#ef3545')
  oval(c,24+wob,-42,5,4.1-wob*.5,'#ef3545')
  for(const i of [0,1,2])dot(c,-17+i*3.1,-43+i%2*2,1.1,'#ffad79')
  eyes(c,p,5+wob,-53,1.03)
  grin(c,p,8+wob,-37,.98)
  c.restore()
  if(cheer){
    local(c,x,y-22,0,cheer)
    shape(c,'M-24 -6 Q0 -2 23 -6 L25 4 Q0 10 -25 4Z','#713951',2)
    for(const s of [-1,1]) oval(c,s*16,0,2.4,2.4,gilt,1.3)
    oval(c,0,1,12,10,grad(c,0,-8,0,9,'#fffa8e','#ffdb30','#ef781d'),2.1)
    shape(c,'M-6 -2L-3 0L0 -5L3 0L6 -2L5 4H-5Z','#fffba4',1.45)
    if(sin(t*.008)>.28)burst(c,8,-6,5,paper)
    c.restore()
  }
  limb(x-19,y-28,nx,ny,near)
  mitt(c,nx,ny,1.04*stance,(1-near)*(-1.04-arm2*.83+.11*cos(t*.01)-.79*cheer),arm2>.8,p.style)
  if(panic) {
    local(c,lean-34-4*sin(t*.011),y-75+3*step,-.62)
    shape(c,'M0 -9Q8 4 0 5Q-8 4 0 -9','#84edff',1.65)
    c.restore()
  }
}

// Show guard on the fighter as well as in the readout. A chipped guard
// keeps its silhouette but opens a jagged gap near the middle.
function shield(c,p){
  const shift=2*sin(p.t*.008)
  local(c,shift,p.bob)
  c.globalAlpha*=1-p.hit*.8
  const rim='M30 -94C64 -74 66 -32 36 -8'
  line(c,rim,7.5,'#153f63')
  line(c,rim,5.1,'#58e9ff')
  line(c,'M30 -95Q48 -84 55 -64M54 -34Q48 -19 36 -9',2.4,'#e1fff6')
  shape(c,'M30 -94C64 -74 66 -32 36 -8Q67 -34 48 -66Q40 -85 30 -94Z','#4fd6f085')
  if(p.guard<.55){
    line(c,'M60 -62L53 -53L61 -51L52 -42',2.2,ink)
  }else{
    burst(c,50,-74,5+2*sin(p.t*.009))
  }
  c.restore()
}
export function fighter(c,params){
  const {kind='hero',x=0,y=0,size=100,t=0,walk=0,wind=0,hit=0,hurt=0,dead=0,panic=false,proud=false,guard=0,phase=1,alt=false}=params
  if(size<=0)return
  const k=size/100,s=kind==='hero'?1:-1
  const step=sin(t*.014)
  const bob=sin(t*.008)*1.5-(abs(step)*5+1)*walk
  const reach=(params.reach||size*1.35)/k
  local(c,x,y,0,k*s,k)
  brush(c)
  oval(c,0,0,42,6,'#3a315443')
  oval(c,0,0,32,3.8,'#3a315453')
  const fall=dead*dead
  local(c,-7*fall,-14*sin(dead*PI)-5*fall,-fall*.17,1+fall*.11,1-fall*.43)
  const {name,id}=params
  const blink=kind==='hero'?1:kind==='champ'?5:3.3+(id==='e1'?2:id==='e2'?4:0)
  const pose={kind,t,style:params.style,cheer:params.cheer,blink,name,trim:livery[name],walk,wind,hit,hurt,dead,panic,proud,guard,phase,alt,step,bob,reach}
  if(kind==='hero') star(c,pose)
  else opponent(c,pose)
  if(guard>0 && kind!=='limpet' && !dead)shield(c,pose)
  c.restore()
  if(dead>0){
    c.globalAlpha*=dead
    for(let i=0;i<3;i++){
      const a=i*PI*2/3+t*.006
      burst(c,-14+27*cos(a),-63+5*sin(a),6,gilt)
    }
  }
  c.restore()
}

// Lefty and the king share a family resemblance, but the king has plated
// gauntlets, a heavy crown, a mantle and his trademark moustache.
function claw(c,x,y,angle,z,p,king){
  local(c,x,y,angle,z)
  shape(c,'M-9 -6L1 -8L1 8L-9 7Z',king?gilt:paper,2.4)
  if(king && p.phase===2){
    for(let i=0;i<4;i++){
      local(c,7,0,-1.7+i*.69)
      shape(c,'M10 -6L24 0L10 6Z',grad(c,9,0,24,0,'#8059cb','#f93894','#feac94'),2)
      c.restore()
    }
  }
  const open=p.wind*.36+.07*sin(p.t*.01)-.16*p.hit
  local(c,0,0,open)
  shape(c,'M-1 -1C-5 13 14 20 24 6Q14 7 11 2L5 -2Z',king?'#ae173c':(p.trim||livery.Lefty)[2],2.4)
  c.restore()
  local(c,0,0,-open)
  shape(c,'M0 5C-8 -15 12 -23 23 -6Q9 -9 12 0Q5 7 0 5Z',king?grad(c,0,-15,0,3,'#ffb03d','#ff4b3b','#b81942'):grad(c,0,-15,0,4,...(p.trim||livery.Lefty)),2.4)
  line(c,'M2 -8Q5 -12 10 -11',2.9,'#ffd7bc')
  c.restore()
  if(king){
    shape(c,'M-7 -9L-1 -11L4 10L-3 10Z',gilt,1.9)
    dot(c,-3,-5,1.5,paper)
  }
  c.restore()
}
function crown(c,x,y,z,angle){
  local(c,x,y,angle,z)
  shape(c,'M-16 0L-23 -20L-9 -13L-3 -26L8 -14L21 -21L16 -1Q0 3 -16 0',grad(c,0,-21,0,3,paper,gilt,'#f77a26'),2.5)
  for(const [a,b] of [[-23,-20],[-3,-26],[21,-21]])dot(c,a,b,2.4,gilt,1.8)
  shape(c,'M-17 1Q0 -2 17 1L17 -5Q0 -9 -18 -5Z',gilt,2)
  shape(c,'M-5 -3L-1 -10L5 -4L1 2Z','#14ebde',1.8)
  burst(c,-18,-17,5)
  c.restore()
}
function crab(c,p,king){
  const {t,step,walk,bob,hit,wind,hurt,phase,reach}=p
  const x=9*hit-9*wind-8*hurt,y=bob+3*wind+2*hurt
  const shell=king?['#ff9441','#ff4735','#9d143d']:(p.trim||livery.Lefty)
  const h=king?-55:-49
  // Six pointed toes scuttle in opposing triplets.
  for(let i=2;i>=0;i--){
    for(const s of [-1,1]){
      const sk=sin(t*.018+i*2+s*1.3)*(1+walk*7)
      local(c,x*.6+s*(12+i*4),y-23-i*4,0,s,1)
      const tx=7+6*i+sk,ty=22+i*4-y-max(0,sk)
      shape(c,`M0 0Q${tx+3} -8 ${tx+3} 6L${tx} ${ty}Q${tx-6} ${ty} ${tx-6} 9L-5 8Z`,shell[i%2+1],2.2)
      line(c,`M${tx-2} 7L${tx+1} 7`,1.6)
      c.restore()
    }
  }
  if(king){
    local(c,x,y)
    shape(c,'M-35 -56Q-56 -45 -54 -4L-45 -9L-32 0L-21 -48Z',phase===1?'#704fd5':phase===2?'#17c6c1':'#fb5f21',2.3)
    line(c,'M-44 -34Q-49 -21 -49 -13',2,gilt)
    c.restore()
  }
  const fx=mix(x+30-wind*6,reach-(king?(phase===3?34:27):23),hit)
  const fy=mix(y+h-3+2*step-14*wind,-52,hit)
  const arm=`M${x+24} ${y-32} Q${fx-5} ${fy+28-22*hit} ${fx} ${fy}`
  line(c,arm,14)
  line(c,arm,9,shell[1])
  claw(c,fx,fy,(1-hit)*(-.51+step*.09-.5*wind),king?(phase===3?1.46:1.2):1,p,king)
  local(c,x,y+h,-.08*wind+.1*hit)
  if(king){
    for(const s of [-1,1]){
      local(c,s*7,-17,0,s,1)
      line(c,`M0 0Q12 -27 36 ${-22+5*sin(t*.004+s)}`,2.5)
      c.restore()
    }
  }
  shape(c,'M-31 -5C-32 -19 25 -17 29 -6L35 -11L33 2L39 0L34 11C34 31 16 32 -1 32Q-30 31 -32 12L-40 5L-34 4L-38 -8Z',grad(c,0,-14,0,33,...shell),2.7)
  shape(c,'M-20 23Q-18 17 0 17Q18 17 20 23Q18 29 1 29Q-15 29 -20 23',king?gilt:'#ff9d99')
  line(c,'M-11 24H12',1.6,king?'#e24532':'#ed4978')
  for(const s of [-1,1]){
    for(let i=0;i<3;i++)dot(c,s*(24+i%2*4),-4+i*5,2.1-i*.4,shell[2])
    if(!king) {
      line(c,`M${s*10} 0L${s*14} -20`,10)
      line(c,`M${s*10} -3L${s*14} -19`,5,shell[0])
    }
  }
  const ex=king?-4:-18
  eyes(c,p,3,ex,king?1.15:1.26,true,phase===3?'#ffee82':paper)
  grin(c,p,4,king?14:7,1.15,true)
  if(king){
    local(c,4,10,sin(t*.011)*.05)
    shape(c,'M0 -3C-9 -12 -18 9 -26 -4Q-26 13 0 3Q27 11 24 -5C20 8 10 -12 0 -3Z',phase===3?gilt:paper,2.2)
    c.restore()
    crown(c,-5,-19-6*hurt,.84,-.09+hurt*.35+sin(t*.009)*.05)
  }else{
    local(c,-12,-30-hurt*3,-.24-hurt*.4)
    if(p.name==='Old Buoy'){
      shape(c,'M-23 3L-13 0L-11 -9Q0 -15 12 -9L14 0L23 3Q19 10 -23 3Z',gilt,2.1)
      line(c,'M-11 -2L12 -2',3,'#ec533d')
    }else{
      shape(c,'M-14 3Q-15 -12 2 -10L10 -7L12 3L23 6L-14 5Z',p.name==='Lefty'||!p.name?'#6a38aa':shell[2],2.3)
      line(c,'M-13 1L10 1',3,gilt)
    }
    c.restore()
  }
  const gy=king?-6:3
  line(c,`M-28 15Q-40 16 -40 ${gy}`,12)
  line(c,`M-27 15Q-40 16 -40 ${gy}`,7,shell[1])
  claw(c,-40,gy,-1.02+.11*cos(t*.008),king?(phase===3?1.39:1.13):.85,p,king)
  c.restore()
}
function limpet(c,p){
  const {bob,guard,step,hit,wind,hurt,reach}=p
  const y=bob+wind*5
  const x=9*hit-7*wind-8*hurt
  const path=`M${x-10} ${y-28}Q${x+27} ${y-24} ${mix(x+18,reach-15,hit)} ${mix(y-36,-51,hit)}`
  line(c,path,27)
  line(c,path,22,'#76c44e')
  local(c,x,y)
  shape(c,'M-32 -34Q-54 -7 -41 -4Q-33 0 -23 -6Q-8 3 2 -5Q21 3 26 -6Q44 -1 38 -18L31 -33Z',grad(c,0,-32,0,-4,'#f3f583','#69bf4d','#349578'),2.8)
  line(c,'M-27 -12Q-9 -6 15 -13',3,'#caff75')
  c.restore()
  local(c,mix(x+14,reach-17,hit),mix(y-30,-49,hit))
  oval(c,0,0,19,17,'#ade440',2.5)
  eyes(c,p,3,-4,.79,true)
  grin(c,p,6,9,.69,true)
  c.restore()
  local(c,x-4,y-37+3*guard-7*hit,-.18*hit+.12*hurt+.026*step)
  shape(c,'M-43 5C-36 -16 -37 -50 -9 -51C12 -52 28 -21 40 -6Q28 -11 17 -8L11 0Q-16 -5 -43 5Z',grad(c,-10,-48,5,0,...(p.trim||['#ffe978','#f79a35','#aa3b53'])),2.75)
  for(let i=0;i<4;i++){
    const sx=-30+i*16
    line(c,`M${sx} ${-4-i}Q${sx-4} -29 -9 -45`,5,p.trim?.[2]||'#ce5241')
    line(c,`M${sx+4} ${-5-i}Q${sx} -29 -7 -45`,2.5,p.trim?.[0]||'#ffe896')
  }
  shape(c,'M-43 -4Q-8 -17 26 -16L41 -7Q-2 -8 -40 8Q-49 10 -43 -4Z','#fff2bc',2.5)
  line(c,'M-35 1Q-6 -8 19 -10',3,'#ffb552')
  if(!guard)line(c,'M-11 -50L-3 -37L-14 -34L-7 -23L-14 -15',2.6)
  c.restore()
  if(guard>0){
    local(c,x+37,y-40+2*step,-.2,.96,.96)
    shape(c,'M-10 -25L8 -27Q23 3 4 25L-12 20Q-2 2 -10 -25Z',grad(c,0,-25,0,24,'#edffff','#68e8f7','#4079cb'),2.45)
    line(c,'M-4 -21Q5 4 -5 16',3,'#f5fff7')
    for(const q of [-20,0,16]) dot(c,q===0?8:4,q,2,gilt,1.2)
    burst(c,11,-18,6)
    c.restore()
  }
}
function urchin(c,p){
  const {t,step,walk,bob,hit,wind,hurt,reach}=p
  const x=7*hit-8*wind-7*hurt,y=bob-46+wind*6
  for(const s of [-1,1]){
    local(c,s*(19+step*6*walk),-7-max(0,step*s)*8*walk,-.1*s)
    oval(c,0,0,12,7,'#7057c4',2.2)
    c.restore()
  }
  local(c,x,y,step*.08*(1-hit))
  for(let i=0;i<14;i++){
    local(c,0,0,i*PI/7,1,i%2===0?1:.87)
    const length=i===0?mix(48,reach-x,hit):48+5*hurt+sin(t*.005+i)*2
    shape(c,`M23 -11 Q38 -4 ${length} 0Q38 3 23 10Z`,grad(c,29,0,49,0,'#573eaa','#f5338a','#ff9986'),2.35)
    line(c,'M33 -4L39 -2',1.6,'#ffb0bb')
    c.restore()
  }
  dot(c,0,0,33,grad(c,-7,-32,4,28,...(p.trim||['#b37ce9','#7046b4','#321f61'])),2.5)
  for(let i=0;i<18;i++){
    const a=PI*i/9
    dot(c,cos(a)*27,sin(a)*27,1.45+i%3*.45,p.trim?.[i%2]||(i%2?'#ab69cf':'#f163b2'))
  }
  line(c,'M-20 -17Q-14 -23 -5 -24',2.6,'#e1acfb')
  oval(c,5,-4,23,17,'#31235f')
  eyes(c,p,6,-5,1.04,true,'#ffed97')
  grin(c,p,6,12,1.24,true)
  c.restore()
}
function leech(c,p){
  const {t,hit,wind,hurt,step,bob,reach}=p
  const x=mix(13-20*wind-8*hurt+step*3,reach-21,hit)
  const y=mix(-64+bob+14*wind,-53,hit)
  const b=`M-29 -12C55 -2 -57 -60 ${x} ${y}`
  oval(c,-24,-10,21,10,'#b52f61',2.6)
  line(c,b,32)
  line(c,b,27,p.trim?.[2]||'#bb2751')
  local(c,0,-4)
  line(c,b,16,p.trim?.[1]||'#ea3765')
  line(c,b,5,p.trim?.[0]||'#ff7665')
  c.restore()
  for(let i=0;i<3;i++){
    local(c,-6-i*2,-20-i*10,-.1-i*.28)
    line(c,'M-12 -4Q-3 3 13 0',3.3,p.trim?.[2]||'#90173c')
    c.restore()
  }
  local(c,x,y,.16*wind+step*.05)
  shape(c,'M-21 -17L-34 -28L-31 -7L-42 -9L-31 6L-34 15L-15 14Z','#752478',2.4)
  oval(c,-3,0,27,23,grad(c,0,-22,0,23,...(p.trim||['#ff844f','#dd2856','#a0215a'])),2.6)
  eyes(c,p,-2,-7,.99,true)
  local(c,13,9,-.35,1+.12*hit,1+.23*hit)
  oval(c,0,0,13,14,'#ff835f',2.4)
  oval(c,1,0,9,10,'#581336',1.4)
  shape(c,'M-5 -7L-3 2L0 -9M3 -9L6 -2L8 -6M-3 9L1 4L3 9',paper)
  c.restore()
  c.restore()
}
function fish(c,p){
  const {t,hit,wind,hurt,step,bob,reach}=p
  const x=mix(2-13*wind-7*hurt,reach-37,hit)
  const y=mix(-48+bob+4*step+7*wind,-54,hit)
  local(c,x,y,.14*step*(1-hit)+.28*wind-.26*hurt)
  local(c,-21,4,cos(t*.021)*.39)
  shape(c,'M0 -4Q-14 -18 -32 -16L-25 -3L-33 14Q-14 14 0 5Z','#fed84e',2.45)
  line(c,'M-20 -6L-9 -2M-22 5L-8 2',2,'#de732a')
  c.restore()
  shape(c,'M-18 -16Q-24 -34 -19 -44L-8 -35L-2 -43L7 -32L13 -36L21 -19Z','#ffd445',2.45)
  const body='M-33 -4C-18 -40 34 -42 35 -2C39 40 -25 30 -33 -4'
  c.save()
  c.clip(shape(c,body,grad(c,-9,-30,6,26,...(p.trim||['#7bfddf','#10c7c7','#0d6ca7']))))
  for(let i=0;i<2;i++){
    local(c,-11+i*14,-7)
    shape(c,'M0 -25Q-8 -5 -2 8L-16 -14L-9 -25Z',p.trim?.[2]||'#1563a3')
    c.restore()
  }
  oval(c,16,24,30,15,'#fff3b4')
  c.restore()
  line(c,body,2.7)
  local(c,-6,5,-.4+.3*step)
  shape(c,'M1 0Q-14 -9 -21 6L-16 5L-18 11Q-2 13 1 0Z','#ffd441',2.1)
  c.restore()
  eyes(c,p,14,-7,.94,true)
  grin(c,p,22,10,.89,true)
  c.restore()
}
function opponent(c,p){
  switch(p.kind){
    case 'crab': case 'champ': return crab(c,p,p.kind==='champ')
    case 'limpet': return limpet(c,p)
    case 'urchin': return urchin(c,p)
    case 'leech': return leech(c,p)
    default: return fish(c,p)
  }
}
