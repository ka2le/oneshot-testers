import * as THREE from 'three'
import { floor } from './world.js'

const {sin,cos,abs,PI,max,min,pow}=Math
const TAU=2*PI
const colour=hex=>new THREE.Color(hex)
const mix=(from,to,t)=>colour(from).lerp(colour(to),t)

// The static reef and deformable weeds share one indexed mesh. Negative
// values identify basalt, positive values control distance from the root.
function surfaceBuilder(){
  const vertices=[], colors=[], sway=[], indices=[]
  function point(x,y,z,c,weight=0) {
    vertices.push(x,y,z)
    colors.push(c.r,c.g,c.b)
    sway.push(weight)
  }
  function patch(rows,cols,fn,loop=true) {
    const first=sway.length, stride=cols+(loop?0:1)
    for(let j=0;j<=rows;j++) {
      for(let i=0;i<stride;i++) {
        fn(i/cols,j/rows,i,j)
        if(j===rows||i===cols)continue
        const a=first+j*stride+i,b=first+j*stride+(i+1)%stride
        indices.push(a,b,a+stride,a+stride,b,b+stride)
      }
    }
  }
  function finish() {
    const g=new THREE.BufferGeometry()
    for(const [name,data,size] of [['position',vertices,3],['color',colors,3],['bend',sway,1]])
      g.setAttribute(name,new THREE.Float32BufferAttribute(data,size))
    g.setIndex(indices)
    g.computeVertexNormals()
    return g
  }
  return {point,patch,finish}
}

// Bake contact and sun shadows once. The channel stores transmission at
// seafloor height, including soft penumbras and dark contact patches.
function shadeMap() {
  const size=1024, density=size/32
  const pixels=new Uint8Array(size*size).fill(255)
  function shadow(x,z,rx,rz,strength) {
    const x0=(x+16)*density-.5,z0=(z+20)*density-.5
    rx*=density;rz*=density
    const l=max(0,Math.ceil(x0-rx)),r=min(size-1,x0+rx)
    const b=max(0,Math.ceil(z0-rz)),t=min(size-1,z0+rz)
    for(let j=b;j<=t;j++) {
      const row=j*size,d=1-((j-z0)/rz)**2
      for(let i=l;i<=r;i++){
        const w=d-((i-x0)/rx)**2
        if(w>0)pixels[row+i]*=1-strength*w*w*(3-2*w)
      }
    }
  }
  function texture() {
    const tex=new THREE.DataTexture(pixels,size,size,THREE.RedFormat)
    tex.generateMipmaps=true
    tex.magFilter=THREE.LinearFilter
    tex.minFilter=THREE.LinearMipmapLinearFilter
    tex.needsUpdate=true
    return tex
  }
  return {shadow,texture}
}

export function makeReef(random) {
  const {point,patch,finish}=surfaceBuilder(),{shadow,texture}=shadeMap()
  const rnd=(a,b)=>a+(b-a)*random()
  const pick=list=>list[Math.floor(list.length*random())]

  function boulder(x,z,rx,rz,h,base,small=false){
    const phi=rnd(0,TAU), y=floor(x,z)-h*.06
    const scale=rnd(.74,1.1),stain=rnd(0,1)
    // Rounded facets, a few displaced strata, algal growth along the crown.
    const far=z< -10||abs(x)>10
    patch(small?2:far?4:6,small?6:far?9:13,(s,v)=>{
      const a=s*TAU
      const top=sin(v*2.08-.51)
      const lat=pow(cos(v*2.08-.51),.64)
      const r=lat*(1+.122*sin(3*a+phi)+.07*sin(5*a+top*3+phi)+rnd(-.09,.09))
      const dx=r*sin(a)-.12*top, dz=r*cos(a)+.11*top
      const dy=top+.15*dx+.09*dz+.08*sin(dx*3+dz*2+phi)
      const c=mix(base,0x749652,max(0,top-.4)*stain)
      c.multiplyScalar(scale*(.55+top*.56)*rnd(.79,1.14))
      point(x+rx*dx,y+h*dy,z+rz*dz,c,-1)
    })
    shadow(x,z,rx*1.52,rz*1.52,.88)
    shadow(x+h*.46,z+h*.32,rx*1.51+h*.21,rz*1.51+h*.17,.65)
  }

  function kelp(x,y,z,span,n) {
    const green=pick([0x38bb75,0x8dbb32,0x27a268,0x328047,0x6bb445])
    const gold=pick([0xaff581,0xffdb72,0xc3eb70])
    for(let k=0;k<n;k++){
      const a=TAU*k/n+rnd(-.3,.3), bent=rnd(.18,.67), h=span*rnd(.43,1.15)
      const width=rnd(.042,.095)*span,turn=rnd(-1.65,1.65), phase=rnd(0,TAU)
      const root=mix(0x073e47,green,rnd(.03,.24))
      const tip=mix(green,gold,rnd(.02,.62))
      patch(z< -6?4:8,2,(u,v,i)=>{
        const wav=sin(v*6+phase)
        const radial=h*(.04+v**1.5*bent+.08*wav*v)
        const dx=sin(a)*radial, dz=cos(a)*radial
        const w=(2*u-1)*width*(.03+.97*pow(sin(v*2.94+.2),.53))
        const twist=a+turn*v+.45*wav
        const c=root.clone().lerp(tip,v**1.5).multiplyScalar(i===1?1.14:.79)
        point(x+dx+w*cos(twist),y+h*v*(1-v*bent*.38)+abs(w)*.31,z+dz-w*sin(twist),c,v*v*h*.16)
      },false)
    }
    shadow(x,z,span*.56,span*.43,.56)
  }

  // Hollow fluted vase sponges. The path doubles back inside the lip.
  function sponges(x,y,z,scale) {
    const [base,lip]=pick([[0x964067,0xffbf89],[0xbf5326,0xffce73],[0x5c447b,0xd78abe]])
    scale=min(scale,1.02)
    for(let i=0;i<7;i++){
      const a=2.4*i,r=Math.sqrt(i)*.16*scale
      const h=scale*rnd(.62,1.23)*(1-.05*i), w=scale*rnd(.12,.21)
      const profile=[[0,.64,0],[.4,.74,.1],[.93,1,.5],[1,1,1],[1,.74,.86],[.8,.61,.08],[.6,0,0]]
      patch(6,z< -4?7:11,(s,v,k,j)=>{
        const [u,radius,b]=profile[j]
        const phi=s*TAU, dist=w*radius*(1+.06*sin(phi*4))
        const c=mix(base,lip,b).multiplyScalar(j>4?.14:.43+.56*u)
        point(x+sin(a)*r*(.5+u*.88)+dist*sin(phi),y+h*(u+.04*u*sin(phi*3+a)),
          z+cos(a)*r*(.5+u*.88)+dist*cos(phi),c)
      })
    }
    shadow(x,z,scale*.65,scale*.49,.57)
  }

  function coral(x,y,z,scale) {
    const [root,tip]=pick([[0xd73242,0xff8167],[0xea4521,0xffbf55],[0xba2a5a,0xff8385]])
    const a=rnd(-.46,.46)
    // Branches divide upwards in an irregular flattened fan.
    function branch(px,py,pz,angle,depth,len,rad) {
      const side=rnd(-.31,.31), dx=sin(angle)*cos(a)+side*sin(a), dz=sin(angle)*sin(a)-side*cos(a), dy=cos(angle)
      const perp=new THREE.Vector3(cos(angle)*cos(a),-sin(angle),cos(angle)*sin(a))
      const bin=new THREE.Vector3().crossVectors(perp,new THREE.Vector3(dx,dy,dz)).normalize()
      const rounded=(depth===0)
      patch(rounded?2:1,5,(u,v)=>{
        const t=u*TAU, r=rad*(rounded&&v>.98?.05:1-.13*v)
        const h=len*(v-(v===0?.16:0))+(rounded?0:v*rad*.61)
        const c=mix(root,tip,pow(min(1,(py-y+v*len)/scale),1.3)).multiplyScalar(v>.86?1.19:.81)
        const du=r*sin(t),dv=r*cos(t)
        point(px+dx*h+perp.x*du+bin.x*dv,py+dy*h+perp.y*du+bin.y*dv,pz+dz*h+perp.z*du+bin.z*dv,c)
      })
      if(rounded)return
      for(let i=-1;i<=1;i+=2)
        branch(px+dx*len,py+dy*len,pz+dz*len,.66*angle+i*rnd(.13,.74),depth-1,len*rnd(.58,.94),rad*.78)
    }
    for(let i=-1;i<=1;i++)branch(x,y,z,i*.74+rnd(-.14,.14),z< -6?2:3,scale*rnd(.3,.4),scale*.087)
    shadow(x,z,scale*.68,scale*.31,.48)
  }

  function scallop(x,z,radius) {
    const angle=rnd(0,TAU),y=floor(x,z)
    const peach=pick([0xd3725d,0xc38767,0xad806d,0xca9186,0xa18975])
    patch(3,18,(u,v,k)=>{
      const a=(u-.5)*1.98
      const r=v*radius*(1+.016*cos(k*PI))
      const p=r*sin(a),q=r*cos(a)-.56*radius
      const h=radius*(.045+.25*sin(PI*v)*(1-.57*abs(2*u-1))+.045*v*cos(k*PI))
      const c=mix(peach,0xffedcd,.25+.5*v+.18*cos(k*PI))
      point(x+p*cos(angle)+q*sin(angle),y+h,z+q*cos(angle)-p*sin(angle),c)
    },false)
    shadow(x+.03*radius,z+.05*radius,.98*radius,.77*radius,.61)
  }

  // Keep the arc traversed by all eight arms clear. The reefs taper towards
  // a narrow inlet looking out to open blue water.
  const basalt=[0x365660,0x67636a,0x656359,0x426674,0x705952,0x54726c]
  function bank(x,z,r,h,detail) {
    boulder(x,z,r,r*.79,h,pick(basalt))
    for(let i=0;i<5;i++){
      const a=.55*i*Math.sign(-x),w=r*rnd(.17,.48)
      const px=x+r*.91*sin(a),pz=z+r*.8*cos(a)
      boulder(px,pz,w,w*rnd(.66,1.13),w*rnd(.47,1.18),pick(basalt))
      if(i%2!==detail%2)continue
      const sx=x+r*1.14*sin(a),sz=z+r*1.03*cos(a)
      const plant=pick([kelp,kelp,kelp,coral,sponges])
      plant(sx,floor(sx,sz)-.04,sz,r*rnd(.44,.67),8)
    }
    if(detail>0){
      kelp(x+.2*r,h*.67,z-.32*r,.9*r,9)
      const growth=detail===1?sponges:coral
      growth(x-.2*Math.sign(x)*r,h*.77,z+.24*r,r*.47)
    }
  }
  for(const s of [-1,1]){
    for(let i=0;i<5;i++) {
      const x=s*(4.7+2.7*i),z=rnd(-23,-17)
      boulder(x,z,rnd(2,5.5),rnd(2,4.5),rnd(1.2,4.2),0x357f86)
    }
    for(let i=0;i<5;i++){
      const x=s*(5+2.74*i),z=-13+rnd(-2,2)
      boulder(x,z,rnd(1.7,3),rnd(1.4,2.4),rnd(.8,2.8),0x477f75)
      kelp(x,0,z+2,rnd(1.6,3),6)
    }
  }
  bank(-11.4,-8.4,3.8,2.35,0)
  bank(-6.9,-8.6,2.38,1.48,2)
  bank(-9.7,-3.3,2.9,2.45,1)
  bank(-7.48,-.22,1.68,1.34,2)
  bank(-5.38,2.38,1.52,1.4,1)
  bank(12,-7.54,3.91,2.94,1)
  bank(7.37,-7.35,2.66,1.82,1)
  bank(9.4,-3.5,2.68,1.59,2)
  bank(7.61,-.4,1.56,1.11,1)
  bank(5.15,2.56,1.3,.93,2)
  for(const s of [-1,1]){
    for(let i=0;i<16;i++){
      const z=rnd(-10,4)
      const x=s*(6.61-abs(1.7+z)*.08-max(z,0)*.59+rnd(-.4,.6))
      const w=rnd(.14,.61)
      boulder(x,z,w,w*.72,w*rnd(.3,.81),pick(basalt))
      if(i%2===1)kelp(x,floor(x,z)-.06,z-.19,w*1.94,6)
    }
    kelp(s*4.16,-.06,3.5,1.47,12)
    sponges(s*4.4,.01,1.64,.72)
    coral(s*5.86,0,-.55,1.27)
    kelp(s*5.12,-.03,.82,1.27,9)
    kelp(s*5.7,-.03,-4.75,1.33,9)
    for(let i=0;i<82;i++){
      const z=rnd(-7.4,4)
      const x=s*(5.64-.6*max(z,0)+rnd(-1.26,1.4)+max(0,1.38-.63*abs(z+2.55)))
      const r=rnd(.03,.18)
      if(i%8===0)scallop(x,z,rnd(.12,.33))
      else boulder(x,z,r,r*rnd(.48,.97),r*rnd(.29,.7),pick(basalt),true)
    }
  }
  coral(-3.8,.12,2.38,.83)
  kelp(-3.87,-.04,2.92,.93,6)
  kelp(4.02,-.04,2.58,1.34,10)
  sponges(5.58,.01,-.06,.49)
  sponges(-5.42,.01,.16,.51)
  coral(5.54,.02,-4.76,.92)
  kelp(-4.77,-.03,-5.56,1.12,12)
  for(const [x,z,r] of [[-2.95,1.9,.26],[-3.29,1.69,.13],[3.64,.38,.28],[3.36,.25,.11],[-3.96,-3.48,.21],[1.97,-4.8,.31],[-1.95,-5.3,.18]])
    scallop(x,z,r)

  // Fine eelgrass tucked into the cracks between larger plants.
  for(const [x,z,size] of [
    [-4.02,2,.69],[-3.87,2.78,.74],[-3.58,3.54,.56],[-5.21,.56,.58],[-5.98,-.84,.93],
    [-6.43,-3.21,1.04],[-5.36,-4.9,.67],[-4.37,-6.91,.54],[-4.9,-8.6,1.13],
    [4.67,-6.32,.72],[4.12,-6.77,.53],[6.68,-3.35,.96],[5.65,-.33,.75],[5.16,.63,.67],
    [4.64,.94,.52],[4.06,2.13,.53],[3.52,3.36,.77],[3.8,3.8,.56]
  ]) {
    const y=floor(x,z)-.02
    for(let i=0;i<17;i++) {
      const u=rnd(-.38,.38),v=rnd(-.25,.25)
      const h=size*rnd(.39,1)
      const tip=mix(0x20ba77,0xffd747,rnd(.03,.81))
      patch(3,1,(s,t)=>{
        const spread=.43+.53*t**2
        const dx=u*spread+sin(t*3+i)*.06*t+(s-.5)*.064*(1-t*t)
        const col=colour(0x12323b).lerp(tip,t*t)
        point(x+dx*size,y+h*t,z+size*v*spread,col,h*t*t*.26)
      },false)
    }
    shadow(x+.02,z+.05,.46*size,.36*size,.57)
  }
  return {geometry:finish(),occlusion:texture()}
}

