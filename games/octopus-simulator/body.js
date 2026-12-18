import * as T from 'three'
import {createMantleSkin} from './skin.js'

const {sin,cos,PI}=Math
// A low, scalloped web wraps the bases. The lip sits just above the two central roots.
export function makeBody(scene){
  const skin=createMantleSkin()
  const geo=new T.SphereGeometry(1,128,60)
  const p=geo.attributes.position
  for(let k=0;k<p.count;k++){
    const x=p.getX(k),y=p.getY(k),z=p.getZ(k)
    const fold=cos(x*26+sin(z*3)*.65)
    const edge=(-z+1)/2
    p.setXYZ(k,1.75*x*(1+.05*z),.29+.347*y-.047*x*x+.052*fold*edge**3,3.43+z*1.49+.082*fold*edge**3-.42*x*x)
  }
  geo.computeVertexNormals()
  const web=new T.Mesh(geo,skin)
  scene.add(web)
  const lip=new T.Group()
  lip.position.set(0,.633,2.52)
  lip.rotation.x=.25
  scene.add(lip)
  const throat=new T.Mesh(new T.SphereGeometry(1,32,16),new T.MeshStandardMaterial({color:0x391621,roughness:.48}))
  throat.scale.set(.163,.035,.15)
  lip.add(throat)
  const rimGeo=new T.TorusGeometry(.164,.055,12,100)
  rimGeo.rotateX(-PI*.5)
  const v=rimGeo.attributes.position
  for(let j=0;j<v.count;j++){
    const a=Math.atan2(v.getZ(j),v.getX(j))
    const fold=cos(10*a)
    v.setXYZ(j,v.getX(j)*(1+.041*fold),v.getY(j)+.011*fold,v.getZ(j)*(.87+.042*fold))
  }
  rimGeo.computeVertexNormals()
  lip.add(new T.Mesh(rimGeo,skin))
  const beaks=[]
  for(const s of [-1,1]){
    const b=new T.Mesh(new T.SphereGeometry(1,24,16),new T.MeshStandardMaterial({color:0x89382a,roughness:.34}))
    b.scale.set(.103,.037,.054)
    b.rotation.x=-s*.32
    b.position.set(0,.025,s*.065)
    beaks.push(b)
    lip.add(b)
  }
  let bite=4
  function update(t,dt,loaded){
    bite+=dt
    const gasp=Math.exp(-bite*6)*sin(bite*21)
    const breath=.018*sin(t*1.9)+.009*sin(t*3.1)
    web.scale.y=1+breath-.056*gasp
    lip.position.y=.633+.38*breath-.021*gasp
    lip.scale.setScalar(1+breath+.12*loaded-.25*gasp)
    beaks[1].position.z=-(beaks[0].position.z=-.055-.026*loaded+.018*gasp)
    skin.uniforms.time.value=t
    skin.uniforms.pulse.value=bite
  }
  return {update,eat(){bite=0}}
}
