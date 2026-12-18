import {routes} from './routes.js'
import {race} from './run.js'
import {display,world} from './world.js'
import {controls} from './controls.js'
import {score} from './sound.js'
import {icon,mapView,vault,relic} from './art.js'
import {clamp} from './track.js'

const canvas=document.querySelector('#world'),ui=document.querySelector('#ui'),notice=document.querySelector('#notice')
const file='beachrun.chart.v1'
const save={finished:0,relics:[false,false,false,false],mute:false}
try{
  const saved=JSON.parse(localStorage.getItem(file)||'{}')
  if(Number.isInteger(saved?.finished))save.finished=clamp(saved.finished,0,routes.length)
  save.relics=routes.map((_,i)=>saved?.relics?.[i]===true)
  save.mute=saved?.mute===true
}catch{}
function persist(){
  try{localStorage.setItem(file,JSON.stringify(save))}
  catch{notice.textContent='Storage blocked. Chart kept until this tab closes.'}
}
const music=score()
let view,p,stage,mode='',time=0,end=0,previous=0,summary=null,ink=-1,from='home'
let cue,coins,gems,metres,fill,prize,prior='',noisy=false
const maps=()=>Math.min(save.finished,3)
const isTouch=()=>matchMedia('(pointer:coarse)').matches
const clear=controls(canvas,dir=>{if(mode==='running')p.action(dir)},pause,enter,()=>p?.clear())
function show(name,body){
  clear();mode=name;ui.className=name;ui.innerHTML=body
  previous=performance.now()
}
function soundButton(){
  return '<button class="round sound" data-go="sound" aria-label="'+(save.mute?'Turn sound on':'Mute sound')+'">'+icon(save.mute?'mute':'sound')+'</button>'
}
function back(label,go='back'){return '<button class="link back" data-go="'+go+'">'+icon('back')+label+'</button>'}
function load(index){
  stage?.dispose()
  p=race(routes[index],signal)
  stage=world(view,p)
  end=0;prior=''
}
function home(){
  if(!p||p.s>0||p.route.index!==maps())load(maps())
  summary=null
  show('home',`<h1 aria-label="BeachRun">Beach<em>Run</em></h1>
   ${soundButton()}
   <button class="link chart" data-go="map">${icon('map')} Chart</button>
   <div class="launch">
    <button class="brush" data-go="${save.finished===4?'map':'run-'+maps()}">
    ${save.finished===4?'Choose island':'Run '+p.route.name} ${icon('right')}</button>
    <div class="controls">${isTouch()?'Swipe to steer, jump & slide':'Arrow keys or WASD to move'}</div>
   </div>`)
}
function run(index){
  if(!routes[index]||index>save.finished)return
  if(p.route.index!==index||p.s>0)load(index)
  summary=null;ink=-1
  hud()
}
function hud(){
  show('running',`<div class="tally"><span>${icon('coin')}<b id="coins"></b></span>
    <span id="gemCount">${icon('gem')}<b id="gems"></b></span></div>
    <div class="distance"><strong>${p.route.name}</strong><div><i id="fill"></i></div><b id="metres"></b></div>
    <button class="round pauseButton" aria-label="Pause" data-go="pause">${icon('pause')}</button>
    <div id="cue"></div><div id="prize"></div>`)
  ;[cue,coins,gems,metres,fill,prize]=['cue','coins','gems','metres','fill','prize'].map(id=>document.getElementById(id))
  prior='';updateHud()
  music.set(!save.mute)
}
function updateHud(){
  coins.textContent=p.coins;gems.textContent=p.gems;gems.parentElement.hidden=!p.gems
  metres.textContent=Math.floor(p.s)+' m'
  fill.style.transform='scaleX('+clamp(p.s/p.route.length)+')'
  if(p.relic&&!prize.innerHTML)prize.innerHTML=relic(p.route.index)+'<b>'+p.route.relic+'</b>'
  let msg='',dir='',flip=false,text=''
  const hint=p.guidance()
  if(hint?.kind==='turn'){
    flip=hint.lane<0&&!hint.taken
    dir=hint.taken?'check':'turn'
    msg=hint.taken?'Ready':(flip?'Turn left':'Turn right')
  }else if(hint){
    dir=hint.dir
    if(hint.kind==='steer')msg=(isTouch()?'Swipe ':'Move ')+dir
    else if(hint.kind==='dodge')msg=hint.steps===2?'Dodge twice':'Dodge'
    else if(hint.kind==='relic')msg=p.route.relic
    else {msg=dir==='up'?'Jump':'Slide';text='now'}
  }
  const key=msg+dir
  if(prior!==key){
    prior=key
    cue.innerHTML=msg?'<span class="'+(flip?'flip':'')+'">'+(dir?icon(dir):'')+msg+'</span>':''
  }
  cue.className=text
}
function pause(hidden){
  if(mode==='running'){
    p.clear()
    music.set(!save.mute,true)
    show('paused',`${soundButton()}<section class="break"><h2>Paused</h2>
      <p>${isTouch()?'Swipe':'Arrow keys or WASD'} · Left and right to move<br>Up to jump · Down to slide<br>Follow the pennants to turn</p>
      <button class="brush" data-go="resume">Resume ${icon('play')}</button>
      <div><button class="link" data-go="retry">Restart</button><button class="link" data-go="map">Chart</button></div></section>`)
  }else if(hidden){music.set(noisy&&!save.mute,true)}
  else if(mode==='paused')hud()
  else if(mode==='map'||mode==='vault')go('back')
  else if(mode==='failed')go('map')
}
function map(){
  if(!['map','vault'].includes(mode))from=mode
  show('map',mapView(save,ink,summary)+back(from==='paused'?'Pause':from==='failed'?'Retry':'Beach'))
  ink=-1
}
function inspect(i){
  show('vault',back('Chart')+vault(save,i))
}
function go(code){
  if(!code)return
  noisy=true
  if(code==='sound'){
    save.mute=!save.mute;persist()
    const sound=ui.querySelector('.sound'),focus=sound===document.activeElement
    sound.outerHTML=soundButton()
    if(focus)ui.querySelector('.sound').focus({preventScroll:true})
    music.set(!save.mute,mode==='paused')
    if(!save.mute)music.play('commit')
    return
  }
  if(mode!=='paused')music.set(!save.mute,mode==='map'&&from==='paused')
  if(code==='pause')pause(false)
  if(code==='resume')hud()
  if(code==='retry')run(p.route.index)
  if(code==='map')map()
  if(code==='back'){
    if(mode==='vault')map()
    else if(from==='paused'){mode='running';pause(false)}
    else if(from==='failed')run(p.route.index)
    else home()
  }
  if(code==='vault')inspect(summary?.relic?summary.index:Math.max(0,save.relics.findIndex(Boolean)))
  if(code.startsWith('item-')){
    inspect(+code.split('-')[1])
    ui.querySelector('[aria-pressed="true"]').focus({preventScroll:true})
  }
  if(code.startsWith('run-'))run(+code.split('-')[1])
}
function enter(){
  if(mode==='paused')go('resume')
  else if(mode==='failed')go('retry')
  else if(mode==='running')pause(false)
  else go(ui.querySelector('.brush')?.dataset.go)
}
ui.addEventListener('click',e=>go(e.target.closest('button')?.dataset.go))
function signal(type,e){
  stage.contact(type,e)
  music.play(type,type==='won'?p.route.index:e,stage.material())
  if(type==='fail'){
    const left=e.lane<0
    const cause={
      crate:'Dodge the marked crates',log:'Jump over driftwood',boom:'Slide beneath the boom',
      plant:'Dodge the planted claw',shift:'Follow the gap after the sidestep',claw:'Slide under the raised claw',
      turn:'Turn '+(left?'left':'right')+' at the pennants'
    }
    show('failed',`<div class="cause"><h2>${Math.round(p.s)} m</h2><p>${cause[e.kind]}</p></div>
      <div class="launch"><button class="brush" data-go="retry">Try again ${icon('replay')}</button>
      <button class="link" data-go="map">${icon('map')} Chart</button></div>`)
  }
  if(type==='won'){
    const i=p.route.index
    if(p.relic)save.relics[i]=true
    if(save.finished===i){ink=i;save.finished++}
    persist()
    summary={index:i,coins:p.coins,gems:p.gems,relic:p.relic}
    show('finish',i===3?'<h2 class="opened">Vault opened</h2>':'<h2>Landfall</h2>')
  }
}
function frame(now){
  const elapsed=Math.max(0,(now-previous)/1000)
  previous=now
  const dt=Math.min(.18,elapsed)
  if(!document.hidden&&['home','running','failed','finish'].includes(mode)){
    time+=dt
    if(mode==='running'){
      p.advance(dt)
      view.perf(elapsed)
      if(mode==='running'){updateHud();music.update(p,time,stage.sample(p.s).a)}
    }else if(mode!=='home')end+=dt
    stage.draw(dt,time,mode==='home',end)
    if(mode==='finish'&&end>(p.route.index===3?3.72:1.56))map()
  }
  requestAnimationFrame(frame)
}
function unavailable(){
  show('error','<section class="break"><h2>BeachRun</h2><p>WebGL 2 could not start. Enable hardware acceleration in your browser and retry.</p><button class="brush">Retry</button></section>')
  ui.querySelector('button').onclick=()=>location.reload()
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();unavailable()})
try{view=display(canvas)}catch(err){console.error(err);unavailable()}
if(view){
  home()
  requestAnimationFrame(frame)
}
