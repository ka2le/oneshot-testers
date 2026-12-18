const keys={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',w:'up',a:'left',s:'down',d:'right'}
export function controls(el,action,pause,enter,cancel){
  let start
  function clear(){start=null}
  el.onpointerdown=e=>{
    if(e.isPrimary && !e.button){
      el.setPointerCapture(e.pointerId)
      start={id:e.pointerId,x:e.clientX,y:e.clientY}
    }
  }
  function move(e) {
    if(!start||start.id!==e.pointerId)return
    const x=e.clientX-start.x,y=e.clientY-start.y,a=Math.abs(x),b=Math.abs(y)
    const threshold=Math.max(14,Math.min(32,.049*Math.min(innerWidth,innerHeight)))
    if(Math.max(a,b)<threshold || Math.abs(a-b)<.18*threshold && Math.max(a,b)<1.65*threshold)return
    clear()
    action(a>b?(x>0?'right':'left'):(y>0?'down':'up'))
  }
  el.onpointermove=move
  el.onpointerup=e=>{if(e.isPrimary){move(e);clear()}}
  el.onpointercancel=()=>{clear();cancel()}
  el.onlostpointercapture=clear
  el.oncontextmenu=e=>e.preventDefault()
  window.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey)return
    const key=e.key.length===1?e.key.toLowerCase():e.key
    const dir=keys[key]
    if(dir||key==='Escape'||key==='p'||([' ','Enter'].includes(key)&&e.target.tagName!=='BUTTON')){
      e.preventDefault()
      if(e.repeat)return
      if(dir) action(dir)
      else if(key==='Escape'||key==='p')pause(false)
      else enter()
    }
  })
  function suspend(){clear();pause(true)}
  window.addEventListener('blur',suspend)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()})
  return clear
}
