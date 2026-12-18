// Snowman Attack • hand-drawn actors in local coordinates.
// The player's nose is the simulation origin. Critters are drawn at a reference radius of 24.
const ink = '#282744', cream = '#fff6db', white = '#fffefa', berry = '#c3314d'
const {cos, sin, abs, max, min, PI} = Math, TAU = 2*PI
const limit = (x,lo=0,hi=1) => max(lo,min(hi,x))
const ease = x => { x = limit(x); return x*x*(3-2*x) }
const mix = (a,b,f) => a+(b-a)*f
const paths = new Map()
function paint(c,path,fill,w,edge) {
  if (fill) { c.fillStyle = fill; c.fill(path) }
  if (w) { c.strokeStyle = edge; c.lineWidth = w; c.stroke(path) }
}
function shape(c,d,fill,w=0,edge=ink) {
  let curve = paths.get(d)
  if (!curve) paths.set(d,curve = new Path2D(d))
  paint(c,curve,fill,w,edge)
}
function oval(c,x,y,rx,ry,fill,w=0,edge=ink,angle=0) {
  c.beginPath()
  c.ellipse(x,y,rx,ry,angle,0,TAU)
  if (fill) { c.fillStyle=fill; c.fill() }
  if (w) { c.lineWidth=w; c.strokeStyle=edge; c.stroke() }
}
function dot(c,x,y,r,fill,w=0,edge=ink) {
  oval(c,x,y,r,r,fill,w,edge)
}
function line(c,x,y,x1,y1,w,fill) {
  c.beginPath()
  c.moveTo(x,y)
  c.lineTo(x1,y1)
  c.lineWidth=w
  c.strokeStyle=fill
  c.stroke()
}
function ribbon(c,top,bottom,a,b,d) {
  const g=c.createLinearGradient(0,top,0,bottom)
  g.addColorStop(0,a)
  if (d) g.addColorStop(.63,b)
  g.addColorStop(1,d||b)
  return g
}
function at(c,x,y,r=0,s=1,sy=s) {
  c.save()
  c.translate(x,y)
  if (r) c.rotate(r)
  c.scale(s,sy)
}
function glint(c,x,y,size,color=cream) {
  at(c,x,y,0,size*.1)
  shape(c,'M0 -11 Q1 -1 8 0 Q1 1 0 11 Q-1 1 -8 0 Q-1 -1 0 -11',color)
  c.restore()
}
function shadow(c,x,y,rx,ry) {
  oval(c,x,y,1.22*rx,ry*1.35,'#4060a71d')
  oval(c,x,y,rx,ry,'#35488c46')
  oval(c,x,y,rx*.74,ry*.65,'#30437b4c')
}
function eye(c,x,y,blink,r=2.2,cheer=false) {
  if (blink||cheer) {
    c.beginPath()
    c.moveTo(x-r,y+1)
    c.quadraticCurveTo(x,y-2.6,x+r,y+1)
    c.strokeStyle=ink
    c.lineWidth=1.7
    c.stroke()
  } else {
    oval(c,x,y,r,r*1.33,'#20203a')
    dot(c,x-.36*r,y-r*.62,r*.35,white)
  }
}
function snow(c,x,y,rx,ry,w=2) {
  oval(c,x,y,rx,ry,ribbon(c,y-ry,y+ry,'#fffffa','#ecf6ff','#a5bde7'),w)
  oval(c,x-rx*.59,y-ry*.55,rx*.19,ry*.087,'white',0,ink,-.67)
  dot(c,x+rx*.54,y+ry*.37,rx*.06,'#a4bee661')
  dot(c,x+rx*.4,y+ry*.54,rx*.045,'#a4bee670')
}
function bell(c,x,y,s=1) {
  at(c,x,y,0,s)
  dot(c,0,-6,2.4,'#ffb03f',1.45)
  dot(c,0,0,7,ribbon(c,-6,7,'#fff6a9','#ffc336','#cc6721'),1.6)
  shape(c,'M-6.5 0 Q0 -2 6.5 0 M-4 5 L4 5',null,1.4,'#8a401f')
  dot(c,-3,4,1.5,ink)
  dot(c,3,4,1.5,ink)
  oval(c,-3,-3,1.65,1.05,white,0,ink,-.45)
  c.restore()
}
function mint(c,x,y,t) {
  at(c,x,y,t*1.7)
  dot(c,0,0,7.4,cream,1.9)
  for(let i=0;i<6;i++) {
    shape(c,'M0 0 Q1 -5 5.3 -3.4 L6.4 -.8 Q2 -2 0 0','#e2384a')
    c.rotate(TAU/6)
  }
  c.restore()
  dot(c,x-3,y-3,1.4,'#ffffffcd')
}
function sprig(c,x,y,t) {
  at(c,x,y,.55+sin(t*3)*.07)
  shape(c,'M0 3 Q-7 0 -9 -6 L-5 -6 Q-9 -10 -8 -15 L-3 -12 L-1 -21 Q3 -18 3 -12 L8 -15 L6 -8 L10 -10 Q10 -3 0 3Z',ribbon(c,-20,1,'#73de94','#088478','#235478'),1.95)
  shape(c,'M0 0 L0 -14 M0 -5 L-5 -9 M0 -8 L4 -11',null,1.35,'#bde79c')
  dot(c,-3,1,3,'#f1434c',1.2)
  dot(c,2,1.4,3.3,'#ee3949',1.2)
  dot(c,1,.4,1.2,cream)
  c.restore()
}

// Red stockinette, white duplicate stitches, folded cuff and a bobbling tuft.
function hat(c,bob,light=false) {
  shape(c,'M-17 1 C-15 -11 0 -25 13 -15 Q19 -11 17 2Z',ribbon(c,-18,1,'#ff7754','#e33744','#8e2346'),2.1)
  shape(c,'M-11 -7 Q3 -15 15 -10 M-12 -4 Q2 -12 16 -7',null,1.15,'#8f214397')
  shape(c,'M-10 -7 L-7 -5 L-6 -9 M-3 -10 L0 -8 L1 -12 M5 -12 L8 -10 L10 -13 M13 -11 L15 -9 L15.6 -11',null,1.5,cream)
  if (!light) {
    shape(c,'M-14 -1 Q0 -9 16 -5',null,1.35,'#ff9068')
    shape(c,'M-4 -14 Q0 -17 6 -16',null,1.8,'#ffb590')
  }
  at(c,11+3*bob,-17+abs(bob),bob*.7)
  shape(c,'M0 -8 Q4 -9 5 -5 Q9 -4 7 0 Q8 5 4 5 Q1 9 -3 6 Q-8 7 -7 2 Q-10 -1 -6 -4 Q-6 -8 0 -8Z',ribbon(c,-7,7,'#fffef3','#fff2cc','#e59667'),1.85)
  shape(c,'M-4 -2 Q-4 -5 0 -5',null,2,white)
  c.restore()
  shape(c,'M-18 0 Q-11 -5 2 -5 Q17 -6 19 -2 Q22 1 18 5 Q0 2 -16 7 Q-22 8 -18 0Z',ribbon(c,-4,7,'#fff6da','#ffe9b8','#d58961'),2)
  for(let i=-14;i<=16;i+=4) {
    let v=-3+.008*(i-5)**2
    line(c,i,v,i-.3,v+4,1.25,'#d59d69b7')
  }
}
function scarfEnd(c,x,y,angle,length,color=berry,stripe=cream) {
  at(c,x,y,angle,length/32,1)
  shape(c,'M1 -5 C13 -4 22 -12 31 -6 L28 4 C20 -1 13 9 0 5Z',color,2)
  shape(c,'M19 -6 L17 4 M24 -7 L22 2',null,2,stripe)
  shape(c,'M31 -5 L34 -3 M30 -1 L33 1 M29 3 L32 5',null,2,ink)
  c.restore()
}
function scarf(c,y,s,color=berry,stripe=cream) {
  at(c,0,y,0,s)
  shape(c,'M-16 -5 Q-1 -1 15 -5 Q19 -6 18 0 Q18 6 -1 6 Q-18 7 -19 0 Q-20 -6 -16 -5Z',color,2.2)
  shape(c,'M-17 0 Q-8 5 4 3 Q16 3 17 -1',null,2,'#60244a59')
  shape(c,'M-12 -2 L-13 3 M-7 -1 L-8 4 M9 -1 L10 3',null,2,stripe)
  shape(c,'M-1 0 L1 2 L3 0',null,1.6,stripe)
  c.restore()
}
function mitten(c,x,y,r,s,color='#167c84') {
  at(c,x,y,r,s)
  shape(c,'M-4 4 C-11 -5 -1 -11 3 -6 Q5 -5 5 -2 Q10 -5 8 1 L4 5Z',color,1.8)
  shape(c,'M-4 -2 Q-4 -5 0 -5',null,1.7,'#ffffff83')
  shape(c,'M-5 3 Q0 5 5 3 L5 7 Q-1 9 -5 7Z',cream,1.65)
  c.restore()
}
function twig(c,side,t,kick,lean,levels) {
  at(c,side*12,levels?23:14,side*(kick*.39+sin(7*t+side)*.14+.09*lean),side,1)
  const rise=levels?0:5
  shape(c,'M0 0 Q11 -2 13 -9 M7 -2 L13 -3',null,3.1,'#583353')
  mitten(c,12.7,-8-rise*.47,.55,.88)
  c.restore()
}
function face(c,t,lean,blink,bounce) {
  snow(c,0,.4,19.5,17.2,2.65)
  for(let side of [-1,1]) {
    const y=2.45+sin(t*9+side)*.52+1.4*bounce
    oval(c,12.65*side,y,4.35,3.18,'#ff8b89b3')
    dot(c,12.2*side,y-.6,.96,cream)
    dot(c,14.4*side,y+.2,.64,cream)
    eye(c,4.45*side+lean*.68,-2.1,blink,1.72)
  }
  shape(c,'M-3.1 3.3 Q0 7 3.1 3.3',null,1.5,ink)
  // The target stays locked even as the knit and cheeks squash around it.
  c.save()
  c.setLineDash([2.35,2.65])
  dot(c,0,0,9.7,null,1.58,'#aa3150')
  c.restore()
  at(c,0,0,-.18+lean*.43)
  shape(c,'M-2.6 -.4 Q-2.4 -3.3 .4 -1.9 L6.4 .3 Q1.1 2.4 -1 1.8 Q-3 1 -2.6 -.4Z','#ff842d',1,'#973a28')
  line(c,-1,-1,.6,-.6,1,'#ffd688')
  c.restore()
}

export function drawPlayer(c,p,t) {
  const {x,y,vx=0,vy=0,kick=0,grow=0,layers=2}=p
  const n=layers-1, run=limit(vx/210,-1,1), rise=limit(vy/280,-1,1)
  const foot=18+n*15, step=t*11, slide=sin(step)*abs(run)
  const bob=sin(4*t)*.46, swell=sin(PI*grow)
  at(c,x,y)
  c.lineCap=c.lineJoin='round'
  shadow(c,-2*run,foot,19+n*3,4.1)
  // Two compressed crescents trail off beneath the rolling stack.
  at(c,-2*run,foot+1,-run*.05,1+n*.1,1)
  shape(c,'M-20 1 Q-12 5 1 4 M7 4 Q14 4 19 1',null,2.4,'#7694c0a3')
  shape(c,'M-20 2 Q-15 5 -9 5 M12 4 Q18 3 19 1',null,1.4,'#edfaff')
  c.restore()
  if(p.immune>0) {
    c.save()
    c.globalAlpha*=limit(p.immune*3)*(.72+.16*sin(t*16))
    oval(c,0,foot*.5-13,33,foot*.5+29,'#39deff44',3.8,'#0977a3')
    oval(c,-.55,foot*.5-13,31.7,foot*.5+27,'#edffff42',2.2,'#d9fff9')
    c.restore()
  }
  const flutter=sin(8*t)*.12+run*.11+rise*.26
  at(c,0,0,0,limit(1-run*2.7,-1,1),1)
  scarfEnd(c,12,16,flutter+.3,23+abs(run)*12,'#952649','#ffac75')
  scarfEnd(c,11,15,flutter-.17,26+abs(run)*11)
  c.restore()
  for(let i=n;i>=1;i--) {
    const u=i/n, last=i===n
    const stretch=last?swell:0
    const roll=sin(step*.6+i)*.3-run*(1.9+u*2)
    const ry=13+u+stretch*2
    const rx=16.5+1.92*i+1.68*u+stretch*3
    const py=15*i+4+slide*.9+bob*.5
    snow(c,roll,py,rx,ry,2.15)
    oval(c,roll,py-4,rx*.73,5.9,'#5168ac3b')
    dot(c,roll+run*3.1,py+5.9,2.75,ink)
    dot(c,roll+run*3.1-.7,py+5,1.05,'#b3cde5')
  }
  twig(c,-1,t,kick,run,n)
  twig(c,1,t,kick,run,n)
  scarf(c,15+.7*bob,1)
  face(c,t,run,sin(2.6*t)> .995,kick)
  if(p.bell) bell(c,12.5+run*2.6,17+sin(7*t),.98)
  at(c,0,-13+bob-kick*1.35-rise,.115*run+.034*sin(3*t),1+kick*.04,1-kick*.08)
  hat(c,-run+.4*sin(4*t))
  if(p.pine) sprig(c,12,-2,t)
  if(p.mint) mint(c,-14,-4,t)
  c.restore()
  if(p.immune>0) {
    for(let i=0;i<4;i++) {
      const a=i*PI/2+t*3
      glint(c,32*cos(a),foot*.5-13+(foot*.5+27)*sin(a),4+sin(17*t+i),'#f2ffff')
    }
  }
  c.restore()
}

// Forest team. A single forward-facing construction is mirrored after aligning the toss.
const fur = '#ce512b', rust='#8b3141', wheat='#ffdda0'
function tail(c,t) {
  at(c,-11,11,-.16+sin(5*t)*.14)
  shape(c,'M6 4 Q-16 12 -23 -4 C-33 -23 -13 -37 -5 -24 Q0 -15 -10 -12 Q-8 -7 -3 -9 L-4 -5 Q-1 -5 1 -8Z',ribbon(c,-28,6,'#ffb44c','#ec6734',rust),2.3)
  shape(c,'M-23 -4 Q-13 6 -6 -3 Q-17 -3 -16 -12 Q-17 -19 -11 -21 Q-24 -22 -23 -4','#ff9341')
  shape(c,'M-24 -13 Q-20 -30 -10 -25 C-7 -24 -2 -17 -11 -14 Q-10 -19 -15 -18 Q-20 -17 -21 -12 L-21 -15Z',wheat)
  shape(c,'M-19 -5 Q-20 -9 -16 -10 Q-11 -7 -15 -8 M-20 1 L-20 -1 M-16 4 L-15 1',null,1.15,rust)
  c.restore()
}
function mammalEyes(c,blink,cheer,hare) {
  for(let side of [-1,1]) {
    const x=6.9*side
    oval(c,x*1.52,2.4,3.8,2.65,hare?'#ff8e9a':'#ef624e')
    line(c,x*1.52-1.6,2.2,x*1.52-.6,1.6,1.22,cream)
    eye(c,x+.5,-1,blink,2.42,cheer)
  }
  if (!hare) {
    oval(c,0,4.7,8.75,4.9,'#ffedc3')
    shape(c,'M-2.1 3.8 L-1.8 7 L1.9 7 L2.1 3.8',white,1.17)
  }
  if (cheer) oval(c,0,4.5,2.5,2.4,'#a93b50',1.22)
  shape(c,'M-4 3 Q-3 5.4 0 2.4 Q3 5.4 4 3',null,1.38)
  shape(c,'M-2 .5 Q-.4 -1 2 .5 Q2 1.6 0 2.6 Q-2 2 -2 .5',hare?'#f97685':'#3e2132',.92)
}
function squirrelHead(c,t,blink,cheer,captain) {
  const sway=sin(4.5*t)
  if(!captain) for(let d of [-1,1]) {
    at(c,d*10,-10,-.1*sway,d,1)
    shape(c,'M-3 -1 Q-2 -10 3 -13 L3 -10 L6 -12 Q9 -7 5 2Z',fur,2)
    shape(c,'M0 -3 Q0 -6 4 -9 L4 -3','#fb9b81')
    c.restore()
  }
  shape(c,'M-15 -4 Q-12 -16 -2 -14 L-5 -18 L2 -15 L2 -17 L6 -14 Q15 -12 15 -3 Q20 3 14 7 C10 13 -9 14 -14 7 Q-20 2 -15 -4Z',ribbon(c,-16,10,'#ffb84d','#f07133','#bd3931'),2.15)
  shape(c,'M-15 0 Q-8 5 -5 1 L0 -2 Q8 5 15 0 Q17 7 8 9 Q-13 14 -15 0',wheat)
  shape(c,'M-11 -6 Q-9 -9 -6 -8 M6 -8 Q9 -9 10 -7',null,1.9,wheat)
  mammalEyes(c,blink,cheer,false)
  if(captain) {
    at(c,0,-12,.17+.025*sway,.94)
    hat(c,sway*.6,true)
    c.restore()
  }
}
function foot(c,x,y,fur,angle) {
  at(c,x,y,angle)
  oval(c,0,0,6.1,3.85,fur,1.9)
  shape(c,'M1 0 L1 2.9 M3 -1 L4 2',null,1.1,'#48264598')
  c.restore()
}
function squirrel(c,a,t,blink,captain,dir) {
  const walk=limit(abs(a.vx||0)/80)*sin(t*19)
  tail(c,t)
  for(let side of [-1,1]) foot(c,side*8+walk*2*side,19+side*walk*2,fur,side*-.18)
  oval(c,1,10,13,11.5,ribbon(c,0,19,'#ff9b43','#b13d32'),2)
  oval(c,2,12,8.5,8,wheat)
  scarfEnd(c,-7,4,PI+.28+sin(t*8)*.16,19,'#156d76','#ffde75')
  scarf(c,5,.79,'#087785','#ffc647')
  at(c,4+dir*1.8,-6+a.wind*2,-.08+.07*sin(3*t)+a.wind*.16)
  squirrelHead(c,t,blink,a.cheer,captain)
  c.restore()
}
function catapult(c,a,t,dir) {
  const w=a.wind
  at(c,1,16,0,1.04)
  at(c,10,-1,1.05-.57*w)
  shape(c,'M-2 -18 L0 -22 L3 -20 L1 2 L-2 2Z','#da8943',1.62)
  oval(c,0,-20,8.8,4.6,'#d2844c',1.7)
  if(w>0) {
    dot(c,0,-23,10+sin(17*t),'#ffe2789e')
    snow(c,0,-23,7,7,1.6)
    if(w>.45) glint(c,-2,-26,5)
  }
  shape(c,'M-8 -20 Q-3 -13 7 -19 Q6 -13 0 -13 Q-6 -13 -8 -20','#be5b38',1.3)
  c.restore()
  shape(c,'M-21 0 Q-5 -3 20 -1 L22 4 Q4 7 -21 5Z',ribbon(c,-2,5,'#ffc460','#984134'),1.8)
  for(let d of [-1,1]) {
    at(c,d*14,4,t*(2+5*w)*d)
    dot(c,0,0,5.55,'#844134',1.5)
    shape(c,'M-3 0 H3 M0 -3 V3',null,1.5,'#ffb65c')
    dot(c,0,0,1.5,'#ffe58f',.78)
    c.restore()
  }
  shape(c,'M3 2 L7 -7 L13 -6 L17 2Z','#e7a14e',1.7)
  dot(c,10,-2,2.1,'#fce2a1',1.25)
  line(c,-15,-7-w*2,9,-1,2.7,ink)
  line(c,-15,-7-w*2,9,-1,1.35,'#f1ba6a')
  at(c,-7+10*dir*w,-7+.9*sin(t*12),w*.45)
  oval(c,0,0,4.2,3.8,fur,1.4)
  shape(c,'M1 3 L1 1 M-1 3 L-1 1',null,1.1,rust)
  c.restore()
  at(c,-7,-3,-w*7.7)
  line(c,-4,-1,4,1,3.7,ink)
  dot(c,4,1,1.95,'#ffd56c')
  c.restore()
  c.restore()
}
const rabbitFur='#e0e9fa'
function hareHead(c,t,blink,cheer,hop,wind) {
  for(let d of [-1,1]) {
    at(c,8*d,-9,d*(.29+hop*.3)+sin(5*t+d)*.14+.26*wind,d,1)
    shape(c,'M-5 2 Q-9 -21 0 -23 C6 -24 7 -15 5 0Z',ribbon(c,-23,2,white,'#c6daed','#8faad0'),2.2)
    shape(c,'M-2 1 Q-4 -19 0 -19 Q3 -20 2 -1Z',ribbon(c,-18,0,'#ff8f91','#ffc0bb'))
    c.restore()
  }
  shape(c,'M-15 -1 Q-14 -12 -4 -13 L-6 -16 L0 -14 L1 -17 L4 -13 Q14 -12 15 0 Q20 3 13 9 C8 13 -8 13 -14 8 Q-20 4 -15 -1Z',ribbon(c,-12,10,white,'#f2f6ff','#c6d3e6'),2.2)
  shape(c,'M-12 -6 L-9 -8 M10 -6 L8 -8',null,1.55,'#686d96')
  mammalEyes(c,blink,cheer,true)
}
function hare(c,a,t,blink,twin,dir) {
  const hop=a.hop||0, color=twin?berry:'#167f91'
  dot(c,-14,13,6,white,2)
  for(let side of [-1,1]) foot(c,side*(8+3*hop),19+2*hop*side,rabbitFur,side*hop*.64)
  oval(c,0,10,12,11, rabbitFur,2)
  oval(c,1,11,8,8,white)
  scarfEnd(c,-11,4,PI-.1-.32*hop+sin(t*7)*.09,twin?19:14,color,twin?cream:'#ffd173')
  scarf(c,5,.88,color,twin?cream:'#ffd173')
  at(c,1.7*dir,-7+2*a.wind,.092*sin(4*t)+.18*hop)
  hareHead(c,t,blink,a.cheer,hop,a.wind)
  c.restore()
}

function wing(c,d,t,wind,robin,thief,cheer) {
  const flap=sin(t*(robin?10:14))
  // Open the conductor's wings to their full span on the downbeat.
  const folded=robin ? .82+flap*.12 : thief ? .46+flap*.32 : flap*.46-.25
  const angle=cheer?-.34+flap*.42:mix(folded,-.13,ease(wind))
  at(c,11*d,2,d*angle,d*(1+wind*.16),1)
  const plumage=robin?'#855052':thief?'#234b77':'#393459'
  shape(c,'M0 -5 Q9 -5 17 -13 Q22 -9 17 -4 Q22 -1 14 3 Q16 7 7 8 Q1 8 -2 6',ribbon(c,-10,8,robin?'#bf7150':'#5279ad',plumage,ink),2)
  shape(c,'M16 -5 L11 -2 M14 2 L9 3',null,1.66,robin?'#48243a':'#232345')
  shape(c,'M5 0 Q7 -3 10 -3 M4 3 L5 3',null,1.9,robin?'#ffb675':'#91b5d3')
  if(thief&&d===1) {
    at(c,15,-4,.78*wind+sin(7*t)*.12)
    line(c,0,3,-4,-17,2.6,ink)
    line(c,0,3,-4,-17,1.1,cream)
    glint(c,-4,-17,4.2+wind*1.5,'#ffbc45')
    glint(c,-4,-17,2.7,'#ffffd7')
    c.restore()
  }
  c.restore()
}
function birdHead(c,t,blink,cheer,robin,thief) {
  if(robin) {
    shape(c,'M-13 0 Q-13 -13 -3 -14 L-7 -17 Q-4 -18 1 -16 L1 -18 L5 -14 Q14 -11 14 -1 Q12 11 0 9 Q-14 8 -13 0',ribbon(c,-15,6,'#c98061','#774150','#873847'),1.9)
    shape(c,'M-11 0 Q-9 -12 2 -9 Q14 -10 12 3 Q10 12 0 13 Q-11 11 -11 0','#fe7b39')
    shape(c,'M-11 -3 Q-10 -10 -3 -9 M5 -9 Q10 -9 12 -5',null,2.15,wheat)
  } else {
    shape(c,'M-13 1 Q-17 -12 -6 -15 L-11 -21 Q-6 -21 -3 -19 Q-3 -23 -2 -23 L4 -16 Q14 -15 14 -4 Q15 9 2 11 L-5 10 Q-11 9 -13 1',ribbon(c,-18,8,'#546ca1','#37355c','#221f3e'),2)
    shape(c,'M-10 -6 Q-8 -12 -5 -11 M-2 -12 L-1 -12',null,2.2,'#829ed0')
    if(thief) {
      shape(c,'M-13 -6 Q-3 -12 12 -10 L13 -14 Q-3 -17 -14 -11Z',berry,1.3)
      at(c,-11,-11,-1,.66)
      sprig(c,0,0,t)
      c.restore()
    }
  }
  for(let side of [-1,1]) {
    const x=6*side
    if(!robin) oval(c,x,-2,4.5,5.1,cream)
    eye(c,x+.8,-2,blink,robin?2.45:2.33,cheer)
    oval(c,x*1.47,3,robin?3:2.5,1.78,robin?'#ffb182':'#cc7892')
  }
  const b=robin ? .73 : 1
  at(c,1,.7,0,b)
  if(cheer) shape(c,'M-5 2 Q0 12 6 3 Q7 0 3 0','#ff8651',1.2)
  shape(c,'M-5 2 Q0 -5 9 1 Q5 6 -5 2Z','#ffb22e',1.51)
  line(c,-1,.5,2,.29,1.25,'#ffe284')
  c.restore()
}
function bird(c,a,t,blink,robin,thief,dir) {
  const f=robin?1:.86
  shape(c,'M-3 8 L-15 19 L-12 21 L-11 24 L-4 20 L-4 23 L5 10Z',robin?'#84534d':'#3d4266',2)
  if(robin) {
    shape(c,'M-5 9 L-5 22 M6 10 L6 22 M-8 22 H-2 M3 22 H9',null,2.9)
  }
  oval(c,0,4,16*f,15,robin?'#874952':'#373457',2.1)
  if(robin) {
    oval(c,2,6,13.4,12.4,cream)
    oval(c,2,2,12,11.8,ribbon(c,-3,14,'#fe7b39','#e03e31'))
    shape(c,'M-5 7 L-3 9 L-1 7 M2 10 L4 11 L6 9',null,1.45,'#ffab5d')
  } else {
    shape(c,'M-10 4 Q2 10 11 3 Q10 17 2 17 Q-7 17 -10 4','#35517c')
    shape(c,'M-4 9 L-2 11 L0 9 M1 12 L3 13 L5 11',null,1.72,'#6594b9')
  }
  for(let d of [-1,1]) wing(c,d,t,a.wind,robin,thief,a.cheer)
  if(thief) {
    scarfEnd(c,-10,5,PI+sin(t*7)*.23,17,berry,wheat)
    scarf(c,6,.86,berry,wheat)
    bell(c,-6,9,.64)
  }
  at(c,1.8+dir,-5+.9*sin(t*4)+a.wind*2,-.12+sin(t*6)*.12)
  if(!robin&&a.mitten!==false) {
    shape(c,'M4 3 Q14 8 11 16',null,1.45,ink)
    mitten(c,11,19,PI+sin(t*7)*.29,1.05,berry)
  }
  birdHead(c,t,blink,a.cheer,robin,thief)
  c.restore()
}

// The last sled fills up over four beats. Riders retain the silhouettes of earlier rivals.
function sleigh(c,a,t,blink) {
  const b=a.board??1, w=a.wind
  shape(c,'M-27 4 Q-34 2 -35 -11 Q-43 -17 -34 -19 Q-23 -20 -10 -3 H21 L26 2Z',ribbon(c,-19,8,'#ce3248','#711a3e'),1.8)
  shape(c,'M-31 -6 Q-25 -9 -24 -2 L-9 -6 L-8 1 L-31 6Z','#79274b')
  function seat(x,y,z,atBeat,s,draw) {
    if(b<atBeat) return
    const f=limit((b-atBeat)/.24)
    at(c,x+z*(1-f)*13,y+(1-f)*9-sin(PI*f)*13+sin(5*t+x)*.78-1.6*w,z*.14+sin(t*3+x)*.065,s)
    draw()
    c.restore()
  }
  seat(-25,-17,-1,.15,.44,()=>hareHead(c,t,blink,a.cheer,0,w))
  seat(6,-16,1,.4,.46,()=>hareHead(c,t+.7,blink,a.cheer,0,w))
  if(b>.5) shape(c,'M-22 -12 Q-11 -4 5 -11',null,2.4,berry)
  seat(20,-10,1,.65,.54,()=>{
    wing(c,1,t,w,false,true,a.cheer)
    birdHead(c,t,blink,a.cheer,false,true)
  })
  at(c,-9,-10+sin(t*6)*.52,-.17,.59)
  squirrelHead(c,t,blink,a.cheer,true)
  c.restore()
  for(let d of [-1,1]) {
    shape(c,d>0?'M17 11 L24 19 L14 19 L12 10Z':'M-14 11 L-22 19 L-13 19 L-8 11Z','#85502b',1.72)
  }
  const rail='M-34 18 Q-16 21 21 18 Q41 18 39 5 C38 0 29 1 32 6'
  shape(c,rail,null,4.7)
  shape(c,rail,null,2.15,'#ffb847')
  shape(c,'M-34 17 L-22 18 M13 18 Q24 18 27 17 M35 13 Q40 10 38 5',null,.94,'#fff9c1')
  shape(c,'M-30 -6 Q-21 -4 1 -2 Q25 -4 29 -6 Q27 13 14 14 Q-11 16 -23 12 Q-29 11 -30 -6Z',ribbon(c,-6,15,'#fd6341','#c01e41','#751843'),1.8)
  shape(c,'M-27 8 Q-9 13 20 10 M-19 6 Q-19 3 -16 4 Q-13 6 -19 8 M17 6 Q17 3 14 4 Q11 6 17 8',null,1,'#ffb751')
  shape(c,'M-33 -8 Q-12 -4 3 -5 Q24 -5 31 -9 L30 -3 Q-3 3 -32 -3Z',ribbon(c,-9,2,'#83bd79','#175e61'),1.5)
  for(let i=0;i<8;i++) {
    const x=-27+i*7.7, y=-2.3-x*x*.004
    dot(c,x,y,1.9,sin(t*4+i)>.2?'#ffffa0':i%2?'#ff8b38':'#73ecda',.85)
    if(sin(t*4+i)>.76) glint(c,x,y,3.8,cream)
  }
  bell(c,0,6,.83)
  for(let d of [-1,1]) {
    at(c,d*31,-6,0,d*.8,.8)
    shape(c,'M-5 5 L-6 -6 L0 -11 L6 -6 L5 5Z','#ffbf42',1.8)
    shape(c,'M-7 -6 H7 M-6 5 H6',null,2)
    oval(c,0,-1,3.1,4,cream)
    glint(c,0,-1,5+sin(6*t))
    c.restore()
  }
}
function holdSnow(c,a,t,dir,rodent,lapine) {
  const w=a.wind, fore=a.cheer?1:w
  const forward=(lapine?14:10)*dir*w
  const x=forward+2, y=12-w*4
  if(w>0) {
    at(c,x,y,0,.62+.45*ease(w*2))
    dot(c,0,0,10.8+1.5*sin(18*t),'#ffe272ad')
    dot(c,0,0,7.6,ribbon(c,-5,7,white,'#f9f4ff','#deccff'),2.1,'#472659')
    if(w>.66) {
      for (let d of [-1,1]) {
        line(c,2*d,11,3*d,14,2.6,ink)
        line(c,2*d,11,3*d,14,1.3,cream)
      }
    }
    if(w>.45) glint(c,4,-4,4+w*2)
    c.restore()
  }
  if(!rodent&&!lapine) return
  for(let d of [-1,1]) {
    const px=x+d*mix(10,6.65,w), py=a.cheer?-4+sin(10*t+d)*2:y-1+w*3
    at(c,a.cheer?d*16:px,py,-.42*d+fore*.17)
    oval(c,0,0,4.4,5.5,rodent?'#de6133':rabbitFur,1.7)
    line(c,-1,-2,.6,-3,1.35,rodent?wheat:white)
    c.restore()
  }
}
function landing(c,a,t) {
  if(!(a.hop>0) || a.landX==null || a.landY==null) return
  const d=a.r/24
  at(c,a.landX,a.landY+20*d,0,d)
  const h=limit(a.hop)
  shadow(c,0,0,23,6+3*h)
  oval(c,0,0,26,10,null,2.5,'#465484')
  c.lineDashOffset=-t*22
  c.setLineDash([5,4])
  oval(c,0,0,26,10,null,1.65,cream)
  c.setLineDash([])
  for(let f of [-1,1]){
    oval(c,9*f,0,4.2,2.85,'#37456c')
    for(let i=-1;i<=1;i++) dot(c,9*f+i*3,-4+i*i,1.3,'#37456c')
  }
  c.restore()
}
function chevron(c,x,y,theta,w,t,size=1) {
  at(c,x,y,theta-PI/2,(.84+.34*w)*size)
  c.globalAlpha*=limit(w*6)
  shape(c,'M-11 -2 L0 4 L11 -2 L0 12Z',w>.7?'#ffbd42':'#ffdf71',2.4)
  if(w>.56 && size>=1) {
    at(c,0,7+w*4+sin(t*22),0,.76)
    shape(c,'M-11 -2 L0 4 L11 -2 L0 12Z','#fff6c1',2.5)
    c.restore()
  }
  c.restore()
}
function aimMark(c,a,t) {
  if(!a.wind || a.out || !Number.isFinite(a.aim)) return
  const {x,y,aim,wind:w,pattern}=a
  // These match the two launch points and the fan angles in the final volley.
  if(pattern==='gate') {
    for(let d of [-1,1]) chevron(c,x+d*86,y+54,PI/2-d*.24,w,t)
  } else if(pattern==='fan') {
    for(let i=-2;i<=2;i++) {
      const theta=aim+i*.336
      chevron(c,x+65*cos(theta),y+11+60*sin(theta),theta,w,t,.72)
    }
  } else if(pattern==='flight') {
    for(let d of [-1,1]) {
      const theta=aim+.23*d
      chevron(c,x+63*cos(theta),y+12+55*sin(theta),theta,w,t,.9)
    }
  } else {
    const dist=a.r*1.14+3
    chevron(c,x+cos(aim)*dist,y+sin(aim)*dist,aim,w,t)
  }
}
const patches = [[-7,13,7.8],[11,-15,6.65],[-16,-7,6],[9,9,7.45],[1,17,7.8],[-14,6,6],[-5,-20,7.6],[13,-1,4.7],[1,6,6.6]]
const sledPatches = [[-18,9,7],[20,5,8],[-10,-18,6.3],[27,-5,5],[2,11,7],[-27,1,7],[11,-10,5],[-5,-2,7.4],[14,12,5]]
function coverage(c,a) {
  if(a.cheer || !(a.hp<a.maxHp)) return
  const atSled = a.kind==='sleigh'
  const spots = atSled?sledPatches:patches
  const f=limit(1-a.hp/a.maxHp)
  for(let i=0;i<spots.length;i++){
    const u=f*(spots.length-.65)-i
    if(u<=0) break
    const [x,y,size]=spots[i]
    at(c,x,y,.81*i,size*.114*(.55+.45*limit(u)))
    shape(c,'M-7 0 Q-8 -5 -4 -5 Q-2 -10 3 -6 Q8 -6 7 -2 Q10 2 6 4 Q3 9 -2 6 Q-8 8 -7 0Z',ribbon(c,-6,8,white,'#ecfbff','#adcef0'),1.3,'#5063a7')
    dot(c,-3,-3,1.7,white)
    dot(c,-10,3,1.92,'#deeffc')
    c.restore()
  }
  if(a.hit>0) {
    const i=Math.floor((a.maxHp-a.hp-1)%spots.length)
    const [x,y]=spots[i]
    glint(c,x,y,6*a.hit)
  }
}
function puff(c,a) {
  const u=a.out
  const e=1+.22*sin(min(1,u*7)*PI)
  at(c,0,0,sin(u*9)*.26,e,1.04/e)
  shape(c,'M-21 -6 C-26 -13 -14 -21 -7 -19 Q0 -28 9 -20 Q19 -22 20 -13 Q29 -10 24 -1 Q29 6 20 12 Q20 21 10 20 Q4 27 -3 22 Q-14 27 -18 17 Q-27 16 -23 8 Q-31 0 -21 -6Z',ribbon(c,-23,27,white,'#e5f4ff','#9ab9e6'),2.1)
  shape(c,'M-15 -12 Q-10 -18 -6 -15 Q-2 -20 3 -18 M-19 -5 L-18 -6',null,3.4,white)
  shape(c,'M-13 11 Q-7 16 0 14 Q6 20 10 13 M13 -9 Q19 -11 18 -6',null,2.2,'#c7e0f6')
  for(let d of [-1,1]) {
    eye(c,d*6+(a.retreat||0),-3,u<.065 || (u>.21&&u<.29) || (u>.58&&u<.67),2.65)
    oval(c,d*10,3,3.8,2.2,'#f49ca6')
  }
  if (u>.36) shape(c,'M-3 4 Q0 8 3 4',null,1.9)
  else oval(c,0,5,1.9,2.5,'#67304f')
  c.restore()
}
export function drawAnimal(c,a,t) {
  const n=a.kind, twin=n==='twin', captain=n==='captain', thief=n==='thief', sled=n==='sleigh'
  const lapine=twin||n==='hare', rodent=captain||n==='squirrel'
  const f=a.face===-1?-1:1, scale=a.r/24
  const phase=t+((a.id||0)%17)*1.69
  const blink=sin(2.77*phase)>.994
  const dir=Number.isFinite(a.aim)?f*cos(a.aim):0
  const wind=a.wind||0, hit=a.hit||0
  const fly=!lapine&&!rodent&&!sled
  const sway=limit((a.vx||0)/215,-1,1)
  const hop=a.hop||0
  const wriggle=sin(54*t)*(a.shake||0)
  c.save()
  c.lineCap=c.lineJoin='round'
  if(lapine) landing(c,a,t)
  if(!fly&&!hop&&!a.out) shadow(c,a.x,a.y+20*scale,(sled?32:17)*scale,4.5*scale)
  // Wind-up makes actors squat. Impacts squash them briefly, never strobe white.
  const squash=(wind*.106+hit*.082+sin(5*phase)*.021-hop*.079)*(sled ? .35 : 1)
  const bob=sin(5*phase)*(fly?1.5:.72)
  const tilt=(.038*sin(4*phase)+.12*sway+.17*wriggle)*(sled ? .52 : 1)
  at(c,a.x+wriggle*4,a.y+(bob+16*squash)*scale,tilt,scale*f*(1+squash*.57),scale*(1-squash))
  if(a.out&&!sled) puff(c,a)
  else {
    if (sled) sleigh(c,a,phase,blink)
    else if (rodent) squirrel(c,a,phase,blink,captain,dir)
    else if (lapine) hare(c,a,phase,blink,twin,dir)
    else bird(c,a,phase,blink,n==='robin',thief,dir)
    if (captain) catapult(c,a,t,dir)
    coverage(c,a)
    if (!sled&&!captain) holdSnow(c,a,t,dir,rodent,lapine)
  }
  c.restore()
  if(captain||thief||sled) aimMark(c,a,t)
  c.restore()
}

// A retry plays out where the last layer came apart, with enough room for both helpers.
export function drawTumble(c,p,t,elapsed) {
  const e=elapsed, slide=ease(e/.77)
  const x=mix(p.x,limit(p.x,117,363),slide), y=mix(p.y,min(p.y,737),slide)
  const spread=ease(e/.63), gather=ease((e-1.16)/.76), settle=ease((e-2.03)/.34)
  const approach=ease((e-.39)/.86)
  const gap=175*(1-approach)+approach*(99-56*gather+16*settle)
  c.save()
  c.lineCap=c.lineJoin='round'
  for(let d of [-1,1]) {
    const hop=abs(sin(e*12))*(1-settle)*11
    c.globalAlpha=approach
    drawAnimal(c,{kind:d===1?'hare':'squirrel',x:x+gap*d,y:y+20-hop,face:-d,r:23,
      id:17+d,hp:3,maxHp:3,wind:0,hit:0,vx:-d*122*(1-settle),cheer:e>=2.12},t+e)
  }
  c.restore()
  at(c,x,y)
  c.lineCap=c.lineJoin='round'
  const flight=limit(e/.55)
  const lift=sin(PI*flight)*49+sin(PI*limit((e-.55)/.27))*12
  const head=-35*sin(PI*gather)-lift-37*gather+37*spread
  if(e<2.32){
    for(let i=0;i<3;i++) {
      const d=i-1
      const bx=64*d*spread*(1-gather)
      const by=i===2?head:37*spread-lift*(.63+i*.22)-gather*18*i-13*i*sin(PI*gather)
      const r=16+2*(2-i)*gather
      shadow(c,bx,50*spread,15,3.8)
      at(c,bx,by,d*(sin(flight*PI)*2.6-.42*(spread-gather)))
      snow(c,0,0,r,r*.9)
      if(!settle || i===2) {
        for(let side of [-1,1]) {
          eye(c,side*5,-1,e>.32&&e<.48,1.9,true)
          oval(c,side*9,2,2.4,1.9,'#fe98a5')
        }
        shape(c,'M-3 3 Q0 7 3 3',null,1.7)
      } else dot(c,0,5,2.3,ink)
      c.restore()
    }
    at(c,64*spread*(1-gather),head-12-19*sin(flight*PI)-16*sin(PI*settle),sin(flight*PI)*1.1-.31*(spread-gather))
    hat(c,sin(6*e))
    c.restore()
  } else {
    drawPlayer(c,{...p,x:0,y:-sin(PI*limit((e-2.32)/.43))*11,layers:3,immune:0,kick:0,grow:1-settle},t+e)
    for(let i=0;i<7;i++) {
      const q=limit((e-2.3)/.5)
      glint(c,(20+q*28)*cos(i*TAU/7),(31+q*25)*sin(i*TAU/7),7*sin(PI*q))
    }
  }
  c.restore()
}
