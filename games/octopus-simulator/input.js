export const paths = ['ZAQ1','XSW2','CDE3','VFR4','BHU8','NJI9','MKO0',',LP+']
export const alternatives = {3:'BGT5',4:'BGY7'}
export const grace = .113
export const allKeys = [...new Set([...paths,...Object.values(alternatives)].join(''))]
const choices = new Map()
paths.forEach((path,i) => {
  for (const [lean,route] of [path,alternatives[i]].entries()) {
    if (!route) continue
    Array.from(route,(key,row) => {
      if (!choices.has(key)) choices.set(key,[])
      if (!choices.get(key).some(a => a.i===i)) choices.get(key).push({i,row,lean})
    })
  }
})
export const defaultCode = key => ({',':'Comma','+':'Equal'}[key] || (/\d/.test(key)?'Digit':'Key')+key)
export function resolveKey(e, custom={}, layout='labels') {
  const match=Object.keys(custom).find(k=>custom[k].code===e.code)
  if(match) return match
  const label=e.key?.toUpperCase()
  let key
  if(e.code==='NumpadAdd'||label==='+'||label==='=') key='+'
  else if(layout==='labels' && choices.has(label)) key=label
  else key=allKeys.find(k=>defaultCode(k)===e.code)
  if (!custom[key]) return key
}

const fresh = () => ({current:null, depth:null, lean:0, direction:0, down:-99, up:-99})
export function createInput() {
  const held = new Map()
  const tracks = paths.map(fresh)
  let pending=null
  function press(id,key,t) {
    if(held.has(id) || !choices.has(key)) return
    const list=choices.get(key)
    const ambiguous=list.length>1
    let pick=list[0], migrate=null
    if(ambiguous) {
      // Prefer a plausible continuation over displacing a second, stationary hand.
      function score({i,row}) {
        const a=tracks[i], diff=row-a.depth
        const elapsed=t-Math.max(a.down,a.up)
        if (!a.current && elapsed>.29) return -.5
        let s=2-5*Math.min(.44,elapsed)
        if (Math.abs(diff)===1) s+=1.3
        if (a.direction && a.direction===Math.sign(diff)) s+=.55
        if (diff===0) s-=a.current?4:.85
        if (a.current && Math.abs(diff)>1 && (elapsed>.34 || elapsed<.055)) s-=3
        if (a.current && elapsed>.47 && !a.direction && a.lean===0 && i!==4) s-=2.2
        if (pending?.i===i) s+=2
        return s
      }
      const l=score(list[0]),r=score(list[1])
      if (r>l || (r===l && key==='B')) pick=list[1]
      const a=tracks[pick.i]
      if (!pending || pending.i!==pick.i || (!a.current && t-a.up>.29)) {
        pending=(!a.current && t-Math.max(a.up,a.down)>.29) ? {i:pick.i, taps:[]} : null
      }
    } else if (pending && [3,4].includes(pick.i)) {
      const prev=tracks[pending.i], cur=tracks[pick.i]
      // V+B and F+G can be deliberately independent chords in either order.
      const chord=prev.current && (prev.depth===pick.row ||
        (Math.abs(prev.depth-pick.row)>1 && t-prev.down<.055))
      if (!chord && pending.i!==pick.i && !cur.current && (prev.current || t-prev.up<.29)) {
        migrate=pending.i
        for(const tap of pending.taps) tap.i=pick.i
        Object.assign(cur,prev)
        Object.assign(prev,fresh())
      }
      pending=null
    }
    const a=tracks[pick.i]
    const slide=!!a.current || t-a.up<=grace
    const lean=key==='B' && pick.i===4 && slide ? a.lean : pick.lean
    const tap={...pick,lean,id,key,slide,migrate,time:t,preview:!!pending && ambiguous}
    if (tap.preview) pending.taps.push(tap)
    a.direction=slide ? Math.sign(pick.row-a.depth) || a.direction : 0
    a.current=tap
    a.depth=pick.row
    a.down=t
    a.lean=lean
    held.set(id,tap)
    return tap
  }
  function release(id,t) {
    const tap=held.get(id)
    if (!tap) return
    held.delete(id)
    const a=tracks[tap.i]
    if (a.current!==tap) return
    a.current=null
    a.up=t
    return tap
  }
  function clear(){
    held.clear()
    pending=null
    tracks.forEach(a=>Object.assign(a,fresh()))
  }
  return {held,tracks,press,release,clear}
}
