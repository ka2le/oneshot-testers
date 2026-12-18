import {drawPlayer,drawAnimal,drawTumble} from './cast.js'
import {drawWorld} from './world.js'
import {drawTitle,arrows,oval,label,sparkle,drawShot,drawBullet,drawDrop,warning} from './marks.js'
import {clamp,core,step,nextThreat} from './sim.js'

const {sin,cos,PI}=Math
const ink='#263052'
const ease=u=>.5-.5*cos(PI*clamp(u,0,1))
const feet=p=>p.y+18+(p.layers-1)*15
const actor=(kind,x,y,r,face=1)=>({kind,x,y,r,face,hp:10,maxHp:10,hop:0,wind:0,hit:0,out:0,vx:0,vy:0,cheer:true,board:1})

function wires(c,s){
  const lines = new Set(s.animals.filter(a=>a.perched&&!a.out).map(a=>a.lineY))
  for(const y of lines){
    c.beginPath();c.moveTo(-44,y-23);c.quadraticCurveTo(240,y+11,524,y-23)
    c.lineWidth=4;c.strokeStyle='#493f57';c.stroke()
    c.lineWidth=1.5;c.strokeStyle='#fff9e2';c.stroke()
  }
  const [a,b]=s.animals.filter(a=>a.kind==='twin'&&!a.out)
  if(a&&b){
    c.beginPath();c.moveTo(a.x,a.y+4)
    c.quadraticCurveTo((a.x+b.x)*.5,(a.y+b.y)*.5+92-40*a.hop,b.x,b.y+4)
    c.lineWidth=14;c.strokeStyle=ink;c.stroke()
    c.lineWidth=10;c.strokeStyle='#c3314d';c.stroke()
    c.setLineDash([4,18]);c.strokeStyle='#ffedcd';c.stroke();c.setLineDash([])
  }
}
function drift(c,x,y,width,height){
  c.save()
  c.translate(x,y)
  c.scale(width/100,height/40)
  oval(c,0,4,103,10,'#46639d36')
  const glaze=c.createLinearGradient(0,-40,0,9)
  glaze.addColorStop(0,'#ffffff')
  glaze.addColorStop(.52,'#eff9ff')
  glaze.addColorStop(1,'#a4c4e9')
  c.fillStyle=glaze
  c.beginPath()
  c.moveTo(-100,0)
  c.bezierCurveTo(-78,-10,-78,-25,-49,-23)
  c.bezierCurveTo(-27,-43,23,-54,49,-29)
  c.bezierCurveTo(88,-32,69,-6,100,0)
  c.bezierCurveTo(68,10,-70,13,-100,0)
  c.fill()
  oval(c,-25,-24,8,2,'#fff')
  oval(c,52,-18,4,2,'#fff')
  c.restore()
}
function cheering(c,s,t){
  const u=Math.sin(s.elapsed*PI/2.4)
  const cast=[['squirrel','captain'],['robin','hare'],['crow','thief']][s.scene]
  c.save()
  c.globalAlpha=ease(u*2)
  for(const [i,x] of [68,412].entries()){
    const y=390-47*u-16*u*Math.abs(sin(t*6+i))
    drawAnimal(c,actor(cast[i],x,y,27,1-2*i),t)
    drift(c,x,387,75,31)
  }
  c.restore()
}
function midnight(c,s,t){
  const u=ease((s.elapsed-.18)/1.88)
  if(s.elapsed<2.8){
    c.save();c.translate(s.sleigh.x*(1-u)+257*u,s.sleigh.y*(1-u)+359*u-103*sin(PI*u))
    c.rotate(u*1.23)
    drawAnimal(c,actor('sleigh',0,0,61),t)
    c.restore()
    c.save()
    c.globalAlpha=ease(s.elapsed/.8)
    drift(c,256,467,182,58+13*sin(PI*clamp((s.elapsed-1.6)/.51,0,1)))
    c.restore()
    for(let i=0;i<17;i++){
      const v=clamp((s.elapsed-1.6-i%4*.06)*1.12,0,1)
      if(!v || v>=1)continue
      const x=246+v*186*sin(i*7.9),y=435-155*sin(PI*v)*(1+.4*sin(i*4))
      oval(c,x,y,37*(1-v),34*(1-v),'#f8feff','#c6dcf8')
    }
    drawPlayer(c,s.player,t)
  }
  if(s.elapsed>2.65){
    c.save();c.globalAlpha=ease((s.elapsed-2.65)/.64)
    // The scarf, cap and the collected decorations come straight from the run.
    const crew=[
      actor('captain',232,251,54),actor('thief',361,294,47,-1),
      actor('squirrel',108,303,32),actor('crow',50,408,32),
      actor('twin',138,412,42),actor('twin',344,412,42,-1),
      actor('robin',421,421,31,-1),actor('hare',91,500,35),actor('squirrel',379,501,30,-1)
    ]
    for(const a of crew)drawAnimal(c,a,t)
    c.save();c.translate(240,416);c.scale(1.86,1.86)
    drawPlayer(c,{...s.player,x:0,y:0,immune:0,kick:0,grow:0,vx:0,vy:0},t)
    c.restore()
    for(let i=0;i<20;i++)sparkle(c,240+220*cos(i*.314),360+177*sin(i*.314),3+sin(t*3+i)*2)
    c.restore()
  }
  if(s.elapsed>2.05&&s.elapsed<3.55){
    c.save();c.globalAlpha=Math.pow(sin((s.elapsed-2.05)*PI/1.5),2)
    c.fillStyle='#fffcf0';c.fillRect(-1800,-500,4080,1800)
    c.restore()
  }
}

function flying(c,a,t){
  c.save()
  if(!a.out && !a.boss)c.globalAlpha*=clamp((46+Math.min(a.x,480-a.x,a.y))/46,0,1)
  if(a.style==='rush'&&!a.out){
    if(a.wind>0){
      // The charge commits to this line. Leave the far end open so the
      // player's face and nearby puffs stay readable.
      c.save()
      c.translate(a.x,a.y)
      c.rotate(a.aim)
      const length=Math.hypot(a.goalX-a.x,a.goalY-a.y)
      const reach=clamp(length-32,49,146)
      c.globalAlpha*=Math.min(1,5*a.wind)
      for(let i=0;i<3;i++){
        const x=30+(reach-30)*(i+.55*a.wind)/2.55
        c.beginPath()
        c.moveTo(x-5,-7);c.lineTo(x+2,0);c.lineTo(x-5,7)
        c.lineWidth=7;c.strokeStyle='#fff9eb';c.stroke()
        c.lineWidth=3.5;c.strokeStyle='#ad2451';c.stroke()
      }
      c.restore()
    }
    if(a.charging){
      c.globalAlpha*=1-.76*ease((a.peel||0)*2)
      c.save()
      c.translate(a.x,a.y)
      c.rotate(a.aim)
      for(let i=0;i<8;i++){
        const u=(i/8+t*4)%1
        const r=5-3*u
        oval(c,-10-48*u,(i%2?1:-1)*(10+13*u),r,r,'#ffffffcd','#a5c4db')
      }
      c.restore()
    }
  }
  if(a.out>.8)c.globalAlpha=(1-a.out)*5
  drawAnimal(c,a,t)
  c.restore()
}
function dodgeStitch(c,s){
  const threat=nextThreat(s)
  if(!threat)return
  const {b,t,x,y}=threat,p=s.player
  c.save()
  c.globalAlpha=ease((.81-t)/.16)
  const plum='#692956'
  // Follow the curved trajectory right down to the near side of the hat.
  c.beginPath()
  c.moveTo(b.x,b.y)
  c.quadraticCurveTo(b.x+(b.vx+(b.ax||0)*step*.5)*t*.5,
                     b.y+(b.vy+(b.ay||0)*step*.5)*t*.5,x,y)
  c.setLineDash([4.3,7.6])
  c.lineWidth=5.1;c.strokeStyle='#fff9f4';c.stroke()
  c.lineWidth=2.7;c.strokeStyle=plum;c.stroke()
  c.setLineDash([])
  oval(c,p.x,p.y,core,core,null,'#fffdf3',4.4)
  oval(c,p.x,p.y,core,core,null,plum,2.4)
  c.restore()
}
export class Renderer{
  constructor(canvas){
    this.canvas=canvas
    this.c=canvas.getContext('2d',{alpha:false})
    this.reset()
    this.resize()
  }
  reset(){
    this.fx=[]
    this.trail=[]
    this.prev=null
  }
  resize(){
    const w=innerWidth,h=innerHeight
    this.scale=Math.min(w/480,h/854)
    const ratio=Math.min(devicePixelRatio,2.4,Math.sqrt(4e6/(w*h)))
    this.canvas.width=Math.round(w*ratio)
    this.canvas.height=Math.round(h*ratio)
    this.left=240-w*.5/this.scale
    this.right=480-this.left
    this.top=427-h*.5/this.scale
    this.px=ratio*this.scale
  }
  emit(name,n,o){
    if(!o)return
    let x=o.x,y=o.y
    const add=(kind,life,extras={})=>this.fx.push({kind,x,y,life,max:life,...extras})
    const amount={hurt:20,poof:15,hit:4,prize:15,shake:20,crush:5,hat:12}[name]
    if(amount)for(let i=0;i<amount;i++){
      const k=i*2.4+x+y
      const v=(name==='hit'?59:132)*(.85+.45*cos(i*4))
      add('puff',name==='hit'?.21:.51,{vx:v*cos(k),vy:v*sin(k)-50,r:(name==='hit'?3:6)+2*cos(i),gold:name==='prize'})
    }
    if(name==='prize'){
      const word=n?'Bonus +250':{pine:'Pine fan',mint:'Mint swirl',bell:'Bell roll',scoop:'Layer up!'}[o.kind]
      add('label',.86,{word})
      if(n)add('ring',.34)
    }
    if(name==='graze')add('glint',.4)
    if(name==='hurt')add('flush',.35)
    if(this.fx.length>145)this.fx.splice(0,this.fx.length-145)
  }
  particles(c){
    for(const e of this.fx){
      c.save()
      const v=e.life/e.max,u=1-v,t=u*e.max
      c.globalAlpha=Math.min(1,v*3)
      if(e.kind==='puff'){
        const x=e.x+e.vx*t,y=e.y+e.vy*t+146*t*t
        if(e.gold)sparkle(c,x,y,v*e.r,'#ffb72b')
        else oval(c,x,y,v*e.r,v*e.r,'#fff','#aeceec',.9)
      }
      if(e.kind==='label')label(c,e.word,clamp(e.x,72,408),e.y-66-34*u,18,'#fffadc','#674055')
      if(e.kind==='ring')oval(c,e.x,e.y,100*u,100*u,null,'#fffbd0',3*v)
      if(e.kind==='glint'){
        for(let i=0;i<5;i++)sparkle(c,e.x+sin(1.26*i)*(24+u*19),e.y+cos(1.26*i)*(24+u*19),6*v,'#ffb733')
      }
      if(e.kind==='flush')oval(c,e.x,e.y,20+55*u,20+55*u,null,'#dd476c',3*v)
      c.restore()
    }
  }
  tracks(c,s,t){
    const p=s.player,ice=s.scene===2
    const prev=this.prev,x=p.x,y=feet(p)
    if(prev&&Math.hypot(x-prev.x,y-prev.y)>2){
      this.trail.push({x,y,life:ice?1.54:.4,max:ice?1.54:.4,k:sin(t*143)})
    }
    if(!prev||this.trail.at(-1)?.x===x && this.trail.at(-1)?.y===y)this.prev={x,y}
    c.save()
    for(const [i,d] of this.trail.entries()){
      const v=d.life/d.max
      c.globalAlpha=v*.57
      if(ice&&i){
        const prev=this.trail[i-1]
        for(const side of [-1,1]){
          c.beginPath();c.moveTo(prev.x+side*7,prev.y);c.lineTo(d.x+side*7,d.y)
          c.strokeStyle='#f9ffff';c.lineWidth=2;c.stroke()
        }
      }else if(!ice){
        oval(c,d.x,d.y,16*v,5*v,'#7e9ac8')
      }
      const z=4*v
      oval(c,d.x+d.k*(18+(1-v)*31),d.y-12*sin(v*PI),z,z,'white')
    }
    c.restore()
  }
  draw(s,t,delta,paused,ready){
    const c=this.c, {top,left,right,px}=this
    const end=s.mode==='midnight'||s.mode==='portrait'
    const down=s.mode==='tumble'||s.mode==='retry'
    this.fx=this.fx.filter(e=>(e.life-=delta)>0)
    this.trail=this.trail.filter(d=>(d.life-=delta)>0)
    c.setTransform(px,0,0,px,-left*px,-top*px)
    c.lineCap=c.lineJoin='round'
    const opts={top,left,right,scene:s.scene,time:t,age:s.age,progress:end||s.mode==="travel"?1:Math.min(.995,s.age/141),tree:s.tree,ending:end?s.elapsed:-1}
    drawWorld(c,opts)
    if(s.mode==='travel'){
      c.save();c.globalAlpha=ease((s.elapsed-.4)/1.64)
      drawWorld(c,{...opts,scene:s.scene+1,age:0,progress:0})
      c.restore()
      cheering(c,s,t)
    }
    if(end)midnight(c,s,t)
    else if(down)drawTumble(c,s.player,t,s.elapsed)
    else{
      this.tracks(c,s,t)
      wires(c,s)
      for(const a of s.animals)flying(c,a,t)
      for(const q of s.shots){
        // Keep the names and pause targets clear of the stream of snow.
        c.globalAlpha=clamp(Math.min((q.y-48)/52,(24+Math.min(q.x,480-q.x))/36),0,1)
        if(c.globalAlpha>0)drawShot(c,q)
      }
      c.globalAlpha=1
      for(const w of s.warnings)warning(c,w,t)
      const p=s.player
      for(const d of s.drops)drawDrop(c,d,t,d.kind==='scoop'?!s.stats.scoops:!p[d.kind])
      drawPlayer(c,p,t)
      if(ready){drawTitle(c,t);arrows(c,p,t)}
    }
    this.particles(c)
    if(!ready && s.mode==='fight')dodgeStitch(c,s)
    for(const b of s.bullets){
      c.globalAlpha=clamp(Math.min((68+Math.min(b.x,480-b.x))/70,(895-b.y)/74),0,1)
      drawBullet(c,b)
    }
    c.globalAlpha=1
    if(s.mode==='travel'){
      c.save()
      c.globalAlpha=sin(s.elapsed/2.4*PI)
      label(c,['Into the orchard','Across the ice','To the bells!'][s.scene],240,262,34)
      c.restore()
    }
    if(paused || s.mode==='retry'||s.mode==='portrait'){
      const offset=paused?350:s.mode==='retry'?260:691
      const grad=c.createLinearGradient(0,offset-(s.mode==="portrait"?164:255),0,offset+221)
      grad.addColorStop(0,'#11244000');grad.addColorStop(.31,'#142d53d9');grad.addColorStop(.6,'#142d53ef');grad.addColorStop(1,s.mode==='portrait'?'#122546d9':'#11244000')
      c.fillStyle=grad;c.fillRect(left,top,right-left,854-2*top)
    }
  }
}



