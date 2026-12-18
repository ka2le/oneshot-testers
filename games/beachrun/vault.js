import * as T from './vendor/three.module.min.js'
import {Carving,paint,decal,random} from './carving.js'
import {ease} from './track.js'

function chart(){
  return paint(768,512,c=>{
    c.translate(384,338)
    const r=random(384)
    // The inked fourth island has a window cut through it for the old sun dial.
    const paper=c.createLinearGradient(-360,0,350,0)
    paper.addColorStop(0,'#c6773c');paper.addColorStop(.24,'#fedb90');paper.addColorStop(.68,'#ffe7ac');paper.addColorStop(1,'#da9a53')
    c.fillStyle=paper
    c.beginPath()
    for(let i=0;i<36;i++)c.lineTo(i*20-350,-284+r()*20)
    for(let i=0;i<20;i++)c.lineTo(346-r()*16,i*19-268)
    for(let i=0;i<36;i++)c.lineTo(350-i*20,94-r()*15)
    for(let i=0;i<20;i++)c.lineTo(-346+r()*16,98-i*19)
    c.closePath()
    c.save();c.clip();c.fill()
    for(let n=0;n<25000;n++){c.fillStyle='rgba(134,49,12,.14)';c.fillRect(r()*768-384,r()*512-338,r()*2,r()*2)}
    c.strokeStyle='#8c4025';c.lineWidth=3
    c.strokeRect(-316,-250,630,310)
    c.strokeRect(-309,-243,616,296)
    c.beginPath();c.moveTo(-235,22);c.lineTo(-185,-132);c.lineTo(-121,-108);c.lineTo(-87,-203);c.lineTo(78,-209);c.lineTo(114,-105);c.lineTo(176,-135);c.lineTo(240,22)
    c.closePath();c.fillStyle='#622e25';c.fill()
    c.strokeStyle='#ffd476';c.lineWidth=4
    for(let i=0;i<60;i++){
      const x=(r()-.5)*327,y=-85+r()*98
      c.beginPath();c.moveTo(x,y);c.lineTo(x+7,y-18);c.stroke()
    }
    c.strokeStyle='#ad3820'
    c.lineWidth=7;c.setLineDash([14,11]);c.beginPath()
    c.moveTo(-323,-176);c.bezierCurveTo(-150,-276,-247,126,-148,40)
    c.bezierCurveTo(-91,-1,-50,64,0,38);c.stroke()
    c.globalCompositeOperation='destination-out'
    c.beginPath();c.arc(0,-129,43,0,2*Math.PI);c.fill()
    c.fillRect(-66,-46,132,169)
    c.beginPath();c.arc(0,-41,66,0,2*Math.PI);c.fill()
    c.restore()
  })
}

export function chamber(root,m,rock,halo){
  const r=random(743),lights=[]
  const page=decal(chart(),18,12)
  root.add(page)
  const fragments=new Carving()
  for(const d of [-1,1]){
    for(let i=0;i<25;i++){
      m.add(rock,[0x342939,0x44333d,0x503745][i%3],d*(6.9+r()*12),r()*9,-11-r()*5,2.1+r(),3+r()*3,3,.13,r(),.04)
    }
    for(let i=0;i<12;i++){
      m.box(i%2?0x382331:0x492c30,4.63*d,.4+i*.83,-9,1.9,.8,1.95,0,r()*.05,0)
      m.box(0x87523b,4.62*d,.36+i*.83,-7.93,1.63,.65,.27)
      m.box(i%2?0xd89a5c:0x6a3931,d*4.62,.36+i*.83,-7.76,.49,.49,.13,0,0,.785)
    }
    for(let i=0;i<4;i++){
      m.rod(0x664238,[d*(3.74+i*.56),0,-7.82],[d*(3.74+i*.56),9,-7.82],.117)
    }
    for(let i=0;i<130;i++){
      const x=r()*3.5,z=r()*2.9,h=.22+1.6*Math.cos((x-2.3)*.65)*Math.sin(z*1.04)+r()*.32
      fragments.add(rock,[0xffb52c,0xffd755,0xff8f15][i%3],(x+.11)*d,h*.5,-12.1-z,.28,h*.54,.28,.7,r(),.39)
      fragments.rod(i%3?0xffde55:0xfff1b1,[(x+.11)*d,h,-12.1-z],[(x+.11)*d+.03,h+.061,-12.1-z],.165,.162,7)
    }
    for(let j=0;j<4;j++){
      const x=(j%2?3.77:5.54)*d,y=j<2?2.1:5.63
      const g=decal(halo,2.33,2.33,.68);g.position.set(x,y,-7.49)
      g.material.blending=T.AdditiveBlending;root.add(g);lights.push(g)
      m.rod(0xb4703c,[x,y-.35,-7.63],[x,y,-7.63],.06,.228)
    }
  }
  for(let i=0;i<7;i++)m.add(rock,0x392937,i*2.7-8,10.5,-11,3.8,3,3,.14,i,.14)
  const hoard=fragments.mesh()
  hoard.material.emissive.setHex(0x884000)
  root.add(hoard)
  const glow=(x,y,z,w,h,alpha)=>{
    const g=decal(halo,w,h,alpha);g.material.blending=T.AdditiveBlending
    g.position.set(x,y,z);root.add(g)
    return g
  }
  const lock=glow(0,6.45,18.05,9,9,0)
  const flash=glow(0,2,-9.6,18,16,0)
  const column=glow(0,2,-9.49,1.76,13,0)
  const floor=glow(0,.034,11,7.2,34,0);floor.rotation.x=-Math.PI*.5
  return (remaining,t,clock)=>{
    const blend=ease((55-remaining)/16)
    page.visible=remaining<58&&remaining>30
    page.position.set(-2.2*(1-blend),5.34-.41*(1-blend),18.3)
    page.rotation.z=(blend-1)*.19
    page.material.opacity=.98*ease((58-remaining)/6)*(1-ease((38-remaining)/7))
    lock.material.opacity=ease((43-remaining)/6)*(1-ease((26-remaining)/7))
    floor.material.opacity=ease((41-remaining)/9)*.76
    flash.material.opacity=.085+.95*ease((t-1.42)/.88)-.71*ease((t-2.27)/.84)
    column.material.opacity=ease((t-1.12)/.65)*(1-ease((t-1.92)/.75))
    lights.forEach((g,i)=>g.material.opacity=.6+.23*Math.sin(clock*12+i*3))
  }
}
