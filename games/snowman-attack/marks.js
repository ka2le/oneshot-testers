const ink='#263052', cream='#fff8e4', gold='#ffc14a'
const tau=2*Math.PI
export function oval(c,x,y,rx,ry,fill,edge,width=1.5){
  c.beginPath();c.ellipse(x,y,rx,ry,0,0,tau)
  if(fill){c.fillStyle=fill;c.fill()}
  if(edge){c.lineWidth=width;c.strokeStyle=edge;c.stroke()}
}
function path(c,d,fill,stroke,width=1.6){
  const p=new Path2D(d)
  if(fill){c.fillStyle=fill;c.fill(p)}
  if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke(p)}
}
export function sparkle(c,x,y,r,color='#fff9bf'){
  c.save();c.translate(x,y);c.scale(r,r)
  path(c,'M0 -1.32 Q.12 -.1 .85 0 Q.12 .1 0 1.32 Q-.12 .1 -.85 0 Q-.12 -.1 0 -1.32',color)
  c.restore()
}
export function label(c,str,x,y,size,color=cream,stroke=ink,weight=900){
  c.font=weight+' '+size+'px Nunito, sans-serif'
  c.textAlign='center';c.textBaseline='middle'
  if(stroke){c.lineWidth=size*.18;c.strokeStyle=stroke;c.strokeText(str,x,y)}
  c.fillStyle=color;c.fillText(str,x,y)
}

function treat(c,kind){
  if(kind==='mint'){
    oval(c,0,0,12,12,cream,ink,2)
    for(let i=0;i<6;i++){
      path(c,'M0 0 Q5 -1 9 -7 Q11 -5 11.6 -2 Q7 .7 0 0','#d82943')
      c.rotate(tau/6)
    }
    oval(c,-5,-5,2.4,1.3,'#fff')
  }else if(kind==='scoop'){
    path(c,'M-11 0 Q-10 -12 -3 -12 Q3 -16 8 -8 Q13 -6 11 2','#fff',ink,2)
    path(c,'M-12 -1 Q-12 8 -5 9 L-4 13 L4 13 L5 9 Q12 6 12 -1 Z','#e34249',ink,2)
    path(c,'M-9 2 Q-6 7 -2 6',null,'#ffc982',2.2)
    oval(c,-5,-6,2,2,'#b3e4ff')
    oval(c,5,-4,2.3,1.4,'#afdff3')
  }else if(kind==='pine'){
    path(c,'M0 14 L0 7',null,ink,4)
    path(c,'M0 -15 L7 -6 L4 -6 L11 1 L7 1 L13 9 L-13 9 L-7 1 L-11 1 L-4 -6 L-7 -6Z','#178378',ink,1.9)
    path(c,'M0 -10 L0 7 M-5 3 L0 6 L5 3 M-3 -3 L0 -1 L3 -3',null,'#a4f5c1',1.8)
  }else{
    oval(c,0,-10,3.8,4,gold,ink,2)
    oval(c,0,9,4,4,'#d26027',ink,2)
    path(c,'M-12 8 Q-8 3 -8 -2 Q-8 -10 0 -10 Q8 -10 8 -2 Q8 3 12 8Z','#ffb520',ink,2.1)
    path(c,'M-10 5 H10',null,'#c85323',1.8)
    path(c,'M-5 2 Q-5 -6 -2 -6',null,'#fff6b8',2.4)
  }
}
export function drawDrop(c,d,t,first){
  c.save();c.translate(d.x,d.y)
  const pulse=Math.sin(t*5)
  oval(c,0,4,23.5,23.5,'#6037264d')
  oval(c,0,0,24+pulse*1.3,24+pulse*1.3,'#fff5b880','#fffad5',2)
  oval(c,0,0,20,20,'#fff3cc','#884025',2.8)
  oval(c,0,0,18,18,null,'#ffb02b',3)
  c.save();c.rotate(Math.sin(d.age*4)*.21)
  treat(c,d.kind)
  c.restore()
  sparkle(c,-19,-14,6+pulse*2,'#fffcdd')
  sparkle(c,20,13,5-pulse*2,'#ffcc39')
  if(first){
    const text={scoop:'Grow',pine:'Fan',bell:'Roll',mint:'Spiral'}[d.kind]
    label(c,text,0,-34,15,'#fff5c3','#613239')
  }
  c.restore()
}
export function drawBullet(c,b){
  if(b.delay>0)return
  const {x,y,r}=b
  c.save();c.translate(x,y);c.rotate(Math.atan2(b.vy,b.vx)-Math.PI/2)
  // Downward puffs carry a dark plum scalloped edge and a forked tail.
  c.scale(r/9,r/9)
  if(b.fast){
    path(c,'M-5 -12 L-5 -27 M0 -14 L0 -35 M5 -12 L5 -26',null,'#94386e',2.4)
    path(c,'M-5 -12 L-5 -28 M0 -14 L0 -36 M5 -12 L5 -27',null,'#fffdf1',1)
  }
  path(c,'M-7 -6 L-6 -18 L-2 -12 L0 -24 L6 -9 L8 0Z','#78428965')
  path(c,'M-2 -9 L-3 -17 M3 -8 L4 -13',null,'#fff6fe',1.8)
  path(c,'M-8 -3 Q-8 -8 -3 -8 Q1 -12 6 -7 Q10 -6 9 0 Q12 6 5 8 Q2 12 -4 9 Q-11 8 -9 3 Q-12 -1 -8 -3','#deccff','#472659',2.7)
  path(c,'M-7 0 Q-7 -7 -2 -6 Q2 -10 6 -4 Q9 0 5 3 Q1 6 -3 3 Q-7 4 -7 0','#fff')
  oval(c,-4,-1,1.4,1.4,'#d7c8f2')
  if(b.charge)path(c,'M-4 -1 L0 3 L4 -1',null,'#ad2451',2)
  c.restore()
}
export function drawShot(c,q){
  const {x,y,r,kind}=q
  c.save();c.translate(x,y)
  if(kind==='roll'){
    c.rotate(q.age*7)
    oval(c,0,0,r,r,'#bfe4ff','#175071',2)
    oval(c,0,-2,r-2,r-2,'#fbfeff')
    path(c,'M-10 6 Q-15 -8 -3 -10 Q8 -13 10 -2 Q11 9 0 10 Q-7 10 -6 1 Q-5 -5 1 -3',null,'#a9d8f4',3)
    sparkle(c,0,0,5,'#ffbb39')
  }else{
    c.rotate(Math.atan2(q.vy,q.vx)+Math.PI/2)
    const edge=kind==='mint'?'#d33553':kind==='pine'?'#2d8978':'#3e86b4'
    oval(c,0,4,r*.68,9,'#ffffffe5')
    oval(c,0,0,r,r,'#c3eaff',edge,1.4)
    oval(c,-.7,-1,r*.78,r*.7,'#fff')
    if(kind==='mint'){
      c.rotate(q.age*13)
      path(c,'M-4 -2 Q-1 -3 0 0 Q1 3 4 2 M-2 4 Q-3 1 0 0 Q3 -1 2 -4',null,edge,1.7)
    }
    if(kind==='pine')path(c,'M-2 0 L0 -2 L2 0',null,edge,1.4)
  }
  c.restore()
}
function ribbon(c){
  path(c,'M-130 -9 Q-152 -18 -187 -5 L-171 11 L-184 34 Q-158 23 -126 31Z M130 -9 Q152 -18 187 -5 L171 11 L184 34 Q158 23 126 31Z','#a62344',ink,4)
  path(c,'M-143 -25 Q0 -42 143 -25 L143 21 Q0 6 -143 21Z','#d42d45',ink,4)
  path(c,'M-140 15 Q0 1 140 15 M-140 -20 Q0 -36 140 -20',null,'#ffcf92',1.5)
  for(const x of [-120,120]){
    c.save();c.translate(x,-3)
    path(c,'M-8 0 L0 -10 L8 0 L0 10Z',cream)
    path(c,'M-3 0 L0 -4 L3 0 L0 4Z','#d33949')
    c.restore()
  }
}
function arcText(c,word,size,advance,bend,pass){
  for(let i=0;i<word.length;i++){
    const u=i-(word.length-1)/2
    c.save();c.translate(u*advance,u*u*bend);c.rotate(u*bend*2/advance)
    pass(word[i],size,i)
    c.restore()
  }
}
export function drawTitle(c,t){
  c.save();c.translate(240,374+2*Math.sin(t*1.6))
  c.lineJoin='round'
  c.save();c.translate(0,47);ribbon(c)
  arcText(c,'ATTACK',35,32,.92,(l,s)=>label(c,l,0,-8,s,cream,'#932539',1000))
  c.restore()
  c.translate(0,-29)
  c.textAlign='center';c.textBaseline='middle';c.font='1000 68px Nunito,sans-serif'
  // Overlapping borders become one carved, curved sign.
  for(const [w,y,col] of [[15,5,ink],[13,1,ink],[9,1,'#286186'],[7,0,'#1d6586']]){
    arcText(c,'SNOWMAN',68,49,2,(l)=>{
      c.strokeStyle=col;c.lineWidth=w;c.strokeText(l,0,y,52)
    })
  }
  const shade=c.createLinearGradient(0,-22,0,27)
  shade.addColorStop(0,'#fff');shade.addColorStop(.59,'#f9ffff');shade.addColorStop(1,'#a6d9fc')
  arcText(c,'SNOWMAN',68,49,2,(l,s,i)=>{
    c.fillStyle=shade;c.fillText(l,0,-2,52)
    c.fillStyle='#fff'
    if(i===2 || i===5 || i===0){
      path(c,'M-20 -20 Q-18 -31 -10 -30 Q-2 -37 6 -30 Q16 -32 20 -22 L20 -16 Q18 -11 14 -16 Q10 -22 -12 -19 Q-19 -13 -20 -20','#fff')
    }
  })
  for(const [x,y,r] of [[-190,-21,9],[-159,-41,5],[185,-33,10],[156,-48,5],[205,3,4]]){
    sparkle(c,x,y,r+2,'#995134')
    sparkle(c,x,y,r+Math.cos(t*4+x),'#ffe778')
  }
  c.restore()
}
export function arrows(c,p,t){
  for(const sign of [-1,1]){
    c.save();c.translate(p.x+sign*(66+5*Math.sin(t*4)),p.y+4);c.scale(sign,1)
    const d='M-5 -9 L4 0 L-5 9 M-20 0 L2 0'
    path(c,d,null,'#fff',8)
    path(c,d,null,'#27426b',4)
    c.restore()
  }
}
export function warning(c,w,t){
  c.save()
  c.translate(Math.max(13,Math.min(467,w.x)),Math.max(76,w.y))
  c.rotate(w.dir==='down'?Math.PI/2:w.dir==='left'?Math.PI:0)
  c.translate(4*Math.sin(t*13),0)
  const d='M-7 -7 L0 0 L-7 7 M1 -7 L8 0 L1 7'
  path(c,d,null,cream,7)
  path(c,d,null,'#c3424f',3.3)
  c.restore()
}
