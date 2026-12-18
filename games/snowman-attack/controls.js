import {input} from './sim.js'

export function bind(canvas, controls){
  const u=input()
  let pointer
  const clear=()=>{
    pointer=null; u.keys.clear(); u.dx=u.dy=0
  }
  const motion=['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright']
  function drag(e){
    if(e.pointerId!==pointer?.id)return
    const scale=controls.scale()
    const factor=e.pointerType==='touch'?1.24:1
    u.dx+=(e.clientX-pointer.x)*factor/scale
    u.dy+=(e.clientY-pointer.y)*factor/scale
    pointer.x=e.clientX
    pointer.y=e.clientY
  }
  canvas.addEventListener('pointerdown', e=>{
    if(e.button!==0 || pointer || !controls.ready())return
    canvas.focus({preventScroll:true})
    controls.begin()
    pointer={id:e.pointerId,x:e.clientX,y:e.clientY}
    canvas.setPointerCapture(pointer.id)
  })
  canvas.addEventListener('pointermove',drag)
  canvas.addEventListener('pointerup',e=>{
    drag(e)
    if(pointer?.id===e.pointerId)pointer=null
  })
  canvas.addEventListener('lostpointercapture',e=>{if(pointer?.id===e.pointerId)pointer=null})
  canvas.addEventListener('pointercancel',e=>{if(pointer?.id===e.pointerId)clear()})
  canvas.addEventListener('contextmenu',e=>e.preventDefault())
  window.addEventListener('keydown',e=>{
    const key=e.key.toLowerCase()
    if(e.ctrlKey||e.altKey||e.metaKey)return
    if(motion.includes(key)){
      e.preventDefault()
      if(!controls.ready())return
      if(!e.repeat)controls.begin()
      u.keys.add(key)
      return
    }
    if(e.repeat)return
    if(key==='p'||key==='escape')controls.pause()
    if(key==='m')controls.mute()
    if((key==='enter'||key===' ') && !(e.target instanceof HTMLButtonElement)){
      e.preventDefault()
      controls.act()
    }
  })
  window.addEventListener('keyup',e=>u.keys.delete(e.key.toLowerCase()))
  window.addEventListener('blur',()=>{clear();controls.suspend()})
  document.addEventListener('visibilitychange',()=>{if(document.hidden){clear();controls.suspend()}})
  window.addEventListener('resize',()=>{pointer=null;u.dx=u.dy=0})
  return {u,clear}
}
