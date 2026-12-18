import * as T from './vendor/three.module.min.js'
import {makeCoast} from './coast.js'
import {makeHunter} from './actors.js'
import {scenery} from './props.js'
import {effects,reflections} from './fx.js'
import {makeTrack,clamp,ease} from './track.js'
import {place} from './carving.js'

export function display(canvas){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})
  const camera=new T.PerspectiveCamera(60,1,.082,198)
  let fidelity=1,frames=0,total=0
  function resize(){
    camera.aspect=innerWidth/innerHeight
    camera.fov=55+clamp((1-camera.aspect)*12,0,9)
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(2,devicePixelRatio,Math.sqrt(2190000/(innerWidth*innerHeight)))*fidelity)
    renderer.setSize(innerWidth,innerHeight,false)
  }
  window.addEventListener('resize',resize)
  resize()
  function perf(dt){
    if(!dt || dt>.24)return
    total+=dt;frames++
    if(frames===75){
      if(total>2.5&&fidelity>.65){fidelity*=.84;resize()}
      else if(total<1.38&&fidelity<.98){fidelity=Math.min(1,fidelity/.84);resize()}
      total=frames=0
    }
  }
  return {renderer,camera,perf}
}

export function world({renderer,camera},p){
  const scene=new T.Scene(),sample=makeTrack(p.route)
  const coast=makeCoast(scene,p.route,sample)
  const hero=makeHunter(),fx=effects(scene,p,sample,coast)
  scene.add(hero.root)
  const reflection=reflections(scene)
  const twin=reflection.mirror(hero.root)
  const props=scenery(scene,p,sample,fx.shade,reflection.mirror)
  let cameraX=0
  function material(){
    return sample(p.s).y?'wood':coast.wet(p.s,p.x)>.48?'wet':'sand'
  }
  function contact(type,e){
    fx.contact(type,e)
    if(type==='fail'||type==='won')fx.burst(p.s,p.x,.6,64,type==='won'?'shine':'step')
  }
  function draw(dt,t,idle,end){
    const fail=p.state==='failed'?ease(end/.45):0, win=p.state==='won'?end:0
    const final=p.route.index===3
    const s=p.s+(win?ease(win/1.53)*4.3:0)-fail*.88
    const x=p.x*(1-ease(win/1.18)),pos=sample(s,x),lane=sample(s)
    const slope=Math.atan(sample(s+.5).y-sample(s-.5).y)
    const passed=win>1.3
    const jump=p.y*(1-fail)
    place(hero.root,pos,jump)
    hero.pose({time:t,phase:win?(s/4.35)%1:p.phase,jump:p.jump,slide:p.slide*(1-fail),
      bank:p.bank*(1-fail),slope,fall:fail,idle:idle||passed,land:p.land})
    const narrow=clamp((1-camera.aspect)*1.6)
    const start=ease(s/6.4)
    const back=4.74+start*(.09+.59*narrow)
    const follow=(.52+narrow*.23)*x
    cameraX+=(follow-cameraX)*(1-Math.exp(-dt*9))
    const yaw=sample(s+2).a*.45+sample(s+5.5).a*.55
    const lift=2.23+start*(.79+.18*narrow)
    const where=sample(s,cameraX)
    camera.position.set(where.x-Math.sin(lane.a)*back,
      lift+sample(s-.68).y+.13*jump-.062*p.land-.17*p.slide+.42*fail,
      where.z+Math.cos(lane.a)*back)
    const pitch=.12+start*(.115+.011*narrow)-.023*jump+.021*fail
    camera.rotation.set(-pitch,-yaw,0,'YXZ')
    if(win&&final){
      camera.position.y+=ease(win/2)*.6
      camera.rotation.x+=ease(win/1.24)*(.071+.034*narrow)
    }
    coast.update(s,t,camera)
    props(s,t,win,coast.wet)
    const moisture=pos.y?0:coast.wet(s,x)
    twin.visible=moisture>.08
    reflection.update(t,pos.y,moisture)
    fx.shade(s-.2,x,1.58,1.8+p.slide,.8-jump*.22)
    fx.shade(s-1.6,x-.05,1.29,4.42,.39-.3*moisture)
    fx.update(s,t,dt)
    renderer.render(scene,camera)
  }
  function dispose(){
    const gone=new Set()
    function clean(o){if(o && !gone.has(o)){gone.add(o);o.dispose?.()}}
    scene.traverse(obj=>{
      clean(obj.geometry);clean(obj.skeleton)
      const mat=obj.material
      clean(mat?.map);clean(mat)
      if(obj.isInstancedMesh)clean(obj)
    })
    coast.dispose()
    scene.clear()
  }
  return {draw,contact,material,dispose,sample}
}
