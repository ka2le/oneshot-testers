/* Table geometry and fixed-step simulation share a 440 × 720 coordinate system. */
(() => {
  const R = 7.2, STEP = 1 / 240, LENGTH = 56;
  const rails = [
    [[18,514],[18,148],[25,98],[42,65],[72,40],[113,24],[165,17],[244,17],[302,26],[345,45],[377,78],[394,118],[394,222]],
    [[392,130],[392,513],[379,551],[343,594],[273,633]],
    [[18,512],[29,550],[66,591],[139,633]],
    [[61,447],[71,492],[122,554],[142,566],[123,522],[61,447]],
    [[352,447],[343,492],[291,554],[271,566],[290,522],[352,447]],
    [[48,414],[48,476],[57,516],[79,550]],
    [[362,414],[362,476],[353,516],[334,550]],
    [[55,285],[57,211],[65,153],[82,108],[107,84]],
    [[350,285],[353,206],[345,153],[328,108],[305,85]],
    [[158,90],[158,112]],[[211,85],[211,106]],[[264,90],[264,112]]
  ];
  const bumpers = [{x:139,y:182,r:25},{x:269,y:182,r:25},{x:204,y:250,r:25}];
  const lanes = [131,185,238];
  const targets = [[69,303,79,320],[83,327,93,344],[97,351,107,368]];
  const flipperX = [139,273], flipperY = 633;
  const turbine = {left:78, right:126, y:395, capacity:6};
  const specimens = [{x:126,y:449}, {x:282,y:440}];
  const huntDuration = 24;
  const vault={x:312,y:340,r:15};
  const vaultWire=[[312,340],[319,302],[337,264],[336,238],[321,224],[307,234],[309,266],[328,300],[350,349],[363,401],[364,451],[355,493]];
  const orbitPath = [[43,289],[37,208],[45,141],[71,85],[117,52],[185,38],[252,40],[310,60],[350,99],[373,163],[374,232],[367,286]];
  const clamp = (x,lo,hi) => Math.min(hi,Math.max(lo,x));
  function pathPoint(points,t) {
    const n=points.length-1, s=clamp(t,0,.999999)*n, i=Math.floor(s), u=s-i;
    const a=points[Math.max(0,i-1)], b=points[i], c=points[i+1], d=points[Math.min(n,i+2)];
    return [0,1].map(k=>.5*((2*b[k])+(-a[k]+c[k])*u+(2*a[k]-5*b[k]+4*c[k]-d[k])*u*u+(-a[k]+3*b[k]-3*c[k]+d[k])*u*u*u));
  }
  function contact(b,ax,ay,bx,by,r,e,sx=0,sy=0) {
    const dx=bx-ax,dy=by-ay;
    const at=clamp(((b.x-ax)*dx+(b.y-ay)*dy)/(dx*dx+dy*dy||1),0,1);
    const px=ax+dx*at,py=ay+dy*at,dist=Math.hypot(b.x-px,b.y-py);
    if(dist>=r+R) return null;
    const nx=dist?(b.x-px)/dist:0,ny=dist?(b.y-py)/dist:-1;
    b.x=px+nx*(r+R+.01); b.y=py+ny*(r+R+.01);
    const speed=-((b.vx-sx)*nx+(b.vy-sy)*ny);
    if(speed<=0) return null;
    b.vx+=(1+e)*speed*nx; b.vy+=(1+e)*speed*ny;
    return {nx,ny,speed,at};
  }
  class Table {
    constructor(event=()=>{},random=Math.random) { this.event=event;this.random=random;this.reset(); }
    reset() {
      Object.assign(this,{score:0,ballNo:1,state:'ready',balls:[],time:0,charge:0,charging:false,chargeTime:0,
        angle:[.46,.46],held:[false,false],multi:1,laneMask:0,dropMask:0,progress:[0,0,0],
        multiball:false,multiGuard:0,kickback:false,vaultBank:0,save:0,saveUsed:false,heat:0,tilt:0,round:0,wait:0,lastNudge:-10,notice:'',noticeUntil:0,
        turbineCharge:0, rotorAngle:0, rotorSpeed:0, huntTime:0, specimensFound:0,
        jackpotMask:0, researchDives:0, superJackpots:0, skillCollected:false,
        lights:{},lastShot:'',lastShotTime:-20,chain:0,shake:0,paused:false,returnState:'ready'});
    }
    message(s) {this.notice=s;this.noticeUntil=this.time+2.7;this.event('message',s);}
    spinTurbine(ball) {
      // Only a driven upstroke charges the generator. Gravity can spin it on the return.
      const turns = clamp(Math.floor(Math.abs(ball.vy) / 210), 1, 4);
      this.rotorSpeed = Math.sign(-ball.vy) * (12 + turns * 6);
      if (!ball.driven || ball.vy > -220) return;
      this.award(turns * 120, ball.x, turbine.y, 'turbine');
      this.event('turbine', turns);
      if (this.huntTime > 0 || this.multiball) return;
      this.turbineCharge = Math.min(turbine.capacity, this.turbineCharge + turns);
      if (this.turbineCharge === turbine.capacity) {
        this.turbineCharge = 0;
        this.huntTime = huntDuration;
        this.specimensFound = 0;
        this.message('Specimen hunt · cross both lit samples');
        this.event('hunt');
      }
    }
    collectSpecimen(index) {
      const bit = 1 << index;
      if (this.huntTime <= 0 || this.multiball || (this.specimensFound & bit)) return;
      const sample = specimens[index];
      this.specimensFound |= bit;
      this.award(900, sample.x, sample.y, 'specimen');
      this.event('specimen', index);
      if (this.specimensFound === 3) {
        this.researchDives++;
        this.award(3200, sample.x, sample.y, 'research');
        this.message('Both specimens recovered!');
        this.huntTime = 0;
        this.event('research');
      } else {
        this.message(index === 0 ? 'Jelly recovered · find the star' : 'Star recovered · find the jelly');
      }
    }
    award(points,x,y,kind) {
      this.score+=points*this.multi;
      this.event('score',{points:points*this.multi,x,y,kind});
    }
    flip(side,down) {
      if(down&&!this.held[side]&&this.state==='play'&&!this.paused&&this.tilt<=0) {
        this.laneMask=side?((this.laneMask<<1)&7)|(this.laneMask>>2):(this.laneMask>>1)|((this.laneMask&1)<<2);
        this.event('flip');
      }
      this.held[side]=down;
    }
    pressLaunch() {
      if(this.paused) return;
      if(this.state==='over')this.reset();
      if(this.state==='ready'&&!this.charging){this.charging=true;this.chargeTime=0;this.charge=0;}
    }
    newBall(x,y,vx,vy) {return {x,y,vx,vy,path:null,driven:false,cool:{},still:0,history:[]};}
    get skillLit() {return !this.skillCollected && this.charge >= .58 && this.charge <= .76;}
    releaseLaunch() {
      if(!this.charging||this.state!=='ready'||this.paused)return;
      const skillShot = this.skillLit;
      const charge=this.charge, x=lanes[charge<.43?2:charge<.79?1:0];
      const b=this.newBall(411,628+36*charge,0,0);
      b.path={points:[[b.x,b.y],[411,411],[411,210],[406,131],[388,81],[350,49],[298,30],[x+36,37],[x+5,57],[x,76]],t:0,duration:1.04-charge*.28,vx:(.5-charge)*42,vy:130+charge*60};
      this.balls=[b];this.charging=false;this.charge=0;this.state='play';
      this.save=this.saveUsed?0:12;
      this.event('launch');
      if(skillShot){this.skillCollected=true;this.award(2500,x,96,'skill');this.message('Skill shot · 2,500 × '+this.multi);}
      else this.message(this.save?'Ball save armed':'Back in play');
    }
    progressHit(i, count = 1) {
      if(this.multiball)return;
      const goals=[8,3,2];
      if(this.progress[i]>=goals[i])return;
      this.progress[i] = Math.min(goals[i], this.progress[i] + count);
      if(this.progress[i]===goals[i]){
        this.award(3500,205,350,'contract');this.message(['Sonar sweep','Wreck salvage','Undertow run'][i]+' complete');this.event('complete');
      }
      if(this.progress.every((v,k)=>v>=goals[k])){
        this.multiball=true;this.jackpotMask=0;this.round++;this.multiGuard=6;
        this.balls.push(this.newBall(85,150,86,110),this.newBall(320,135,-100,130));
        this.award(10000,205,350,'contract');this.message('Leviathan multiball!');this.event('multi');
      }
    }
    shot(kind,x,y) {
      if(this.lastShot!==kind&&this.time-this.lastShotTime<5){
        this.chain=Math.min(4,this.chain+1);this.award(450*this.chain,x,y,'combo');this.message('Shot combo × '+(this.chain+1));
      }else this.chain=0;
      this.lastShot=kind;this.lastShotTime=this.time;
    }
    nudge() {
      if(this.state!=='play'||this.paused||this.tilt>0||this.time-(this.lastNudge??-10)<.24)return;
      this.lastNudge=this.time;this.heat+=1;this.shake=1;
      if(this.heat>2.65){this.tilt=2.2;this.message('Tilt · flippers offline');this.event('tilt');return;}
      this.balls.forEach(b=>{if(!b.path){b.vx+=b.x<206?100:-100;b.vy-=150;}});
      this.event('nudge');if(this.heat>1.6)this.message('Careful · tilt warning');
    }
    step(dt=STEP) {
      if(this.paused)return;
      this.time+=dt;
      if(this.charging){this.chargeTime+=dt;this.charge=(1-Math.cos(Math.min(this.chargeTime,.99)*Math.PI/.99))/2;}
      this.heat=Math.max(0,this.heat-dt*.3);this.tilt=Math.max(0,this.tilt-dt);this.shake=Math.max(0,this.shake-dt*4);
      const old=this.angle.slice();
      for(let i=0;i<2;i++){const a=this.held[i]&&this.tilt<=0?-.55:.46;this.angle[i]+=clamp(a-this.angle[i],-dt*15,dt*9);}
      if(this.state==='settling'){
        if((this.wait-=dt)<=0){this.state=this.returnState;if(this.state==='over')this.event('over');}return;
      }
      if(this.state!=='play')return;
      this.rotorAngle = (this.rotorAngle + this.rotorSpeed * dt) % (2 * Math.PI);
      this.rotorSpeed *= Math.exp(-2.8 * dt);
      if (!this.multiball && this.huntTime > 0) {
        this.huntTime = Math.max(0, this.huntTime - dt);
        if (!this.huntTime) this.message('Survey window closed');
      }
      this.save=Math.max(0,this.save-dt);this.multiGuard=Math.max(0,this.multiGuard-dt);
      for(const b of this.balls){
        if(b.path){const p=b.path;p.t+=dt/p.duration;[b.x,b.y]=pathPoint(p.points,p.t);if(p.t>=1){b.path=null;b.vx=p.vx;b.vy=p.vy;}continue;}
        const px=b.x,py=b.y;b.vy+=665*dt;b.vx*=1-.09*dt;b.vy*=1-.055*dt;
        b.x+=b.vx*dt;b.y+=b.vy*dt;
        for(let j=0;j<rails.length;j++){
          const points=rails[j];
          for(let k=1;k<points.length;k++){
            const h=contact(b,...points[k-1],...points[k],j>=9?2.8:3,j===1||j===2?.35:.64);
            if(!h)continue;
            if((j===3||j===4)&&k===4&&h.speed>45&&!(b.cool.sling>this.time)){
              const spring=122+this.random()*42, scatter=(this.random()-.5)*95;
              b.vx+=h.nx*spring-h.ny*scatter;
              b.vy+=h.ny*spring+h.nx*scatter;
              b.cool.sling=this.time+.18;
              this.lights['s'+j]=this.time;this.award(90,b.x,b.y,'sling');this.event('sling');
            }
          }
        }
        for(let i=0;i<bumpers.length;i++){
          const p=bumpers[i],h=contact(b,p.x,p.y,p.x,p.y,p.r,.8);
          if(!h||(b.cool['p'+i]||0)>this.time)continue;
          const kick=Math.max(0,365-(b.vx*h.nx+b.vy*h.ny));
          b.vx+=h.nx*kick+(this.random()-.5)*95;b.vy+=h.ny*kick;
          b.cool['p'+i]=this.time+.16;this.lights['p'+i]=this.time;
          this.vaultBank=Math.min(5000,this.vaultBank+200);this.award(250,p.x,p.y,'pop');this.event('pop',i);
          if (b.driven || this.progress[0] < 6) this.progressHit(0, b.driven ? 2 : 1);
        }
        for(let i=0;i<3;i++){
          if(this.dropMask&(1<<i))continue;
          const h=contact(b,...targets[i],3,.86);
          if(h&&h.speed>18){this.dropMask|=1<<i;this.award(850,b.x,b.y,'target');this.shot('salvage',b.x,b.y);this.event('target');this.progressHit(1);}
        }
        for(let i=0;i<2;i++){
          const dir=i?-1:1, a=this.angle[i], cx=flipperX[i], ex=dir*LENGTH*Math.cos(a),ey=LENGTH*Math.sin(a);
          const along=clamp(((b.x-cx)*ex+(b.y-flipperY)*ey)/(LENGTH*LENGTH),0,1);
          const omega=(a-old[i])/dt;
          const h=contact(b,cx,flipperY,cx+ex,flipperY+ey,8.5-along*3.1,.24,
            -dir*Math.sin(a)*LENGTH*along*omega,Math.cos(a)*LENGTH*along*omega);
          if(h&&omega<-.5&&b.y<flipperY+ey*along+3&&!(b.cool.flip>this.time)){
            // The heel sends a cross-table shot. Late contact at the tip opens the same-side orbit.
            const theta=dir*(.88-1.42*along), speed=800+along*280;
            b.driven = true;
            b.vx=Math.sin(theta)*speed+.12*b.vx;b.vy=-Math.cos(theta)*speed;b.cool.flip=this.time+.10;
          }
        }
        for (const x of [turbine.left,turbine.right]) {
          contact(b,x,turbine.y,x,turbine.y,3,.62);
        }
        if ((py > turbine.y) !== (b.y > turbine.y)) {
          const crossing = px + (b.x-px) * (turbine.y-py)/(b.y-py);
          if (crossing >= turbine.left && crossing <= turbine.right && !(b.cool.turbine > this.time)) {
            b.cool.turbine = this.time + .22;
            this.spinTurbine(b);
          }
        }
        if (this.huntTime > 0 && !this.multiball) {
          for (let i=0; i<specimens.length; i++) {
            const sample = specimens[i];
            if (Math.hypot(b.x - sample.x, b.y - sample.y) < 19) this.collectSpecimen(i);
          }
        }
        if(py<110&&b.y>=110){
          const i=lanes.findIndex(x=>Math.abs(x-b.x)<22);
          if(i>=0){this.laneMask|=1<<i;this.award(400,b.x,110,'lane');this.event('lane');
            if(this.laneMask===7){this.laneMask=0;this.multi=Math.min(5,this.multi+1);this.kickback=true;this.award(1200,b.x,110,'bonus');this.message('×'+this.multi+' · kickback armed');}}
        }
        if(py<473&&b.y>=473&&(b.x<38||b.x>372)){
          const left=b.x<38;
          if(this.kickback){
            this.kickback=false;b.vy=-755;b.vx=left?74:-74;this.message('Outlane kickback!');this.event('launch');
          }else{
            // The outlane passes below the return rail and empties into the drain trough.
            b.path={points:[[b.x,b.y],[left?34:377,503],[left?46:366,554],[left?68:345,611],[left?98:316,668],[left?132:282,730]],t:0,duration:.72,vx:0,vy:350};
            continue;
          }
        }
        const vaultDistance=Math.hypot(b.x-vault.x,b.y-vault.y);
        if(vaultDistance<vault.r+1&&!(b.cool.vault>this.time)){
          const value=this.vaultBank;
          this.vaultBank=0;
          b.path={points:[[b.x,b.y],[vault.x,vault.y],...vaultWire],t:0,duration:1.55,vx:-65,vy:265};
          b.cool.vault=this.time+2.25;this.lights.vault=this.time;
          this.shot('vault',vault.x,vault.y);
          if(value){this.award(value,vault.x,vault.y,'vault');this.message('Vault collected · '+(value*this.multi).toLocaleString('en-US'));}
          if (this.multiball && this.jackpotMask === 3) {
            this.jackpotMask = 0;
            this.superJackpots++;
            this.award(14000, vault.x, vault.y, 'super');
            this.message('Super jackpot · ' + (14000*this.multi).toLocaleString('en-US'));
            this.event('super');
          }
          this.event('orbit');
        }
        if(py>290&&b.y<=290&&(b.x<54||b.x>350)&&!(b.cool.orbit>this.time)){
          const fromLeft=b.x<54,pts=fromLeft?orbitPath:[...orbitPath].reverse();
          const exitSpeed=clamp(Math.abs(b.vy)*.48,210,455);
          const exitAngle=clamp(Math.abs(b.vx)*.37+25,32,144);
          b.path={points:pts,t:0,duration:clamp(1.02-exitSpeed*.00053,.70,.94),vx:(fromLeft?-1:1)*exitAngle,vy:exitSpeed};
          b.cool.orbit=this.time+1.6;this.shot('orbit',b.x,b.y);
          const bit = fromLeft ? 1 : 2;
          const jackpot = this.multiball && !(this.jackpotMask & bit);
          this.award(jackpot ? 5500 : 1600, b.x, b.y, jackpot ? 'jackpot' : 'orbit');
          this.event('orbit');
          if (jackpot) {
            this.jackpotMask |= bit;
            this.message(this.jackpotMask === 3 ? 'Super jackpot · shoot the vault' :
              (fromLeft ? 'Port jackpot · shoot starboard' : 'Starboard jackpot · shoot port'));
          } else if (!this.multiball) this.progressHit(2);
        }
        const speed=Math.hypot(b.vx,b.vy);if(speed>1250){b.vx*=1250/speed;b.vy*=1250/speed;}
        b.still=speed<25?b.still+dt:0;
        const cradled=this.held.some((v,i)=>v&&Math.abs(b.x-flipperX[i])<69&&Math.abs(b.y-flipperY)<54);
        if(b.still>1.8&&!cradled){b.vy=-260;b.vx=(b.x<206?1:-1)*100;b.still=0;}
      }
      for(let i=0;i<this.balls.length;i++)for(let j=i+1;j<this.balls.length;j++){
        const a=this.balls[i],b=this.balls[j];if(a.path||b.path)continue;
        const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);if(!d||d>=2*R)continue;
        const nx=dx/d,ny=dy/d,over=(2*R-d)/2;
        a.x-=nx*over;a.y-=ny*over;b.x+=nx*over;b.y+=ny*over;
        const v=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny;if(v>0){a.vx-=nx*v*.9;a.vy-=ny*v*.9;b.vx+=nx*v*.9;b.vy+=ny*v*.9;}
      }
      this.balls=this.balls.filter(b=>b.y<722&&b.x>-25&&b.x<470);
      if(this.multiball&&this.multiGuard>0){
        while(this.balls.length<3){
          const fromLeft=this.balls.length%2===0;
          this.balls.push(this.newBall(fromLeft?85:320,136,fromLeft?86:-100,110));
          this.message('Multiball save');
        }
      }
      if(this.multiball&&this.balls.length<=1){this.multiball=false;this.progress=[0,0,0];this.dropMask=0;this.message('Dive contracts reset');}
      if(!this.balls.length){
        this.state='settling';this.wait=1.15;this.returnState='ready';
        const saved=this.save>0&&!this.saveUsed;
        if(saved){this.saveUsed=true;this.message('Ball saved · shoot again');}
        else if(this.ballNo>=3){this.returnState='over';this.message('Dive complete');}
        else {this.ballNo++;this.saveUsed=false;this.multi=1;this.kickback=false;this.message('Next ball ready');}
        if (!saved) {
          this.vaultBank = Math.floor(this.vaultBank/2);
          this.skillCollected = false;
          this.huntTime = 0;
          this.specimensFound = 0;
        }
        this.save=0;this.lastShotTime=-20;this.heat=0;this.tilt=0;this.event('drain');
      }
    }
  }
  const api={Table,turbine,specimens,huntDuration,STEP,R,LENGTH,vault,vaultWire,rails,bumpers,targets,lanes,flipperX,flipperY,pathPoint};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else window.Hadal=api;
})();
