function aquariumCamera(canvas,camera,reef,onTap,onMove){
  const clamp=THREE.MathUtils.clamp;
  const target=new THREE.Vector3(),eye=new THREE.Vector3(),dragPlane=new THREE.Vector3();
  const pointers=new Map(),homeButton=document.getElementById('homeView');
  let yaw,elevation,radius,wasGesture=false;
  function update(){
    // Pull the camera out along its sightline if a close orbit meets a coral head.
    const direction=eye.set(Math.sin(yaw)*Math.cos(elevation),Math.sin(elevation),Math.cos(yaw)*Math.cos(elevation));
    let distance=radius;
    for(let i=0;i<32;i++){
      camera.position.copy(target).addScaledVector(direction,distance);
      const p=camera.position;
      if(!reef.solids.some(s=>((p.x-s.x)/(s.rx+.37))**2+((p.y-s.y)/(s.ry+.37))**2+((p.z-s.z)/(s.rz+.37))**2<1))break;
      distance+=.23;
    }
    camera.position.y=clamp(camera.position.y,reef.floor(camera.position.x,camera.position.z)+1,8.35);
    camera.lookAt(target);camera.updateMatrixWorld();
  }
  function home(){target.set(0,-1.23,-.8);yaw=0;elevation=.095;radius=canvas.clientWidth<canvas.clientHeight?20:17.2;update();homeButton.hidden=true}
  function moved(){homeButton.hidden=false;onMove();update()}
  function orbit(dx,dy){yaw-=dx*.006;elevation=clamp(elevation+dy*.004,-.08,.88)}
  function zoom(factor){radius=clamp(radius*factor,4.7,29)}
  function pan(dx,dy){
    const units=2*radius*Math.tan(camera.fov*Math.PI/360)/canvas.clientHeight;
    target.addScaledVector(dragPlane.setFromMatrixColumn(camera.matrixWorld,0),-dx*units);
    target.addScaledVector(dragPlane.setFromMatrixColumn(camera.matrixWorld,1),dy*units);
    target.x=clamp(target.x,-8,8);target.y=clamp(target.y,-2.8,2.4);target.z=clamp(target.z,-6.5,5);
  }
  homeButton.onclick=()=>{home();canvas.focus({preventScroll:true})};
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0&&e.button!==2)return;
    if(!pointers.size)wasGesture=false;
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,pan:e.button===2||e.shiftKey});
    canvas.setPointerCapture(e.pointerId);if(pointers.size>1||e.button===2)wasGesture=true;
  });
  canvas.addEventListener('pointermove',e=>{
    const point=pointers.get(e.pointerId);if(!point)return;
    const dx=e.clientX-point.x,dy=e.clientY-point.y;
    if(pointers.size>1){
      const other=[...pointers.values()].find(p=>p!==point);
      const old=Math.hypot(point.x-other.x,point.y-other.y),next=Math.hypot(e.clientX-other.x,e.clientY-other.y);
      if(next>4&&old>4)zoom(old/next);
      pan(dx*.5,dy*.5);
    }else{
      if(!wasGesture && Math.hypot(e.clientX-point.startX,e.clientY-point.startY)<6)return;
      if(point.pan)pan(dx,dy);else orbit(dx,dy);
    }
    point.x=e.clientX;point.y=e.clientY;wasGesture=true;canvas.classList.add('orbiting');moved();
  });
  function release(e,cancelled){
    if(!pointers.has(e.pointerId))return;
    pointers.delete(e.pointerId);
    if(!cancelled&&!wasGesture&&!pointers.size)onTap(e);
    if(!pointers.size)canvas.classList.remove('orbiting');
  }
  canvas.addEventListener('pointerup',e=>release(e,false));canvas.addEventListener('pointercancel',e=>release(e,true));
  canvas.addEventListener('lostpointercapture',e=>release(e,true));
  canvas.addEventListener('wheel',e=>{
    e.preventDefault();zoom(Math.exp(clamp(e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?canvas.clientHeight:1),-180,180)*.0016));moved();
  },{passive:false});
  canvas.addEventListener('keydown',e=>{
    const directions={ArrowLeft:[-11,0],ArrowRight:[11,0],ArrowUp:[0,9],ArrowDown:[0,-9]};
    if(directions[e.key]){const [dx,dy]=directions[e.key];if(e.shiftKey)pan(dx,dy);else orbit(dx,dy)}
    else if(e.key==='+'||e.key==='=')zoom(.91);
    else if(e.key==='-')zoom(1.1);
    else if(e.key==='Home'){e.preventDefault();home();return}
    else return;
    e.preventDefault();moved();
  });
  home();
  return {target,update};
}
