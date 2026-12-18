import * as THREE from 'three'
import { floor } from './world.js'
import { causticGLSL } from './light.js'

const { sin, cos, PI, exp, max, min } = Math
const TAU = 2 * PI
const vec = () => new THREE.Vector3()
const saturate = x => min(1, max(0, x))

// Four tileable fields. Coarse washes organize the chromatophores into
// clusters. Each cell stores its profile so its apparent diameter can change.
let dermis
function pigment() {
  if (dermis) return dermis
  const n = 256
  const data = new Uint8Array(n*n*4)
  let seed = 92
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const lattice = Float32Array.from({ length:n*n }, random)
  function noise(x, y, period) {
    x *= period / n
    y *= period / n
    const ix = x|0, iy = y|0
    x -= ix
    y -= iy
    x *= x*(3-2*x)
    y *= y*(3-2*y)
    const a = (ix+1)%period, b = (iy+1)%period
    return (lattice[ix+n*iy]*(1-x) + lattice[a+n*iy]*x)*(1-y)
      + (lattice[ix+n*b]*(1-x) + lattice[a+n*b]*x)*y
  }
  for(let y=0;y<n;y++) for(let x=0;x<n;x++) {
    const k = 4*(x+y*n)
    data[k] = 255*(.49*noise(x,y,5)+.28*noise(x,y,13)+.15*noise(x,y,25)+.08*noise(x,y,62))
    data[k+3] = 255*random()
  }
  for(let i=0;i<1480;i++) {
    const x=random()*n, y=random()*n
    const pale = i<195
    const radius = pale ? 2+random()**3*9 : 1+random()**2*4.3
    for(let b=Math.floor(y-radius);b<=y+radius;b++) for(let a=Math.floor(x-radius);a<=x+radius;a++) {
      const k = 4*((a&255)+(b&255)*n)+(pale ? 2 : 1)
      const d = ((a-x)**2+(b-y)**2)/(radius*radius)
      data[k] = max(data[k], 255*(1-d))
    }
  }
  dermis = new THREE.DataTexture(data, n, n)
  dermis.wrapS = dermis.wrapT = THREE.RepeatWrapping
  dermis.magFilter = THREE.LinearFilter
  dermis.minFilter = THREE.LinearMipmapLinearFilter
  dermis.generateMipmaps = true
  dermis.needsUpdate = true
  return dermis
}

// The dorsal ridge, belly and chromatophore pulse live in transported
// coordinates. Sunlight and caustics live in the pool's world coordinates.
function skinMaterial(mantle=false, cups=false) {
  return new THREE.ShaderMaterial({
    defines: mantle ? {MANTLE:1} : cups ? {CUPS:1} : {},
    uniforms: {
      time:{value:0}, pulse:{value:10}, dermis:{value:pigment()}
    },
    vertexShader: `
      varying vec3 vWorld, vNormal;
      varying vec2 vUv;
      varying vec4 vState;
      uniform float pulse;
      #ifdef CUPS
        attribute float lip, sand;
      #elif !defined(MANTLE)
        attribute vec4 state;
      #endif
      void main() {
        vec3 p = position, n = normal;
        vUv = uv;
        #ifdef CUPS
          p = (instanceMatrix * vec4(p,1.)).xyz;
          mat3 basis = mat3(instanceMatrix);
          n /= vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2]));
          n = normalize(basis*n);
          // Lips deform against the sand before the raised rim sinks into it.
          p.y += max(0., sand-p.y)*.96;
          vState = vec4(lip,0.,0.,0.);
        #elif !defined(MANTLE)
          vState = state;
        #endif
        vWorld = (modelMatrix*vec4(p,1.)).xyz;
        vNormal = normalize((vec4(normalMatrix*n, 0.) * viewMatrix).xyz);
        #ifdef MANTLE
          vUv = (vWorld.xz + vWorld.y*vec2(.17,.48)) * .69;
          float d = length(vWorld.xz-vec2(0.,2.4));
          float beat = (pulse - d*.13) * 7.;
          vState = vec4(d*.4, .94, exp(-beat*beat),0.);
        #endif
        gl_Position = projectionMatrix*viewMatrix*vec4(vWorld,1.);
      }
    `,
    fragmentShader: `
      uniform sampler2D dermis;
      uniform float time;
      varying vec3 vWorld, vNormal;
      varying vec2 vUv;
      varying vec4 vState;
      ${causticGLSL}
      void main(){
        vec3 n = normalize(vNormal);
        vec3 toEye = normalize(cameraPosition - vWorld);
        vec3 light = normalize(vec3(-.5,.9,-.35));
        float glitter = caustic(vWorld,time);
        float diffuse = max(0.,dot(n,light));
        float facing = clamp(dot(n,toEye),0.,1.);
        float fresnel = pow(1.-facing,3.);
        vec3 halfAngle = normalize(toEye+light);
        float spec = max(0.,dot(n,halfAngle));
        vec3 col;
        #ifdef CUPS
          col = mix(vec3(.33,.053,.044),vec3(1.,.72,.47),vState.x);
          col *= vec3(.54,.55,.59) + diffuse*vec3(.5,.46,.39);
          col += .19*pow(spec,38.);
        #else
          float u = vState.x;
          float dorsal = vState.y;
          float pulse = vState.z;
          float strain = vState.w;
          vec4 detail = texture2D(dermis, vUv*3. + .13);
          vec4 tex = texture2D(dermis, vUv + .024*(detail.rg-.5));
          float phase = u*6.+.62*cos(vUv.x*6.283185);
          #ifndef MANTLE
            // Blend into the same chromatophores as the web where the arms
            // meet. The remainder of the pattern follows the tissue.
            if(u < .045) {
              vec2 web = (vWorld.xz + vWorld.y*vec2(.17,.48)) * .69;
              vec4 extra = texture2D(dermis,web*3.+.13);
              float w = 1.-smoothstep(-.068,.045,u);
              detail = mix(detail,extra,w);
              tex = mix(tex,texture2D(dermis,web+.024*(extra.rg-.5)),w);
              phase = mix(phase,2.4*length(vWorld.xz-vec2(0.,2.4))+.62*cos(web.x*6.283185),w);
            }
          #endif
          float warmth = .5+.5*sin(phase-time*.94+tex.r*2.7);
          float ridge = smoothstep(.34,.75,1.-abs(dorsal-.68)*2.1);
          float patches = smoothstep(.23,.77,tex.r*.82+detail.r*.18);
          float bloom = mix(.38,.74,warmth) + ridge*.09 - pulse*.54;
          float freckles = smoothstep(.94-bloom,1.24-bloom,tex.g);
          float specks = smoothstep(.41,.72,detail.g);
          float cream = smoothstep(.27,.58,tex.b)*smoothstep(.41,.69,tex.r+.08*ridge);
          float ring = smoothstep(.03,.17,tex.b)*(1.-smoothstep(.17,.41,tex.b));
          vec3 ruby = mix(vec3(.255,.008,.024),vec3(.423,.021,.019),warmth);
          vec3 peach = mix(vec3(.87,.094,.046),vec3(.98,.234,.071),warmth);
          col = mix(ruby,peach,patches);
          col *= 1. - (.36*freckles + .21*specks + .19*ring)*(.77+.36*ridge);
          col += vec3(.17,.052,.026)*ridge*patches;
          col = mix(col,vec3(1.,.59,.37),cream*.68);
          col += .34*vec3(.77,.48,.29)*smoothstep(.54,.87,detail.b);
          col += vec3(.34,.157,.082)*pulse;
          col = mix(col,vec3(.97,.077,.014),strain*.49*u);
          float belly = 1.-smoothstep(-.55,-.20,dorsal+.24*(detail.r-.5)+.09*(tex.r-.5));
          col = mix(col,vec3(.94,.33,.204)+.23*(detail.r-.5),belly*.88);
          // Backlit amber rim, cool lateral fill and a wet irregular lobe.
          vec3 ambient = mix(vec3(.33,.25,.32),vec3(.62,.54,.61),.5+.5*n.y);
          col *= ambient + vec3(.59,.58,.52)*diffuse;
          col += vec3(.34,.053,.022)*(.5-.5*dot(n,light))*(1.-facing);
          float shine = .063*pow(spec,11.) + (.052+.23*detail.r)*pow(spec,69.);
          col += vec3(.94,.87,.82)*shine*(.4+tex.a);
          col *= .95+.11*tex.a;
        #endif
        col += vec3(.09,.24,.31)*fresnel;
        col += (col*.69 + vec3(.063,.082,.080))*glitter*(.3+.7*diffuse);
        col = mix(col, vec3(.055,.38,.42), smoothstep(5.,15.,distance(vWorld,cameraPosition))*.27);
        gl_FragColor = vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  })
}

export function createMantleSkin() {
  return skinMaterial(true)
}

function latticeIndices(geo, rows, columns, count) {
  const idx=[]
  for(let k=0;k<count;k++) {
    for(let y=0;y<rows-1;y++) for(let x=0;x<columns-1;x++) {
      const i=(k*rows+y)*columns+x
      idx.push(i,i+1,i+columns,i+columns,i+1,i+columns+1)
    }
  }
  geo.setIndex(idx)
}

function dynamic(geo,key,count,stride,instanced=false) {
  const Attr = instanced ? THREE.InstancedBufferAttribute : THREE.BufferAttribute
  const attr = new Attr(new Float32Array(count*stride),stride)
  attr.setUsage(THREE.DynamicDrawUsage)
  geo.setAttribute(key,attr)
  return attr
}

// Two sculpted ranks share one stem, rolled rim and recessed cup mesh.
function suckerGeometry() {
  const geo=new THREE.BufferGeometry()
  const positions=[], brightness=[]
  const profile=[
    [.70,-.35,.15], [.69,.36,.33], [1,.65,.82], [1,.89,.97],
    [.76,1,1], [.57,.91,.85], [.45,.53,.27], [0,.38,.065]
  ]
  const sides=9
  for(const [r,h,value] of profile) {
    for(let j=0;j<=sides;j++) {
      const a=TAU*j/sides
      positions.push(r*cos(a),r*sin(a),h)
      brightness.push(value)
    }
  }
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3))
  geo.setAttribute('lip',new THREE.Float32BufferAttribute(brightness,1))
  latticeIndices(geo,profile.length,sides+1,1)
  geo.computeVertexNormals()
  const norm=geo.attributes.normal
  for(let i=0;i<profile.length;i++) {
    const k=i*(sides+1)
    const mean=vec().fromBufferAttribute(norm,k).add(vec().fromBufferAttribute(norm,k+sides)).normalize()
    norm.setXYZ(k,mean.x,mean.y,mean.z)
    norm.setXYZ(k+sides,mean.x,mean.y,mean.z)
  }
  return geo
}

// Project the swept outline onto a shared sand receiver. Max coverage keeps
// overlapping loops and steep curls from stacking layers of dark transparency.
function contactShadows(scene) {
  const scale=30, width=14, depth=12
  const w=width*scale, h=depth*scale
  const mask=new Uint8Array(w*h)
  const map=new THREE.DataTexture(mask,w,h,THREE.RedFormat)
  map.magFilter=map.minFilter=THREE.LinearFilter
  const geo=new THREE.PlaneGeometry(width,depth,88,76).rotateX(-PI*.5)
  const p=geo.attributes.position
  for(let i=0;i<p.count;i++) p.setY(i,floor(p.getX(i),p.getZ(i))+.007)
  const shadow=new THREE.Mesh(geo,new THREE.ShaderMaterial({
    uniforms:{cover:{value:map}},
    vertexShader:`
      varying vec2 vUv;
      void main(){
        vUv = uv;
        gl_Position = projectionMatrix*viewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader:`
      varying vec2 vUv;
      uniform sampler2D cover;
      void main(){
        gl_FragColor = vec4(.008,.028,.055,texture2D(cover,vUv).r);
        #include <colorspace_fragment>
      }
    `,
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1
  }))
  shadow.name='Arm shadows'
  shadow.renderOrder=-2
  scene.add(shadow)
  function project(arm) {
    let ax=0,ay=0,ar=0,aa=0
    const {points,radii}=arm
    for(let i=0;i<points.length;i++) {
      const p=points[i], r=radii[i]
      const gap=max(0,p.y-r-floor(p.x,p.z))
      const x=(p.x+.48*gap+7)*scale
      const y=(6-p.z-.36*gap)*scale
      const radius=(r*1.67+.025+.44*gap)*scale
      const alpha=185/(1+gap*(3.25+1.5*gap))
      if(i) {
        // Cover long, straight projections with one capsule. Increase sampling
        // towards the finer tip and preserve changes in shadow softness.
        const dx=x-ax,dy=y-ay,d2=dx*dx+dy*dy
        if(i!==points.length-1 && d2<.35*ar*ar && Math.abs(radius-ar)<.21*ar) continue
        const reach=max(radius,ar)
        const x0=max(0,Math.floor(min(ax,x)-reach)), x1=min(w-1,max(ax,x)+reach)
        const y0=max(0,Math.floor(min(ay,y)-reach)), y1=min(h-1,max(ay,y)+reach)
        const inv=1/(d2+.0001)
        for(let v=y0;v<=y1;v++) {
          const dv=v-ay, line=v*w
          for(let u=x0;u<=x1;u++) {
            const du=u-ax
            const t=saturate((du*dx+dv*dy)*inv)
            const a=du-dx*t, b=dv-dy*t, z=ar+t*(radius-ar)
            const fade=1-(a*a+b*b)/(z*z)
            if(fade>0) {
              const k=line+u
              mask[k]=max(mask[k],(aa+t*(alpha-aa))*fade*fade)
            }
          }
        }
      }
      ax=x;ay=y;ar=radius;aa=alpha
    }
  }
  const base=new Uint8Array(mask.length)
  for(let y=0;y<h;y++) for(let x=0;x<w;x++){
    const u=(x/scale-7.06)/2.07
    const v=(6-y/scale-3.49+.42*u*u)/1.69
    const f=saturate((1-u*u-v*v)*2.8)
    base[y*w+x]=180*f*f*(3-2*f)
  }
  return arms=>{
    mask.set(base)
    for(const arm of arms) project(arm)
    map.needsUpdate=true
  }
}

export function createSkin(scene, arms) {
  const backRows=6
  const segments=arms[0].points.length-1, sides=20, rows=segments+backRows+4, columns=sides+1
  const count=arms.length*rows*columns
  const geo=new THREE.BufferGeometry()
  const pos=dynamic(geo,'position',count,3), norm=dynamic(geo,'normal',count,3)
  const uv=dynamic(geo,'uv',count,2), state=dynamic(geo,'state',count,4)
  latticeIndices(geo,rows,columns,arms.length)
  const body=new THREE.Mesh(geo,skinMaterial())
  body.frustumCulled=false
  body.name='Arms'
  scene.add(body)
  const pairs=28
  const cups=new THREE.InstancedMesh(suckerGeometry(),skinMaterial(false,true),arms.length*pairs*2)
  const sand=dynamic(cups.geometry,'sand',cups.count,1,true)
  cups.name='Suckers'
  cups.frustumCulled=false
  cups.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  scene.add(cups)
  const shadows=contactShadows(scene)
  const tangents=Array.from({length:segments+1},vec)
  const backs=tangents.map(vec), rights=tangents.map(vec)
  const distance=new Float32Array(tangents.length)
  const dorsal=vec(), side=vec(), axis=vec(), n=vec(), center=vec(), temp=vec()
  const frame=new THREE.Matrix4()
  const rotation=new THREE.Quaternion()
  const ds=Array.from({length:columns},(_,k)=>cos(TAU*k/sides))
  const rs=Array.from({length:columns},(_,k)=>sin(TAU*k/sides))
  const ridges=ds.map((d,k)=>1+.019*cos(6*TAU*k/sides)*(.5+.5*d))

  function pose(a,index,t){
    const {i,points,radii}=a
    const sign=i<4?-1:1, phase=t*.94+i*2.39
    for(let j=0;j<=segments;j++) {
      const p=points[j], u=j/segments
      const tangent=tangents[j].subVectors(points[min(segments,j+1)],points[max(0,j-1)]).normalize()
      // The broad root is anchored in a continuous web. Keep it facing back
      // into that web even during a very short and steep inward rake.
      if(j<7) tangent.lerp(temp.set((i-3.5)*.136,-.11,-1).normalize(),(1-j/7)**2).normalize()
      if(tangent.lengthSq()<.5) {
        if(j) tangent.copy(tangents[j-1])
        else tangent.set(0,0,-1)
      }
      if(!j) {
        dorsal.set(0,1,0)
        if(Math.abs(dorsal.dot(tangent))>.97) dorsal.set(0,0,1)
        dorsal.addScaledVector(tangent,-dorsal.dot(tangent)).normalize()
      } else {
        dorsal.applyQuaternion(rotation.setFromUnitVectors(tangents[j-1],tangent))
        distance[j]=distance[j-1]+p.distanceTo(points[j-1])
      }
      // Rotation-minimizing transport avoids the horizon singularity when
      // the tip points straight up. A voluntary twist bares the sucker pads.
      const bend=saturate((a.curl||0)*.62)
      const roll=sign*(.23*sin(phase-u*5.7)+.13+u**3*(1.9*bend+.73*a.lift+.28*sin(phase*1.5))
        +1.4*(a.peel||0)*sin(PI*u)*u+.27*a.load*u*u)
      backs[j].copy(dorsal).applyAxisAngle(tangent,roll)
      rights[j].crossVectors(tangent,backs[j])
    }

    // Keep individual pigment cells attached to the same patch of tissue.
    // Increasing frequency toward the tip follows its shrinking circumference.
    const length=distance[segments], phaseOffset=i*.371
    for(let row=0;row<rows;row++) {
      const j=max(0,min(segments,row-backRows)), u=j/segments
      const p=points[j], r=radii[j]
      const tangent=tangents[j], up=backs[j], right=rights[j]
      const lo=max(0,j-1), hi=min(segments,j+1)
      const slope=(radii[lo]-radii[hi])/max(.001,distance[hi]-distance[lo])
      const end=(row-backRows-j)*PI/(row<backRows ? 2*backRows : 6)
      const along=sin(end), width=end<0?cos(end)**.58:cos(end)
      const y=floor(p.x,p.z)
      const contact=saturate(1-(p.y-r-y)/(r*.38))
      const pulse=exp(-(((a.pulse-u*.295)*10.5)**2))
      const swell=(1+contact*.047+pulse*.029)
      const longitudinal=(1.9+1.62*u)*u+r*end*.72+phaseOffset
      center.copy(p).addScaledVector(tangent,r*along*(end<0?2.16:1))
      if(end<0) center.y-=.135*along*along
      for(let k=0;k<columns;k++){
        const d=ds[k], s=rs[k]
        const v=(index*rows+row)*columns+k
        n.copy(up).multiplyScalar(d).addScaledVector(right,s)
        const w=r*width*swell*ridges[k]
        const px=center.x+w*n.x, pz=center.z+w*n.z, py=center.y+w*n.y
        pos.setXYZ(v,px,py+contact*max(0,y+.004-py)*.95,pz)
        n.multiplyScalar(width).addScaledVector(tangent,slope*width+along*(end<0?.36:1)).normalize()
        norm.setXYZ(v,n.x,n.y,n.z)
        uv.setXY(v,k/sides+phaseOffset,longitudinal)
        state.setXYZW(v,u+min(0,.108*along),d*width,pulse,a.strain)
      }
    }
    for(let pair=0;pair<pairs;pair++) {
      const q=(pair+.55)/pairs
      const u=.065+.906*(1.49*q-.49*q*q)
      const j=Math.floor(u*segments), f=u*segments-j
      axis.lerpVectors(tangents[j],tangents[j+1],f).normalize()
      dorsal.lerpVectors(backs[j],backs[j+1],f).normalize()
      side.crossVectors(axis,dorsal).normalize()
      const r=radii[j]+(radii[j+1]-radii[j])*f
      center.lerpVectors(points[j],points[j+1],f)
      const height=floor(center.x,center.z)
      const squeeze=saturate(1-(center.y-height-r)/(r*.39))
      const cupWide=r*(.357+.053*u+.053*squeeze)
      const cupLong=min(cupWide,.43*length*.906*(1.49-.98*q)/pairs)
      for(let rank=0;rank<2;rank++){
        const dir=rank*2-1, idx=(index*pairs+pair)*2+rank
        n.copy(dorsal).multiplyScalar(-.714).addScaledVector(side,dir*.700)
        temp.crossVectors(n,axis).normalize()
        const depth=r*(.48-.12*squeeze+.06*a.load)
        const base=r*.908
        frame.set(
          axis.x*cupLong,temp.x*cupWide,n.x*depth,center.x+n.x*base,
          axis.y*cupLong,temp.y*cupWide,n.y*depth,center.y+n.y*base,
          axis.z*cupLong,temp.z*cupWide,n.z*depth,center.z+n.z*base,
          0,0,0,1
        )
        cups.setMatrixAt(idx,frame)
        sand.setX(idx,height+.004)
      }
    }
  }
  return {
    update(t) {
      body.material.uniforms.time.value=t
      cups.material.uniforms.time.value=t
      for(let k=0;k<arms.length;k++) pose(arms[k],k,t)
      for(const attr of [pos,norm,state,uv,sand,cups.instanceMatrix]) attr.needsUpdate=true
      shadows(arms)
    }
  }
}
