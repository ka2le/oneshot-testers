import * as T from './vendor/three.module.min.js'

const { min, max, cos, sin, hypot, PI, floor } = Math
const tau=2*PI
const add=(a,x,y,z)=>[a[0]+x,a[1]+y,a[2]+z]
const avg=(a,b,t=.5)=>a.map((v,i)=>v+(b[i]-v)*t)
const V = /* glsl */ `
uniform float clock;
attribute vec4 paint;
varying vec3 tint;
varying vec3 world;
varying float wind;
void main(){
  world=(modelMatrix*vec4(position,1.)).xyz;
  wind=paint.w;
  float gust=clock*2.35+world.z*.64;
  world.x+=wind*(sin(gust)+.3*cos(1.7*gust+world.y));
  world.y+=wind*.48*cos(world.x*3.+clock*3.);
  tint=paint.xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`
const F = /* glsl */ `
uniform vec3 mist;
uniform vec3 sun;
uniform float dusk;
uniform sampler2D field;
varying vec3 tint;
varying vec3 world;
varying float wind;
void main(){
  vec3 ray=world-cameraPosition;
  float dist=length(ray);
  ray/=dist;
  vec3 n=normalize(cross(dFdx(world),dFdy(world)));
  vec3 light=normalize(sun+vec3(.18,.48,0.));
  float lit=dot(n,light);
  float away=1.-abs(dot(ray,n));
  float rim=pow(max(0.,away),2.)*max(0.,-dot(ray,light));
  vec3 c=tint*(vec3(.63,.57,.7)+vec3(.34,.32,.32)*n.y + vec3(.91,.62,.34)*max(lit,0.));
  float share=smoothstep(.03,.13,wind);
  c+=mix(vec3(.44,.21,.08),vec3(.93,.46,.165),share)*rim;
  vec3 fleck=texture2D(field,(world.xz*.305 + world.yy*vec2(.17,.48))).rgb;
  c+=((fleck.r-.5)*.11+(fleck.b-.5)*.07+(fleck.g-.5)*.083)*(1.-smoothstep(0.,45.,dist));
  c+=vec3(.035,.013,.064)+vec3(.069,.029,.035)*dusk;
  c*=mix(1.,.79,dusk);
  float fog=1.-exp(-dist*dist*.00019);
  vec3 far=mix(mist,vec3(.99,.74,.46),.42*max(0.,1.-length(ray-sun)*3.9));
  gl_FragColor=vec4(mix(c,far,fog),1.);
}`

// Static scenery in short shoreline batches. The fourth paint coordinate is
// the local wind response, fixed at the attachment of each leaf and sail.
class Batch {
  pos=[]
  paint=[]
  tri(a,b,c,col,v=1,fa=0,fb=0,fc=0) {
    this.pos.push(...a,...b,...c)
    const r=(col>>16)/255*v,g=((col>>8)&255)/255*v,k=(col&255)/255*v
    this.paint.push(r,g,k,fa,r,g,k,fb,r,g,k,fc)
  }
  quad(a,b,c,d,col,v=1,f=0,g=0){
    this.tri(a,b,c,col,v,f,f,g)
    this.tri(a,c,d,col,v,f,g,g)
  }
  rod(a,b,w,col,r=w,N=5,v=1){
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2]
    const len=hypot(dx,dy,dz), h=hypot(dx,dz)
    if(len<.0001)return
    const u=h>0?dz/h:1, z=h>0?-dx/h:0
    const p=(a,t,w)=>{
      const x=cos(t)*w,y=sin(t)*w
      return add(a,u*x+dy/len*z*y, h/len*y,z*x-dy/len*u*y)
    }
    for(let i=0;i<N;i++){
      const lo=tau*i/N,hi=tau*(i+1)/N
      this.quad(p(a,lo,w),p(a,hi,w),p(b,hi,r),p(b,lo,r),col,v)
    }
  }
  mesh(mat) {
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(this.pos,3))
    geo.setAttribute('paint',new T.Float32BufferAttribute(this.paint,4))
    return new T.Mesh(geo,mat)
  }
}

function silhouette(route){
  const c=document.createElement('canvas')
  c.width=384
  c.height=(route.length+40)*8
  const p=c.getContext('2d')
  p.fillStyle='#000'
  p.fillRect(0,0,c.width,c.height)
  p.translate(192,160)
  p.scale(16,8)
  p.fillStyle=p.strokeStyle='#fff'
  p.lineCap='round'
  const texture=new T.CanvasTexture(c)
  texture.flipY=false
  texture.generateMipmaps=true
  function line(a,b,w,opacity=.65){
    p.globalAlpha=opacity
    p.lineWidth=w
    p.beginPath()
    p.moveTo(...a);p.lineTo(...b)
    p.stroke()
  }
  function shadow(x,s,w,d,strength=.6){
    p.globalAlpha=strength
    p.beginPath();p.ellipse(x,s,w,d,0,0,tau);p.fill()
  }
  return {line,shadow,texture}
}

export function dressShore(root,route,sample,uniforms) {
  const idx=route.index
  let seed=873042+idx*782
  const rand=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
  const range=(a,b)=>a+(b-a)*rand()
  const at=(s,x,y=0)=>{const a=sample(s,x);return[a.x,y,a.z]}
  const blocks=[]
  const mat=new T.ShaderMaterial({uniforms,vertexShader:V,fragmentShader:F,side:T.DoubleSide})
  const ao=silhouette(route)
  uniforms.shade={value:ao.texture}
  uniforms.roadLength={value:route.length+40}
  // Terrain strips are stitched parallel to the world X axis so outside
  // bends cannot fold the ocean. Invert that projection for contact shading.
  function shadowUV(s,p) {
    for(let i=0;i<2;i++){
      const c=sample(s)
      s+=(c.z-p[2])/max(.68,cos(c.a))
    }
    const c=sample(s)
    return [(p[0]-c.x)*max(.68,cos(c.a)),s]
  }
  let out
  function boulder(pos,r,h,col,basalt=false){
    const [x,y,z]=pos
    const count=basalt?6:7
    const heading=rand()*tau
    const ring=Array.from({length:count},(_,i)=>{
      const a=i*tau/count+heading
      return [cos(a)*r*range(.79,1.14),sin(a)*r*range(.78,1.09)]
    })
    let last
    const tip=h*range(-.1,.1)
    for(const [w,e] of (basalt?[[1,-.28],[.98,.85],[.82,1]]:[[1,-.31],[.92,.56],[.46,1]])){
      const row=ring.map(([a,b])=>[x+a*w+tip*e,y+h*(e+range(-.084,.067)),z+b*w])
      if(last)for(let i=0;i<count;i++){
        const j=(i+1)%count
        out.quad(last[i],last[j],row[j],row[i],col,range(.82,1.14)*(e<1?.83:1))
      }
      last=row
    }
    for(let i=0;i<count;i++)out.tri(last[i],last[(i+1)%count],[x+tip,y+h,z],col,1.12)
  }
  function sprig(p,w,n=11){
    for(let i=0;i<n;i++){
      const a=rand()*tau, h=w*range(.34,1.3),b=range(.05,.16)*w
      const x=sin(a),z=cos(a),col=i%3?0x597c3d:0x9aa444
      const l=add(p,h*x*.36+b*z,h*.63,h*z*.36-b*x)
      const r=add(p,h*x*.36-b*z,h*.63,h*z*.36+b*x)
      const end=add(p,h*x*.84,h*range(.45,1.19),h*z*.84)
      out.tri(add(p,-x*.14*w,-.19*w,-z*.14*w),l,r,col,.71)
      out.tri(l,end,r,col,1.1,0,.06,0)
    }
  }
  function palm(s,offset,scale){
    const x=offset, base=at(s,x,-.12)
    const lean=range(.78,1.96)*scale,dz=range(-1.25,1.25)*scale
    const h=max(5.94,range(5.9,7.65)*scale)
    let knot=base
    const shadow=p=>shadowUV(s,add(p,p[1]*.49,0,p[1]*1.86))
    for(let i=1;i<=16;i++) {
      const t=i/16
      const next=add(base,lean*(t+.13*sin(t*5)),t*h,t*dz)
      const w=(.245-.124*t)*scale
      out.rod(knot,next,w,0x956143,w-.018,7,range(.79,1.18))
      out.rod(avg(knot,next,.92),next,w+.01,0x603e31,w+.018,7)
      ao.line(shadow(knot),shadow(next),w*2)
      knot=next
    }
    for(let i=0;i<5;i++)boulder(add(knot,.24*sin(i*1.257),-.06,.24*cos(i*1.257)),.19*scale,.28*scale,0x936b2e)
    for(let i=0;i<13;i++){
      const a=i*2.4+rand()*.21
      const x=sin(a),z=cos(a)
      const tier=i<6?0:i<10?1:2
      const col=[0x577630,0x8f9b37,0x267458,0x4a804b,0x489249][i%5]
      const len=range(2.42,3.8)*scale*(1-tier*.14)
      const lift=range(.31,.52)+tier*.48
      function blade(t,side){
        const half=.14*side*(.14+sin(t*3.)**.6)
        const y=t*lift-.58*t*t-Math.abs(half)*.81
        return add(knot,(x*t+half*z)*len,y*len,(z*t-half*x)*len)
      }
      let mid=knot
      for(let j=1;j<=14;j++){
        const t=j/14, next=blade(t,0)
        const f=.23*t
        for(const sign of [-1,1]){
          const leaf=blade(t,sign*range(.8,1.14))
          const prev=blade((j-1)/14,sign*.91)
          if(rand()>.15)out.tri(mid,prev,leaf,col,range(.81,1.03),f-.016,f-.016,f)
          out.tri(mid,next,leaf,col,range(.86,1.19),f-.016,f,f)
          ao.line(shadow(mid),shadow(leaf),.16,.54)
        }
        mid=next
      }
    }
    ao.shadow(...shadowUV(s,base),1,.69,.64)
    sprig(base,.87*scale)
  }
  function basalt(s,x,r,h){
    const base=at(s,x)
    boulder(base,r,h,0x413b55,true)
    for(let j=0;j<7;j++){
      const a=j*2.4
      boulder(add(base,cos(a)*r*.9,0,sin(a)*r*.94),r*range(.33,.51),h*range(.22,.91),j%2?0x58526a:0x393e4c,true)
    }
    ao.shadow(...shadowUV(s,add(base,0,0,h*.46)),r*1.32,h*.8+r,.78)
  }
  function arch(s) {
    basalt(s,-7.2,2.1,10.4)
    basalt(s,7.1,2.14,9.3)
    const slide=range(-.65,.65)
    const top=range(6.7,8.6)
    for(let i=-6;i<=6;i++){
      const x=i*.89
      const pos=at(s+slide*x*.23,x,top-x*x*.083)
      boulder(pos,range(1.08,1.42),range(2.3,4.),i%2?0x393647:0x55495e,true)
      if(i%3===0) boulder(add(pos,0,2.6,.25),.68,range(1.56,2.8),0x55495e,true)
    }
    for(let x=-7;x<7;x+=1)ao.line([x,s-12+.05*x*x],[x+1,s-12+.05*(x+1)*(x+1)],3.3+.32*sin(x*2.7),.39)
  }
  function shell(s,x) {
    const p=at(s,x,.009),radius=range(.04,.137),a=rand()*tau
    const col=rand()>.42?0xffebcc:0xf78c58
    const top=add(p,0,radius*.46,0)
    for(let i=0;i<10;i++){
      const angle=a+.6283*i
      const r=i%2?radius:radius*.43,q=i%2?radius*.43:radius
      out.tri(top,add(p,r*sin(angle),0,r*cos(angle)),add(p,q*sin(angle+.6283),0,q*cos(angle+.6283)),col,1.1)
    }
  }
  // Wrecks share the same curved, raised sheer as the square riggers offshore.
  function ship(s,x,k,wreck=false) {
    const sign=x>0?1:-1
    const base=at(s,x,wreck?-.85:0)
    const a=sample(s).a+(wreck?range(-.17,.17):range(.57,1.31))
    const roll=wreck?sign*range(.21,.41):.039
    const p=(u,v,z)=>{
      const r=u*cos(roll)-v*sin(roll)
      return add(base,k*(r*cos(a)+z*sin(a)),k*(v*cos(roll)+u*sin(roll)),k*(r*sin(a)-z*cos(a)))
    }
    const timber=0x8b5236,tar=0x492c2a,trim=0xe6a24e,canvas=0xffdb94
    function hull(l,r,f){
      const water=f*.5+max(0.,Math.abs(l)-.57)**2*4.8
      return p(r*(1.67-.013*(f-4)**2)*(1-.91*Math.abs(l)**2.34),water,l*7.9)
    }
    for(const side of [-1,1]) {
      for(let j=0;j<7;j++){
        for(let l=-8;l<8;l++){
          if(wreck&&l>1&&l<=4&&j>3&&rand()>.56)continue
          const t=l/8,u=t+.125
          out.quad(hull(t,side,j),hull(u,side,j),hull(u,side,j+.94),hull(t,side,j+.94),j===6||j===3?trim:j===2?tar:timber,range(.79,1.17))
        }
      }
      for(let i=-7;i<8;i+=2){
        out.rod(hull(i/8,side*1.07,0),hull(i/8,side*1.07,wreck?range(5.5,9):7),.12,tar,.09)
      }
    }
    out.rod(p(0,2.4,6),p(0,5.1,11.8),.16,tar,.074)
    out.rod(p(0,4.78,11),p(0,1.1,6.6),.036,tar)
    for(const z of [-3,2]){
      const h=(z<0?13:10.7)*(wreck&&z>0?.57:1)
      out.rod(p(0,1,z),p(0,h,z),.18,timber,.075)
      out.rod(p(0,h-.3,z),p(0,4,z-4),.036,tar)
      for(const u of [-1,1]){
        for(let i=-1;i<=1;i++)out.rod(p(0,h-2,z),p(u*1.42,3,z+i),.023,tar)
      }
      if(wreck&&z>0) continue
      const flag=p(0,h,z)
      out.tri(flag,p(.42,h-.2,z-2.27),p(.05,h-.97,z),0xb43832,1,0,.24,0)
      for(const local of [0,1]){
        const w=local?3.2:2.27
        const y=h-1.42-local*2.85
        const len=local?3.46:2.36
        out.rod(p(-w-.2,y,z),p(w+.2,y,z),.08,timber,.065)
        const sail=(u,t)=>p(u*w*(1-.15*t),y-t*len+.25*t*u*u,z+.76*sin(t*2.67)*(1-.68*u*u))
        for(let j=-9;j<9;j++){
          const bottom=wreck?range(.58,1.05):1
          if(wreck&&rand()<.136)continue
          for(let m=0;m<4;m++){
            const t=m*.25,v=m===3?bottom:t+.25,left=j/9,right=(j+1)/9
            out.quad(sail(left,t),sail(right,t),sail(right,v),sail(left,v),
              (!local&&j%6===0)?0xb85037:canvas,range(.93,1.02),t*.1,v*.1)
          }
        }
      }
    }
    if(wreck)ao.shadow(...shadowUV(s,base),3.8,9,.68)
    if(x<12)ao.shadow(...shadowUV(s,base),2.4*k,8.*k,.58)
  }
  function raft(s,x){
    const base=at(s,x)
    ao.shadow(...shadowUV(s,add(base,0,0,1.)),2.7,4.2,.53)
    boulder(base,2.52,range(1.7,4.5),0x55435b)
    for(let i=0;i<5;i++){
      const n=range(-4.,4.)
      boulder(add(base,range(-1.7,1.7),0,n),range(.72,2.34),range(.94,3.4),i%2?0x604451:0x564153)
    }
  }
  const landmarks=[
    [[8,-5.45,1.01],[22,-6.69,.88],[28,-5.19,.96],[43,-6.14,1.1]],
    [[7,-5.6,.88]],[[12,-5.35,.96],[24,-6,1.12]],[]
  ]
  const length=route.length
  const gap = s=>idx===3&&(s>268&&s<321||s>539)
  for(let start=0;start<length+60;start+=31){
    out=new Batch()
    const within=s=>s>=start&&s<start+31
    for(const [s,x,size] of landmarks[idx])if(within(s))palm(s,x,size)
    for(let j=0;j<2;j++) {
      const s=start+j*15+range(2,8)
      if(!gap(s)){
        if(idx===3)basalt(s,range(-9.4,-7.2),range(1.68,2.31),range(4.44,11.6))
        else if(idx===2||rand()>.47)raft(s,range(-11,-9))
        if(s>49&&idx!==3&&rand()>(idx===0?.12:.54)) {
          palm(s+range(-1,4),range(-7.3,-4.85),range(.73,1.2))
        }
      }
    }
    for(let j=0;j<32;j++){
      const s=start+rand()*31
      if(gap(s))continue
      const x=range(-8.24,-4.96), size=range(.39,1.31)
      if(idx!==3&&rand()>.3)sprig(at(s,x,(x+4)**2*.024-.055),size)
      else boulder(at(s,x,(x+4)**2*.025),size,size*range(.69,1.56),idx===3?0x524857:0x965c44)
      ao.shadow(...shadowUV(s,add(at(s,x),0,0,.19)),.86*size,1.12*size,.49)
    }
    for(let i=0;i<3;i++){
      const s=start+i*10+range(-1,1)
      if(!gap(s)){
        const spot=at(s,range(-16.5,-13.1),1.2)
        boulder(spot,range(4.,6.1),range(2.1,7.8),idx===3?0x494453:0x7e5952)
        if(idx!==3)for(let j=0;j<5;j++)sprig(add(spot,5.,.66,range(-4.,4.)),range(1.7,2.9),16)
      }
    }
    for(let i=0;i<39;i++) {
      const s=start+rand()*31,x=rand()>.19?range(-4.3,-2.61):range(2.8,4.6)
      if(rand()>.18)shell(s,x)
      else boulder(at(s,x),range(.038,.13),range(.032,.096),0xc48e69)
    }
    for(const s of [28,98,158,222,295,351,409,516])if(within(s)&&!gap(s)){
      if(idx===3)basalt(s,10.6,2.4,5.6)
      else if(idx!==1)raft(s,idx===2?16.:13.6)
    }
    for(const [s,x,size] of [[46,10,.47],[99,20,.85],[175,16,.91],[245,14,.62],[349,18,.69],[426,15,.68],[520,18,.91]]){
      if(within(s)&&idx!==1&&!gap(s)&&idx!==3)ship(s,idx===0&&s===46?15.6:x,size)
    }
    if(idx===1)for(const [s,x] of [[15,-7.9],[28,8.2],[58,-8],[82,8.9],[132,-8],[170,8.5],[193,-9],[225,8],[247,-8],[295,8],[328,-8],[357,8],[385,-8]]) {
      if(within(s))ship(s,x+1.24*Math.sign(x),range(.89,1.07),true)
    }
    if(idx===3)for(const s of [26,88,157,256,355,414,503])if(within(s))arch(s)
    const mesh=out.mesh(mat)
    mesh.visible=false
    root.add(mesh)
    blocks.push({mesh,start})
  }
  const rigs=[]
  if(idx===1){
    const rigsMaterial = new T.ShaderMaterial({
      uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,
      vertexShader:`varying vec2 st;
        void main(){
          st=uv;
          gl_Position=projectionMatrix * viewMatrix * vec4(position,1.);
        }`,
      fragmentShader:`varying vec2 st;
      uniform float clock;
      void main(){
        float x=st.x, s=st.y;
        float z=mod(s,24.);
        float arc=.038*x*x+.145*sin(clock*1.75+s*.53);
        float mask=1.-smoothstep(.15,.23,abs(z-13.+.24*x));
        for(int i=0;i<3;i++){
          float off=float(i)*.27;
          float d=abs(z-6.2-off-(1.2-off*.27)*x+arc);
          mask=max(mask,1.-smoothstep(.03,.094,d));
          d=abs(z-19.2-off+(.91-off*.18)*x+arc);
          mask=max(mask,1.-smoothstep(.037,.087,d));
        }
        mask=max(mask,.87*smoothstep(3.21,3.37,x));
        gl_FragColor=vec4(.155,.06,.215,mask*.44);
      }`
    })
    for(const [a,b] of route.deck){
      const pos=[],uv=[],faces=[]
      for(let s=a;s<=b;s+=.5) {
        const n=pos.length/3
        for(const x of [-3.34,3.34]){
          const c=sample(s,x)
          pos.push(c.x,c.y+.024,c.z)
          uv.push(x,s)
        }
        if(s>a)faces.push(n-2,n-1,n,n-1,n+1,n)
      }
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
      g.setIndex(faces)
      const m=new T.Mesh(g,rigsMaterial)
      root.add(m)
      rigs.push([a,b,m])
    }
  }
  function update(s,time,camera){
    for(const c of blocks)c.mesh.visible=s+116>=c.start&&c.start+45>=s
    for(const [a,b,m] of rigs)m.visible=s+63>=a&&b+10>=s
  }
  return {update,dispose:()=>ao.texture.dispose()}
}
