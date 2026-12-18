import * as C from './content.mjs'
import {stats} from './combat.mjs'
import {zones,styles,saveKey,fresh,kit,cost,currency,train,start,choose,reroll,experience,step} from './run.mjs'
import {icon,logo} from './marks.mjs'
import {listen,play} from './sound.mjs'
import {stage} from './stage.mjs'
const $=id=>document.getElementById(id)
const ui=$('ui')
const draw=stage(document.querySelector('canvas'))
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let s=fresh(),bad
function warn(err){
  bad=err
  $('issue').hidden=false
  $('issue').textContent='Local save unavailable. Allow site storage and retry. '+err.message
  const b=document.createElement('button')
  b.textContent='Retry'
  b.onclick=()=>save()
  $('issue').append(b)
}
try{
  const data=localStorage.getItem(saveKey)
  if(data)s=JSON.parse(data)
}catch(err){warn(err)}
// One atomic envelope keeps the receipt, school and two balances consistent.
function save(){
  try{
    localStorage.setItem(saveKey,JSON.stringify(s))
    if(bad){$('issue').hidden=true;bad=null}
  } catch(err){if(!bad)warn(err)}
}
const isPlaying=()=>s.run&&['walk','fight','ko'].includes(s.run.state)
const isChoice=()=>s.run?.state==='choice'
let view=isPlaying()?'paused':'',last=performance.now(),now=0,carry=0,savedAt=0,openedBy=''
const money=(key,value)=>`<span class="cash">${icon(key)}<b>${value}</b><span>${key==='shells'?'Shells':Number(value)===1?'Crown pearl':'Crown pearls'}</span></span>`
const button=(id,content,cl='',attrs='')=>`<button type="button" class="${cl}" data-action="${id}" ${attrs}>${content}</button>`
const go=(id,txt)=>button(id,`<span>${txt}</span>${icon('play')}`,'go')
const tool=(id,inner,desc,more='')=>button(id,inner+`<span class="tip">${desc}</span>`,'tool '+more,`aria-label="${desc}"`)
const sound=()=>tool('sound',icon(s.sound?'sound':'mute'),s.sound?'Mute sound':'Enable sound')
const levelText=r=>{const xp=experience(r.wins);return `Lv. ${xp.level}`+(xp.needed?`<small> ${xp.current} / ${xp.needed} XP</small>`:'')}
const perkName=id=>C.perks[id]?.name||'Punch'
const medals=build=>Object.entries(build.perks).map(([id,rank])=>`<span class="medal" data-perk="${id}">${icon(id)}${rank===1?'':'<i>'+rank+'</i>'}</span>`).join('')
const kitLine=build=>{
  const a=stats(build)
  return `${a.power} damage · ${a.interval/1000}s per punch${a.crit?' · '+Math.round(a.crit*100)+'% crit':''}${a.crush>1?' · '+a.crush+'× vs guard':''}${a.pierce?' · Ignores '+a.pierce+' armor':''}`
}
function cover(){
  return `<div class="tools">${sound()}</div>
    <div class="logo">${logo()}</div>
    <div class="launch">${go('start','Start parade')}<div>Auto-box through 30 bouts</div></div>`
}
function health(id,name){
  return `<div class="health ${id}"><div class="name">${name}<span id="${id}armor" class="armor"></span></div>
    <div class="bar"><i id="${id}loss"></i><i id="${id}fill"></i><b id="${id}hp"></b></div>
    <div class="guard" id="${id}guard"></div></div>`
}
function HUD(r){
  const choice=isChoice()
  const tools=choice?'':`${tool('speed',s.speed+'×','Change speed')}${sound()}${tool('pause',icon('pause'),'Pause')}`
  return `<div id="hud">
    <div class="route"><div><b>${r.n===30?'Title fight':(choice?'Next · ':'')+'Bout '+r.n+' <span>/ 30</span>'}</b><small>${zones[Math.floor((r.n-1)/10)]}</small></div></div>
    <div class="tools">${tools}</div>
    <div class="duel">${health('star','Sunny')}${health('foe',r.foe.name)}</div>
    <div id="tell"><span id="hint">${r.foe.hint}</span></div>
  </div>`
}
function buildButton(r){
  const n=Object.keys(r.build.perks).length
  return button('pack',`<span class="lvl">${levelText(r)}</span>${n?`<span class="belt" style="--num:${n}">${medals(r.build)}</span>`:`<span>${r.f.hero.power} per punch</span>`} <span class="more">›</span>`,'pack','aria-label="Inspect your build and damage"')
}
function ledge(r){
  if(isChoice()){
    const market=C.markets.includes(r.wins)
    const heading=market?'Reef market':r.wins===1?'Pick a special':'Level up!'
    const detail=r.wins===1?'It charges and fires automatically.':market?'Take one item for this run.':'Choose an upgrade.'
    return `<div class="ledge draft" id="ledge">
      <div class="pickTop"><div class="pickTitle"><h1>${heading}</h1> <span>${detail}</span></div>
      ${s.school.reroll&&!r.rerolled&&r.wins!==1?button('reroll',icon('reroll')+'Reroll · 1','mini'):''}</div>
      <div class="offers" data-count="${r.options.length}">${r.options.map((id,i)=>{
        const perk=C.perks[id],rank=r.build.perks[id]||0
        return button('get-'+id,`<span class="stamp p${i}">${icon(id)}</span><span class="desc"><strong>${perk.name} ${rank?'<em>Lv. '+(rank+1)+'</em>':perk.rare?'<em>Rare</em>':''}</strong><span>${C.detail(id,r.build)}</span></span>`,'ticket')
      }).join('')}</div>
      ${buildButton(r)}</div>`
  }
  const key=r.f.hero.special
  return `<div class="ledge fight" id="ledge">
    <div id="chain"></div>
    ${key?`<div class="charge">${icon(key)}<div><b>${perkName(key)}</b><div class="bar"><i id="fill"></i></div></div></div>`:''}
    ${buildButton(r)}
  </div>`
}
function recap(r){
  const a=stats(r.build)
  return `<div class="summary"><h2>${styles[r.build.style]}</h2>${kitLine(r.build)}</div>
    <div class="ledger">${[['punch',0],...Object.entries(r.build.perks)].map(([id,rank])=>{
      const damage=(r.dealt[id]||0)+(['fight','walk'].includes(r.state)?(r.f.dealt[id]||0):0)
      return `<div>${icon(id==='punch'?'power':id)}<section><b>${perkName(id)}${rank>1?' · Lv. '+rank:''}</b> ${id==='punch'?a.power+' per hit':C.detail(id,r.build,true)}</section>${damage?'<strong>'+damage+'<small> dmg</small></strong>':''}</div>`
    }).join('')}</div>`
}
function report(r){
  const won=r.wins===30
  const name=key=>key==='thorns'?'Thorns':r.f.enemies.find(e=>e.id===key)?.name||r.foe.name
  const cause=r.lastHit
  const biggest=Object.entries(r.taken).sort((a,b)=>b[1]-a[1])[0]
  const top=Object.entries(r.dealt).sort((a,b)=>b[1]-a[1]).slice(0,2).map(([id,v])=>`${perkName(id)} ${v}`).join(' · ')
  const lesson=won?`${s.record.titles} title${s.record.titles>1?'s':''} · ${styles[r.build.style]}`:`Bout ${r.n} · ${r.foe.name}`
  return `<div class="tools">${sound()}</div><div class="resultTop">${won?icon('crown'):''}
    <h1>${won?'Reef champion!':'Knocked out!'}</h1>
    <h2>${lesson}</h2>
    <p>${won?'30 wins · '+top+' damage':cause?name(cause.key)+' took your last '+cause.amount+' HP.'+(biggest?' '+(cause.key===biggest[0]?biggest[1]+' damage this bout.':name(biggest[0])+' dealt '+biggest[1]+'.'):''):r.foe.hint}</p></div>
    <div class="resultBottom">
      <div class="earn">${money('shells','+'+r.reward.shells)}${money('pearls','+'+r.reward.pearls)}</div>
      ${button('pack',`<span class="belt" style="--num:${Object.keys(r.build.perks).length}">${medals(r.build)}</span><span>Build recap ›</span>`,'pack')}
      <div class="row">${button('gym','Train & equip','train')}${go('start',won?'Defend title':'Rematch')}</div>
      <p>${r.wins} wins · Best ${s.record.best} / 30</p>
    </div>`
}
const labels={
  power:'Punch',life:'Vitality',teacher:'Ricochet teacher',stall:'Bigger stall',reroll:'Second look',...styles
}
function explanation(id){
  const n=s.school[id]
  if(id==='life'||id==='power'){
    const a=kit(s)[id],suffix=id==='life'?' max HP':' base damage'
    return a+(n<3?' → '+(a+(id==='life'?10:1)):'')+suffix
  }
  if(styles[id]){
    const a=stats(kit(s,id)), b=stats(kit(s,'basic'))
    return (id==='basic'?kitLine(kit(s,id)):`${b.power} → ${a.power} damage · ${b.interval/1000}s → ${a.interval/1000}s`+(id==='crack'?` · ${a.crush}× vs guard, ignores ${a.pierce} armor`:''))
  }
  return {teacher:'Add the bouncing Ricochet spell to level offers.',stall:'3 → 4 choices at each market.',reroll:'Reroll one draft per run after your first special.'}[id]
}
function object(id){
  const c=cost(s,id),equipped=id===s.style,coin=currency(id)
  const short=c&&s.wallet[coin]<c
  const tag=equipped?'Equipped':c?`${icon(coin)}${c}`:styles[id]?'Equip':coin==='shells'?'Max':'Learned'
  const inner=`${icon(id)}<span class="desc" data-shelf="${id}"><strong>${labels[id]}</strong><span>${explanation(id)}</span></span><b class="price">${tag}</b>`
  const cl='shelf '+(equipped?'equipped':c?'buy':'')+(short?' short':'')
  if(equipped||!styles[id]&&!c)return `<div class="${cl}">${inner}</div>`
  const action=c?'Buy '+labels[id]+' for '+c+' '+(coin==='shells'?'shells':'crown pearls'):'Equip '+labels[id]
  return button('train-'+id,inner,cl,`aria-label="${action}. ${explanation(id)}" ${short?'disabled':''}`)
}
function gym(){
  return `<div class="training">
    <div class="gymTop"><h1>Training reef</h1>${tool('back',icon('close'),'Return to results')}</div>
    <div class="earn">${money('shells',s.wallet.shells)}${money('pearls',s.wallet.pearls)}</div>
    <div class="shelves">
      <h2>Permanent gains</h2>${['power','life'].map(object).join('')}
      <h2>Fighting style</h2>${Object.keys(styles).map(object).join('')}
      <h2>Parade rules</h2>${['stall','reroll','teacher'].map(object).join('')}
    </div>
    <div class="startRow"><span>${styles[s.style]}<small>${stats(kit(s)).power} damage · ${kit(s).life} HP</small></span>${go('start','Depart')}</div>
  </div>`
}
function render(focus){
  const r=s.run,oldScroll=ui.querySelector('.shelves')?.scrollTop||0
  ui.className=view==='pack'?'inspector':view||r?.state||'title'
  ui.innerHTML=view==='gym'?gym():!r?cover():view?`<div class="veil"><div class="book">
    <h1>${view==='paused'?'Paused':'Your build'}</h1>
    ${recap(r)}
    ${go('back',isPlaying()?'Resume':isChoice()?'Back to choices':'Back to results')}</div></div>`:
    r.state==='result'?report(r):HUD(r)+ledge(r)
  if(view==='gym')ui.querySelector('.shelves').scrollTop=oldScroll
  if(focus){
    const target=ui.querySelector('[data-action="'+focus+'"]')
    if(view==='gym'&&(!target||target.disabled)){
      const local=ui.querySelector('[data-shelf="'+focus.slice(6)+'"]')
      if(local){local.tabIndex=-1;local.focus({preventScroll:true})}
    }else target?.focus({preventScroll:true})
  }
  updateHUD()
}
const set=(key,txt)=>{const el=$(key); if(el&&el.textContent!==txt)el.textContent=txt}
function hp(key,list){
  const sum=k=>list.reduce((sum,e)=>sum+(e[k]||0),0)
  const total=sum('maxHp'), value=sum('hp'), fill=`scaleX(${value/total})`
  set(key+'hp',value+' / '+total)
  $(key+'fill').style.transform=fill
  $(key+'loss').style.transform=fill
  set(key+'guard',sum('guard')?'◆ '+sum('guard')+' guard':'')
  // HP is pooled in the header. Armor only mitigates hits against its wearer.
  const armor=list.filter(e=>e.hp>0).map(e=>e.armor)
  set(key+'armor',armor.some(Boolean)?armor.join(', ')+' armor':'')
}
// A single live tell takes the preview's place. All windows use the saved fight
// clock, including refills that win ties with an incoming attack.
function fightTell(r){
  const {enemies,time,phase,outcome}=r.f
  const front=enemies.find(e=>e.hp)
  if(r.n===1)return ['Sunny punches automatically.']
  if(outcome)return ['']
  if(r.n===30){
    if(phase===1)return [front.guard?'I · Break the king’s plate':'I · Plate down!']
    if(phase===2)return ['II · Fast claws · '+front.thorns+' thorns per punch','danger']
    const open=front.exposedUntil-time
    if(open>0)return ['Wide open! 1.5× damage','open',open/1200]
    return ['III · '+front.power+' damage slam incoming','danger',1-(front.next-time)/front.interval]
  }
  if(r.state!=='fight')return [r.foe.hint]
  const plate=enemies.find(e=>e.hp&&e.refillAt>time)
  if(plate){
    const left=plate.refillAt-time
    return [plate.name+' · Guard in '+(Math.ceil(left/100)/10).toFixed(1)+'s','guard',1-left/plate.regen]
  }
  const recent=r.events.findLast(e=>e.type==='guard'&&e.source==='regen'&&enemies.some(a=>a.id===e.actor&&a.hp&&a.guard))
  if(recent)return ['Plate regrew! +'+recent.amount+' guard','guard']
  const drain=r.events.findLast(e=>(e.type==='heal'&&e.source==='drain') ||
    (e.type==='damage'&&!e.amount&&e.absorbed&&enemies.some(a=>a.drain&&a.id===e.actor)))
  if(drain){
    const leech=enemies.find(e=>e.id===drain.actor)
    if(leech.hp)return drain.amount?[leech.name+' drained '+drain.amount+' HP','danger']:['Guard blocked '+leech.name+'’s drain','open']
  }
  if(front.thorns&&r.events.some(e=>e.type==='reflect')){
    return r.taken.thorns?['Thorns cost '+r.taken.thorns+' HP so far','danger']:['Guard blocked the thorns','open']
  }
  if(r.events.some(e=>e.type==='chip'&&e.target===front.id))return [front.name+' · '+(front.armor?front.armor+' armor left':'Armor stripped!'),'open']
  if(front.drain)return ['Guard blocks '+front.name+'’s drain.']
  if(front.power>=19)return [front.name+' · '+front.power+' damage per hit','danger',1-(front.next-time)/front.interval]
  if(enemies.length>1&&enemies.some(e=>!e.hp))return [front.name+' · '+front.power+' damage per hit']
  return [r.foe.hint]
}
function castLine(events,special){
  const last=events.findLast(e=>e.type==='cast')
  if(!last)return ''
  const casts=events.filter(e=>e.type==='cast'&&e.time===last.time)
  const darts=events.filter(e=>e.type==='dart'&&casts.some(c=>c.id===e.cause))
  if(casts.length===1&&last.source===special&&!darts.length)return ''
  const names=casts.map(e=>perkName(e.source)).join(' + ')
  return names+(darts.length?' → '+(darts.length>1?darts.length+' darts':perkName('dart')):'')
}
function updateHUD(){
  const r=s.run
  if(!$('hud'))return
  const {hero,enemies}=r.f
  hp('star',[r.state==='ko'&&r.elapsed>430?{...hero,hp:r.hp}:hero])
  hp('foe',enemies)
  if(isChoice())return
  const [hint,kind='',fraction=0]=fightTell(r),tell=$('tell')
  set('hint',hint)
  if(tell.hidden===!!hint)tell.hidden=!hint
  if(tell.className!==kind)tell.className=kind
  tell.style.setProperty('--window',Math.max(0,Math.min(1,fraction)))
  if($('fill')){
    $('fill').style.transform='scaleX('+hero.charge+')'
    const flashes=r.events.filter(e=>r.t-e.at<800&&(e.type==='cast'||e.type==='dart'))
    set('chain',castLine(flashes,hero.special))
    for(const node of ui.querySelectorAll('[data-perk]')){
      const id=node.dataset.perk
      node.classList.toggle('lit',flashes.some(e=>e.source===id&&r.t-e.at<410))
      if(id in hero.charges)node.style.setProperty('--ready',hero.charges[id]*360+'deg')
    }
  }
}
function pause(){
  if(view||!isPlaying())return
  view='paused';openedBy='pause'
  listen(false);save();render('back')
}
function act(id,keyboard=false){
  if(!id)return
  let focus=keyboard?id:null
  listen(s.sound)
  if(id==='start'){
    view=''
    start(s,crypto.getRandomValues(new Uint32Array(1))[0])
    play('buy');focus=null
  }else if(id==='pause'){pause();return}
  else if(id==='back'){
    if(!view)return
    view='';focus=openedBy
    play('click')
  }else if(id==='sound'){
    s.sound=!s.sound;listen(s.sound);play('click')
  }else if(id==='speed'){
    s.speed=s.speed===1?2:s.speed===2?4:1; play('click')
  }else if(id==='pack'||id==='gym'){
    view=id;openedBy=id;focus='back';play('click')
  }else if(id.startsWith('train-')){
    if(!train(s,id.slice(6)))return
    play('buy')
  }else if(id==='reroll'){
    if(!reroll(s))return
    focus='get-'+s.run.options[0];play('offers')
  }else if(id.startsWith('get-')){
    if(!choose(s,id.slice(4)))return
    focus=null
    play('buy')
  }else return
  carry=0;last=performance.now()
  save()
  render(keyboard?focus:null)
}
ui.addEventListener('click',e=>act(e.target.closest('button')?.dataset.action,!e.detail))
window.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||e.repeat)return
  let id
  if(e.key==='Escape'||e.code==='KeyP')id=view?'back':'pause'
  else if(!view&&e.code==='KeyM')id='sound'
  else if(!view&&isPlaying()&&e.code==='KeyF')id='speed'
  else if(!view&&isChoice()&&/^[1-4]$/.test(e.key)){
    const opt=s.run.options[+e.key-1]
    if(opt)id='get-'+opt
  }else if(!view&&e.code==='Enter'&&document.activeElement===document.body&&(!s.run||s.run.state==='result'))id='start'
  if(id){e.preventDefault();act(id,true)}
})
function interrupt(){
  if(!view&&isPlaying())pause()
}
window.addEventListener('blur',interrupt)
window.addEventListener('pagehide',interrupt)
document.addEventListener('visibilitychange',()=>{if(document.hidden)interrupt()})
function loop(ts){
  const dt=Math.max(0,Math.min(120,ts-last))
  last=ts
  const r=s.run
  if(!view||view==='gym'){
    now+=dt
    if(!view&&r&&r.state!=='result'){
      carry+=dt*(isChoice()?1:s.speed)
      const cues=new Set()
      while(carry>=10){
        const prev=r.state, charge=Math.floor(r.f.hero.charge*3)
        for(const sound of step(s,10))cues.add(sound)
        if(Math.floor(r.f.hero.charge*3)>charge)cues.add('charge')
        carry-=10
        if(r.state!==prev){
          if(['choice','walk','result'].includes(r.state)){
            const kb=document.activeElement.matches('button:focus-visible')
            render(kb?(isChoice()?'get-'+r.options[0]:r.state==='result'?'gym':'pause'):null)
          }
          save()
          if(!isPlaying()){carry=0;break}
        }
      }
      for(const cue of cues)play(cue)
      if(isPlaying()&&ts-savedAt>500){save();savedAt=ts}
      updateHUD()
    }
  }
  draw(s,view,now,dt,$('ledge')?.getBoundingClientRect().top??innerHeight,reduced.matches)
  requestAnimationFrame(loop)
}
render(view?'back':null)
requestAnimationFrame(loop)
