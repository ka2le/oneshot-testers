import * as THREE from 'three'
import { floor } from './world.js'
import { causticGLSL } from './light.js'
import { makeReef } from './reef.js'

// Reproducible across sessions and frame rates, independent of prey behavior.
function tideRandom(){
  let seed=105077
  return ()=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return seed/4294967296
  }
}

function sandGeometry() {
  // Subdivide near the hands more finely than out beyond the reef.
  const g=new THREE.PlaneGeometry(1,1,108,84)
  const p=g.attributes.position
  for(let i=0;i<p.count;i++){
    const u=p.getX(i)*2,v=p.getY(i)+.5
    const x=u*(11+24*u**6)
    const z=5-14*v-38*v**7
    p.setXYZ(i,x,floor(x,z),z)
  }
  g.computeVertexNormals()
  return g
}

function grainTexture(random){
  const n=256, pixels=new Uint8Array(n*n*4)
  for(let i=0;i<pixels.length;i++)pixels[i]=Math.floor(random()*256)
  const tex=new THREE.DataTexture(pixels,n,n)
  tex.magFilter=THREE.LinearFilter
  tex.minFilter=THREE.LinearMipmapLinearFilter
  tex.generateMipmaps=true
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping
  tex.needsUpdate=true
  return tex
}

const varyings=`
  uniform float t;
  varying vec3 wp;
  varying vec3 norm;
  varying float depth;
  #ifdef REEF
    varying vec3 pigment;
    varying float stone;
  #endif
`

const surfaceVertex=varyings+`
  #ifdef REEF
    attribute float bend;
  #endif
  void main(){
    wp=position;
    norm=normal;
    #ifdef REEF
      pigment=color;
      stone=-bend;
      if (bend>0.) {
        wp.xz+=bend*vec2(
            sin(wp.x*.84+wp.z+t*1.27)+.5*cos(3.2*wp.y-t*2.17),
            .77*sin(wp.x*1.8+wp.y*2.1+t*1.1));
      }
    #endif
    vec4 eye=viewMatrix*vec4(wp,1.);
    depth=-eye.z;
    gl_Position=projectionMatrix*eye;
  }
`

const surfaceFragment=varyings+causticGLSL+`
  uniform sampler2D occlusion;
  uniform sampler2D noiseMap;
  const vec3 sun=vec3(-.45932,.82678,-.32152);

  #ifdef REEF
    vec3 surface(float beam){
      vec3 n=normalize(norm)*(gl_FrontFacing?1.:-1.);
      float light=max(dot(n,sun),0.);
      // Skew the detail projection towards the eye to avoid vertical
      // streaks along the steep sides of the two banks.
      vec2 uv=wp.xz+wp.y*(wp.xz-vec2(0.,6.))*.17;
      vec3 m=texture2D(noiseMap,uv*.22).rgb;
      vec3 fleck=texture2D(noiseMap,uv*.032).rgb;
      vec3 shade=mix(vec3(.17,.31,.38),vec3(.39,.55,.68),n.y*.5+.5);
      vec3 albedo=pigment;
      if(stone>.5) {
        vec3 moss=texture2D(noiseMap,uv*.009+vec2(.5,.2)).rgb;
        float stain=moss.r*.55+fleck.g*.31+m.b*.14;
        float growth=smoothstep(.57,.84,stain+n.y*.16);
        albedo=mix(albedo,vec3(.13,.25,.079),growth*.72);
        albedo=mix(albedo,vec3(.44,.239,.14),.57*smoothstep(.71,.81,moss.g*.72+fleck.r*.28));
        float pits=smoothstep(.74,.97,fleck.b*.7+m.r*.3);
        albedo*=(.55+stain*.84)*(.99-.93*pits);
      } else {
        albedo*=1.11;
      }
      vec3 col=albedo*(shade+vec3(.91,.82,.59)*light);
      col*=.44+.56*smoothstep(-.1,.38,wp.y);
      col*=.61+m.g*.29+fleck.r*.42+beam*(.32+.67*light);
      return col;
    }
  #else
    vec3 surface(float beam){
      vec2 p=wp.xz;
      vec2 st=(p+vec2(16.,20.))/32.;
      float shade=texture2D(occlusion,st).r;
      vec4 coarse=texture2D(noiseMap,p*.013);
      vec4 grain=texture2D(noiseMap,p*.54);
      vec4 shell=texture2D(noiseMap,p*.11);
      float bank=smoothstep(1.7,7.8,abs(p.x)+p.y*.45+coarse.g*.67);
      float hollow=smoothstep(4.,15.,-p.y);
      float wave=dot(p,vec2(2.4,11.3)) + 2.45*sin(p.x*1.33+p.y*.53)
                +2.6*sin(p.y*1.38-p.x*.44) + .4*coarse.x;
      float ripple=sin(wave)-.35*cos(wave*2.1)+.14*sin(wave*2.9);
      float lambert=max(dot(normalize(norm),sun),0.);
      vec3 sand=mix(vec3(.625,.484,.304),vec3(.88,.793,.589),coarse.r*.73+shell.r*.27);
      float granular=.69+.31*grain.r+.2*grain.b+.11*shell.b;
      float flecks=1.-.49*smoothstep(.78,.93,shell.g)*smoothstep(.41,.72,coarse.r)*(.56+bank);
      granular*=flecks+.58*smoothstep(.82,.98,shell.b);
      float rd=(.088+.087*coarse.b)*ripple;
      float diffuse=(.19+.83*lambert+rd+beam*.74)*(.92+grain.a*.076);
      vec3 ambient=vec3(.16,.42,.49)*(.86+.14*ripple);
      vec3 lit=mix(ambient,vec3(diffuse),shade*(1.-.67*bank)*(1.-hollow*.72));
      return sand*lit*granular;
    }
  #endif

  void main() {
    float beam=caustic(wp,t);
    vec3 col=surface(beam);
    float sea=smoothstep(6.6,17.,depth);
    col*=mix(vec3(1.),vec3(.04,.77,1.),sea);
    vec3 water=mix(vec3(.016,.497,.57),vec3(.003,.101,.212),smoothstep(8.,22.,depth));
    col=mix(col,water,smoothstep(7.,20.,depth));
    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
  }
`

function shafts(scene,camera,time) {
  // Approximate sunbeams through water in camera space. Refract the bands
  // differently across the bundle so the entire sky doesn't pulse as one.
  const aspect={value:camera.aspect}
  const material=new THREE.ShaderMaterial({
    uniforms:{t:time,aspect},
    vertexShader:`
      varying vec2 coord;
      void main(){
        coord=vec2(position.x,.74*position.y+.26);
        gl_Position=vec4(coord,.5,1.);
      }`,
    fragmentShader:`
      varying vec2 coord;
      uniform float aspect,t;
      void main(){
        vec2 p=coord*vec2(aspect,1.);
        float d=(p.x+1.79)/(2.41-p.y);
        float s=d*15.+.53*sin(t*.4+d*12.);
        float bands=.47+.12*sin(s+t*.23)+.09*sin(2.38*s-t*.15)+.15*cos(3.7*s)+.06*cos(8.7*s+t*.39);
        float source=exp(-length((p-vec2(-.81,1.43))*vec2(.88,1.19)));
        float haze=smoothstep(-.47,1.39,p.y);
        float intensity=source*haze*(.16+bands*.65);
        gl_FragColor=vec4(vec3(.68,1.,.92),intensity);
      }`,
    depthTest:false,depthWrite:false,transparent:true,blending:THREE.AdditiveBlending
  })
  const plane=new THREE.Mesh(new THREE.PlaneGeometry(2,2),material)
  plane.frustumCulled=false
  plane.renderOrder=10
  plane.onBeforeRender=()=>{aspect.value=camera.aspect}
  scene.add(plane)
}

function plankton(scene,time,random) {
  const count=370
  const g=new THREE.BufferGeometry()
  const p=new Float32Array(count*3)
  for(let i=0;i<count;i++){
    p[3*i]=random()*19-9.5
    p[3*i+1]=random()
    p[3*i+2]=random()*15-11
  }
  g.setAttribute('position',new THREE.BufferAttribute(p,3))
  const material=new THREE.ShaderMaterial({
    uniforms:{t:time},
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:`
      uniform float t;
      varying float flash;
      void main(){
        float s=position.y;
        float h=fract(s+t*(.014+.009*cos(position.x)));
        vec3 p=position;
        p.y=h*4.25+.05;
        p.xz+=vec2(.36,.16)*sin(vec2(t*.77+position.z,t*.51+position.x)+s*18.);
        vec4 eye=viewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*eye;
        float radius=mix(12.,28.,s)*clamp(1./-eye.z,.04,.48);
        gl_PointSize=clamp(radius,1.,10.);
        float pulse=sin(t*1.76+position.z*7.);
        flash=(.11+.42*pulse*pulse)*smoothstep(0.,.11,h)*(1.-smoothstep(.88,1.,h));
      }`,
    fragmentShader:`
      varying float flash;
      void main(){
        vec2 q=gl_PointCoord*2.-1.;
        float glow=1.-smoothstep(.09,1.,dot(q,q));
        gl_FragColor=vec4(.9,1.,.86,glow*flash);
      }`
  })
  const dust=new THREE.Points(g,material)
  dust.renderOrder=8
  scene.add(dust)
}

// Shoals keep to the blue water beyond reach. A slight phase lag passes
// turns and quick bursts of speed from the front to the back of each group.
function fry(scene,random) {
  const points=[], colors=[], index=[]
  const profile=[[.46,.013],[.26,.112],[.03,.095],[-.29,.024],[-.49,.117]]
  for(let j=0;j<profile.length;j++){
    const [x,r]=profile[j]
    for(let i=0;i<6;i++) {
      const a=i*Math.PI/3
      const fork=j===4?.095*Math.abs(Math.sin(a)):0
      points.push(x+fork,Math.cos(a)*r,Math.sin(a)*r*(j===4?.13:.71))
      const c=new THREE.Color(j===4?0x23727f:i===0?0x206580:i===1||i===5?0x378994:0x9fe5d6)
      colors.push(c.r,c.g,c.b)
      if(j===profile.length-1)continue
      const u=j*6+i,v=j*6+(i+1)%6
      index.push(u,v,u+6,u+6,v,v+6)
    }
  }
  const geometry=new THREE.BufferGeometry()
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(points,3))
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3))
  geometry.setIndex(index)
  const fish=new THREE.InstancedMesh(geometry,new THREE.MeshBasicMaterial({
    vertexColors:true,side:THREE.DoubleSide
  }),21)
  fish.frustumCulled=false
  fish.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  scene.add(fish)
  const temp=new THREE.Object3D()
  const school=Array.from({length:fish.count},(_,i)=>({
    i, side:i<9?-1:1, phase:random()*6.28,lag:random()*.43,
    x:random()*1.74-.87,y:random()*.49,z:random()*1.44,scale:.32+.16*random()
  }))
  return t=>{
    for(const f of school) {
      const phase=t*.62+f.side*2-f.lag
      const theta=phase+.21*Math.sin(phase*3.4)
      const heading=Math.atan2(-.83*Math.cos(theta),-f.side*1.76*Math.sin(theta))
      const wave=t*12+f.phase
      temp.position.set(f.side*(2.18+1.76*Math.cos(theta))+f.x+.12*Math.sin(wave*.27),
        .43+f.y+.15*Math.sin(theta*3.33)+.037*Math.sin(wave*.56),
        -8.55+f.z+.83*Math.sin(theta))
      temp.rotation.set(.33*Math.sin(wave*.65),heading+.16*Math.sin(wave),.08*Math.sin(wave*.56),'YZX')
      temp.scale.setScalar(f.scale)
      temp.updateMatrix()
      fish.setMatrixAt(f.i,temp.matrix)
    }
    fish.instanceMatrix.needsUpdate=true
  }
}

export function createPool(scene,camera) {
  scene.background=new THREE.Color(0x095976)
  scene.fog=new THREE.Fog(0x096988,8,21)
  const sun=new THREE.DirectionalLight(0xfff5dc,2.15)
  sun.position.set(-5,9,-3.5)
  scene.add(sun,new THREE.HemisphereLight(0xc5efff,0xffd69d,1.65))
  const random=tideRandom()
  const {geometry,occlusion}=makeReef(random)
  const time={value:0}
  const uniforms={t:time,noiseMap:{value:grainTexture(random)},occlusion:{value:occlusion}}
  for(const reef of [false,true]) {
    const mat=new THREE.ShaderMaterial({
      defines:reef?{REEF:1}:{},vertexColors:reef, uniforms,
      vertexShader:surfaceVertex,fragmentShader:surfaceFragment,
      side:reef?THREE.DoubleSide:THREE.FrontSide
    })
    const mesh=new THREE.Mesh(reef?geometry:sandGeometry(),mat)
    // Let foreground meshes reject hidden fragments before shading the sand.
    mesh.renderOrder=reef?50:60
    scene.add(mesh)
  }
  shafts(scene,camera,time)
  plankton(scene,time,random)
  const swim=fry(scene,random)
  return {update(t){time.value=t;swim(t)}}
}

