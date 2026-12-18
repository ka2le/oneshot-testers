// The basin, seen from downstream. The same geometry is used in each account.
export {audio} from './scenes-audio.js'

const {round, floor, sin, cos, sqrt, abs, min, max, PI} = Math
const clamp = x => Math.max(0, Math.min(1, x))
const ease = x => { x = clamp(x); return x*x*(3-2*x) }
const span = (t,a,b) => ease((t-a)/(b-a))
const frac = x => x-floor(x)
const grain = x => frac(sin(x*9.137+42.78)*7182.143)
const ink = '#271f34', slate = '#37364a', wood = '#683f3d', copper = '#ac6046'
const gold = '#fabc52', straw = '#ffe299', ivory = '#fff9d6'

// Draw with whole-pixel edges, independent of DPR or host CSS scale.
function brush(c) {
  function box(x,y,w,h,color) {
    c.fillStyle = color
    c.fillRect(round(x), round(y), round(w), round(h))
  }
  function line(x,y,u,v,color,b=1) {
    const n = max(1, round(max(abs(x-u),abs(y-v))))
    for (let i=0;i<=n;i++) box(x+(u-x)*i/n,y+(v-y)*i/n,b,b,color)
  }
  function oval(x,y,rx,ry,color) {
    for(let i=-ry;i<=ry;i++) {
      const w = floor(rx*sqrt(1-i*i/((ry+.25)*(ry+.25)))+.25)
      box(x-w,y+i,2*w+1,1,color)
    }
  }
  function halo(x,y,r,color) {
    const g = c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,color)
    g.addColorStop(1,color.slice(0,7)+'00')
    box(x-r,y-r,2*r,2*r,g)
  }
  function spray(x,y,rx,ry,palette,seed=1) {
    for (let i=0;i<rx*ry*.42;i++) {
      let a=grain(i+seed)*6.28, z=sqrt(grain(i*3+seed))
      const dy = sin(a)*z
      box(x+rx*cos(a)*z,y+ry*dy,2+grain(seed-i)*4,1+grain(i)*3,
        palette[min(palette.length-1, floor((.41+.36*dy+.22*grain(i*4))*palette.length))])
    }
  }
  return {c,box,line,oval,halo,spray}
}

function skyline({box,line,oval,halo,spray},dawn) {
  const haze = dawn ? ['#6c739f','#a1859f','#d39198','#efa98a','#ffce94','#fbd79d'] :
    ['#83c1cc','#9ed2ce','#c3dbc4','#f9e3ac','#ffe6ab','#ffe2a3']
  haze.forEach((v,i)=>box(0,i*8,320,44,v))
  for(let i=0;i<64;i++) box(grain(i)*320,grain(10*i)*36,grain(i+4)*38,grain(i+2)*3,'#ffecb337')
  halo(252,29,77,'#fff2b0d1')
  oval(252,29,9,9,'#ffefb9')
  for (let j=0;j<3;j++) {
    const color=(dawn ? ['#bc8490','#966e87','#5b6277'] : ['#b2b897','#749f90','#467d7a'])[j]
    for(let x=0;x<320;x++){
      const y=25+10*j+sin(x*.058+j)*5+sin(x*.021+1)*8+sin(x*.22)*1.6+grain(x+j)*3
      box(x,y,1,80,color)
      if (j>0 && grain(x+1)>.72) {
        const height=4+grain(3*x)*10
        line(x,y-height,x,y,color)
        for(let i=2;i<height;i+=2) box(x-floor(i*.26),y-height+i,floor(i*.26)*2+1,2,color)
      }
    }
    if(j==0) for(let i=0;i<8;i++) box(80+grain(i)*140,25+grain(i*3)*11,grain(i+2)*26,1,'#ffecba63')
  }
  const leaves = dawn ? ['#dd8e67','#ad6967','#604e69','#39455c'] : ['#e1b54f','#bb8935','#657444','#2d5547']
  for(let i=0;i<10;i++) spray(4+33*i,42+grain(i*5)*11,21,13,leaves,i*11)
  function house(x,y,w,h) {
    box(x,y,w,54,wood)
    box(x+1,y+1,w-2,24,'#e1ac75')
    for(let i=4;i<w-3;i+=8){
      box(x+i,y,2,18,'#8e5648')
      box(x+i+3,y+3,3,7,wood)
      box(x+i+4,y+4,2,4,straw)
    }
    box(x+w-7,y-h,4,h,'#975044')
    box(x+w-8,y-h,6,2,wood)
    for(let i=h;i>=0;i--) {
      const inset=floor(i*.62)
      box(x+inset-2,y-i,w-2*inset+4,1,i%3===0?'#ab5040':'#de7145')
      box(x+inset-2,y-i,1,1,gold)
      box(x+w-inset-1,y-i,3,1,wood)
    }
    box(x-2,y+1,w+4,2,wood)
  }
  house(265,34,32,13)
  house(294,26,32,18)
  house(-9,33,32,14)
  house(47,38,31,16)
  // The dawn bell is visible behind the approach.
  box(20,30,26,20,wood)
  box(21,30,15,20,'#ebb57e')
  box(38,30,7,20,'#a86048')
  for(let x of [20,36,43]) {
    box(x,10,3,21,wood)
    box(x,10,1,21,copper)
  }
  box(18,9,30,5,wood)
  for(let i=0;i<14;i++){
    box(16+i,9-i,34-2*i,1,i%3?'#cc533a':'#a84032')
    box(34,9-i,16-i,1,'#7c3d40')
    box(16+i,9-i,2,1,gold)
  }
  box(18,29,30,2,wood)
  box(18,29,30,1,'#e49c5a')
  line(21,31,35,42,wood,2)
  line(35,31,21,42,wood,2)
  for (let x of [0,61,267,311]) spray(x,49,21,10,leaves,x)
  // Low wall beyond the road.
  box(0,46,320,8,'#926750')
  box(0,45,320,2,'#d7a167')
  for(let i=0;i<26;i++) {
    box(i*13,45,1,7,wood)
    if(i%3==0) {
      box(i*13-3,40,6,10,wood)
      box(i*13-2,40,4,9,copper)
      box(i*13-4,39,8,2,straw)
    }
  }
  box(0,49,320,10,'#e8b36c')
  box(0,52,320,2,'#ffe099')
  for(let i=0;i<57;i++) box(grain(i)*320,50+grain(i*5)*5,1+grain(i+5)*9,1,'#c78c54')
}

function gate({box,line,oval,spray,halo}) {
  for(let side of [-1,1]){
    const x=160+side*90
    // Ashlar gatehouses, shaded on the inside faces.
    box(x-19,-4,39,53,slate)
    for(let i=0;i<8;i++){
      for(let j=0;j<3;j++){
        const a=x-17+12*j, b=i*7-3
        box(a,b,11,6,['#9b6960','#a77154','#946051'][floor(grain(i*3+j)*3)])
        box(a,b,11,1,'#c9936a')
        box(a,b,1,6,'#824e46')
      }
    }
    box(x-side*16-3,0,9,49,'#33294096')
    for(let y of [5,39]){
      box(x-21,y,43,5,slate)
      box(x-20,y,41,3,'#75414a')
      box(x-20,y,41,1,'#df9760')
    }
    // Forked banners. The guild mark is repeated on both piers.
    box(x-10,3,21,2,ink)
    box(x-10,3,21,1,gold)
    for(let i=-7;i<=7;i++){
      const h=21+abs(i)
      box(x+i,5,1,h,'#633946')
      box(x+i,5,1,h-1,abs(i)>5?'#b48352':i<0?'#216275':'#214157')
      box(x+i,h+2,1,1,'#f8cb68')
    }
    for(let k of [-1,1]) {
      line(x,10,x+k*4,17,gold)
      line(x+k*4,17,x,21,gold)
      line(x,13,x+k*2,16,straw)
    }
    box(x-1,16,3,3,ivory)
    // Lantern bracket, leaded glass and cap.
    const l=x-side*25
    line(l,22,l+side*8,22,ink,2)
    line(l,22,l+side*7,29,ink)
    box(l,24,1,5,ink)
    box(l-3,28,7,8,ink)
    box(l-2,29,5,6,copper)
    box(l-1,29,3,5,gold)
    box(l,30,1,4,ivory)
    box(l-4,27,9,2,ink)
    box(l-2,26,5,2,slate)
    halo(l,31,13,'#ffab3a7a')
    for(let i=0;i<7;i++) {
      const a=x+side*(14+grain(i)*5)
      line(a,9,a,9+grain(i*4)*27,'#36433f')
      spray(a,13+grain(i*3)*17,4,5,['#c69b42','#647444','#45533b','#253e3f'],i)
    }
  }
  // An arch bracket supports the flame without occluding its path.
  for (let i=0;i<=66;i++){
    const h=max(2,round(56-sqrt(1-(i/68)**2)*55))
    for(let side of [-1,1]) {
      const x=160+side*i
      box(x,0,1,h,slate)
      box(x,h-7,1,5,i%9===1?'#452e40':'#79504b')
      box(x,h-3,1,1,'#c37c4a')
      box(x,h-1,1,1,ink)
    }
  }
  for (let side of [-1,1]) {
    for(let i=0;i<5;i++) {
      const x=160+side*58
      box(x-7,1+i*5,14,1,'#2b2839')
      box(x+(i%2?2:-4),1+i*5,1,6,'#2b2839')
    }
    line(160,0,160+side*9,8,ink)
    line(160+side*9,8,160+side*15,4,ink)
    box(160+side*15,3,1,3,gold)
  }
  box(155,0,11,4,ink)
  box(157,3,7,2,gold)
  box(159,5,3,2,ink)
}

function bridge({box,line,oval,spray}) {
  box(0,55,320,79,ink)
  const blocks = ['#604652','#735353','#81594e','#6b5053','#705755']
  for(let j=0;j<11;j++){
    let y=58+j*7
    for(let i=-1;i<22;i++){
      let x=i*16+(j%2)*8
      box(x,y,15,6,blocks[floor(grain(j*22+i)*5)])
      box(x+1,y,13,1,'#a9795e')
      box(x+1,y+1,2+grain(i*j)*6,1,'#8e6354')
      box(x+1,y+2,1,4,'#423247')
    }
  }
  box(0,97,320,32,'#24223865')
  box(0,116,320,12,'#133746b8')
  box(0,55,320,1,straw)
  box(0,56,320,3,wood)
  box(0,57,320,2,ink)
  // Elliptical voussoirs, with depth and a keystone.
  for(let x=-85;x<=85;x++) {
    const half = sqrt(1-(x/86)**2)
    const y=111-round(52*half)
    box(160+x,y,1,128-y,ink)
    box(160+x,y+1,1,12,abs(x)%3 ? '#ba8b67':'#b58663')
    box(160+x,y+3,1,9,blocks[round(abs(x/12))%5])
    box(160+x,y+10,1,3,slate)
  }
  for(let i=-8;i<=8;i++) {
    const a=PI*(i+.5)/17
    line(160+85*sin(a),110-52*cos(a),160+70*sin(a),110-42*cos(a),ink)
  }
  for(let i=0;i<13;i++){
    let n=7-floor(i/4)
    box(160-n,58+i,n*2+1,1,ink)
    box(161-n,58+i,n*2-1,1,i<3?'#edb974':'#ab7153')
  }
  oval(160,64,3,3,'#604047')
  box(159,62,3,3,gold)
  box(160,65,1,2,gold)
  for(let side of [-1,1]){
    const x=160+side*90
    box(x-10,55,21,65,ink)
    box(x-9,56,18,64,slate)
    for (let i=0;i<7;i++) {
      box(x-8,56+i*9,16,8,blocks[i%5])
      box(x-7,56+i*9,14,1,'#a97159')
      box(x-8,57+i*9,4,7,'#4c3a49')
    }
    for(let y of [55,105,113]){
      box(x-13,y,26,6,ink)
      box(x-12,y,24,4,wood)
      box(x-12,y,24,1,'#e4aa68')
      box(x-11,y+1,6,3,'#a16a55')
    }
    // Wind-trained ivy hanging into the river.
    const ivy = ['#ba963c','#6a7737','#425940','#273b3a']
    for(let i=0;i<17;i++){
      const u=x+side*(15+grain(i)*54)
      const len=grain(i*7)*45
      line(u,60,u+side*3,60+len,'#283640')
      for(let j=0;j<len;j+=5) spray(u+side*2,61+j,5,5,j<9?ivy:['#7e813d','#546e40','#354c41','#273b3a'],i+j)
      if(i%3===0) {
        oval(u,63+i,1,1,'#d66831')
        oval(u+4,65+i,1,1,'#d66831')
        box(u+1,62+i,1,1,'#ffb747')
      }
    }
    // Corner blocks continue under the eaves of the basin.
    for(let i=0;i<5;i++){
      const u=x-side*(15+i*3)
      box(u,67+i*5,2,1,'#b48461')
      box(u-2,68+i*5,3,1,'#b48461')
    }
  }
}

function plate(dawn) {
  const canvas = document.createElement('canvas')
  canvas.width=320
  canvas.height=128
  const p = brush(canvas.getContext('2d'))
  skyline(p,dawn)
  gate(p)
  bridge(p)
  if(dawn) p.box(0,0,320,128,'#3232624f')
  return canvas
}

const plates = []

function bell({box,line,oval,halo},t,ring) {
  const u=t>5?t-5.9:t
  const swing=ring?span(u,1.05,1.6)*(1-span(u,1.8,3.8))*sin((u-1.18)*4.7):0
  const x = 29 + round(5*swing)
  if(ring&&u>1.45&&u<2.22) {
    const glow=sin((u-1.45)*4.08)
    halo(x,24,7+glow*13,'#ffbf6691')
    for (let d of [-1,1]) {
      line(x+d*(8+glow*2),20,x+d*(9+glow*5),18,straw)
      line(x+d*(9+glow*2),25,x+d*(10+glow*5),26,straw)
    }
  }
  line(29,13,x,25,ink,2)
  box(27,14,5,3,wood)
  oval((29+x)/2,19,4,3,copper)
  for(let i=0;i<6;i++) {
    const w=4+floor(i*i/11), a=round((x+29)/2+(x-29)*i*.1)
    box(a-w,19+i,2*w+1,1,'#77423e')
    box(a-w+2,19+i,w,1,i%4?gold:'#c46c32')
    box(a+1,19+i,2,1,straw)
  }
  line(x-7,25+2*swing,x+7,25-2*swing,ink,2)
  line(x-7,24+2*swing,x+7,24-2*swing,gold)
  oval(x+swing*2,27-abs(swing),1,1,ink)
}

function wisp({halo,box,oval,line},t) {
  const x = round(160+sin(t*1.6)), y=round(12+.88*sin(t*2.7+.3))
  halo(x,y,21,'#107f99ba')
  halo(x,y,12,'#23ffefc0')
  for (let i=0;i<7;i++) {
    const a=frac(t*.6+i*.31)
    box(x+sin(i*18+2*t)*9,y+7-a*14,1,1,'#bbffea')
  }
  for(let i=0;i<2;i++) {
    const d=i?-1:1, u=round(cos(t*4.5+i*2))
    line(x+3*d,y-1,x+5*d+u,y-3,'#0f827f')
    line(x+5*d+u,y-3,x+4*d,y-5,'#43efde')
  }
  oval(x,y,4,4,'#0c707a')
  oval(x,y,3,3,'#64ffe0')
  line(x,y-3,x+2*cos(t*5),y-6,'#64ffe0',2)
  oval(x,y,2,2,'#ffffff')
  box(x,y-3,1,3,'#ffffff')
}

function basin({box,oval},t,dawn) {
  // The stone intrados casts a broad shadow on the basin.
  for(let y=72;y<116;y++){
    const w=floor(71*sqrt(1-((112-min(y,112))/40)**2))
    const sh=round(17*(1-span(y,74,114)))
    box(160-w,y,2*w+1,1,y<79?'#3e5b64':y<86?'#226271':y<93?'#1a4f60':'#143a4e')
    if(y<80) {
      box(160-w,y,2*w+1,1,y<77?'#556073':'#2e465d')
      box(160-w+sh,y,max(1,2*(w-sh)),1,y<77?'#82a48b':'#598485')
    }
    if(y>=80) {
      const shade=floor(w*.22+sin(y*4+t*2)+1)
      box(160-w,y,shade,1,'#162d43')
      box(161+w-shade,y,shade,1,'#162d43')
    }
  }
  box(0,116,320,12,'#163449')
  box(85,116,152,12,'#143a4e')
  for(let j=0;j<133;j++){
    const v=grain(j)*45
    const y=80+round(v+1.5*sin(t*.4+j))
    const w = y<116 ? floor(69*sqrt(1-((111-min(y,111))/38)**2))-8 : 155
    const x=160+round((grain(j*9)-.5)*2*w+sin(t+j)*3)
    const n=1+round(grain(j*5)*9+sin(t*1.6+j))
    const bright = y<91 && abs(x-160)<13 ? '#c1e8c790' : y<97 ? '#81ded87e' : '#42adaf54'
    box(x,y,n,1,j%3?bright:'#0e283d79')
  }
  for(let j=0;j<10;j++) {
    const x=160+sin(t*1.6+j*8)*(1+j*.29)
    box(x-j*.15,82+j*1.7,j*.45+1,1,j<4?'#b8ffe485':'#8ffff94b')
  }
  if(dawn) box(0,116,320,12,'#28375a2d')
  // The narrow channel is separate from the open river.
  oval(97,100,10,10,ink)
  oval(97,100,9,9,'#895754')
  oval(97,100,7,8,slate)
  oval(97,100,6,6,'#112335')
  for(let x=93;x<=101;x+=4) box(x,95,1,11,'#3b4959')
  box(92,95,2,4,'#59803e')
  box(93,93,3,3,'#778040')
  box(98,94,4,2,'#829548')
  box(100,96,1,4,'#628047')
  box(90,105,14,2,'#122c3e')
  box(90,105,14,1,'#537784')
}

const fold = [
  [-28,-7],[-18,-4],[-14,-3],[-9,-7],[6,-8],[13,-4],[15,-2],[23,-5],
  [28,-5],[25,-1],[26,1],[24,3],[27,6],[20,5],[14,2],[9,6],[3,7],
  [-8,7],[-14,3],[-18,4],[-27,7],[-24,2],[-27,0],[-24,-2],[-28,-7],
]

function imageOnWater({c,box,line,halo},t,power) {
  if(power<=0) return
  c.save()
  c.globalAlpha=power
  const y=103+round(sin(t*3))
  halo(160,y,36,'#0ba9ffd6')
  for(let i=0;i<3;i++) {
    const u=frac(t*.54+.333*i)
    for(let j=0;j<92;j++){
      const a=j*.07
      if(sin(a*6+t+i)>.1) box(160+cos(a)*(30+u*29),y+sin(a)*(9+u*10),2,1,u<.55?'#37c4fca6':'#37bcff69')
    }
  }
  for(let i=-6;i<=6;i++){
    let w=round(15-.16*i*i)
    box(160-w,y+i,2*w,1,'#238bf6')
  }
  for(let i=-10;i<24;i++) {
    const u=frac(t*.63+grain(i))
    box(137+grain(i*4)*46,y+6-u*18,1,1,u<.5?'#b9f4ff':'#83d3ff')
  }
  for (let i=0;i<fold.length-1;i++){
    const [a,b]=fold[i], [u,v]=fold[i+1]
    line(160+a,y+b,160+u,y+v,'#45e9ff',2)
    line(160+a,y+b,160+u,y+v,'#e8ffff')
  }
  for(let d of [-1,1]){
    line(160+14*d,y-3,160+14*d,y+3,'#cfffff',2)
    line(160+15*d,y+1,160+23*d,y-2,'#a4ffff')
    line(160+15*d,y+1,160+22*d,y+3,'#87efff')
  }
  line(151,y-5,160,y-1,'#8eedff')
  line(160,y-1,168,y-4,'#8eedff')
  line(160,y-1,156,y+5,'#abfcff')
  for(let i=0;i<4;i++) {
    let x=133+grain(i)*56,v=y-9+grain(i*5)*20,n=round(2+sin(t*5+i*2))
    box(x-n,v,2*n+1,1,'#ffffff')
    box(x,v-n,1,2*n+1,'#ffffff')
  }
  c.restore()
}

function torrent({c,box,oval},t,start,stop) {
  if(t<=start || t>=stop+1.22) return
  const front=clamp((t-start)/.86), fade=span(t,stop,stop+1.22)
  const width=round(139*front)
  for(let i=0;i<width;i+=2) {
    const travel=i/139
    const wave=sin(i*.18-t*10)+cos(i*.29-t*14)
    const depth=clamp((width-i)/20)*clamp((.9+travel*.36-fade*1.34)*3)
    if(depth<=0) continue
    const h=(6+12*span(i,0,45)+wave*1.3)*depth
    const y=102+sin(i/34)*1.5+2*wave
    box(96+i,y-h,3,2*h,'#50a9b5')
    box(96+i,y-h,3,1.7*h,'#a6e2d9')
    box(96+i,y-h,3,.4*h,'#f2ffdf')
  }
  c.save()
  c.globalAlpha=1-fade
  for(let j=0;j<162;j++){
    const u=frac(t*(1.09+grain(j)*.39)+grain(j*3))
    if(u>front+.03) continue
    const x=97+139*u
    const z=sin(u*PI)
    const fall=abs(sin(t*7+j))
    const y=101+(grain(j*17)-.5)*(8+26*z)+4*fall
    box(x,y,2+grain(j*11)*11,1+fall*2,j%6===0?'#62bece':j%3?'#fbffe6':'#cff7ec')
    if (j%3===0) oval(x,y-fall*3,2,1,'#ecfff7')
    if(j%2===0) box(x,y-10-fall*8,1+grain(j),1+grain(j*7)*2,'#e5ffff')
  }
  c.restore()
}

function fringe({c,box,line,oval},t) {
  for(let s of [-1,1]) {
    const x=160+s*128
    for(let i=0;i<8;i++){
      const u=x+s*(28-8*i)
      const tip=92+grain(i*3+9)*26
      line(u,128,u+s*(5+sin(t+i)),tip,'#3d6045',2)
      line(u-2,128,u+s*(6+sin(t+i)),tip,'#92a644')
      if(i%3==0) box(u+s*(6+sin(t+i)),tip-7,3,8,copper)
    }
    for(let j=0;j<5;j++) {
      const a=x-s*(53+j*6)+2*sin(t*.7+j)
      oval(a,121+round(j*2.8)%6,5,1,'#267f6f')
      box(a-3,120+round(j*2.8)%6,5,1,'#88bd70')
      if(j==1) {
        box(a-1,117,3,3,'#ffa89e')
        box(a-2,118,5,1,'#fff2c9')
      }
    }
  }
  if(!plates[2]){
    const foreground = document.createElement('canvas')
    foreground.width=320
    foreground.height=128
    const {spray}=brush(foreground.getContext('2d'))
    const reeds = ['#778034','#47602d','#22433e','#19313b']
    for(let s of [-1,1]) {
      const x=160+s*128
      spray(x+s*4,124,44,12,reeds,x)
      spray(x+s*28,111,28,21,reeds,x*4)
    }
    plates[2]=foreground
  }
  c.drawImage(plates[2],0,0)
}

function wheel({line,oval,box},x,y,t,patched=false) {
  oval(x,y,8,8,ink)
  oval(x,y,7,7,copper)
  oval(x,y,6,6,wood)
  oval(x,y,5,5,'#3f2a35')
  for(let j=0;j<8;j++){
    const ang=t*5.82+j*PI/4
    line(x,y,x+6*cos(ang),y+6*sin(ang),'#c57b43')
  }
  oval(x,y,2,2,ink)
  oval(x,y,1,1,gold)
  if(patched) {
    for(let offset of [-.26,.26]) {
      const a=t*5.82+offset
      box(x+7*cos(a)-1,y+7*sin(a)-1,3,3,'#384054')
      box(x+8*cos(a)-1,y+8*sin(a),2,1,'#ccd5cf')
    }
  }
}

function mule({box,line,oval},x,t) {
  const pace=t*10.4
  const y=37+round(sin(pace*2)*.75)
  for(let d of [-1,1]){
    const v=x+d*10
    for(let i=0;i<2;i++){
      const step=pace+d*1.1+PI*i
      const hoof=v+round(7*sin(step)), footY=53-round(4*max(0,cos(step)))
      const knee=v+round(4*sin(step)+3*d*cos(step))
      line(v,y+2,knee,46,ink,3)
      line(knee,46,hoof,footY,ink,2)
      if(i){
        line(v,y+2,knee,46,'#9b6151',2)
        line(knee,46,hoof,footY,'#8e4e41')
        box(hoof,footY-3,2,3,'#ecbc81')
      }
      box(hoof,footY,4,2,ink)
    }
  }
  const tail=x-23+sin(pace*.5)*2
  line(x-12,y-4,x-18,y,ink,3)
  line(x-18,y,tail,y+8,ink,3)
  line(x-18,y,tail,y+6,wood)
  oval(x,y,15,7,ink)
  oval(x,y-1,14,5,'#a25a42')
  oval(x-10,y,4,5,'#b76d4b')
  box(x-11,y-5,19,1,'#e69b5a')
  const h=y-14+round(sin(pace*2-.5))
  line(x+6,y-3,x+13,h-2,ink,8)
  line(x+8,y-3,x+14,h,wood,6)
  line(x+9,y-4,x+14,h+1,'#b86543',5)
  line(x+10,y-2,x+18,h+4,'#de9256',3)
  line(x+14,h+1,x+11,h-6,ink,2)
  line(x+17,h+1,x+16,h-6,ink,2)
  line(x+16,h,x+22,h+4,ink,7)
  line(x+16,h+1,x+21,h+4,'#bc6845',6)
  oval(x+25,h+8,4,3,ink)
  oval(x+25,h+8,3,2,'#eeaa72')
  box(x+26,h+7,2,1,ink)
  box(x+19,h+2,2,2,ink)
  box(x+19,h+2,1,1,ivory)
  line(x+21,h+8,x+25,h+4,ink)
  line(x+20,h+5,x+12,h+1,ink)
  box(x+20,h+5,2,2,gold)
  line(x+6,y-8,x+12,y+4,ink,3)
  line(x+6,y-8,x+12,y+4,gold)
  box(x-3,y-6,3,13,ink)
  box(x-2,y-5,1,10,'#b27b54')
}

function cart(p,t,dawn) {
  const {box,line,oval}=p
  const x = round(160+(t-4)*46.5)
  const y=37-round(max(0,sin(t*11.6))*.6)
  oval(x+12,53,43,1,'#55334287')
  mule(p,x+50,t)
  line(x+24,y+1,x+60,38,ink,3)
  line(x+24,y+1,x+60,38,'#cd7742')
  box(x+59,38,3,2,gold)
  // Carter, reins and straw bonnet.
  line(x+33,y-6,x+55,y-1,ink)
  line(x+55,y-1,x+70,y-8,ink)
  box(x+22,y-9,9,10,ink)
  box(x+22,y-8,7,8,'#964439')
  line(x+25,y-6,x+32,y-4,ink,3)
  line(x+25,y-7,x+31,y-5,'#d2653b',2)
  box(x+32,y-6,3,3,'#ebac69')
  oval(x+26,y-12,5,5,ink)
  box(x+26,y-14,5,5,'#c27a50')
  box(x+29,y-13,1,2,ink)
  oval(x+25,y-17,5,3,wood)
  box(x+21,y-18,8,3,'#c68444')
  box(x+18,y-16,16,2,ink)
  box(x+18,y-16,16,1,straw)
  if(dawn) {
    // Three bolted rolls. The dark end caps are just visible inside the linen.
    for (let [u,v] of [[-17,-5],[-13,-13],[-12,-5]]) {
      let a=x+u,b=y+v
      box(a,b-5,30,11,ink)
      box(a,b-4,30,9,'#bfb5b0')
      box(a,b-4,30,5,'#eee4c9')
      box(a,b-4,30,1,ivory)
      for(let d of [5,23]) {
        box(a+d,b-4,2,9,wood)
        box(a+d,b-4,1,4,copper)
      }
      oval(a,b,5,5,ink)
      oval(a,b,4,4,'#fcdfb4')
      oval(a,b,3,3,'#aa896d')
      oval(a,b,2,2,'#ffefe3')
      oval(a,b,1,1,wood)
    }
    box(x-3,y-17,7,10,'#fff5d5')
    box(x-2,y-14,5,2,'#b33535')
    box(x,y-16,2,6,'#b33535')
  } else {
    for(let i=0;i<12;i++){
      const a=x-17+(i%6)*6+(i>=6?3:0), b=y-4-floor(i/6)*6
      line(a,b,a+(i%2?3:-3),b-7,'#305343',2)
      box(a-1,b-5,3,4,'#799a39')
      oval(a,b,5,4,wood)
      oval(a,b,4,3,'#e66621')
      box(a-2,b-2,2,4,'#ffac32')
      box(a,b-3,1,5,gold)
    }
  }
  box(x-25,y-2,55,7,ink)
  box(x-24,y-2,53,2,'#d18148')
  box(x-24,y+1,53,2,'#8f4e3b')
  for(let i=-23;i<=25;i+=11) {
    box(x+i,y-5,3,10,ink)
    box(x+i+1,y-4,1,7,copper)
    box(x+i+1,y-1,1,1,straw)
  }
  wheel(p,x-14,46,t,dawn)
  wheel(p,x+17,46,t)
}

function keeper({box,line,oval,halo},t) {
  // He brakes as the box reaches the centre and holds it there.
  const x=round(13+130*(1-max(0,1-t/2.63)**1.37))
  const phase=x*.235
  const still=span(t,2.1,2.63)
  const y=round(42-abs(cos(phase))*(1-still)*1.6-.42*sin(t*3))
  oval(x+3,53,13,1,'#593d47a8')
  for(let i of [1,-1]){
    const a=round(x+i*(sin(phase)*(1-still)*5+3))
    const b=53-round((1-still)*max(0,i*cos(phase))*3)
    line(x+i*3,y,a,b-3,ink,4)
    box(a,b-3,4,4,wood)
    box(a,b,6,2,ink)
    box(a,b-3,4,1,copper)
  }
  oval(x,y-2,8,9,ink)
  oval(x,y-2,7,8,'#205765')
  box(x-7,y+2,15,5,ink)
  box(x-6,y+3,13,3,'#205765')
  box(x-6,y+5,13,1,gold)
  box(x-8,y,17,3,wood)
  box(x+3,y,4,3,gold)
  oval(x,y-14,7,7,ink)
  box(x-4,y-15,11,7,'#de8860')
  box(x+5,y-13,4,3,'#ffb86f')
  oval(x+4,y-9,5,2,'#492e32')
  box(x,y-9,3,3,'#492e32')
  box(x-6,y-15,3,5,'#824839')
  oval(x-1,y-17,7,6,ink)
  oval(x-1,y-17,6,5,'#31405c')
  line(x+1,y-21,x+4,y-17,'#83b3c2',2)
  box(x-8,y-17,17,3,ink)
  box(x-7,y-17,15,1,gold)
  box(x-6,y-16,10,1,'#ae6944')
  box(x+1,y-14,5,4,'#ffad6e')
  box(x+3,y-14,2,2,ink)
  box(x+3,y-14,1,1,ivory)
  box(x+6,y-12,3,1,'#ffc884')
  const sway=round(cos(t*4))
  line(x,y-22,x-5,y-26,'#163d58',2)
  line(x-5,y-26,x-11,y-24+sway,'#163d58',2)
  line(x,y-23,x-5,y-27,'#30bcb6',2)
  line(x-5,y-27,x-11,y-25+sway,'#30bcb6',2)
  box(x-2,y-24,3,3,gold)
  // Sealed brass case, kept visibly shut even while the basin changes.
  const a=x+10,b=y-11-round(still*4)
  halo(a+7,b+5,13,'#ffce5464')
  box(a,b,16,12,ink)
  box(a+1,b+1,14,10,'#9b542a')
  box(a+1,b+1,14,3,gold)
  box(a+1,b+1,14,1,ivory)
  box(a+1,b+4,14,1,ink)
  box(a+1,b+5,14,1,'#ffb83d')
  for(let u of [2,12]) box(a+u,b+1,2,9,straw)
  box(a+6,b+4,4,5,ink)
  box(a+7,b+4,2,4,'#f14330')
  box(a+7,b+4,1,1,'#ffcf98')
  line(x-3,y-5,x+3,y,ink,5)
  line(x+3,y,a+4,b+11,ink,5)
  line(x-3,y-5,x+3,y,'#26677b',4)
  line(x+3,y,a+4,b+11,'#26677b',4)
  box(x-4,y-5,5,1,gold)
  box(a+1,b+11,2,4,gold)
  box(a+4,b+12,6,2,'#de8860')
}

export function drawScene(ctx,kind,t=0) {
  const p=brush(ctx), dawn=kind==='dawn', box=kind==='test'||kind==='scour'
  const progress=min(8,max(0,t))
  ctx.save()
  ctx.imageSmoothingEnabled=false
  ctx.drawImage(plates[+dawn]??=plate(dawn),0,0)
  bell(p,t,dawn)
  basin(p,t,dawn)
  if(box) {
    keeper(p,t)
    const clear=kind==='test'?1:1-span(progress,4.78,5.25)+span(progress,7.17,7.91)
    imageOnWater(p,t,span(progress,2.35,3.07)*clear)
  } else cart(p,progress,dawn)
  if(dawn) torrent(p,t,2,5.76)
  if(kind==='scour') torrent(p,t,4.6,6.69)
  wisp(p,t)
  for(let i=0;i<37;i++){
    const x=frac(grain(i)+.016*t)*320
    const y=frac(grain(i+7)+.043*t)*82+sin(t+i)*4
    p.box(x,y,1,1,i%2?'#fff5a89e':'#ffe6af68')
  }
  fringe(p,t)
  ctx.restore()
}
