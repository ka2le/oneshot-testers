import {brushes,ink,wood,beam,brass,light,random,round,abs,floor,sqrt,min,max,sin,cos} from './world-brush.js'

const leaves=[
 ['#152e38','#1c4641','#246046','#3c7647','#588e43','#89ae42','#b4c648','#e1df69'],
 ['#162e38','#1a4040','#1e5447','#2f694e','#468249','#679b49','#9dbd51','#bdcd5c'],
 ['#372939','#4c3b38','#774331','#a95833','#ce7330','#e79c32','#f3c846','#ffe672'],
 ['#21353c','#28463e','#526139','#838039','#a69c39','#cdb53e','#e7d34a','#ffed82'],
 ['#142c36','#12353b','#164340','#24534a','#2e624d','#437657','#5c8c59','#94ad5c']
]

export function grove(c,type,seed,style,h){
  const {box,line,oval,poly}=brushes(c)
  const r=random(seed*73081)
  const colors=leaves[style]
  function mass(x,y,w,b){
    oval(x,y+3,w*.93,w*.63,colors[max(0,b-2)])
    for(let i=0;i<34;i++){
      const n=(r(2)-1)*w,m=(r(2)-1)*sqrt(w*w-n*n)*.68
      const u=x+n,v=y+m,k=min(6,max(1,b+round((-m*1.6-n*.6)/w+r(1)-.5)))
      const l=2+r(w*.22)
      oval(u,v,l,l*.85,colors[k]);oval(u-1,v-1,l*.78,l*.66,colors[k+1])
      if(r(1)>.38){
        box(u-l,v-l+1,3,2,colors[min(7,k+2)]);box(u-l+2,v-l-1,2,1,colors[min(7,k+2)])
      }
    }
  }
  if(type==='rock'){
    const w=round(h*.83)
    poly('#24363d',-w,-3,-w*.67,-h*.75,-w*.13,-h,w*.71,-h*.79,w,-h*.3,w*.79,-1,-w*.4,3)
    poly('#526163',-w+1,-4,-w*.6,-h*.75,-w*.12,-h+1,w*.69,-h*.73,w-2,-h*.3,w*.74,-3,-w*.4,1)
    poly('#73817a',-w+2,-4,-w*.6,-h*.75,w*.14,-h*.66,-w*.1,-h*.27,-w*.49,-3)
    poly('#9c9b7d',-w*.61,-h*.75,-w*.12,-h+1,w*.69,-h*.73,w*.11,-h*.6,-w*.69,-h*.55)
    line(-w*.1,-h*.27,w*.26,-h*.35,'#b1aa8a')
    if(h>12)mass(4,-h*.74,w*.47,2)
    return
  }
  if(type==='bush'){
    mass(0,-h*.38,h*.74,3)
    for(let i=0;i<16;i++){
      const a=r(2*h)-h,b=-r(h)
      line(a*.66,0,a,b,colors[2])
      box(a-1,b,3,1,colors[6]);box(a-2,b+3,3,1,colors[4])
      if(r(1)<.25){box(a,b-2,2,2,'#df443d');box(a,b-2,1,1,'#ffb35a')}
    }
    return
  }
  // Trunks with fluted roots, shelf fungi and bare branches below the crown.
  const w=h*.095
  for(const s of [-1,1]){
    poly('#2a2934',w*s,-2,2*w*s,1,w*s,-12,w*.6*s,-h*.64,0,-h*.8,0,-2)
    poly(s>0?'#523539':'#7a463a',1.8*w*s,0,w*.7*s,-11,w*.52*s,-h*.63,0,-h*.73,0,-3)
    line(0,-h*.33,s*h*.21,-h*.49,'#312a34',4)
    line(0,-h*.34,s*h*.21,-h*.5,'#69423a',2)
    line(s*h*.16,-h*.45,s*h*.16,-h*.57,'#312a34',2)
  }
  line(-w*1.25,-2,-w*.6,-h*.25,'#af663c',2)
  line(-w*.6,-h*.2,-w*.46,-h*.58,'#aa6542')
  line(0,0,-1,-h*.3,'#362f38',2)
  for(let i=0;i<4;i++){
    const x=-r(w),y=-r(h*.26)
    oval(x,y,3,1,'#51313a');box(x-3,y-1,5,1,'#de8f43')
  }
  if(type==='fir'){
    for(let j=0;j<5;j++){
      const y=-h*(.2+j*.14),l=h*(.28-j*.04)
      for(const s of [-1,1]){
        poly(colors[1],0,y-1,s*l,y,0,y-h*.29)
        for(let i=0;i<21;i++){
          const a=r(l)
          const b=y-(1-a/l)*h*.2
          line(s*max(0,a-4),b-7,s*(a+r(3)),b+r(8),colors[s<0?4:2],3)
          line(s*max(0,a-3),b-8,s*(a+r(3)),b+r(6),colors[s<0?5:3],2)
        }
      }
    }
    return
  }
  const k=h*.34
  mass(0,-h*.61,k*.84,2)
  mass(-k*.66,-h*.54,k*.54,3)
  mass(k*.66,-h*.59,k*.59,2)
  mass(k*.38,-h*.75,k*.66,3)
  mass(-k*.45,-h*.74,k*.69,4)
  mass(-k*.11,-h*.86,k*.54,4)
  for(let i=0;i<9;i++){
    const a=round((-.85+r(1.7))*k),y=-h*(.57+r(.17))
    mass(a,y,k*.19,2+round(r(2)))
  }
}
