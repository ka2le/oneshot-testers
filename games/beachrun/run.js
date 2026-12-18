import {clamp} from './track.js'
export const loot=['coin','gem','relic']
export const jumpTime=.86,slideTime=.88
export const lateralTime=.235
export function race(route,emit=()=>{}){
  const events=route.events.map(e=>({...e, lane:e.lane||0}))
  const v=route.speed
  const p={route,events,s:0,x:0,lane:0,speed:v,slide:0,jump:0,y:0,land:0,bank:0,
    phase:0,coins:0,gems:0,relic:false,steps:0,state:'running',turn:null}
  const bends=events.filter(e=>e.kind==='turn')
  let jumping=0,sliding=0,queue='',next=0,lean=0,leanTime=0,slideMark=0
  let descent=1
  const buffer=()=>bends.find(t=>!t.passed && t.s-p.s<=1.85*v && t.s-p.s>=-.12*v)
  // Keep the cue tied to the same event, lane and safe time as collision.
  // A swipe on its first visible frame must still work at contact.
  function guidance(){
    const turn=p.turn
    if(turn&&!turn.passed)return {kind:'turn',lane:turn.lane,taken:turn.taken}
    if(route.index===0){
      // Leave enough time to take the previous trail's final coin.
      if(p.s>14&&p.s<20.5&&p.lane===0)return {kind:'steer',dir:'left'}
      if((p.s>28&&p.s<33.5&&p.lane===-1)||(p.s>39&&p.s<44.5&&p.lane===0))
        return {kind:'steer',dir:'right'}
    }
    for(let i=next;i<events.length;i++){
      const e=events[i],eta=(e.s-p.s)/v,k=e.kind
      if(eta>1.86)break
      if(e.passed||eta<=0||k==='coin'||k==='gem'||k==='vista')continue
      if(k==='log'||k==='relic'){
        if(k==='relic'&&p.lane!==e.lane)return
        if(eta<jumpTime-.11&&!(jumping>eta+.08||queue==='up'))
          return {kind:k,dir:'up'}
        return
      }
      if(k==='boom'||k==='claw'){
        if(eta<slideTime-.09&&!(sliding>eta+.06||queue==='down'))
          return {kind:k,dir:'down'}
        return
      }
      if(eta>1.55&&k!=='shift')return
      const blocked=[]
      for(let j=i;j<events.length&&events[j].s===e.s;j++){
        const gate=events[j]
        if(gate.kind==='shift')blocked.push(-gate.lane)
        if(gate.kind==='plant'||gate.kind==='crate')blocked.push(gate.lane)
      }
      if(!blocked.includes(p.lane))return
      const open=[-1,0,1].filter(lane=>!blocked.includes(lane))
      // Prefer the nearest safe lane. Break ties with the actual coin trail.
      const marked=events.slice(i,i+5).find(item=>item.s-e.s<v*.53&&loot.includes(item.kind))
      const cost=lane=>Math.abs(p.lane-lane)-(marked?.lane===lane?.1:0)
      const target=open.sort((a,b)=>cost(a)-cost(b))[0]
      return {kind:'dodge',dir:target<p.lane?'left':'right',steps:Math.abs(target-p.lane)}
    }
  }
  function action(dir) {
    if(p.state!=='running')return
    if(dir==='left'||dir==='right'){
      const d=dir==='right'?1:-1,t=buffer()
      if(t){
        if(!t.taken && t.lane===d) { t.taken=true; lean=d; leanTime=(t.s-p.s)/v+.8;emit('commit',t) }
        else if(!t.taken)emit('wrong',t)
        return
      }
      const lane=clamp(p.lane+d,-1,1)
      if(lane!==p.lane){p.lane=lane;emit('move',lane)}
      return
    }
    if(jumping>0){
      // A quick down swipe lands through the remaining poses in ~95 ms.
      // Truncating jumping directly would teleport the body through the arc.
      if(dir==='down'){descent=Math.max(1,jumping/.095);queue='down'}
      else if(jumping<.16)queue='up'
      return
    }
    if(dir==='up'){
      sliding=0;jumping=jumpTime;descent=1;queue='';emit('jump')
    } else if(!sliding || sliding<.18){
      sliding=slideTime;slideMark=0;emit('slide')
    }
  }
  function clear(){
    queue=''
    // Accepted gestures are actions. Only cancel a still pending landing buffer.
  }
  function fail(e){p.state='failed';p.hit=e;emit('fail',e)}
  function tick(dt){
    if(p.state!=='running')return
    p.s+=v*dt
    const dx=p.lane*2-p.x
    p.x+=clamp(dx,-dt*2/lateralTime,dt*2/lateralTime)
    leanTime=Math.max(0,leanTime-dt)
    p.bank+=(clamp(dx*2,-1,1)*.92+lean*clamp(leanTime*3)*.65-p.bank)*(1-Math.exp(-dt*13))
    p.land=Math.max(0,p.land-dt*5)
    if(jumping){
      jumping=Math.max(0,jumping-dt*descent)
      if(!jumping){
        p.land=1; emit('land')
        if(queue){let d=queue;queue='';action(d)}
      }
    }
    sliding=Math.max(0,sliding-dt)
    p.slide+=clamp((sliding?clamp(sliding/.115):0)-p.slide,-12*dt,12*dt)
    p.jump=jumping?1-jumping/jumpTime:0
    p.y=5.56*p.jump*(1-p.jump)
    p.phase=p.s/4.35%1
    const steps=Math.floor(p.s/2.175)
    if(steps>p.steps){
      p.steps=steps
      if(!jumping&&p.slide<.2)emit('step',steps%2?1:-1)
    }
    if(p.slide>.55&&p.s>slideMark){slideMark=p.s+.15;emit('groove')}
    p.turn=buffer()||null
    for(let i=next;i<events.length;i++){
      const e=events[i],eta=(e.s-p.s)/v,k=e.kind
      if(eta>3.1)break
      if(e.passed)continue
      if(!e.cued&&eta<=(k==='turn'?1.85:k==='shift'?2.45:k==='boom'?2.15:1.55)){
        emit('cue',e);e.cued=true
      }
      if(loot.includes(k)){
        if(Math.abs(e.s-p.s)<.72 && Math.abs(e.lane*2-p.x)<.94 &&
          Math.abs((e.y??.95)-(.95+p.y-p.slide*.42))<1.01){
          e.taken=e.passed=true
          if(k==='relic')p.relic=true
          else if(k==='gem')p.gems++
          else p.coins++
          emit('take',e)
        }
        if(e.s-p.s<-.74)e.passed=true
      } else if(k==='turn'){
        if(eta<=0&&e.taken){e.passed=true;emit('turned',e)}
        else if(eta<-.12)return fail(e)
      } else if(eta<=0){
        if(k==='log' && p.y<.46 || (k==='claw'||k==='boom') && p.slide<.51 ||
          ['crate','plant','shift'].includes(k) && Math.abs((k==='shift'?-1:1)*e.lane*2-p.x)<.94)
          return fail(e)
        e.passed=true
        emit('pass',e)
      }
    }
    while(events[next]?.passed)next++
    if(p.s>=route.length){p.state='won';emit('won')}
  }
  function advance(dt){
    while(dt>1e-8 && p.state==='running'){const h=Math.min(dt,1/120);tick(h);dt-=h}
  }
  return Object.assign(p,{action,advance,clear,guidance})
}
