import {ink,paper,gilt,brush,local,shape,line,oval,dot,grad,burst,mix,sin,cos,abs,min,max,PI,hypot,atan2} from './draw.mjs'

// A 176-unit fighter anchors the perspective. Scroll changes each layer at a
// different rate. All drift, swaying and ripples are functions of scene time.
const seas=[
  {water:['#51e7e1','#25cee0','#0b9cc9','#286896'],light:'#baffec',far:'#258ab1',mid:'#185779',deep:'#163659',rock:'#28526b',sand:['#fff1b1','#ffd58a','#f39a65'],edge:'#985064'},
  {water:['#ffafdc','#bb83dc','#6858bd','#482b87'],light:'#ffe5f5',far:'#7553ab',mid:'#453091',deep:'#221c64',rock:'#3d357a',sand:['#ffdaaf','#f6a58e','#c66782'],edge:'#753467'},
  {water:['#4dc1e8','#245391','#293679','#21134d'],light:'#7ce7ff',far:'#203477',mid:'#152452',deep:'#101236',rock:'#1e2058',sand:['#aef6ef','#56c3e0','#5b71bf'],edge:'#28316a'}
]
function fill(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
function rnd(i){const v=sin(i*25.39+18.74)*8864;return v-Math.floor(v)}
function wrap(x,w){return x-w*Math.floor(x/w)}
function sky(c,w,f,t,x,p,z){
  fill(c,-8,-8,w+16,f+16,grad(c,0,0,0,f,...p.water))
  const sun=c.createRadialGradient(w*.49,0,0,w*.5,0,f*.95)
  sun.addColorStop(0,'#ffffe9e3')
  sun.addColorStop(.21,p.light+'a6')
  sun.addColorStop(1,p.light+'00')
  fill(c,0,0,w,f,sun)
  // Two planes of fractured surface reflections and swimming light shafts.
  const peak=min(f*.14,80)
  for(let i=0;i<15;i++){
    const a=wrap(i*.618*w-x*.042+sin(i+t*.48)*12,w)
    const b=a+(a-w*.64)*.66-f*.19+sin(i+t*.7)*18, wid=6+58*rnd(i)
    shape(c,`M${a} 0l${wid} 0 L${b+1.6*wid} ${f*.96}H${b}Z`,grad(c,0,0,0,f*.86,p.light+(z?'41':'66'),p.light+'00'))
  }
  for(let i=0;i<46;i++){
    const v=rnd(i+3),a=wrap(i*.618*w-x*.058+sin(i+t*.5)*8,w+120)-60
    const y=v*v*peak+4
    local(c,a,y,.07*sin(i+t),1+.2*sin(t+i),1)
    shape(c,`M-50 0Q-39 ${-4-v*5} -8 -4Q20 -8 48 0Q32 ${1+4*sin(i)} 9 2Q-22 6 -50 0`,i%3?p.light+'6c':'#ffffff81')
    c.restore()
  }
  // Fish schools move independently of the camera.
  c.save()
  c.globalAlpha=.36
  for(let i=0;i<3;i++){
    const s=i===1?-1:1
    const bx=wrap(i*w*.53+t*16*s-x*.104,w+220)-100
    const by=f*(.29+i*.117)
    for(let j=0;j<7;j++){
      const sz=rnd(i*5+j)*.58+.32
      local(c,bx-rnd(j)*107*s,by+(rnd(j+2)-.5)*53+6*sin(j+t*1.6),.04*cos(t*2+j),s*sz,sz)
      shape(c,'M-8 0L-15 -5L-14 5L-8 1Q0 10 12 0Q0 -10 -8 0',p.mid)
      c.restore()
    }
  }
  c.restore()
}
function coral(c,x,y,z,theta,color,tint){
  local(c,x,y,theta,z)
  const d='M0 4Q6 -29 -4 -52Q-11 -64 -10 -78M1 -18Q-19 -15 -25 -29L-27 -44M0 -34Q19 -35 19 -53Q19 -62 26 -68M-4 -52Q5 -53 6 -63M-5 -56Q-20 -55 -24 -69M20 -51Q32 -50 35 -58M-25 -31Q-12 -32 -12 -42'
  line(c,d,10,color)
  if(tint){
    local(c,-1.7,-2.5)
    line(c,d,4,tint)
    c.restore()
  }
  c.restore()
}
function kelp(c,x,y,z,a,color,light){
  local(c,x,y,a,z)
  shape(c,'M-3 2C-2 -25 -23 -40 -3 -59Q6 -68 0 -81C24 -67 3 -47 8 -34Q15 -16 3 2Z',color)
  if(light)line(c,'M0 -3C3 -32 -11 -37 -1 -54Q7 -66 5 -72',2.7,light)
  c.restore()
}
function jelly(c,x,y,z,t){
  local(c,x,y+8*sin(t),.1*cos(t),z)
  const light=c.createRadialGradient(0,-6,9,0,-6,74)
  light.addColorStop(0,'#ffb9e8a4')
  light.addColorStop(1,'#ffb9e800')
  dot(c,0,-6,74,light)
  for(let i=-2;i<=2;i++){
    const f=sin(t*2+i)*15
    line(c,`M${i*10} 0 c${f} 22 ${-f} 28 ${f} ${49+18*cos(i*4.4)}`,i%2?7:3,'#ffb0ddc4')
  }
  local(c,0,0,0,1+.06*cos(t*2),1-.09*cos(t*2))
  shape(c,'M-38 1C-35 -61 33 -52 38 -1Q36 11 22 4Q12 14 0 6Q-10 14 -23 5Q-36 11 -38 1Z',grad(c,0,-36,0,7,'#fffebe','#ffa3ce','#de69cd'),2,'#ffdeef')
  line(c,'M-30 -13Q-26 -26 -15 -29',4,'#fff5d4')
  for(let i=-2;i<=2;i++)dot(c,i*12,-5-3*cos(i),3,'#fffaca')
  c.restore()
  c.restore()
}
function horizon(c,w,f,t,x,p,z){
  const m=f+35
  c.save()
  c.globalAlpha=.47
  for(let j=-1;j<Math.ceil(w/321)+1;j++){
    const bx=j*321-wrap(x*.16,321)
    local(c,bx,m,0,1,min(1.6,f/360))
    // Shelf pillars and arches eroded into the reef.
    shape(c,'M-5 0L-12 -96Q0 -184 36 -168L57 -165Q70 -228 85 -227L107 -224L121 -206Q146 -230 157 -196L168 -143Q184 -193 223 -198L265 -192Q271 -260 274 -267Q293 -281 309 -246L321 -141L333 0ZM190 -92Q225 -146 262 -83Q259 -148 222 -148Q196 -148 190 -92',p.far)
    coral(c,81,-216,.7,-.3,p.far)
    kelp(c,298,-241,.92,.28,p.far)
    kelp(c,296,-241,.6,-.21,p.far)
    c.restore()
  }
  c.restore()
  if(z===1){
    for(let i=0;i<6;i++)jelly(c,wrap(w*(.12+i*.588)-x*.21+t*3,w+50)-25,f*(.37+(i%3)*.125),.63+.32*sin(i*8),t+i)
  }
  if(z===2){
    c.save()
    c.globalAlpha=.6
    // A wreck with a torn sail and snapped bowsprit.
    local(c,wrap(w*.2-x*.26,w+280)-20,.56*f,-.26)
    shape(c,'M-155 6L100 -3L156 -24L103 6L68 62L-95 54Z',p.mid)
    line(c,'M-74 0V-97M12 0V-147M63 -4V-64',6,p.mid)
    line(c,'M-50 -114H54M-87 -85H-48M-127 5L12 -136L109 -4',2.4,p.mid)
    shape(c,'M-42 -114H49Q63 -68 46 -49L32 -53L21 -42L12 -53L8 -41L-23 -38Q-17 -78 -42 -114M-86 -85H-45L-49 -26L-84 -41Z',p.mid)
    for(let i=0;i<6;i++)dot(c,-84+i*26,18,4,'#76edfc')
    c.restore()
    c.restore()
  }
}
function shrine(c,x,y,z,p){
  local(c,x,y,0,z)
  c.globalAlpha*=.78
  shape(c,'M-89 0L-75 -25L-74 -106L-80 -125L-55 -158L-34 -154L-13 -177L48 -173L70 -146L72 -25L90 0Z',p.mid,4,p.far)
  shape(c,'M-58 -20L-58 -115L-38 -145L36 -148L58 -127L57 -24Z',p.far,4,p.water[1])
  const glow='#ffe79c'
  local(c,0,-76)
  shape(c,'M-30 -27L-34 -56L-14 -43L0 -60L14 -43L34 -56L30 -27Z',glow)
  shape(c,'M-33 -20L-51 -28L-41 -1L-48 12L-33 10L-24 29L0 40L24 29L33 10L48 12L41 -1L51 -28L33 -20Z',p.mid)
  line(c,'M-27 -13L-5 -5M27 -13L5 -5',7,glow)
  line(c,'M-31 6Q-28 15 -14 9L0 6L15 10Q28 15 31 6',5,glow)
  c.restore()
  line(c,'M29 -162L11 -135L23 -132L4 -98M-62 -84L-39 -68L-53 -61L-12 -27',2.5,p.mid)
  coral(c,-63,-10,.7,-.48,p.mid)
  coral(c,69,0,.93,.35,p.mid)
  c.restore()
}
function rocks(c,w,f,t,x,p,z,n){
  const y=f-28
  if(n>=6){
    const scale=min(f/330,1.3)*(n===30?1.13:.85)
    const px=n===30?w*.5:wrap(w*.71-x*.2,w+170)-85
    shrine(c,px,y-16,scale,p)
  }
  for(let i=-1;i<Math.ceil(w/219)+1;i++){
    const bx=i*219-wrap(x*.34,219)
    local(c,bx,y,0,1,1)
    const color=p.mid+'ad'
    shape(c,'M-8 0L-7 -50Q6 -98 33 -93L63 -90Q79 -85 95 -35L141 -60Q180 -66 200 -28L225 -57L224 0Z',color)
    kelp(c,41,-73,1.3,-.25+.083*sin(t+i),color)
    kelp(c,45,-77,1.14,.28+.072*cos(t+i),color)
    coral(c,161,-50,.86,.27,color)
    c.restore()
  }
  for(const s of [-1,1]){
    local(c,s===1?0:w,y,0,s,1)
    shape(c,'M-20 1V-196Q26 -172 36 -86L103 -34L130 1Z',p.mid)
    coral(c,32,-45,1.33,.16,z===0?'#fa7077':'#8264c2',z===0?'#ff9b72':'#e296df')
    kelp(c,17,-83,1.43,.16*cos(t+.5*s),p.deep)
    kelp(c,4,-68,1.62,.12+.12*cos(t+.5*s),p.deep)
    c.restore()
  }
}
// Alternating canvas scallops frame the mirrored shop window. The awning
// stays just above the fighters' heads while the camera moves during a stop.
function stall(c,w,f,t,p){
  const span=min(306,w*.46)
  local(c,w*.5,f-38,0,span/280,1)
  shape(c,'M-259 0V-162H259V0Z',grad(c,0,-156,0,0,p.mid,p.water[2],p.far),7,ink)
  for(const s of [-1,1]){
    local(c,0,0,0,s,1)
    shape(c,'M7 -145H250V-9H7Z',p.water[1]+'55',4,p.mid)
    shape(c,'M15 -15L106 -143H146L57 -15ZM74 -15L164 -143H174L84 -15ZM161 -15L241 -132V-79L201 -15Z',paper+'35')
    shape(c,'M245 5V-173H267V5Z',grad(c,249,0,264,0,'#ef9264','#a4454d'),4,ink)
    line(c,'M250 -119V-24',3,'#fec684')
    for(const y of [-30,-115]) {
      line(c,`M245 ${y}l22 -4M245 ${y+6}l22 -4`,5,gilt)
    }
    // A pendant with a warm little halo.
    line(c,'M212 -155V-129',3,ink)
    const light=c.createRadialGradient(212,-107,11,212,-107,42)
    light.addColorStop(0,'#ffec934d')
    light.addColorStop(1,'#ffec9300')
    dot(c,212,-107,42,light)
    dot(c,212,-108,13,gilt,3,ink)
    dot(c,208,-105,6,paper)
    shape(c,'M195 -114Q212 -148 229 -114Z','#df6456',2.4)
    c.restore()
  }
  for(let i=0;i<11;i++){
    const a=560/11*i-280,b=a+560/11
    const stripe=i%2?'#fff1c8':'#fa5f5f',shade=i%2?'#e4b272':'#b33151'
    shape(c,`M${a} -158L${a*.84} -204H${b*.84}L${b} -158Z`,grad(c,0,-204,0,-157,stripe,stripe,shade),1.2,shade)
    shape(c,`M${a} -158H${b}V-147Q${b} -129 ${(a+b)/2} -129Q${a} -129 ${a} -147Z`,grad(c,0,-158,0,-129,stripe,stripe,shade),2.6,ink)
    line(c,`M${a+8} -152H${b-7}`,2.5,'#fff5d5a9')
  }
  line(c,'M-238 -206H238',6,ink)
  line(c,'M-234 -204H234',3,gilt)
  local(c,0,-174,.046*cos(t*1.6))
  shape(c,'M0 24L-31 6Q-47 -5 -33 -11Q-33 -23 -21 -21Q-13 -36 0 -29Q13 -36 21 -21Q33 -23 33 -11Q47 -5 31 6L0 24Z',grad(c,0,-31,0,20,paper,gilt,'#f4944d'),4,ink)
  for(let i=-2;i<=2;i++)line(c,`M0 17L${i*13} ${-22+5*abs(i)}`,3,'#d58437')
  dot(c,0,10,11,grad(c,-4,-1,5,21,paper,'#edc0ff','#9b6fc6'),2.7,ink)
  dot(c,-3,6,3,paper)
  c.restore()
  line(c,'M-271 -2H271',13,ink)
  line(c,'M-271 -4H271',8,'#fbb165')
  c.restore()
}
function fans(c,w,f,t,x,p,z,heavy,bell,market){
  // Fans look in from either end. Their soft stalks bend back before a blow.
  for(let i=0;i<Math.ceil(w/48)+1;i++){
    const bx=wrap(48*i-x*.52,w+48)-24
    if(abs(bx-w*.5)<(market?min(w*.5,342):57)) continue
    const s=bx>w*.5?-1:1
    const color=['#f59383','#60d8cc','#e2a35a','#da79a7'][i%4]
    const b=sin(t*3+i*8.15)
    local(c,bx,f-36,0,s,1)
    local(c,0,0,-.32*heavy+.044*b,1,.97+.06*b-.08*heavy)
    for(let j=0;j<5;j++){
      const tx=(j-2)*7
      line(c,`M${tx*.8} -18q${(j-2)*2+3} -7 ${tx*.28+3*b} ${-23+abs(j-2)*3+sin(t*3+j)*3}`,9,color)
      dot(c,tx*1.1+3*b,-40+abs(j-2)*3+sin(t*3+j)*3,2,paper)
    }
    oval(c,0,-16,19,17,color)
    oval(c,3,-20,13,9,p.light+'b8')
    for(let j=0;j<2;j++) oval(c,j*8,-23,1.9,3.8,p.deep)
    oval(c,5,-15,2.4,1.3+heavy*2.7,p.deep)
    c.restore()
    c.restore()
  }
  fill(c,-8,f-44,w+16,10,grad(c,0,f-44,0,f-34,p.mid,p.deep))
  line(c,`M-8 ${f-44}H${w+8}`,4,p.light)
  // Two loops of parade bunting, attached to sparring posts.
  if(market)return
  for(const s of [-1,1]){
    local(c,s===1?0:w,f-32,0,s,1)
    const span=min(206,w*.27)
    const length=min(f*.59,235)
    line(c,`M10 0V${-length}`,10,p.mid)
    line(c,`M10 0V${-length}`,5,p.far)
    dot(c,10,-length,10,p.light,2,p.mid)
    const curve=v=>-length+v*(length-64)+v*(1-v)*104
    line(c,`M10 ${-length}Q${span*.5+10} ${curve(.5)+26} ${span+10} -64`,2.5,p.mid)
    for(let j=0;j<7;j++){
      const v=.12*j+.034
      const color=['#f87659','#fbd770','#62e3cd','#f994b0'][j%4]
      shape(c,`M${10+span*v} ${curve(v)}L${10+span*(v+.095)} ${curve(v+.095)}L${span*(v+.11)+7+4*sin(t*2+j)} ${curve(v+.07)+22}Z`,color,1,p.mid)
    }
    c.restore()
  }
  shrimp(c,w*.5,f-38,t,bell)
}
function shrimp(c,x,y,t,bell){
  local(c,x,y+2*cos(t*4),-.14*bell,.81)
  const red='#fc6b55',edge='#653451'
  for(let i=0;i<2;i++)line(c,`M-9 -44Q${-24-11*i} ${-79+sin(t*2)*4+4*i} ${-29-12*i} ${-54+sin(t*2+i)*6}`,2,red)
  shape(c,'M-24 -6C-39 -18 -27 -45 -13 -50Q6 -54 8 -34Q6 -24 -8 -24Q-20 -20 -10 -10L-7 -16L-2 -3Q-7 6 -24 -6',red,2.4,edge)
  line(c,'M-28 -27L-20 -22M-28 -16L-20 -15',4,'#ffdea6')
  shape(c,'M-20 -28Q-7 -19 5 -31Q-5 -14 -20 -28',paper)
  for(const a of [-14,-3]){
    oval(c,a,-39,6,8,paper,1.9,edge)
    oval(c,a+1,-39,2.7,5,ink)
    dot(c,a+2,-41,1,'#fff')
  }
  // The bottle cap rocks on its peg as the clapper swings down.
  line(c,'M16 0V-29',6,ink)
  line(c,'M16 0V-29',3,gilt)
  local(c,19,-22,bell*sin(t*60)*.28)
  const cap=Array.from({length:32},(_,i)=>{
    const angle=i*PI/16,rad=i%2?14.6:16.7
    return (i?'L':'M')+rad*cos(angle)+' '+rad*sin(angle)
  }).join('')+'Z'
  shape(c,cap,grad(c,0,-14,0,15,paper,gilt,'#ec603e'),2,edge)
  dot(c,0,0,11,'#ffbd35',1.8,edge)
  dot(c,-1,-1,5,gilt,1.5,edge)
  line(c,'M-6 -6L-2 -8',2,paper)
  c.restore()
  local(c,-16,-19,-.4+.94*bell)
  line(c,'M0 0L23 -24',4,ink)
  line(c,'M0 0L23 -24',1.8,'#ffbe6d')
  dot(c,23,-24,5.6,'#ed4b41',1.9)
  oval(c,4,-5,7,5,red,2,edge,-.45)
  c.restore()
  if(bell>.12){
    line(c,'M35 -37L41 -45M42 -28L50 -32M42 -20L49 -19',3,gilt)
    burst(c,26,-32,7)
  }
  c.restore()
}
function bubbles(c,w,f,t,x){
  c.save()
  for(let i=0;i<46;i++){
    const k=rnd(i+5),y=wrap(i*.618*f-t*(6+14*k),f)
    const bx=wrap(rnd(i)*w-x*(.21+k*.48)+8*sin(t*.82+i),w)
    if(i%3===0){
      const r=2+5*k
      dot(c,bx,y,r,'#cfffff19',.9,'#d7ffff92')
      dot(c,bx-.35*r,y-.38*r,r*.26,'#eaffffae')
    }else if(i%5===1)burst(c,bx,y,3.8+1.6*sin(i+t*2),'#efffffc4')
    else dot(c,bx,y,.6+k*1.8,'#dcfffdb2')
  }
  c.restore()
}
function floorPaint(c,w,h,t,x,p,z){
  fill(c,-12,28,w+24,max(42,h),grad(c,0,23,0,194,p.rock,p.deep,'#0e1e3d'))
  // Painted sandy sparring ring, and the exposed shelf below it.
  for(let j=0;j<Math.ceil(w/127)+1;j++){
    const q=j*127-wrap(x,127)
    local(c,q,32)
    shape(c,'M-7 0H120L102 41L91 61L72 69L59 102L39 69L22 74L4 49Z',p.rock,2.5,p.deep)
    shape(c,'M58 88L72 62L69 45L108 8L87 58L70 63Z',p.deep)
    shape(c,'M2 4H54L28 21L18 46L7 35Z',p.mid)
    c.restore()
  }
  fill(c,-14,-32,w+28,68,grad(c,0,-31,0,43,...p.sand))
  line(c,`M-10 -33H${w+10}`,4,p.edge)
  line(c,`M-10 -30H${w+10}`,3,paper)
  oval(c,w/2,-1,min(w*.52,352),24,null,4.2,paper+'b3')
  oval(c,w/2,-1,min(w*.49,332),20,null,1.3,paper+'ab')
  local(c,w/2,1,0,1.5,.51)
  shape(c,'M0 -29L8 -10L31 -9L13 5L19 24L0 13L-19 24L-13 5L-31 -9L-8 -10Z',paper+'9a')
  c.restore()
  for(let i=0;i<Math.ceil(w/6);i++){
    const q=wrap(i*.618*w-x,w),y=-24+54*rnd(i)
    oval(c,q,y,1+rnd(i+19)*5,.5+rnd(i+14)*1.3,i%2?paper+'b4':p.edge+'39')
  }
  for(let j=0;j<Math.ceil(w/190)+1;j++){
    const q=j*190-wrap(x,190)
    local(c,q,35)
    const d='M-2 -1Q19 -4 33 -1Q49 2 76 -2Q99 -8 140 -2Q161 -5 192 -1'
    shape(c,d+'L192 14Q163 17 136 12Q112 27 89 18Q38 11 22 17L-2 14Z',p.sand[2],2.6,p.edge)
    shape(c,d+'L192 -8H-2Z',p.sand[1])
    line(c,d,4,p.sand[0])
    for(let i=0;i<7;i++)oval(c,7+26*i,5+3*sin(i),4-i%3,1.9,p.edge+'55')
    c.restore()
  }
}
function sponge(c,x,y,k,a,color,light){
  local(c,x,y,a,k)
  shape(c,'M-9 4Q-4 -21 -16 -53L16 -53L8 4Z',color,2,ink)
  line(c,'M-4 -12L-11 -48',4,light)
  oval(c,0,-53,16,6.6,light,2,ink)
  oval(c,1,-53,11,3.8,ink)
  dot(c,5,-41,2,ink+'72')
  dot(c,0,-34,3,ink+'72')
  dot(c,3,-26,1.6,ink+'72')
  c.restore()
}
function ledge(c,w,h,t,x,p,z){
  for(const s of [-1,1]){
    local(c,s===1?0:w,116,0,s,1)
    kelp(c,76,15,1.3,.24+.06*sin(t),p.deep)
    coral(c,42,19,1.07,.14,z?'#ae4799':'#ef5568',z?'#fa95cd':'#ff9672')
    kelp(c,-7,7,1.59,.18+.07*cos(t),p.deep)
    kelp(c,15,27,1.25,.25+.08*sin(t),p.deep)
    sponge(c,28,11,1.38,-.2,'#326a9d','#65d4d7')
    sponge(c,44,18,1.1,.23,'#326a9d','#65d4d7')
    sponge(c,72,8,.78,.28,'#5d418d','#df84ca')
    shape(c,`M-20 -25Q33 -34 54 -6Q103 -46 130 23Q63 26 70 88Q20 78 24 ${h}H-20Z`,p.deep)
    shape(c,'M-7 -19Q21 -26 45 -7Q22 -11 9 -3L5 12Z',p.mid)
    c.restore()
  }
  // A close coral garden along the bottom of taller screens.
  if(h>184){
    for(let i=0;i<Math.ceil(w/132)+1;i++){
      const bx=i*132-wrap(x*1.22,132)
      local(c,bx,h+7)
      kelp(c,0,0,1.64,.25+.073*sin(t+i),p.deep)
      coral(c,66,-4,.98,.17,p.deep)
      kelp(c,98,0,1.3,-.25+.06*sin(t+i),p.deep)
      kelp(c,19,0,1.12,-.16+.1*sin(t+i),'#0a1a33')
      oval(c,45,9,83,56,'#0a1a33')
      c.restore()
    }
  }
}
// Cache the slow scenery at 10 fps while the view is stationary. Keep combat,
// bell, nearest crowd and bubbles at full frame cadence. On a moving camera
// draw directly and skip allocating a new backing store until it settles.
const scenes=new WeakMap()
function backdrop(c,w,h,f,t,x,p,z,n,market){
  sky(c,w,f,t,x,p,z)
  horizon(c,w,f,t,x,p,z)
  rocks(c,w,f,t,x,p,z,n)
  if(market)stall(c,w,f,t,p)
  local(c,0,f)
  floorPaint(c,w,h-f,t,x,p,z)
  ledge(c,w,h-f,t,x,p,z)
  c.restore()
}
function sea(c,w,h,f,t,x,p,z,n,market){
  let room=scenes.get(c)
  if(!room){room={};scenes.set(c,room)}
  const key=[w.toFixed(1),h.toFixed(1),f.toFixed(1),x.toFixed(1),n,z,market].join(',')
  if(key!==room.key || typeof OffscreenCanvas==='undefined'){
    room.key=key
    room.at=null
    backdrop(c,w,h,f,t,x,p,z,n,market)
    return
  }
  const at=Math.floor(t*10)
  if(room.at!==at){
    const scale=min(c.canvas.width/w,1740/w,1540/h)
    const ww=Math.ceil(w*scale),hh=Math.ceil(h*scale)
    if(!room.bg || room.bg.width!==ww || room.bg.height!==hh)
      room.bg=new OffscreenCanvas(ww,hh)
    const bg=room.bg.getContext('2d',{alpha:false})
    bg.setTransform(ww/w,0,0,hh/h,0,0)
    brush(bg)
    backdrop(bg,w,h,f,t,x,p,z,n,market)
    room.at=at
  }
  c.drawImage(room.bg,0,0,w,h)
}
export function reef(c,{w,h,floor,size,zone=0,t=0,scroll=0,heavy=0,n=1,bell=0,market=false}){
  const k=max(.08,size/176,floor/670,w/1340)
  const width=w/k,height=h/k,f=floor/k,x=scroll/k,z=zone,p=seas[z]||seas[0]
  local(c,0,0,0,k)
  brush(c)
  t*=.001
  sea(c,width,height,f,t,x,p,z,n,market)
  bubbles(c,width,f-46,t,x)
  fans(c,width,f,t,x,p,z,heavy,bell,market)
  c.restore()
}



