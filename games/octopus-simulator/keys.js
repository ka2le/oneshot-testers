import { paths,alternatives,resolveKey,defaultCode } from './input.js'

const el=id=>document.getElementById(id)
const storeName='soft-reach.2'
const escape=s=>s.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]))
const hand=['left little','left ring','left middle','left index','right index','right middle','right ring','right little']
const shortNames={ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',Backspace:'⌫',Delete:'Del',Insert:'Ins',PageUp:'Pg↑',PageDown:'Pg↓',CapsLock:'Caps',NumLock:'Num',IntlBackslash:'Intl',IntlRo:'Ro',Backquote:'`',Quote:"'",BracketLeft:'[',BracketRight:']',Minus:'−',Equal:'='}
const keyName=e=>e.key?.length===1 && e.key!==' ' ? e.key.toUpperCase() : shortNames[e.code]||e.code.replace(/^(Key|Digit)/,'').replace('Numpad','N')

export function controls(api) {
  const panel=el('mapping'), message=el('live'), hint=el('hint')
  const normal='Play to check your keyboard. Select a key above to reassign it.'
  let prefs={layout:'labels',custom:{},silent:false,taught:false}
  try{Object.assign(prefs,JSON.parse(localStorage.getItem(storeName))||{})}catch{}
  function save() {
    try{localStorage.setItem(storeName,JSON.stringify(prefs))}catch{message.textContent='Browser storage is off. Changes last until reload.'}
  }
  let pending='',undo=null,helpEnd=Infinity,example='4',labels
  const chart=[],pressed=new Map(),marks=[]
  const name=k=>prefs.custom[k]?.name || (prefs.layout==='physical' && labels?.get(defaultCode(k))?.toUpperCase()) || k
  const caps=keys=>Array.from(keys,k=>'<kbd>'+escape(name(k))+'</kbd>').join('')
  const root=el('marks')
  for(let i=0;i<8;i++) marks.push(root.appendChild(document.createElement('span')))
  for(const [side,cols] of [['left',[0,1,2,3,'3a']],['right',['4a',4,5,6,7]]]) {
    for(let d=3;d>=0;d--) for(const c of cols){
      const i=parseInt(c),alt=typeof c==='string',key=(alt?alternatives:paths)[i][d]
      const b=el(side).appendChild(document.createElement('button'))
      if(alt) b.classList.add('alt')
      chart.push({b,key,i,d,alt})
      b.onclick=()=>{
        pending=pending===key?'':key
        message.textContent=pending?'Press a new key for '+name(key)+' or Esc to cancel. Used keys swap places.':normal
        draw()
      }
    }
  }
  function draw(){
    for(const {b,key,i,d,alt} of chart){
      const label=name(key)
      b.textContent=pending===key?'…':label
      b.classList.toggle('long',label.length>2)
      b.setAttribute('aria-label','Reassign '+label+', '+hand[i]+(alt?' inward':'')+', '+['near','short','long','far'][d])
      b.classList.toggle('chosen',pending===key)
      b.classList.toggle('lit',[...pressed.values()].some(p=>p.tap?.key===key && p.tap.i===i))
    }
    el('reset').hidden=!Object.keys(prefs.custom).length
    el('undo').hidden=!undo
    el('layout').value=prefs.layout
    el('add-note').hidden=!!prefs.custom['+'] || Object.values(prefs.custom).some(a=>a.code==='Equal'||a.code==='NumpadAdd')
    const mute=el('sound')
    mute.classList.toggle('off',prefs.silent)
    mute.setAttribute('aria-label',mute.dataset.help=prefs.silent?'Unmute':'Mute')
    api.sound.mute(prefs.silent)
  }
  function clear(){
    pressed.clear()
    pending=''
    message.textContent=normal
    api.clear()
    draw()
  }
  function remember(){
    undo={custom:{...prefs.custom},layout:prefs.layout}
    clear()
  }
  el('undo').onclick=()=>{
    Object.assign(prefs,undo)
    undo=null
    clear();save()
  }
  el('reset').onclick=()=>{
    remember()
    prefs.custom={}
    draw();save()
  }
  el('layout').onchange=e=>{
    const value=e.target.value
    remember()
    prefs.layout=value
    draw();save()
  }
  async function getLabels(){
    try{labels=await navigator.keyboard?.getLayoutMap(); draw()}catch{}
  }
  getLabels()
  navigator.keyboard?.addEventListener?.('layoutchange',()=>{clear();getLabels()})
  function remap(e) {
    const key=pending
    const previous=resolveKey(e,prefs.custom,prefs.layout)
    const display=keyName(e)
    let code=defaultCode(key)
    if(labels && prefs.layout==='labels'){
      for(const [c,k] of labels) if(k.toUpperCase()===key) {code=c;break}
    }
    const before=prefs.custom[key]||{code,name:name(key)}
    remember()
    if(previous && previous!==key) prefs.custom[previous]=before
    prefs.custom[key]={code:e.code,name:display}
    message.textContent=display+' now plays '+hand[paths.findIndex((p,i)=>(p+ (alternatives[i]||'')).includes(key))]+(['B','G'].includes(key)?' or right index.':'.')
    draw();save()
  }
  function toggleKeys(){
    panel.hidden=!panel.hidden
    pending=''
    message.textContent=normal
    el('keys').setAttribute('aria-expanded',!panel.hidden)
    if(panel.hidden) el('keys').focus({preventScroll:true})
    else el('close').focus({preventScroll:true})
    draw()
  }
  function pause(value){
    const button=el('pause')
    if(!panel.hidden) toggleKeys()
    clear()
    api.pause(value)
    button.classList.toggle('off',value)
    button.setAttribute('aria-label',value?'Resume':'Pause')
    button.dataset.help=(value?'Resume':'Pause')+' (Esc)'
    el('resume').hidden=!value
  }
  el('keys').onclick=el('close').onclick=toggleKeys
  el('sound').onclick=()=>{
    prefs.silent=!prefs.silent
    api.sound.start()
    draw();save()
  }
  el('pause').onclick=el('resume').onclick=()=>pause(!api.paused)
  document.addEventListener('pointerdown',e=>{
    if(!panel.hidden && !panel.contains(e.target) && !e.target.closest('button')) toggleKeys()
    api.sound.start()
  })
  function live(){
    if (pending || panel.hidden) return
    message.textContent=pressed.size?'Held   '+[...pressed.values()].map(p=>p.label).join('  ·  '):normal
    draw()
  }
  addEventListener('keydown',e=>{
    if(e.ctrlKey || e.metaKey || e.altKey || e.isComposing || e.repeat) return
    if(e.key==='Escape'){
      e.preventDefault()
      if(pending){pending='';message.textContent=normal;draw()}
      else if(!panel.hidden) toggleKeys()
      else pause(!api.paused)
      return
    }
    if(['Tab','Shift','Alt','Control','Meta','Enter',' '].includes(e.key)) return
    if(e.target===el('layout') && e.key.length>1) return
    if(pending && e.code && !/^F\d+$/.test(e.code)) {
      e.preventDefault()
      remap(e)
      return
    }
    if(e.key==='?' && !Object.values(prefs.custom).some(a=>a.code===e.code)){
      e.preventDefault()
      toggleKeys()
      return
    }
    const key=resolveKey(e,prefs.custom,prefs.layout)
    if (!key && panel.hidden || pressed.has(e.code)) return
    e.preventDefault()
    api.sound.start()
    if(api.paused && panel.hidden) pause(false)
    const tap=key?api.press(e.code,key):undefined
    pressed.set(e.code,{label:keyName(e),tap})
    if(tap && !prefs.taught){
      example=(tap.lean?alternatives:paths)[tap.i][3]
      helpEnd=Math.min(helpEnd,api.time+6)
    }
    live()
  })
  addEventListener('keyup',e=>{
    if(!pressed.delete(e.code)) return
    api.release(e.code)
    live()
  })
  addEventListener('blur',clear)
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){clear();api.sound.suspend()}
    else if(!api.paused) api.sound.resume()
  })
  draw()
  let lastHint
  function update(t,project) {
    let next=''
    if(api.life.catches.some(Boolean))helpEnd=0
    if(!prefs.taught && t<helpEnd){
      const route=[...paths,...Object.values(alternatives)].find(p=>p[3]===example)
      next='Reach '+caps(example)+' &nbsp; Rake '+caps([...route].slice(0,3).reverse())
    }
    if(next!==lastHint){hint.innerHTML=next;lastHint=next}
    const placed=[]
    marks.forEach((mark,i)=>{
      const item=api.life.catches[i],arm=api.arms[i]
      mark.hidden=!item || !panel.hidden || api.paused
      if(mark.hidden) return
      const {x,y}=project(item.animal.pos)
      const left=Math.max(55,Math.min(innerWidth-55,x))
      let top=Math.max(60,y-innerHeight*.052)
      const path=(arm.lean>.5?alternatives:paths)[i]
      const keys=path.slice(0,Math.max(1,Math.ceil(arm.goal))).split('').reverse()
      if(prefs.taught || innerWidth<700)keys.length=1
      const width=keys.length*26+32
      while(placed.some(p=>Math.abs(p.left-left)<(width+p.width)*.5 && Math.abs(p.top-top)<36))top-=38
      placed.push({top,left,width})
      mark.style.left=left+'px'
      mark.style.top=top+'px'
      const html='↓ '+caps(keys)
      if(mark.dataset.keys!==html){mark.dataset.keys=html;mark.innerHTML=html}
      mark.classList.toggle('strain',item.strain>.2)
    })
  }
  function fed(){
    if(!prefs.taught){prefs.taught=true;save()}
  }
  return {update,fed}
}

