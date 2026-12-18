import * as T from 'three'
import {floor} from './world.js'

// One point batch carries heavy grains, suspended silt and rising air.
export function createWake(scene) {
  const N=1200
  const p=new T.BufferAttribute(new Float32Array(N*3),3)
  const attr=new T.BufferAttribute(new Float32Array(N*4),4)
  const geom=new T.BufferGeometry()
  geom.setAttribute('position',p)
  geom.setAttribute('traits',attr)
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{screen:{value:720}},
    vertexShader:`
    uniform float screen;
    attribute vec4 traits;
    varying vec4 type;
    void main(){
      type=traits;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      gl_PointSize=clamp(screen*traits.y/gl_Position.w,1.,128.);
    }`,
    fragmentShader:`
    varying vec4 type;
    void main(){
      vec2 uv=gl_PointCoord*2.-1.;
      float r=length(uv);
      if(r>1. || type.x<=0.) discard;
      float alpha=type.x*(1.-smoothstep(.72,1.,r));
      vec3 col=mix(vec3(.44,.237,.105),vec3(1.,.925,.66),type.w);
      if(type.z>1.5){
        col=vec3(.92,1.,1.);
        alpha*=.08+.68*smoothstep(.35,.91,r)+.92*(1.-smoothstep(.08,.38,length(uv+vec2(.36,.43))));
      }else if(type.z>.5) alpha*=.18*(1.-r);
      gl_FragColor=vec4(col,alpha);
      #include <colorspace_fragment>
    }`
  })
  const cloud=new T.Points(geom,mat)
  cloud.frustumCulled=false
  scene.add(cloud)
  const pool=Array.from({length:N},()=>({age:0,life:0}))
  let next=0
  const rand=Math.random
  function scatter(pos,count,bubble=false,speed=1){
    for(let i=0;i<count;i++){
      const type=bubble?2:(rand()<.33?1:0)
      const scale=type===2?.035+rand()*.096:type===1?.21+rand()*.34:.009+rand()*.026
      const a=rand()*6.28,r=(.17+rand()*.43)*speed
      const s=pool[next++%N]
      s.age=0;s.life=.31+rand()*(type===2?1.13:type?.65:.47)
      s.x=pos.x+.04*Math.cos(a);s.y=bubble?pos.y:floor(pos.x,pos.z)+.025;s.z=pos.z+.04*Math.sin(a)
      s.dx=Math.sin(a)*r;s.dz=Math.cos(a)*r
      s.dy=bubble?.44+rand()*.94:(.13+rand()*.57)*speed
      s.size=scale;s.type=type;s.color=type?rand()*.25+.75:rand()
    }
  }
  // A soft flash follows the curvature of the sand instead of cutting through it.
  const ringGeometry=new T.RingGeometry(.81,1,48)
  const fade=new T.InstancedBufferAttribute(new Float32Array(16),1)
  ringGeometry.setAttribute('fade',fade)
  const rings=new T.InstancedMesh(ringGeometry,new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`
      attribute float fade;
      varying float strength;
      void main(){
        strength=fade;
        gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying float strength;
      void main(){
        gl_FragColor=vec4(1.,.96,.79,strength);
      }`
  }),16)
  const o=new T.Object3D()
  const normal=new T.Vector3(),forward=new T.Vector3(0,0,1)
  rings.frustumCulled=false
  scene.add(rings)
  const ripples=[]
  function event(type,pos){
    if(type==='land'){
      if(ripples.length>=16) ripples.shift()
      ripples.push({pos:pos.clone(),age:0})
      scatter(pos,23)
    }
    else if(type==='peel') scatter(pos,3,true,.52)
    else if(type==='eat') scatter(new T.Vector3(0,.68,2.46),22,true)
    else if(type==='escape' || type==='catch') scatter(pos,9,true)
  }
  function update(t,dt,arms,height) {
    for(const arm of arms) if(arm.contact && arm.speed>1.3) {
      const n=Math.min(60,Math.ceil(dt*22*arm.speed))
      scatter(arm.points[48],n,false,.83)
    }
    for(let j=ripples.length-1;j>=0;j--){
      const r=ripples[j]
      if((r.age+=dt)>.29) ripples.splice(j,1)
    }
    rings.count=ripples.length
    ripples.forEach(({age,pos},i)=>{
      const s=age/.29
      const {x,z}=pos
      normal.set(floor(x-.06,z)-floor(x+.06,z),.12,floor(x,z-.06)-floor(x,z+.06)).normalize()
      o.quaternion.setFromUnitVectors(forward,normal)
      o.position.set(x,floor(x,z)+.023,z)
      o.scale.setScalar(.05+.33*Math.sqrt(s))
      o.updateMatrix()
      rings.setMatrixAt(i,o.matrix)
      fade.setX(i,.52*(1-s)*(1-s))
    })
    rings.instanceMatrix.needsUpdate=fade.needsUpdate=true
    let j=0
    for(const s of pool){
      if(s.age>=s.life) continue
      s.age+=dt
      const air=s.type===2, u=Math.min(1,s.age/s.life)
      s.x+=dt*(s.dx+(air?.12*Math.sin(s.age*9):0))
      s.z+=dt*s.dz
      if(!air) s.dy-=dt*(s.type?.59:2.6)
      s.y=Math.max(s.y+s.dy*dt,air?0:floor(s.x,s.z)+.012)
      p.setXYZ(j,s.x,s.y,s.z)
      attr.setXYZW(j++,1-u*u,s.size*(1+u*.36),s.type,s.color)
    }
    geom.setDrawRange(0,j)
    p.needsUpdate=attr.needsUpdate=true
    mat.uniforms.screen.value=height
  }
  return {event,update}
}
