import { Vector3 } from 'three'
import { floor } from './world.js'
import { grace } from './input.js'

const {sin,cos,PI,abs,max,min}=Math
const sat=v=>min(1,max(0,v))
const mix=(x,y,k)=>x+(y-x)*k
const smooth=k=>k*k*(3-2*k)
const approach=(x,y,h,dt)=>mix(x,y,1-Math.exp(-h*dt))
const rest=[.93,.67,.91,.59,.79,1.04,.71,.99]
const nearX=[.32,.94,1.62,2.28], farX=[.95,2.65,4.27,5.55], farZ=[-4.8,-4.47,-3.76,-2.62]
// A close arm folds back on itself. Leave sand between the tip and the web
// so the last contact is visible over the shoulder in the fixed camera.
const closeFold=depth=>smooth(sat(1-depth))
export function targetFor(i,depth,lean=0){
  const n=Math.floor(abs(i-3.5)), sign=i<4?-1:1, d=depth/3
  const fold=closeFold(depth)
  return {x:sign*(mix(nearX[n],farX[n],d)-lean*(.13+.56*d)+(.3+.032*n)*fold),
    z:mix(1.6,farZ[n],d)-(.97-.04*n+.108*sin(i*2.39))*fold}
}

// The reach is the input to a second, travelling wave of muscle and skin.
export function makeArm(i) {
  const a={i, depth:rest[i], velocity:0, goal:rest[i], elapsed:3, duration:1, released:0,
    lift:0, lean:0, leanGoal:0, pulse:10, speed:0, idle:1, curl:0, flex:0, load:0, strain:0,
    held:false, slide:false, mode:'rest', flick:0, wave:0, pressure:0, contact:false,
    points:Array.from({length:49},()=>new Vector3()), radii:new Float32Array(49),
    old:new Vector3(), buffer:Array.from({length:49},()=>new Vector3()),
    push:new Float32Array(13), pull:new Float32Array(13), peel:0}
  shape(a,0,1)
  return a
}
function move(a,mode,goal,lean,duration){
  a.mode=mode
  a.from=a.depth
  a.fromLift=a.lift
  a.elapsed=0
  a.duration=duration
  a.goal=goal
  a.leanGoal=lean
  a.initial=Math.sign(a.velocity)===Math.sign(goal-a.from)
    ? Math.sign(a.velocity)*min(abs(a.velocity*duration),abs(goal-a.from)*1.65) : 0
  a.slide=mode==='drag'
}
export function reach(a,tap) {
  const d=abs(a.depth-tap.row)
  a.held=true
  a.released=0
  a.pulse=0
  const drag=tap.slide && a.mode!=='rest'
  const duration=(drag ? .053+d*.076 : .132+Math.sqrt(d)*.114)*(1+.12*a.load)
  move(a,drag?'drag':'cast',tap.row,tap.lean,duration)
  a.height=drag ? 0 : min(1,.17+.36*d+(tap.row===3?.21:0))
}
export function release(a, immediate=false) {
  a.released=immediate ? grace+1 : .00001
  if (immediate) retreat(a)
}
function retreat(a) {
  a.held=false
  move(a,'return',rest[a.i],0,.73+.14*abs(a.depth-rest[a.i]))
}
export function stepArm(a,t,dt,catchInfo,emit=()=>{}) {
  a.old.copy(a.points[48])
  a.pulse+=dt
  a.load=approach(a.load,catchInfo?1:0,16,dt)
  a.strain=catchInfo?.strain||0
  if(a.held && a.released>0) {
    a.released+=dt
    // A very short tap still gets to land. A roll may interrupt any phase.
    if(a.released>grace && a.elapsed>=a.duration+.028) retreat(a)
  }
  a.elapsed+=dt
  const k=sat(a.elapsed/a.duration), eased=smooth(k)
  const before=a.depth
  if(a.mode!=='rest') {
    a.depth=mix(a.from,a.goal,eased)+a.initial*k*(1-k)*(1-k)
    const start=a.fromLift*(1-smooth(sat(k*(a.slide?1.4:1))))
    a.lift=start+(a.mode==='cast' ? a.height*sin(PI*k)**1.4 :
      a.mode==='return' ? (.32+.17*a.load)*sin(PI*Math.pow(k,.72))**1.25 : 0)
    if(k===1 && a.mode==='return') a.mode='rest'
  }
  a.velocity=(a.depth-before)/dt
  a.lean=approach(a.lean,a.leanGoal,a.held?21:5,dt)
  a.idle=approach(a.idle,a.held?0:1,a.held?15:3,dt)
  if(a.contact && !a.held) emit('peel',a.old,a.i)
  if(!a.held || !a.slide && k<.87) a.contact=false
  a.pressure=approach(a.pressure,0,10,dt)
  a.flex=approach(a.flex,min(1,max(-1,a.velocity*.08)),19,dt)
  a.flick=approach(a.flick,a.flex,12,dt)
  a.wave=approach(a.wave,a.lift,15,dt)
  // The drive starts in the web. Contact and weight travel the opposite
  // way from the suckers. Keep both waves alive when direction reverses.
  const peel=a.mode==='return'?sin(PI*Math.sqrt(k))**2:0
  a.peel=approach(a.peel,peel,17,dt)
  const transfer=1-Math.exp(-dt*78)
  for(let n=12;n>0;n--){
    a.push[n]=mix(a.push[n],a.push[n-1],transfer)
    a.pull[n]=mix(a.pull[n],a.pull[n-1],transfer)
  }
  a.push[0]=a.flex
  a.pull[0]=.76*a.pressure+.53*a.load-a.peel
  shape(a,t,dt)
  a.speed=a.old.distanceTo(a.points[48])/dt
  // Time the puff and suction to the actual pad, not the end of the input
  // animation. A curled arm can first touch just behind the catch.
  if(a.held && !a.contact && a.lift<.046 && (a.slide || k>.87)) {
    let pad=a.points[48], gap=Infinity
    for(let j=48;j>=38;j--){
      const p=a.points[j], h=p.y-floor(p.x,p.z)-a.radii[j]
      if(h<gap){gap=h;pad=p}
    }
    if(gap<.036 || k===1 && a.load>.18){
      emit('land',pad,a.i)
      a.contact=true
      a.pressure=1
    }
  }
}

function shape(a,t,dt) {
  const i=a.i, n=Math.floor(abs(i-3.5)), side=i<4?-1:1, seed=i*2.39
  const tempo=t*(1.12+.05*i)+seed
  const d=a.depth/3, slack=1-d, idle=a.idle, peel=a.peel
  const fold=closeFold(a.depth)*(1-idle)*(1-a.load*.95)
  const rootX=(.2+.4*n)*side, rootZ=2.3+n*n*.039
  const idleWave=sin(tempo)*idle
  const goal=targetFor(i,a.depth,a.lean)
  const x=goal.x-rootX+idle*(sin(.84*tempo)*.094+sin(1.51*tempo)*.041+side*(.06+n*.084))
  const z=goal.z-rootZ-idle*(.3+.16*cos(.78*tempo))
  const len=Math.hypot(x,z), fx=x/len, fz=z/len
  const tipBend=idle*(2.15+.77*sin(tempo*.92)+.31*cos(t*.54+seed))+
    a.load*(2.67+.26*sin(t*12)+.4*a.strain)*(1-.45*idle) +
    .5*a.lift+.12*slack**3+peel*(2.43-.74*a.load)
  // Open the end of the arm on the downstroke. Even a quick tap gets
  // actual sand contact before the automatic return lifts the tip.
  const press=a.held?(1-a.load)*smooth(sat((a.elapsed/a.duration-.64)/.28)):0
  a.curl=approach(a.curl,min(3.95,tipBend)*(1-press),a.held?23+35*press:6+7*peel,dt)
  const span=mix(min(1.32,.41+.095*len+.22*idle+.21*a.load+.26*peel),.55,fold)
  const start=max(.52,1-span/len)
  const liftY=.1+.96*a.lift
  const ripple=a.strain*sin(t*39+i)*.047
  // Integrate one bend in a rotating plane, from flat on the sand to a
  // lifted spiral. Separate horizontal and vertical curls can oppose one
  // another at the hinge and collapse the tangent during a quick peel.
  const angle=mix(a.curl,2.27+.32*sin(tempo),fold)
  const tilt=side*mix(.61+.28*sin(seed+.96*tempo)+.32*peel-.24*a.load,PI*.5,fold)
  const step=len/48
  let forward=0,across=0
  if(fold>0) {
    // Redistribute the length in the hook through the shoulder. This
    // preserves the exact resting target while the arm folds over itself.
    for(let j=Math.floor(start*48)+1;j<=48;j++){
      const sweep=angle*Math.pow((j/48-start)/(1-start),1.21)
      forward+=step*fold*(1-cos(sweep))
      across-=step*fold*sin(tilt)*sin(sweep)
    }
  }
  let dx=0,dz=0,dy=0
  for(let j=0;j<=48;j++){
    const u=j/48, neck=sat((u-start)/(1-start)), end=smooth(sat(u*2.4))
    const node=j>>2, frac=(j&3)*.25
    const push=mix(a.push[node],a.push[min(12,node+1)],frac)
    const pull=mix(a.pull[12-node],a.pull[max(0,11-node)],frac)
    const wide=(.204+.051*slack+.013*idle)*(1-u)**.89+.033
    const radius=wide*(1+.045*cos(tempo*1.35-u*5)*idle+.046*sin(PI*u)*a.flex+
      .20*a.load*neck + .07*a.pressure*end+.055*pull-.048*push)
    a.radii[j]=radius
    const arch=sin(PI*u)
    const bend=.127+.012*slack+idle*.036
    // Let the middle continue moving even with the pad pinned to the sand.
    const loose=1-.73*smooth(sat((angle-1)/2))*smooth(sat((u-.35)/.48))
    const lateral=loose*arch*(side*.081+sin(u*6.9+seed+.52*sin(tempo))*bend+
      (.05+.021*d)*sin(tempo-u*5.2) + side*.168*(push-pull)*sin(5*u-.93))*(1-fold*.75) +
      ripple*end+across*smooth(sat(u/start))
    const length=forward*smooth(sat(u/start))
    if(neck>0) {
      const sweep=angle*Math.pow(neck,1.21)
      dx+=step*((cos(sweep)-1)*fx-fz*sin(tilt)*sin(sweep))
      dz+=step*((cos(sweep)-1)*fz+fx*sin(tilt)*sin(sweep))
      dy+=step*cos(tilt)*sin(sweep)
    }
    const px=rootX+x*u-fz*lateral+dx+length*fx
    const pz=rootZ+z*u+fx*lateral+dz+length*fz
    const sand=floor(px,pz)
    const heel=(.14+.018*sin(tempo))*Math.exp(-u*11)
    const archY=loose*arch*(.09+.066*slack+idle*(.133+idleWave*.078)+
      .1*sin(tempo-6*u)*idle + .24*a.wave-.108*a.load-.089*pull+.172*push*a.lift)
    const height=heel+archY+end*(.041*idle+.034*idleWave+liftY*a.lift)+dy+.22*peel*u*u+
      .13*abs(a.flex-a.flick)*arch+.025*a.strain*sin(t*26+u*7)*end
    const py=sand+radius+max(-radius*.13,height-a.pressure*.047*end-.013*end)
    const v=a.buffer[j]
    const response=dt===1?1:1-Math.exp(-dt*(68-26*u+10*a.slide-6*a.load))
    v.x=mix(v.x,px,response)
    v.y=mix(v.y,py,response)
    v.z=mix(v.z,pz,response)
  }
  // Soften very tight bends without moving the base or changing the sand contact.
  for(let j=0;j<=48;j++){
    const p=a.points[j].copy(a.buffer[j])
    if(j>0 && j<48) p.multiplyScalar(.5).addScaledVector(a.buffer[j-1],.25).addScaledVector(a.buffer[j+1],.25)
    p.y=max(floor(p.x,p.z)+a.radii[j]*.86,p.y)
  }
}
