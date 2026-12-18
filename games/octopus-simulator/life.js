import { Vector3 } from 'three'
import { floor } from './world.js'
import { makeAnimalDisplay } from './fauna-art.js'

const { sin, cos, exp, max, min, sqrt, abs, atan2, PI } = Math
const clamp = (x, lo = 0, hi = 1) => max(lo, min(hi, x))
const damp = (a,b,rate,dt) => b + (a-b)*exp(-rate*dt)
const MOUTH = new Vector3(0, .655, 2.52)
const species = {
  // hover, contact envelope, cruising speed, reaction time, dash speed, hold time on lift
  gold:   { y:.32, r:.315, cruise:.58, tell:.135, dash:2.55, grip:.87 },
  shoal:  { y:.25, r:.227, cruise:.98, tell:.075, dash:3.85, grip:.50 },
  crab:   { y:.16, r:.255, cruise:.74, tell:.34,  dash:1.75, grip:.68 },
  hermit: { y:.15, r:.225, cruise:.49, tell:.18,  dash:0, grip:.56 },
  shrimp: { y:.18, r:.205, cruise:.64, tell:.054, dash:4.7, grip:.39 },
  eel:    { y:.21, r:.205, cruise:.98, tell:.068, dash:3.15, grip:.43 }
}

// Work in coordinates moving with the prey. Conservative advancement against a
// deforming capsule bounds how far both endpoints can close in one step. The
// barycentric coordinate at impact becomes the sucker's address on the arm.
const a0 = new Vector3(), b0 = new Vector3(), av = new Vector3(), bv = new Vector3()
const a = new Vector3(), edge = new Vector3(), nearest = new Vector3(), motion = new Vector3()
function sweep(prev, now, arm, last, radius, hit) {
  const { points:p, radii:r } = arm
  for (let j = Math.ceil((p.length-1)*.48); j < p.length-1; ++j) {
    const k=j+1, skin=radius+max(r[j],r[k],last.r[j],last.r[k])
    a0.subVectors(last.p[j],prev)
    b0.subVectors(last.p[k],prev)
    av.subVectors(p[j],now)
    bv.subVectors(p[k],now)
    if (min(a0.x,b0.x,av.x,bv.x)>skin || max(a0.x,b0.x,av.x,bv.x)<-skin ||
        min(a0.z,b0.z,av.z,bv.z)>skin || max(a0.z,b0.z,av.z,bv.z)<-skin ||
        min(a0.y,b0.y,av.y,bv.y)>skin || max(a0.y,b0.y,av.y,bv.y)<-skin) continue
    av.sub(a0)
    bv.sub(b0)
    const closing=max(av.length(),bv.length())
    let t=0
    for (let iteration=0; iteration<16 && t<=1 && t<hit.t; iteration++) {
      a.copy(a0).addScaledVector(av,t)
      edge.copy(b0).addScaledVector(bv,t).sub(a)
      const u=clamp(-a.dot(edge)/max(1e-10,edge.lengthSq()))
      nearest.copy(a).addScaledVector(edge,u)
      const gap=nearest.length()-skin
      if (gap<.0005) {
        hit.t=t
        hit.u=(j+u)/(p.length-1)
        hit.i=arm.i
        break
      }
      if (gap > closing*(1-t)) break
      t+=gap/closing
    }
  }
}

function sense(f, arms, history, dt) {
  // A quiet arm on the bottom moves very little water at eye level. A fast
  // downward or lateral stroke ahead of the fish has a much wider footprint.
  let highest=0
  f.evade=0
  f.skirt=0
  const headX=cos(f.yaw), headZ=-sin(f.yaw)
  for(const arm of arms) {
    const before=history[arm.i]
    if(!before) continue
    if(!arm.held && arm.speed<.75 && f.kind!=='eel') {
      // Skirt the resting fingers without triggering a startle response.
      for(let j=arm.points.length-1;j>22;j-=6) {
        const pt=arm.points[j]
        if(pt.z>f.pos.z-.12 && (pt.x-f.pos.x)*f.dir>-.45)
          f.skirt=max(f.skirt,1-pt.distanceToSquared(f.pos)/1.21)
      }
      continue
    }
    for(let j=arm.points.length-1;j>=10;j-=3) {
      const pt=arm.points[j]
      const dx=pt.x-f.pos.x, dz=pt.z-f.pos.z, dy=pt.y-f.pos.y
      const d2=dx*dx+dz*dz+dy*dy
      if(d2>6.25) continue
      const d=max(.001,sqrt(d2))
      if (f.kind==='eel' && dx*f.dir>0 && d<1.38 && pt.y<f.pos.y+.25) {
        f.evade += (dz<0?1:-1)*.28*(1-d/1.38)
      }
      motion.subVectors(pt,before.p[j])
      const speed=motion.length()/dt
      if (speed<.7) continue
      const high=clamp((pt.y-floor(pt.x,pt.z)-arm.radii[j]-.045)*2.65)
      const force=clamp((speed-.7)/8)
      const closing=clamp(-(dx*motion.x+dz*motion.z+dy*motion.y)/(d*speed*dt))
      const front=clamp(.5+.5*(dx*headX+dz*headZ)/d)
      const reach=.68+high*1.35+.46*force
      const noise=(.09+.91*high)*(.2+.8*force)*(.44+.56*closing)*(.56+.44*front)*clamp(1-d/reach)
      if(noise>highest) {
        highest=noise
        f.dangerX=pt.x
        f.dangerZ=pt.z
        f.dangerArm=arm.i
      }
    }
  }
  return highest
}

const probe=new Vector3(), lastProbe=new Vector3(), velocity=new Vector3()
function eelProbe(out, pos, yaw, phase, x) {
  const z=sin(phase+x*5.45)*(.112-.097*x)
  out.set(x,0,z).applyAxisAngle(up,yaw).add(pos)
}
const up=new Vector3(0,1,0)
function detect(f,arms,history,catches,hit) {
  if(f.immunity>0) return
  const r=f.spec.r*f.size
  hit.t=2
  for (const arm of arms) {
    if (!arm.held || catches[arm.i] || !history[arm.i]) continue
    // A shell that closed before contact is slick. Wait for the eyes to emerge.
    if (f.kind==='hermit' && f.defense>.65) continue
    const radius=f.kind==='crab' && f.defense>.5 ? r*.66 : r
    sweep(f.old,f.pos,arm,history[arm.i],radius,hit)
    if(f.kind==='eel') {
      for(let n=-2;n<=1;n++){
        if(n===0) continue
        eelProbe(probe,f.pos,f.yaw,f.phase,n*.28)
        eelProbe(lastProbe,f.old,f.prevYaw,f.prevPhase,n*.28)
        sweep(lastProbe,probe,arm,history[arm.i],radius*.85,hit)
      }
    }
  }
  return hit.t<=1
}

function turn(f,target,rate,dt){
  f.yaw+=atan2(sin(target-f.yaw),cos(target-f.yaw))*(1-exp(-rate*dt))
}

function schooling(f,others,v) {
  let total=0,x=0,z=0,dx=0,dz=0
  for (const g of others) {
    if(g===f || g.kind!=='shoal' || g.group!==f.group || g.state==='feeding' || g.state==='latched') continue
    const ax=g.pos.x-f.pos.x, az=g.pos.z-f.pos.z, dist2=ax*ax+az*az
    if(dist2>5.5) continue
    x+=ax; z+=az; dx+=g.vel.x; dz+=g.vel.z; total++
    if(dist2<.5) {
      const push=(.5-dist2)/(.06+dist2)
      v.x-=ax*push
      v.z-=az*push
    }
    if(g.state==='flee' && dist2<1.6) {
      v.x+=g.vel.x*.19
      v.z+=g.vel.z*.19
    }
  }
  if(total) {
    v.x+=(.21*x+.32*dx)/total-.32*f.vel.x
    v.z+=(.24*z+.32*dz)/total-.32*f.vel.z
  }
}

function swim(f,animals,dt) {
  const k=f.kind, p=f.pos, v=velocity, s=f.spec
  const ground=k==='crab' || k==='hermit'
  const fleeing=f.state==='flee', startled=f.state==='tell'
  const beat=f.age+f.offset
  if(k==='gold' && !f.leaving && p.x*f.dir>3.32) {
    f.dir*=-1
    f.lane=-1.24+.55*sin(beat*.41)
  }
  const pace = k==='crab' || k==='shrimp' ? .06+1.5*clamp(.6+sin(beat*4.2)) :
               k==='hermit' ? .63+.38*sin(beat*3.1) : 1+.17*sin(beat*1.82)
  const targetZ=f.lane+sin(beat*.97)*.39+sin(beat*.39)*.24-.97*f.skirt
  v.set(s.cruise*f.dir*pace,0,clamp((targetZ-p.z)*1.3,-.74,.74))
  if (k==='shoal') schooling(f,animals,v)
  // Two crossing schools pass on different planes. Shells and crabs yield
  // sideways instead, so that their feet always stay on the sand.
  let clearance=0
  for(const g of animals) {
    if(g===f || g.state==='feeding' || (g.group===f.group && k==='shoal')) continue
    const dx=g.pos.x-p.x, dz=g.pos.z-p.z, d2=dx*dx+dz*dz
    if(d2>.88 || dx*f.dir<-.26) continue
    const push=clamp(1-d2/.88)
    if(!ground && (g.spec.y<s.y || g.spec.y===s.y && g.id>f.id)) {
      clearance=max(clearance,.38*push)
    } else {
      v.z+=(dz>0 || dz===0 && g.id<f.id?-1:1)*.86*push
    }
  }
  if (k==='eel') v.z=clamp(v.z+clamp(f.evade,-2,2),-1.6,1.6)
  // Come through the channel quickly, then slow over the open sand.
  v.x+=f.dir*1.7*clamp((abs(p.x)-5.35)*.95)
  if(startled) v.multiplyScalar(k==='gold' ? .31 : .04)
  if(fleeing) {
    v.copy(f.flight).multiplyScalar(s.dash*max(.35,1-f.timer*1.58))
    if (k==='hermit' && f.immunity>0) v.copy(f.flight).multiplyScalar(.82)
  }
  if(f.state==='recover') v.multiplyScalar(.32+.68*clamp(f.timer*2))
  if(!f.leaving && !fleeing) {
    v.z+=clamp(-4.3-p.z)*2-clamp(p.z-.1)*2
  }
  const acceleration = fleeing ? 30 : startled ? 19 : k==='gold' ? 3.3 : ground ? 10 : 5
  f.vel.x=damp(f.vel.x,v.x,acceleration,dt)
  f.vel.z=damp(f.vel.z,v.z,acceleration,dt)
  p.x+=dt*f.vel.x
  p.z+=dt*f.vel.z
  const speed=Math.hypot(f.vel.x,f.vel.z)
  const speedFactor=clamp(speed/s.cruise,0,3)
  const targetDefense=(startled || fleeing)?1:0
  f.defense=damp(f.defense,targetDefense,startled?17:6,dt)
  const bounce=ground ? .008*sin(f.phase*2) : (.033+.017*(k==='gold'))*sin(beat*2.7)
  const thrust = fleeing && !ground ? sin(clamp(f.timer/f.fleeTime)*PI)*(k==='shrimp' ? .42 : .28) : 0
  const y = floor(p.x,p.z)+s.y*f.size+bounce+thrust+clearance
  const oldY=p.y
  p.y=damp(p.y,y,ground?32:14,dt)
  f.vel.y=(p.y-oldY)/dt
  const shrimpKick=k==='shrimp' && fleeing
  if(k==='crab') turn(f,-PI/2-.23*f.vel.x,7,dt)
  else if (speed>.06 && !shrimpKick) turn(f,atan2(-f.vel.z,f.vel.x),fleeing?17:6,dt)
  else if(startled && !ground) turn(f,atan2(p.z-f.dangerZ,f.dangerX-p.x),4,dt)
  f.pitch=damp(f.pitch,ground?0:clamp(f.vel.y*.33,-.32,.32)+(startled ? .16 : 0),12,dt)
  f.roll=damp(f.roll,(ground?0:clamp((f.yaw-f.prevYaw)*.047/dt,-.45,.45)),11,dt)
  f.phase+=dt*(ground?(.62+speedFactor*13):k==='eel'?(3+speedFactor*4):(4.8+speedFactor*5.1+f.defense*4.3))
  f.action=damp(f.action,max(f.defense,clamp(speedFactor*.48)),15,dt)
}

export function createLife(scene,emit=()=>{},seed=123) {
  const animals=[], catches=Array(8).fill(null), history=[], hit={}
  const display=scene ? makeAnimalDisplay(scene) : null
  let serial=0, group=0, confidence=0, nextWave=8, wave=0, meals=0
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  function introduce(kind,x,z,dir=1) {
    const spec=species[kind], size=kind==='gold' || kind==='eel'?1:.94+.13*rand()
    const pos=new Vector3(x,floor(x,z)+spec.y*size,z)
    const f={
      kind, spec, size, dir, pos, old:pos.clone(), vel:new Vector3(dir*spec.cruise,0,0),
      id:++serial, group, state:'free', age:0, timer:0, alarm:0, immunity:0, defense:0, action:0,
      offset:rand()*6.28, phase:rand()*6.28, lane:z, yaw:kind==='crab'?-PI/2:dir<0?PI:0,
      roll:0, pitch:0, flight:new Vector3(), scale:1, leaving:kind!=='gold', evade:0
    }
    animals.push(f)
    display?.add(f)
    return f
  }
  introduce('gold',-1.65,-1.85)
  function populate(arms,dt) {
    // Listen to the player's activity. A quiet opening can last as long as needed.
    const active=arms.some(a=>a.held || a.speed>1.3)
    confidence+=dt*(active?1:.24)
    if (confidence<nextWave || animals.length>7) return
    const queue=['shoal','crab','hermit','shrimp','gold','eel','shoal','shrimp','crab','eel','hermit']
    const kind=queue[wave%queue.length]
    const dir=wave%2?1:-1
    const lane=wave===0?-2.48:-.7-rand()*2.2
    group++
    const count=kind==='shoal'?4:kind==='shrimp'?2:1
    for(let i=0;i<count;i++) introduce(kind,-dir*(9.6+i*.61),lane+sin(i*4.54)*.59,dir)
    wave++
    nextWave=confidence+(kind==='shoal'?6:4)+rand()*3
    if (wave>1 && confidence>15) {
      for(const f of animals) if(f.kind==='gold' && f.age>21) f.leaving=true
    }
  }
  function latch(f,arm,u) {
    f.state='latched'
    f.timer=0
    f.alarm=0
    f.defense=0
    f.arm=arm.i
    f.vel.set(0,0,0)
    catches[arm.i]={ animal:f, strain:0, u }
    emit('catch',f.pos,arm.i,f)
  }
  function flee(f,escape) {
    f.state='flee'
    f.timer=0
    f.fleeTime=f.kind==='hermit'?1.15:f.kind==='shrimp' ? .36 : .49
    if (escape) {
      f.immunity=.47
      f.flight.set(f.pos.x<0?-1:1,0,-1.15)
    } else if (f.kind==='shrimp') {
      f.flight.set(-cos(f.yaw),0,sin(f.yaw))
    } else if (f.kind==='crab') {
      f.flight.set(f.dangerX>f.pos.x?-1:1,0,-.17)
    } else {
      f.flight.set(f.pos.x-f.dangerX+.28*f.dir,0,f.pos.z-f.dangerZ-.18)
    }
    f.flight.normalize()
  }
  function attached(f,arm,dt) {
    const c=catches[f.arm]
    const lifting = !arm?.held || arm.lift>.23
    if (!lifting) c.strain=max(0,c.strain-dt*3)
    else if (f.timer>.096) c.strain=min(1,c.strain+dt*(arm?.held ? .72 : 1)/f.spec.grip)
    if (!arm || c.strain>=1) {
      catches[f.arm]=null
      flee(f,true)
      emit('escape',f.pos,f.arm,f)
      return
    }
    c.u=damp(c.u,.88,12,dt)
    const index=c.u*(arm.points.length-1)
    const j=Math.floor(index), h=arm.radii[j]
    const p=probe.lerpVectors(arm.points[j],arm.points[j+1],index-j)
    const shake=sin(31*f.timer)*c.strain
    p.y+=h+f.spec.y*.47+.05*shake
    p.x+=.09*shake
    f.pos.lerp(p,1-exp(-dt*(f.timer>.09?44:23)))
    f.phase+=dt*(14+17*c.strain)
    f.action=.72+.28*c.strain
    f.roll=.16*sin(f.phase)+.50*shake
    f.pitch=.14*sin(f.phase*.78)
    if (arm.depth<.23 && arm.held && arm.lift<.2 && f.timer>.055) {
      f.state='feeding'
      f.timer=0
      f.start=f.pos.clone()
      catches[f.arm]=null
    }
  }
  function free(f,arms,dt) {
    f.immunity=max(0,f.immunity-dt)
    const noise=sense(f,arms,history,dt)
    if(f.state==='free') {
      f.alarm=clamp(f.alarm*exp(-dt*5)+noise*dt*14)
      if (noise>.35 || f.alarm>.52) {
        f.state='tell'
        f.timer=0
        f.alarm=1
        emit('alarm',f.pos,f.dangerArm,f)
      }
    } else if (f.state==='tell') {
      if(f.timer>f.spec.tell) flee(f,false)
    } else if(f.state==='flee' && f.timer>f.fleeTime) {
      f.state='recover'
      f.timer=0
    } else if(f.state==='recover') {
      f.alarm=max(0,f.alarm-dt*1.65)
      if(f.timer>.68) f.state='free'
    }
    swim(f,animals,dt)
    if(detect(f,arms,history,catches,hit)) latch(f,arms.find(a=>a.i===hit.i),hit.u)
  }
  function step(t,dt,arms) {
    populate(arms,dt)
    for (const arm of arms) {
      history[arm.i]??={p:arm.points.map(p=>p.clone()),r:arm.radii.slice()}
    }
    for (let n=animals.length-1; n>=0; n--) {
      const f=animals[n]
      f.old.copy(f.pos)
      f.prevYaw=f.yaw
      f.prevPhase=f.phase
      f.age+=dt
      f.timer+=dt
      if(f.state==='latched') attached(f,arms.find(a=>a.i===f.arm),dt)
      else if(f.state==='feeding') {
        const s=clamp(f.timer/.255)
        f.pos.lerpVectors(f.start,MOUTH,s*s*(3-2*s))
        f.pos.y+=.32*sin(s*PI)
        f.scale=1-s*s
        f.roll+=dt*6
        if(s===1) {
          emit('eat',f.pos,f.arm,f)
          meals++
          confidence+=meals===1?7:1.5
          f.done=true
        }
      } else {
        free(f,arms,dt)
        if(f.leaving && f.pos.x*f.dir>10.2 && f.state==='free') f.done=true
      }
      if(f.done) {
        display?.remove(f)
        animals.splice(n,1)
      }
    }
    for (const arm of arms) {
      const h=history[arm.i]
      for(let j=0;j<h.p.length;j++) {
        h.p[j].copy(arm.points[j])
        h.r[j]=arm.radii[j]
      }
    }
    if(!animals.length) nextWave=min(nextWave,confidence+.65)
  }
  function update(t,dt) {
    if(display) for(const f of animals) display.pose(f,t,dt)
  }
  return {step,update,catches,animals,introduce}
}
