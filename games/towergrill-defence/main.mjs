import {create,command,step,DT,tools,foods,globals,waves,refund,reach} from './sim.mjs'
import {Renderer,ready,icon,postcard,tableau,preview} from './render.mjs'
import {Kitchen} from './sound.mjs'
const $=id=>document.getElementById(id)
const board=$('board'),detail=$('detail'),audio=new Kitchen(),view=new Renderer(board,audio)
const names={summer:'Sunday at the long table',winter:'First snow, last grill'}
const keys=Object.keys(tools),ui={}
const read=key=>{try{return JSON.parse(localStorage.getItem('tg3.'+key))}catch{return null}}
const write=(key,value)=>{try{localStorage.setItem('tg3.'+key,JSON.stringify(value));return true}catch{return false}}
let s=null,speed=1,paused=false,lag=0,previous=0,lastSave=0,lastHud='',lastMap='',lastScene=-1
let pointer=null,drag=null,mode='',returnFocus=null,noticeTimer
function notice(text,delay=2400){
 clearTimeout(noticeTimer);$('note').textContent=text;$('note').hidden=false
 noticeTimer=setTimeout(()=>$('note').hidden=true,delay)
}
function save(){
 if(!s)return
 if(s.phase==='won'||s.phase==='lost'){
  write(s.map+'result',{phase:s.phase,history:s.history});write(s.map,null)
  if(s.phase==='won')write(s.map+'best',Math.max(read(s.map+'best')||0,s.life))
 }else if(!write(s.map,s))notice('Storage unavailable · keep this tab open')
 lastSave=s.tick
}
function volume(){
 $('sound').setAttribute('aria-label',audio.muted?'Turn sound on':'Mute music and effects')
 $('sound').innerHTML='<svg viewBox="0 0 36 32"><path fill="#41202a" d="M1 10H8L19 1V31L8 22H1Z"/><path d="'+(audio.muted?'M24 11L33 21M33 11L24 21':'M24 9Q31 16 24 23M29 4Q40 16 29 28')+'" stroke="#41202a" fill="none" stroke-width="3.3" stroke-linecap="round"/></svg>'
}
audio.mute(!!read('mute'));volume()
$('sound').onclick=()=>{audio.mute(!audio.muted);write('mute',audio.muted);volume();audio.click()}
document.addEventListener('pointerdown',()=>audio.enable())
function home(){
 if(s){save();lastMap=s.map}
 s=null;close();$('shift').hidden=true;$('home').hidden=false;$('note').hidden=true
 $('choices').replaceChildren()
 for(const map in names){
  const saved=read(map),best=read(map+'best'),cold=map==='winter'
  const card=document.createElement('div')
  card.className='card '+map
  card.innerHTML='<button class="scene" id="'+map+'"><canvas width="1080" height="585"></canvas><strong>'+names[map]+'</strong><small>'+
   (saved?'Wave '+Math.min(24,saved.wave+(saved.phase==='prep'))+' · '+saved.life+' plates left':best?'Best finish · '+best+' plates':cold?'Two lanes · Snow & ice':'One lane · Charcoal pit')+
   '</small><b>'+(saved?'Resume':'Play')+' ›</b></button>'+(saved?'<button class="new">New cookout</button>':'')
  $('choices').append(card)
  card.querySelector('.scene').onclick=()=>openMap(map,saved)
  if(saved)card.querySelector('.new').onclick=e=>{
   if(e.currentTarget.dataset.sure)openMap(map)
   else {e.currentTarget.textContent='Replace wave '+Math.max(1,saved.wave)+' save? Start over';e.currentTarget.dataset.sure='1'}
  }
 }
 if(lastMap)$(lastMap).focus({preventScroll:true})
 lastScene=-1
}
function openMap(map,saved){
 s=saved||create(map);paused=s.phase==='run';lag=0;speed=1;lastHud=''
 $('home').hidden=true;$('shift').hidden=false;$('note').hidden=true;$('result').hidden=true;finished(false)
 view.reset(s);close();hud();save();audio.click();board.focus({preventScroll:true})
 if(paused)notice('Paused · resume with Space or ▶')
}
$('back').onclick=home
function close(focus=false){
 ui.touchSpot=null;ui.blind=null
 ui.kind='';ui.ghost=null;ui.selected=null;mode='';drag=null
 detail.hidden=true;detail.className='';detail.replaceChildren()
 for(const el of $('rack').children)el.setAttribute('aria-pressed','false')
 $('grill').setAttribute('aria-expanded','false')
 board.style.cursor='default'
 if(focus&&returnFocus?.isConnected)returnFocus.focus({preventScroll:true})
 returnFocus=null
}
function hidePreview(){if(mode==='preview'){detail.hidden=true;mode=''}}
function panel(html,x,y,kind,focus=false){
 mode=kind
 if(kind!=='preview')$('note').hidden=true
 detail.hidden=false;detail.className=kind==='preview'?kind:''
 detail.style.cssText='';detail.innerHTML=(kind==='preview'?'':'<button class="x" aria-label="Close">×</button>')+html
 detail.querySelectorAll('canvas').forEach(el=>icon(el,el.dataset.kind))
 const w=detail.offsetWidth/$('world').clientWidth*1200,h=detail.offsetHeight/$('world').clientHeight*650
 if(kind==='preview'){
  detail.style.left=Math.max(9,Math.min(1191-w,x-w/2))/12+'%'
  return
 }
 detail.querySelector('.x').onclick=()=>close(true)
 const left=x<0?-x-w/2:x+w+48<1200?x+42:x-w-42
 detail.style.left=Math.max(8,Math.min(1192-w,left))/12+'%'
 detail.style.top=Math.max(5,Math.min(641-h,y-h/2))/6.5+'%'
 if(focus)detail.querySelector('button:not(.x)')?.focus({preventScroll:true})
}
const face=kind=>'<canvas class="face" width="140" height="140" data-kind="'+kind+'"></canvas>'
const price=n=>'<span class="price"><i></i>'+n+'</span>'
function previewText(text,x){panel(text,x,0,'preview')}
function label(el,text,x=600){
 el.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'&&s&&!ui.kind&&(!mode||mode==='preview'))previewText(typeof text==='function'?text():text,x)})
 el.addEventListener('pointerleave',()=>{if(!ui.kind)hidePreview()})
 el.addEventListener('focus',()=>{if(el.matches(':focus-visible')&&!ui.kind&&s&&!mode)previewText(typeof text==='function'?text():text,x)})
 el.addEventListener('blur',()=>{if(!ui.kind)hidePreview()})
}
function choose(kind,keyboard=false){
 const again=ui.kind===kind
 close();if(again)return
 returnFocus=$('buy-'+kind)
 ui.kind=kind;audio.click()
 returnFocus.setAttribute('aria-pressed','true')
 board.style.cursor='crosshair'
 if(keyboard){
  board.focus({preventScroll:true});aim(pointer||{x:s.map==='summer'?436:655,y:s.map==='summer'?271:303})
 }else previewText(tools[kind].desc+(s.cash<80?' Need $'+(80-s.cash)+' more.':''),420)
}
function aim(p){
 pointer=p
 if(ui.kind){
  hidePreview()
  ui.ghost=preview(s,{x:p.x,y:p.y,kind:ui.kind})
 }
}
function action(a){
 if(!command(s,a))return false
 if(a.type!=='start')audio.buy(a.x??600)
 else audio.click()
 lastHud='';hud();save()
 return true
}
function place(){
 const p=ui.ghost
 if(!p?.valid){notice('Find a clear spot inside the marked counters');return}
 if(!p.dots.length&&(!ui.blind||near(ui.blind,p)>4)){
  ui.blind=p;notice('No food in reach · click again to build here');return
 }
 if(s.cash<80){notice('Need $'+(80-s.cash)+' more for the '+tools[ui.kind].name.toLowerCase());return}
 const kind=ui.kind
 if(action({type:'build',kind,x:p.x,y:p.y})){
  close();pointer=p
  if(s.towers.length===1&&s.wave===0)notice(keys.indexOf(kind)>2?'Add a fork, plancha or brazier to cook.':'Tools aim automatically. Tap one to upgrade or sell.')
 }
}
function option(id,title,info,cost){
 return '<button id="'+id+'" class="'+(s.cash<cost?'low':'')+'"><div>'+title+'<small>'+info+'</small></div>'+price(cost)+'</button>'
}
function inspect(a,focus=false){
 close();returnFocus=board;ui.selected=a.id
 const d=tools[a.kind],br=d[a.branch]
 let text='<h2>'+d.name+' · '+(br?br[0]:'Level '+a.level)+'</h2><p>'+(br?br[1]:d.desc)+'</p>'
 if(a.level===1)text+=option('upgrade','Upgrade',d.second,d.upgrade)
 if(a.level===2)for(const branch of ['a','b'])text+=option('branch-'+branch,...d[branch],d.branch)
 const aimable=!(a.kind==='pan'&&a.branch==='a'||a.kind==='tongs'&&a.branch||a.kind==='salt'&&a.branch==='b')
 if(a.kind==='pan'&&!a.branch)text+='<small>Priority applies to ridges.</small>'
 const priority={first:'Front',strong:'Toughest',fast:'Fastest',last:'Back'}
 text+='<div class="row">'+(aimable?'<button id="target">'+priority[a.target]+' ↻</button>':'')+'<button id="sell">Sell +$'+refund(s,a)+'</button></div>'
 panel(text,a.x,a.y,'station',focus)
 for(const id of ['upgrade','branch-a','branch-b']){
  const el=$(id)
  if(el)el.onclick=e=>{
   const cost=a.level===1?d.upgrade:d.branch
   if(action({type:'upgrade',id:a.id,branch:id.split('-')[1]}))inspect(a,!e.detail)
   else notice('Need $'+(cost-s.cash)+' more')
  }
 }
 if($('target'))$('target').onclick=()=>{
  const vals=Object.keys(priority)
  action({type:'target',id:a.id,target:vals[(vals.indexOf(a.target)+1)%vals.length]})
  $('target').textContent=priority[a.target]+' ↻'
 }
 $('sell').onclick=()=>{action({type:'sell',id:a.id});close(true)}
}
function mods(focus=false){
 close();returnFocus=$('grill')
 $('grill').setAttribute('aria-expanded','true')
 let body='<h2>Grill mods</h2>'
 for(const [k,g] of Object.entries(globals)){
  body+=s.globals[k]?'<p class="owned">✓ '+g.name+'<small>'+g.desc+'</small></p>':option('mod-'+k,g.name,g.desc,g.price)
 }
 panel(body,-1024,650,'mods',focus)
 for(const [kind,g] of Object.entries(globals)){
  const el=$('mod-'+kind)
  if(el)el.onclick=e=>{
   if(action({type:'global',kind})){mods(!e.detail);notice(g.name+' installed for this cookout')}
   else notice('Need $'+(g.price-s.cash)+' more')
  }
 }
}
$('grill').onclick=e=>mode==='mods'?close():mods(!e.detail)
function orders(){
 if(mode==='orders'){close();return}
 close();returnFocus=$('menu')
 const i=s.phase==='prep'?s.wave:s.wave-1,w=waves[s.map][i]
 ui.orderIndex=s.index
 let text='<h2>'+w.name+'</h2>',kinds=new Set()
 const list=w.list.slice(s.phase==='prep'?0:s.index)
 if(!list.length)text+='<p>Last order on the grill</p>'
 for(const lane of new Set(list.map(a=>a.lane))){
  if(s.map==='winter')text+='<h3>'+(lane?'Log board · fast':'Pantry · icy')+'</h3>'
  text+='<div class="trains">'
  let last=-99
  for(const a of list.filter(a=>a.lane===lane)){
   if(a.time-last>2)text+=(last<0?'':'</div>')+'<div>'
   text+=face(a.kind);kinds.add(a.kind);last=a.time
  }
  text+='</div></div>'
 }
 for(const k of kinds)text+='<div class="row">'+face(k)+'<p>'+foods[k][4]+'</p></div>'
 panel(text,-600,0,'orders')
}
$('menu').onclick=orders
$('ledger').onclick=()=>{
 if(mode==='ledger'){close();return}
 close();returnFocus=$('ledger')
 let text='<h2>'+s.life+' plates left</h2><p>'+s.cooked+' orders cooked · $'+s.earned+' earned</p>'
 if(!s.leaks.length)text+='<p>Each raw order costs a plate and its tip. A raw boss ends the cookout.</p>'
 else{
  text+='<h3>$'+s.missed+' in missed tips</h3>'
  for(const l of s.leaks)text+='<div class="row">'+face(l.part)+'<p>Wave '+l.wave+' · '+foods[l.part][0]+' '+Math.round(l.progress*100)+'% cooked · −$'+l.tip+'</p></div>'
 }
 panel(text,-170,0,'ledger')
}
function toggle(){
 if(!s||['lost','won'].includes(s.phase))return
 paused=!paused;lag=0;audio.click();hud();save();if(!paused&&mode==='food')close()
 if(paused)notice('Paused · build freely or press Space to resume',3500)
 else $('note').hidden=true
}
$('pause').onclick=toggle
$('speed').onclick=()=>{if(s){speed=speed===4?1:speed*2;audio.click();hud()}}
$('go').onclick=()=>{
 if(!s)return
 if(paused){toggle();return}
 if(s.phase==='run'){orders();return}
 if(s.phase==='prep'){close();$('note').hidden=true;action({type:'start'})}
}
function finished(done){
 $('shift').classList.toggle('finished',done)
 if(done)$('note').hidden=true
 for(const el of document.querySelectorAll('footer,#speed,#pause,#menu,#ledger,#stations,#board'))el.inert=done
}
function end(){
 close()
 const won=s.phase==='won',report=$('result'),title=won?(s.map==='winter'?'Feast by lantern light':'Dinner in the sun!'):'Out of plates'
 const msg=won?(s.map==='winter'?'The hatch swings open. The roast is piping hot.':'The last skewer lands. Everyone gets a plate.'):'Wave '+s.wave+' · '+foods[s.leaks[0].part][0]+' reached the plate raw.'
 finished(true);report.hidden=false
 report.innerHTML='<article><canvas width="760" height="222"></canvas><h2>'+title+'</h2><p>'+msg+'</p><p>'+s.cooked+' cooked · '+s.life+' plates left · $'+s.missed+' missed</p><button id="again" class="primary">Cook again</button><button id="return">Both maps</button></article>'
 tableau(report.querySelector('canvas'),s)
 $('again').onclick=()=>openMap(s.map)
 $('return').onclick=home
 $('again').focus({preventScroll:true})
 save()
}
function hud(){
 const key=[s.phase,s.wave,s.cash,s.life,s.index,paused,speed].join()
 if(key===lastHud)return
 lastHud=key
 $('cash').textContent=s.cash;$('life').textContent=s.life
 const prep=s.phase==='prep',i=prep?s.wave:s.wave-1,w=waves[s.map][i]
 $('wave').textContent=(paused?'Paused · ':'')+'Wave '+(i+1)+'/24  ·  '+w.name+'  ▾'
 $('hint').textContent=!s.wave&&!s.towers.length?
   'Cook every order before it reaches the plate. Drag a tool onto a counter.':w.hint
 $('go').textContent=paused?'Resume ▶':prep?'Start wave':(w.list.length-s.index)+' to come ▾'
 $('go').classList.toggle('playing',!prep||paused)
 $('speed').textContent=speed+'×'
 $('pause').textContent=paused?'▶':'Ⅱ'
 $('pause').setAttribute('aria-label',paused?'Resume':'Pause')
 for(const button of $('rack').children)button.classList.toggle('low',s.cash<80)
 if(mode==='station'&&$('sell')){
  const a=s.towers.find(a=>a.id===ui.selected)
  if(a)$('sell').textContent='Sell +$'+refund(s,a)
 }
 const taps=$('stations')
 if(taps.dataset.list!==s.towers.map(t=>t.id).join()||taps.dataset.map!==s.map){
  taps.dataset.map=s.map;taps.dataset.list=s.towers.map(t=>t.id).join();taps.replaceChildren()
  for(const t of s.towers){
   const b=document.createElement('button');b.setAttribute('aria-label','Inspect '+tools[t.kind].name+' '+t.id)
   b.style.left=t.x/12+'%';b.style.top=t.y/6.5+'%';b.onclick=()=>inspect(t,true)
   taps.append(b)
  }
 }
}
function coords(e){
 const b=board.getBoundingClientRect()
 return {x:Math.round((e.clientX-b.x)*1200/b.width),y:Math.round((e.clientY-b.y)*650/b.height)}
}
function onBoard(p){return p.x>=0&&p.x<=1200&&p.y>=0&&p.y<=650}
function near(item,p){return Math.hypot(item.x-p.x,item.y-p.y)}
board.onpointermove=e=>{
 const p=coords(e)
 if(ui.kind)aim(p)
 else{
  pointer=p
  board.style.cursor=s.towers.some(a=>near(a,p)<a.radius+4)||s.food.some(f=>near(f,p)<26)?'pointer':'default'
 }
}
board.onpointerdown=e=>{
 if(e.button!==0||!s||!$('result').hidden)return
 const p=coords(e)
 board.focus({preventScroll:true})
 if(ui.kind){
  aim(p);drag={id:e.pointerId,from:'board'};board.setPointerCapture(e.pointerId);return
 }
 const a=s.towers.find(a=>near(a,p)<a.radius+4)
 if(a){inspect(a);return}
 const f=s.food.find(f=>near(f,p)<26&&f.air<=0)
 close()
 if(f){
  if(!paused)toggle()
  $('note').hidden=true
  panel('<h2>'+foods[f.kind][0]+'</h2><p>'+Math.round(f.progress*100)+'% cooked · '+Math.round(f.heat*100)+'% heat</p>'+foods[f.kind][4],f.x,f.y,'food')
 }
}
board.onpointerup=e=>{
 if(drag?.id===e.pointerId){
  drag=null
  const p=coords(e)
  if(!onBoard(p))return
  if(e.pointerType==='touch'&&ui.ghost?.valid&&ui.ghost.dots.length&&(!ui.touchSpot||near(ui.touchSpot,p)>34)){
   ui.touchSpot=p;notice('Tap the tool again to place it',2600)
   return
  }
  if(e.pointerType==='touch'&&ui.touchSpot)aim(ui.touchSpot)
  $('note').hidden=true
  place()
 }
}
board.onpointerleave=()=>{if(ui.kind&&!drag&&!ui.touchSpot)ui.ghost=null}
board.oncontextmenu=e=>{e.preventDefault();close()}
window.addEventListener('pointercancel',()=>{drag=null})
document.addEventListener('keydown',e=>{
 if(!s||!$('result').hidden||e.altKey||e.ctrlKey||e.metaKey)return
 audio.enable()
 if(e.key==='Escape'){close(true);return}
 if(e.code==='Space'&&(!(e.target instanceof HTMLButtonElement)||e.target===$('go')||e.target===$('speed')||e.target===$('pause'))){e.preventDefault();toggle();return}
 if(e.key==='p'||e.key==='P'){toggle();return}
 if(e.key==='g'||e.key==='G'){$('grill').click();return}
 if(e.key==='s'||e.key==='S'){$('speed').click();return}
 if(e.key==='m'||e.key==='M'){$('sound').click();return}
 if(keys[+e.key-1]){choose(keys[+e.key-1],true);return}
 if(e.target instanceof HTMLButtonElement)return
 if(e.key==='Enter'){e.preventDefault();if(ui.kind)place();else $('go').click();return}
 if(e.key.startsWith('Arrow')&&ui.kind){
  e.preventDefault()
  const p={...(pointer||{x:600,y:325})},d=e.shiftKey?1:12
  p.x=Math.min(1200,Math.max(0,p.x+(e.key==='ArrowLeft'?-d:e.key==='ArrowRight'?d:0)))
  p.y=Math.min(650,Math.max(0,p.y+(e.key==='ArrowUp'?-d:e.key==='ArrowDown'?d:0)))
  aim(p)
 }
})
function suspend(){
 if(!s)return
 if(s.phase==='run'&&!paused)toggle()
 save()
}
window.addEventListener('blur',suspend)
window.addEventListener('pagehide',save)
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()})
function rack(){
 for(const [index,kind] of keys.entries()){
  const b=document.createElement('button'),d=tools[kind]
  b.id='buy-'+kind
  b.setAttribute('aria-label',d.name+', $80. '+d.desc+' Key '+(index+1))
  b.innerHTML='<canvas width="170" height="170"></canvas>'+d.name+price(d.price)
  icon(b.querySelector('canvas'),kind)
  b.onpointerdown=e=>{
   if(e.button!==0)return
   drag={id:e.pointerId,from:'rack'};b.setPointerCapture(e.pointerId)
  }
  b.onpointermove=e=>{
   if(drag?.id!==e.pointerId||drag.from!=='rack')return
   const p=coords(e)
   if(onBoard(p)){
    if(ui.kind!==kind){choose(kind);drag={id:e.pointerId,from:'rack'}}
    aim(p)
   }
  }
  b.onpointerup=e=>{
   if(drag?.id===e.pointerId&&onBoard(coords(e))){
    drag=null;b.dataset.block='1';aim(coords(e));place()
    setTimeout(()=>delete b.dataset.block,100)
   }
   drag=null
  }
  b.onclick=e=>{if(!b.dataset.block)choose(kind,!e.detail)}
  label(b,d.name+' · '+d.desc,110+index*100)
  $('rack').append(b)
 }
 label($('grill'),'Spend tips to change the grill for this cookout',998)
 label($('menu'),'See the order of arrivals and cooking reactions')
 label($('ledger'),'Plates left · inspect raw orders and lost tips',220)
 label($('back'),'Save this shift and choose a cookout',180)
 label($('pause'),'Pause and build · P',1060)
 label($('sound'),()=>audio.muted?'Turn sound on · M':'Mute music and effects · M',1010)
 label($('speed'),'Cycle through 1×, 2× and 4× · S',1040)
}
function update(now){
 const dt=Math.max(0,Math.min(.5,(now-previous)/1000))
 previous=now
 if(!s){
  if(now-lastScene>=50||lastScene<0){
   for(const map in names)postcard($(map).querySelector('canvas'),map,now/1000)
   lastScene=now
  }
 }else{
  const playing=!paused&&s.phase==='run'
  if(playing){
   lag+=dt*speed
   while(lag>=DT&&s.phase==='run'){
    step(s);lag-=DT
    if(s.phase!=='run'){
     lag=0;save();close()
     if(s.phase==='prep')notice('Wave '+s.wave+' served · +$32 for the next order')
     else end()
    }
   }
   if(s.tick-lastSave>=75)save()
   if(mode==='orders'&&s.index!==ui.orderIndex){mode='';orders()}
   hud()
  }
  if(!paused)audio.music(s.map,playing)
  view.draw(s,ui,paused?0:dt*(playing?Math.sqrt(speed):1),playing?lag:0)
 }
 requestAnimationFrame(update)
}
try{
 await ready()
 $('loading').hidden=true;rack();home();requestAnimationFrame(update)
}catch(e){$('loading').textContent='Kitchen could not open · '+e.message;console.error(e)}
