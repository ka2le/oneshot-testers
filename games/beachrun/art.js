import {routes} from './routes.js'
import {random} from './carving.js'
const paths={
  pause:'<path stroke-width="5" d="M8 5v14m8-14v14"/>',
  map:'<path d="M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3z M9 2v17M15 5v17"/>',
  sound:'<path fill="currentColor" d="M3 9h4l5-5v16l-5-5H3z"/><path d="M15.5 8Q19 12 15.5 16M18.5 4Q26 12 18.5 20"/>',
  mute:'<path fill="currentColor" d="M3 9h4l5-5v16l-5-5H3z"/><path d="M16 9l6 6m-6 0 6-6"/>',
  back:'<path d="M11 5l-8 7 8 7M3 12h18"/>',
  left:'<path d="M11 4l-8 8 8 8M3 12h18"/>',
  right:'<path d="M13 4l8 8-8 8M21 12H3"/>',
  up:'<path d="M4 11l8-8 8 8M12 3v18"/>',
  down:'<path d="M4 13l8 8 8-8M12 21V3"/>',
  coin:'<circle cx="12" cy="12" r="10" stroke="#ffe990" fill="#ed9221"/><path d="M12 4l1.9 6L20 12l-6 2-2 6-2-6-6-2 6-2z" stroke="none" fill="#ffefae"/>',
  gem:'<path d="M7 3h10l5 8-10 10L2 11z" fill="#17b7b9" stroke="#bffff9"/><path d="M7 11h10l-5 7z" fill="#77ffef" stroke="none"/>',
  check:'<path d="M3 13l6 6L21 5"/>',
  lock:'<path d="M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5z" fill="none"/>',
  turn:'<path d="M4 21v-7q0-6 6-6h10m-6-6 7 6-7 6"/>',
  replay:'<path d="M4 10A8.3 8.3 0 1 1 5 17 M4 4v7h7"/>',
  play:'<path d="M6 4l14 8-14 8z" fill="currentColor"/>'
}
export const icon=k=>'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[k]+'</svg>'
const star='<path d="M0 -36L7 -7 33 0 7 7 0 36 -7 7 -33 0 -7 -7Z" fill="#fff3ba"/><path fill="#d87c2c" d="M0 -36V36L7 7 33 0 7 -7Z"/>'
const brass='#e69b39'
const symbols=[
 '<circle r="39" fill="#a45724"/><circle r="36" fill="#ffda75"/><circle r="31" fill="#174047"/><g transform="rotate(45) scale(.8)">'+star+'</g>'+star+'<circle r="5" fill="#ef4321"/>',
 '<path fill="#b95442" d="M-9 33Q-53 4 -35 -16Q-27 -30 -19 -22Q-7 -44 3 -30Q21 -43 24 -21Q35 -28 40 -8Q39 15 9 33Z"/><path fill="#ffa55e" d="M0 26L-32 -17L-8 2L-15 -27L0 3L6 -28L8 4L24 -20L15 10L38 -7Z"/><circle r="19" cy="6" fill="#bbf2f1"/><circle r="13" cx="-4" fill="ivory"/>',
 '<path fill="#e94b25" d="M-25 34Q-56 -12 -13 -38Q-23 -10 -10 -8L-5 4Q30 -9 29 -41Q54 3 3 34Z"/><path fill="#ffb747" d="M-25 34L-36 19L10 28L1 39ZM-34 11L17 19L14 24L-32 16Z"/><path fill="#ffc77b" d="M-28 4Q-35 -20 -15 -33Q-27 -17 -28 4M26 3L30 -18L32 -3Z"/>',
 '<g transform="rotate(32)"><path fill="'+brass+'" d="M-6 -4h12v27h14v9H6v5H-6Z"/><circle r="23" cy="-19" fill="#ffda75"/><path fill="#263346" d="M8 -34Q-11 -20 11 -7A16 16 0 1 1 8 -34Z"/><path d="M-11 10h22M-11 4h22" stroke="#ffedac" stroke-width="4"/></g>'
]
export function relic(i){return '<svg class="relicArt" viewBox="-50 -50 100 100" stroke="#743426" stroke-width="1.5" aria-hidden="true">'+symbols[i]+'</svg>'}

function island(i,complete){
  const rand=random(39+i)
  let d=''
  for(let n=0;n<56;n++){
    const a=6.283*n/56,r=1+rand()*.19+Math.sin(4*a+i)*.16+Math.sin(7*a)*.12
    d+=(n?'L':'M')+(64*r*Math.cos(a)).toFixed(2)+' '+(34*r*Math.sin(a)).toFixed(2)
  }
  const palms='<path d="M-10 23Q-6 -12 -23 -25Q-12 -4 -16 21M-23 -25Q-50 -40 -54 -14Q-41 -27 -23 -25Q-19 -47 1 -40Q-11 -38 -23 -25Q-6 -31 5 -10Q-6 -23 -23 -25Q-48 -17 -41 0Q-39 -14 -23 -25" fill="#385948"/>'
  const drawings=[palms+'<g transform="translate(24 9)scale(.62)">'+palms+'</g>',
    '<path d="M-40 1Q-22 8 39 -5L22 18H-20Z" fill="#763b29"/><path d="M-7 4V-41M7 2V-22" stroke-width="3"/><path d="M-8 -36L-29 -2L-9 -6ZM-3 -35Q14 -21 27 -10L-1 -5Z" fill="#fff2b0"/>',
    '<path d="M-13 9L-32 21M-13 4L-40 9M-13 0L-36 -9M13 9L32 21M13 4L40 9M13 0L36 -9" stroke-width="4"/><g fill="#ce5332"><ellipse rx="23" ry="14"/><path d="M-20 -6Q-53 -3 -48 -30L-34 -17L-32 -37Q-15 -26 -20 -6M20 -6Q53 -3 48 -30L34 -17L32 -37Q15 -26 20 -6"/></g><circle cx="-10" cy="-11" r="4"/><circle cx="10" cy="-11" r="4"/>',
    '<path d="M-42 14L-32 -22L-19 -17L-13 -33L17 -34L23 -17L35 -20L44 14Z" fill="#5b4840"/><path d="M-12 15Q-11 -24 11 -6L15 15" fill="#ffe17c"/><circle cy="-23" r="5" fill="#ffb951"/>']
  return '<svg class="isle" viewBox="-87 -55 174 114" stroke="#683520" stroke-width="1.7" aria-hidden="true"><path d="'+d+'Z" fill="none" transform="scale(1.11)" stroke="#337876" stroke-dasharray="14 3"/><path d="'+d+'Z" fill="'+(complete?'#afab5a':'#e8ac62')+'"/>'+drawings[i]+'</svg>'
}

export function mapView(save,ink,summary){
  const total=save.finished
  const trail=(lines,layout)=>`<svg class="trail ${layout}" preserveAspectRatio="none" viewBox="0 0 100 100"><g fill="none" stroke-linecap="round">
    ${lines.map((d,i)=>'<path d="'+d+'" pathLength="100" class="'+(i<total?'ink':'ghost')+(i===ink?' fresh':'')+'"/>').join('')}
  </g></svg>`
  return `<div class="paper">
    <div class="maphead"><h2>${summary?routes[summary.index].name:total===4?'Vale’s chart':'The torn chart'}</h2>
    <div>${summary?'<span>Finish</span> '+icon('coin')+summary.coins+(summary.gems?icon('gem')+summary.gems:'')+(summary.relic?' · '+routes[summary.index].relic:''):'<span>'+total+' of 4 fragments</span>'}</div></div>
    <div class="islands">
    ${trail(['M4 98Q6 79 25 80','M25 80C30 52 69 102 73 58','M73 58C69 23 44 66 27 35','M27 35Q21 5 72 13'],'vertical')}
    ${trail(['M1 93Q0 68 14 60','M14 60C15 26 24 11 38 31','M38 31C55 12 46 72 62 60','M62 60Q66 8 86 31'],'horizontal')}
    <div class="compass"><svg aria-hidden="true" viewBox="-40 -40 80 80"><circle r="30" fill="none" stroke="#724435"/><g transform="rotate(45)scale(.86)">${star}</g>${star}</svg></div>
    ${routes.map((r,i)=>`<button class="island i${i}${i===total?' active':''}" data-go="run-${i}" ${i>total?'disabled':''} aria-label="${i>total?'Finish '+routes[i-1].name+' to open ':i===total?'Run ':'Replay '}${r.name}">${island(i,i<total)}
      ${i>total?icon('lock'):i<total?icon('check'):''}<strong>${r.name}</strong>
      ${save.relics[i]?relic(i):''}
    </button>`).join('')}
    </div>
    <div class="mapActions">${total>0&&total<4?'<button data-go="vault" class="link">Vault</button>':''}
    <button class="brush" data-go="${total===4?'vault':'run-'+total}">${total===4?'Inspect treasure':'Run '+routes[total].name} ${icon('right')}</button></div>
  </div>`
}
export function vault(save,i){
  const r=routes[i],found=save.relics[i]
  return `<div class="stash">
    <h2>${save.finished===4?'Vale’s vault':'Recovered treasure'}</h2>
    <div class="shelf">${routes.map((o,j)=>`<button aria-label="${o.relic}${save.relics[j]?'':' missing'}" aria-pressed="${i===j}" class="${save.relics[j]?'':'lost'}" data-go="item-${j}">${relic(j)}</button>`).join('')}</div>
    <div class="specimen ${found?'':'lost'}">${relic(i)}</div>
    <h3>${r.relic}</h3>
    <p>${found?r.relicLore:i>save.finished?'Finish '+routes[i-1].name+' to reach '+r.name+'.':('Jump for the '+(r.events.find(e=>e.kind==='relic').lane>0?'right':'left')+' trail at '+r.events.find(e=>e.kind==='relic').s+' m on '+r.name+'.')}</p>
    <button class="brush" data-go="run-${Math.min(save.finished,i)}">${found?'Replay':'Run'} ${routes[Math.min(save.finished,i)].name} ${icon('right')}</button>
  </div>`
}
