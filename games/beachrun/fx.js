import * as T from './vendor/three.module.min.js'
import {paint,place,Carving,random} from './carving.js'
import {clamp,ease} from './track.js'

// Reflect in damp sand by intersecting the eye-to-mirrored-vertex ray
// with the wet surface. This shares the actor's current skeletal pose.
export function reflections(scene){
  const pool=[]
  const mirror=source=>{
    const twin=source.clone()
    const plane={value:0},clock={value:0}
    const mat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.31,color:0x87718b,depthWrite:false,side:T.BackSide})
    mat.onBeforeCompile=shader=>{
      shader.uniforms.level=plane;shader.uniforms.clock=clock
      shader.vertexShader='uniform float level,clock; varying float mir;\n'+shader.vertexShader.replace('#include <project_vertex>',`
        vec3 wp=(modelMatrix*vec4(transformed,1.)).xyz;
        mir=max(wp.y-level,0.);
        wp.y=level-mir;
        float frac=(cameraPosition.y-level-.016)/max(.1,cameraPosition.y-wp.y);
        vec3 ip=mix(cameraPosition,wp,frac);
        ip.x+=.025*mir*sin(ip.z*28.+clock*4.);
        vec4 mvPosition=viewMatrix*vec4(ip,1.);
        gl_Position=projectionMatrix*mvPosition;`)
      shader.fragmentShader='varying float mir;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        diffuseColor.a*=max(.05,1.-mir*.32)*(.88+.12*sin(gl_FragCoord.y*2.7));
        #include <opaque_fragment>`)
    }
    twin.frustumCulled=false;twin.material=mat;twin.matrixAutoUpdate=false
    twin.renderOrder=-2
    scene.add(twin)
    pool.push({source,twin,clock,plane})
    return twin
  }
  function update(time,level,moisture){
    for(const {source,twin,clock,plane} of pool){
      if(!twin.visible)continue
      clock.value=time;plane.value=level
      source.updateWorldMatrix(true,false)
      twin.matrix.copy(source.matrixWorld)
      twin.matrixWorldNeedsUpdate=true
      twin.material.opacity=moisture*.53
    }
  }
  return {mirror,update}
}
function wildlife(scene,p,sample){
  const birds=[],crabs=[]
  const rand=random(508)
  const gull=new Carving().ball(0xffefd7,0,0,0,.108,.13,.29)
    .ball(0xfff9df,0,.145,.2,.11,.11,.117).rod(0xe28832,[0,.14,.27],[0,.12,.43],.052,.008).mesh()
  const wing=new Carving().tri(0xf1dfd0,[0,0,-.14],[.42,.09,-.25],[0,0,.14])
    .tri(0xf1dfd0,[.42,.09,-.25],[.42,.12,0],[0,0,.14])
    .tri(0x443650,[.42,.09,-.25],[.77,-.06,-.2],[.42,.12,0]).mesh()
  function flock(s,n,sea){
    for(let i=0;i<n;i++){
      const b=gull.clone(),x=sea?4+i*.58:-2.7+i*.49
      const wings=[wing.clone(),wing.clone()]
      wings[1].scale.x=-1
      b.add(...wings);scene.add(b)
      b.rotation.y=Math.PI
      if(sea){
        b.scale.setScalar(1.46)
        b.add(new Carving().rod(0xffb637,[0,.13,.28],[0,.08,.62],.066,.022).mesh())
      }
      birds.push({b,x,s:s+rand()*2,sea,wings})
    }
  }
  for(const e of p.events)if(e.kind==='boom')flock(e.s-2,4,false)
  if(p.route.index===2){
    flock(62,5,true);flock(236,4,true);flock(370,5,true)
    const hermit=new Carving().ball(0xfe7a40,0,.08,0,.14,.08,.093).ball(0xffca94,0,.162,0,.14,.14,.14)
    for(const d of [-1,1])for(let i=-1;i<=1;i++)hermit.rod(0xdc4b32,[0,.104,i*.045],[d*.231,.014,i*.062],.029,.012)
    const h=hermit.mesh()
    for(let i=0;i<36;i++){
      const mesh=h.clone()
      scene.add(mesh);crabs.push({mesh,x:(rand()-.5)*5.5,s:rand()*455})
    }
  }
  return (s,t)=>{
    for(const {b,x,s:a,sea,wings} of birds){
      const u=(a-s)/p.speed
      b.visible=u<3.6&&u>-.86
      if(!b.visible)continue
      const f=sea?1:ease((2.3-u+.095*x)/2.65)
      place(b,sample(a+f*7,sea?x+Math.sin(u*1.6):x-f*5),.13+(sea?.66+.18*Math.cos(t*2+x):f*5.2))
      b.rotation.y+=Math.PI+(sea?0:.72)
      wings[0].rotation.z=wings[1].rotation.z=f?Math.sin(t*(sea?4:14)+x*3)*.74*f:-.41
    }
    for(const {mesh,x,s:a} of crabs){
      const d=a-s
      mesh.visible=d<11&&d>-6
      if(mesh.visible)place(mesh,sample(a,x+Math.sign(x)*ease((3-d)/6)*1.6),.037*Math.abs(Math.sin(t*21)))
    }
  }
}

export function effects(scene,p,sample,coast){
  const birdUpdate=wildlife(scene,p,sample)
  const radial=paint(64,64,c=>{
    const g=c.createRadialGradient(32,32,1,32,32,32)
    g.addColorStop(0,'#2c1234');g.addColorStop(.4,'#371531c7');g.addColorStop(1,'#39204700')
    c.fillStyle=g;c.fillRect(0,0,64,64)
  })
  const foot=paint(64,128,c=>{
    function dot(x,y,a,b){c.beginPath();c.ellipse(x,y,a,b,0,0,7);c.fill()}
    c.fillStyle='#542531'
    dot(31,43,23,20);dot(27,98,17,22);dot(19,69,11,30)
    for(let i=0;i<5;i++)dot(9+i*11,16-(i>1?6:0),4+i*.4,5+i*.35)
  })
  // One draw for all shadows and slide cuts, one for all footprints.
  function stamps(n,map){
    const g=new T.PlaneGeometry(),a=new T.InstancedBufferAttribute(new Float32Array(n),1)
    g.setAttribute('intensity',a)
    const m=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,side:T.DoubleSide})
    m.forceSinglePass=true
    m.onBeforeCompile=shader=>{
      shader.vertexShader='attribute float intensity; varying float pressure;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n pressure = intensity;')
      shader.fragmentShader='varying float pressure;\n'+shader.fragmentShader.replace('#include <opaque_fragment>','diffuseColor.a *= pressure;\n#include <opaque_fragment>')
    }
    const batch=new T.InstancedMesh(g,m,n)
    batch.frustumCulled=false
    scene.add(batch)
    return list=>{
      let i=0
      for(const o of list)if(o.visible&&o.opacity>0){
        o.updateMatrix()
        batch.setMatrixAt(i,o.matrix)
        a.setX(i++,o.opacity)
      }
      batch.count=i;batch.instanceMatrix.needsUpdate=true;a.needsUpdate=true
    }
  }
  function pool(n){
    return Array.from({length:n},()=>{
      const f=new T.Object3D()
      f.rotation.order='YXZ'
      f.visible=false
      return f
    })
  }
  const shadePool=pool(36),prints=pool(16),grooves=pool(84)
  const dark=[...shadePool,...grooves],marks=[...prints,...grooves]
  const shadows=stamps(dark.length,radial),feet=stamps(prints.length,foot)
  let count=0,pi=0,gi=0
  function spot(o,s,x,w,h,opacity){
    place(o,sample(s,x),.019);o.rotation.x=-Math.PI/2
    o.rotation.x+=Math.atan2(sample(s+.1).y-sample(s-.1).y,.2)
    o.visible=true;o.scale.set(w,h,1);o.opacity=opacity
  }
  function shade(s,x,w,h,opacity){
    if(count<shadePool.length)spot(shadePool[count++],s,x,w,h,opacity)
  }
  const max=340
  const spray=new T.InstancedMesh(new T.OctahedronGeometry(),new T.MeshBasicMaterial(),max)
  spray.frustumCulled=false;scene.add(spray)
  const temp=new T.Object3D(),color=new T.Color(),drops=Array.from({length:max},()=>({age:1}))
  let di=0
  const rand=random(121)
  function burst(s,x,height,n,kind,wet=1){
    const a=sample(s,x)
    for(let i=0;i<n;i++){
      const d=drops[di++%max],glint=kind==='shine',big=kind==='crab',slide=kind==='slide',fine=rand()<wet
      const speed=(big?4:slide?1.9:1)*(rand()+.32)
      Object.assign(d,{x:a.x+(rand()-.5)*(big?1.5:.21),y:a.y+height,z:a.z,
        vx:(rand()-.5)*speed*3.1,vy:(glint?1:big?3.7:slide?2.45:1.75)*rand()+.4,vz:rand()*speed+(glint?-1:.32),
        age:0,duration:(glint?.56:big?.84:.365)*(.65+.45*rand()),size:(glint?.067:big?.072:fine?.035:.024)*(.5+rand()),
        color:glint?(i%2?0xffce39:0xfffee1):fine?(i%3?0xffe6bf:0xfffdee):[0x884735,0xd99050,0xffdb94,0x743c36][i%4]})
    }
  }
  function contact(type,e){
    const x=p.x+(type==='step'?e*.115:0),s=p.s+(type==='step'?.54:0),wet=coast.wet(s,x)
    if(type==='take'){burst(e.s,e.lane*2,e.y??.95,e.kind==='relic'?40:10,'shine');return}
    if(type==='groove'){
      for(const d of [-1,1]){
        if(!sample(s,x).y){
          const o=grooves[gi++%grooves.length]
          spot(o,s,x+d*.19,.16,.52,.62)
          o.userData={s,x}
        }
        burst(s,x+d*.26,.08,7,'slide',wet)
      }
    }else if(type==='step'||type==='land'||type==='jump'){
      if(sample(s,x).y)return
      const o=prints[pi++%prints.length]
      spot(o,s,x,.157,.316,.58);o.userData={s,x}
      if(e===1)o.scale.x*=-1
      burst(s,x,.036,type==='step'?12:28,'step',wet)
    }
  }
  const splashes=p.events.filter(e=>['shift','plant','claw'].includes(e.kind))
  function update(s,t,dt){
    for(let i=count;i<shadePool.length;i++)shadePool[i].visible=false
    count=0
    birdUpdate(s,t)
    for(const o of marks){
      if(!o.visible)continue
      const {x,s:a}=o.userData
      o.opacity=clamp(1-(s-a)*(.094+.053*coast.wet(a,x)))*.54
      if(s-a>9)o.visible=false
    }
    shadows(dark);feet(prints)
    for(const e of splashes){
      const eta=(e.s-s)/p.speed
      if(eta>2.6||eta<1.17)continue
      if(e.kind==='shift'&&eta<2.45&&eta>1.3)burst(e.s,e.lane*2*(1-2*ease((2.45-eta)/1.15)),.088,Math.ceil(dt*140),'crab')
      if(!e.splash&&eta<(e.kind==='shift'?1.31:e.kind==='claw'?2.29:1.52)){
        e.splash=true
        burst(e.s,e.kind==='claw'?2:e.lane*(e.kind==='shift'?-2:2),.03,76,'crab')
      }
    }
    let i=0
    for(const d of drops){
      if(d.age>=d.duration||!d.duration)continue
      d.age+=dt;d.vy-=9*dt
      d.x+=d.vx*dt;d.y+=d.vy*dt;d.z+=d.vz*dt
      temp.position.set(d.x,d.y,d.z)
      const size=d.size*clamp((1-d.age/d.duration)*2.5)
      temp.scale.set(size*.73,size,size*.69)
      temp.rotation.set(d.age*4,i,d.age*11+i)
      temp.updateMatrix()
      spray.setMatrixAt(i,temp.matrix);spray.setColorAt(i++,color.set(d.color))
    }
    spray.count=i;spray.instanceMatrix.needsUpdate=true
    if(i)spray.instanceColor.needsUpdate=true
  }
  return {update,shade,contact,burst}
}
