import * as T from 'three'
import {createInput} from './input.js'
import {makeArm,reach,release,stepArm} from './pose.js'
import {createSkin} from './skin.js'
import {createPool} from './pool.js'
import {createLife} from './life.js'
import {makeBody} from './body.js'
import {createWake} from './wake.js'
import {makeSound} from './sound.js'
import {controls} from './keys.js'

function fail(message) {
  const box=document.getElementById('error')
  box.hidden=false
  box.textContent=message
}
function start() {
  const canvas=document.getElementById('water')
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.08,70)
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})
  const debug=new URLSearchParams(location.search).has('lab')
  let quality=1,period=0,frameCount=0
  function resize(){
    camera.aspect=innerWidth/innerHeight
    camera.position.set(0,4.6,6)
    camera.rotation.x=-32*Math.PI/180
    camera.fov=Math.atan(Math.tan(Math.PI*.15)*Math.max(1,1.31/camera.aspect))*360/Math.PI
    // Keep the near edge at the base of the arms in a narrow desktop window.
    const padding=Math.max(0,innerHeight-innerWidth/1.31)
    if(padding)camera.setViewOffset(innerWidth,innerHeight,0,-.43*padding,innerWidth,innerHeight)
    else camera.clearViewOffset()
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(quality*Math.min(1.75,devicePixelRatio,Math.sqrt(2350000/(innerWidth*innerHeight))))
    renderer.setSize(innerWidth,innerHeight,false)
  }
  resize()
  addEventListener('resize',()=>{resize();if(api.paused)render(0)})
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault()
    fail('The pool lost its graphics context. Reload to restore it. Your keys are saved.')
  })
  const input=createInput(), arms=Array.from({length:8},(_,i)=>makeArm(i))
  const pool=createPool(scene,camera,renderer),skin=createSkin(scene,arms),body=makeBody(scene)
  const sound=makeSound(),wake=createWake(scene)
  const events=[]
  function emit(type,pos,i,animal){
    if(debug) {
      events.push({t,type,i,id:animal?.id})
      if(events.length>200)events.shift()
    }
    sound.event(type,pos)
    wake.event(type,pos)
    if(type==='eat'){body.eat();ui.fed()}
  }
  const life=createLife(scene,emit)
  let t=0,last=performance.now(),acc=0,then=0
  const step=1/120
  function advance(){
    const now=performance.now()
    const delta=Math.min(.14,(now-last)/1000)
    last=now
    if(api.paused || document.hidden) return
    acc+=delta
    while(acc>=step){
      acc-=step
      t+=step
      for(const a of arms)stepArm(a,t,step,life.catches[a.i],emit)
      life.step(t,step,arms)
    }
  }
  const api={
    get time(){return t}, arms,life,input,sound,paused:false,
    press(id,key) {
      advance()
      const tap=input.press(id,key,performance.now()/1000)
      if(!tap || api.paused)return tap
      if(tap.migrate!==null){
        release(arms[tap.migrate],true)
        tap.slide=true
      }
      reach(arms[tap.i],tap)
      return tap
    },
    release(id){
      advance()
      const tap=input.release(id,performance.now()/1000)
      if(tap)release(arms[tap.i])
    },
    clear(){
      input.clear()
      for(const a of arms)if(a.held)release(a,true)
    },
    pause(value){
      api.paused=value
      last=performance.now()
      if(value)sound.suspend()
      else sound.resume()
    }
  }
  const ui=controls(api)
  const screen=new T.Vector3()
  function project(p){
    screen.copy(p).project(camera)
    return {x:(1+screen.x)*innerWidth/2,y:(1-screen.y)*innerHeight/2}
  }
  function render(dt){
    pool.update(t,dt)
    skin.update(t,dt)
    body.update(t,dt,life.catches.some(Boolean)?1:0)
    life.update(t,dt)
    wake.update(t,dt,arms,canvas.height)
    sound.update(arms,t)
    ui.update(t,project)
    renderer.render(scene,camera)
  }
  let timestamp
  function frame(now){
    const elapsed=now-timestamp
    timestamp=now
    advance()
    if(!api.paused && !document.hidden){
      if(elapsed>0 && elapsed<1000 && t>1.45){
        period+=elapsed
        if(++frameCount===40){
          const avg=period/frameCount
          const next=avg>29?Math.max(.66,quality-.17):avg<18.5?Math.min(1,quality+.085):quality
          if(next!==quality && !debug){quality=next;resize()}
          frameCount=period=0
        }
      }
      render(t-then)
      then=t
    }
    requestAnimationFrame(frame)
  }
  if(debug)window.lab={api,scene,camera,events,renderer,project,render}
  requestAnimationFrame(frame)
}
try{start()}catch(err){
  fail('Soft Reach needs WebGL 2. Turn on graphics acceleration and reload. '+err.message)
  console.error(err)
}

