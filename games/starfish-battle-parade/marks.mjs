// The ticket counter, in miniature.
const gold='#ffbd30',red='#ff5a45',foam='#71edd7',blue='#46bff4',cream='#fff4c4',pink='#ff97b5',ink='#122e4b',iris='#ab96ff'
const path=(d,col='none',w=3)=>`<path d="${d}" fill="${col}" stroke-width="${w}"/>`
const circle=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
const shine=path('M18 29q2 -10 12 -11','#fff',0)
const star=(c=gold)=>path('M32 5 40 22 59 25 45 38 49 57 32 48 15 57 19 38 5 25 24 22Z',c)
const crown=path('M9 19 23 25 32 9 41 25 55 19 50 44 14 44Z',gold)+path('M15 37H49M25 29l2 3M41 29l-2 3')
const orb=circle(32,34,21,iris)+circle(29,30,16,'#ffe9fe').replace('cx','stroke="none" cx')+circle(21,24,5,'#fff').replace('cx','stroke="none" cx')
const heart=path('M32 56Q-4 32 10 16Q21 5 32 20Q44 5 54 16Q68 32 32 56Z',red)+shine
const glove=path('M12 43 Q0 24 17 12 Q31 3 48 15 Q62 27 47 40 L32 52Z',red)+path('M13 38Q8 23 20 24Q30 24 29 33L38 38',red)+path('M16 43 44 40 46 55 18 58Z',cream)+shine
const bolt=c=>path('M32 6 54 6 38 26 55 26 18 60 25 37 10 37Z',c)
const shield=path('M9 16 32 6 55 16Q55 48 32 58Q9 48 9 16Z',blue)+path('M32 14V49Q15 36 17 21Z',foam,0)
const shell=path('M16 49 Q-4 28 11 22Q9 11 21 13Q32 0 42 13 Q56 11 53 24Q70 29 48 49L51 56 13 56Z',gold)+path('M14 24 25 43M21 15 29 42M43 14 36 42M51 25 40 43M20 49H44')+circle(32,25,4,cream).replace('cx','stroke="none" cx')
const arrow=path('M9 27H34L29 10 59 32 29 55 34 37H9L16 32Z',gold)
const group=(s,inner)=>`<g transform="${s}">${inner}</g>`
const mini=(s,x,y,inner)=>group(`translate(${x} ${y}) scale(${s})`,inner)
const marks={
  power:glove,life:heart,basic:glove,shells:shell,pearls:mini(.83,6,14,orb)+mini(.74,8,-2,crown),
  wave:path('M4 48Q13 47 20 27Q33 -1 56 19Q35 15 37 29Q39 39 59 39Q49 59 29 53L19 51 9 54Z',blue)+path('M12 41Q14 31 20 22Q40 -7 59 23Q44 13 44 25Q44 35 33 32Q28 24 24 35Q21 42 12 41Z',cream)+path('M22 46Q39 54 46 43','none',2),
  pearl:orb+mini(.4,34,0,star(cream)),
  dart:group('rotate(-27 32 32)',arrow)+path('M5 31 13 26M15 54 26 47'),
  jab:mini(.87,10,4,glove)+path('M4 25h11M2 32H19M7 39h10'),
  rush:mini(.82,0,5,bolt(cream))+mini(.86,15,4,bolt(gold)),
  radius:circle(32,32,28,blue)+circle(32,32,21,foam)+mini(.59,13,12,orb),
  chip:shield+path('M34 4 25 24H36L28 36H41L32 58 47 32H36L44 20H34L42 9',cream,2),
  fifth:star(foam)+'<text x="32" y="43" fill="#fff" text-anchor="middle" font-family="Lilita" font-size="31" paint-order="stroke">5</text>',
  crit:star(red)+mini(.8,8,7,bolt(gold)),
  upper:path('M18 57 7 11 22 20 34 3 52 16 55 57',gold)+mini(.81,6,5,glove),
  mend:heart+path('M27 21H37V29H45V39H37V47H27V39H19V29H27Z',cream,2),
  cleave:path('M4 19Q31 51 57 6Q43 48 4 38L11 31Z',cream)+path('M6 48Q48 51 59 22Q53 59 11 57Z',foam),
  shell:shield+mini(.51,16,13,shell),
  bounce:path('M6 25 23 45 51 15M38 15H51V27')+mini(.6,6,22,orb)+mini(.4,37,2,orb),
  foam:circle(20,40,13,foam)+circle(30,21,16,blue)+circle(44,40,12,foam)+shine+mini(.49,18,18,heart),
  hook:path('M42 13V38Q42 59 24 53Q10 51 12 26L26 40H21Q31 53 34 40V13Z',cream)+circle(38,13,8,gold),
  echo:mini(.83,17,-1,star(iris))+mini(.8,-1,12,star(cream)),
  ink:path('M32 4Q51 26 51 38A19 19 0 0 1 13 38Q13 26 32 4Z','#8264d6')+path('M21 36 28 25','none',5).replace(' d=', ' stroke="#fff" d='),
  tonic:path('M23 10H41V22A19 19 0 1 1 23 22Z',foam)+path('M20 6H44V15H20Z',gold)+mini(.52,15,21,heart),
  gloves:mini(.68,0,1,glove)+mini(.74,18,14,glove),
  stall:path('M12 26H52V56H12Z',gold)+path('M13 9H51L59 27Q55 37 45 29Q31 38 19 29Q10 37 5 27Z',red)+path('M26 10 19 29 32 33 32 10M43 10 45 29 53 32 48 10',cream,1)+path('M19 39H45V48H19Z',cream),
  teacher:path('M6 12 32 18 58 12V47L32 55 6 47Z',cream)+path('M32 18V55')+mini(.6,14,11,star(iris)),
  reroll:path('M8 16 19 18Q44 -3 56 25L44 30Q38 16 27 26L33 33 10 32Z',foam)+path('M56 48 45 46Q20 67 8 39L20 34Q26 48 37 38L31 31 54 32Z',gold),
  sound:path('M8 23H18L34 11V53L18 41H8Z',cream,4)+path('M43 22Q53 32 43 42M50 14Q67 32 50 50','none',5),
  mute:path('M8 23H18L34 11V53L18 41H8Z',cream,4)+path('M43 24 57 40M43 40 57 24','none',6),
  pause:path('M15 12H27V52H15ZM37 12H49V52H37Z',cream),
  play:path('M15 10 55 32 15 54Z',cream),
  crown,star:star(),arrow,close:path('M15 15 49 49M15 49 49 15','none',9)
}
marks.smash=marks.crack=marks.chip+mini(.68,4,21,glove)
export const icon=(id)=>`<svg viewBox="0 0 64 64" aria-hidden="true" class="mark" fill="none" stroke="${ink}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${marks[id]||marks.star}</svg>`
export function logo(){
  const line=(str,y,size,step,curve,fill)=>{
    const letters=[...str].map((letter,i)=>{
      const x=(i-(str.length-1)/2)*step
      return `<text x="0" y="0" transform="translate(${425+x} ${y+x*x*curve}) rotate(${x*curve*100})" font-size="${size}" textLength="${step*.97}" lengthAdjust="spacingAndGlyphs">${letter}</text>`
    }).join('')
    return `<g text-anchor="middle" stroke-linejoin="round"><g stroke="${ink}" stroke-width="25" transform="translate(0 11)">${letters}</g><g stroke="${ink}" stroke-width="24">${letters}</g>
    <g fill="#e96429" stroke="#e96429" stroke-width="5" transform="translate(0 6)">${letters}</g><g fill="${fill}" stroke="${cream}" stroke-width="3">${letters}</g></g>`
  }
  return `<svg role="img" aria-label="Starfish Battle Parade" viewBox="0 0 850 302" style="overflow:visible" font-family="Lilita">
    <defs><linearGradient id="sun" x1="0" y1="0" x2="0" y2="100%"><stop stop-color="#fffdd5"/><stop offset=".48" stop-color="#ffeb73"/><stop offset=".5" stop-color="#ffd145"/><stop offset="1" stop-color="#ffab23"/></linearGradient></defs>
    <g stroke="${ink}" stroke-linejoin="round">
      ${path('M20 186 150 178 140 272 27 293 55 238ZM830 186 700 178 710 272 823 293 795 238Z','#e13743',10)}
      ${path('M92 264 115 289 160 273M758 264 735 289 690 273','#af2537',9)}
      ${path('M88 179 Q425 116 762 179L753 265Q425 208 97 265Z',red,12)}
      ${mini(.82,44,124,star())}${mini(.82,753,124,star())}
    </g>
    ${line('STARFISH',136,171,87,.00036,'url(#sun)')}
    ${line('BATTLE PARADE',228,86,47,.00035,'#fffbed')}
  </svg>`
}

