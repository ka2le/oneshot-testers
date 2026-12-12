// Night Shift. Coordinates are playfield units, time is in seconds.
(() => {
  'use strict';
  const W = 640, H = 1060, C = 295, R = 13, DT = 1 / 240;
  const reflect = x => 2 * C - x;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const dist = Math.hypot;
  const tracks = [
    {name:'Bayside Run', shot:'bumper', hint:'Bumpers', gain:50, seconds:46},
    {name:'Neon Pass', shot:'target', hint:'Targets', gain:160, seconds:42},
    {name:'Skyline GP', shot:'ramp', hint:'Ramps', gain:340, seconds:38}
  ];
  const gains = {bumper:15, target:55, ramp:140, spin:30, lane:15};
  const bumpers = [[202,245], [388,245], [295,352]];
  const lanes = [225,295,365];
  const walls = [], posts = [], rubbers = [], banks = [];
  function segment(x,y,X,Y,r,kind='rail',id=0) {
    const dx=X-x, dy=Y-y;
    return {x,y,X,Y,r,kind,id,dx,dy,len:dx*dx+dy*dy,
      minX:Math.min(x,X)-r-R, maxX:Math.max(x,X)+r+R,
      minY:Math.min(y,Y)-r-R, maxY:Math.max(y,Y)+r+R};
  }
  // Both the drawing and collision surfaces are built from the same rails.
  function rail(points,r,kind='rail',id=0){
    rubbers.push({points,r,kind,id});
    for(let i=1;i<points.length;i++) walls.push(segment(...points[i-1],...points[i],r,kind,id));
  }
  for(const s of [0,1]) {
    const x = n => s ? reflect(n) : n;
    const side = pts => pts.map(([a,b])=>[x(a),b]);
    rail(side([[22,840],[22,575],[34,515]]),7);
    rail(side([[34,515],[73,401],[29,286],[26,189],[57,113],[131,60],[C,60]]),7,'back');
    rail(side([[175,404],[134,306],[126,231],[140,169],[190,114],[190,158]]),7,'island');
    rail(side([[23,578],[39,610],[62,636]]),8,'guide');
    rail(side([[69,709],[66,808],[73,833],[94,854],[166,898]]),6,'feed');
    rail(side([[22,836],[48,882],[204,984]]),7,'drain');
    rail(side([[117,707],[117,801],[186,839]]),7,'slingback');
    rail(side([[117,707],[186,839]]),7,'sling',s);
    for(const [a,b,r] of [[117,707,11],[117,801,11],[186,839,11],[69,709,8],
      [62,636,11],[175,404,13],[73,401,11],[190,158,8]]) posts.push([x(a),b,r]);
    for(let n=0;n<3;n++) {
      const t=segment(x(79-13*n),410+37*n,x(69-13*n),439+37*n,7,'target',s*3+n);
      banks.push(t);
      walls.unshift(t);
    }
  }
  for(const a of [260,330]) rail([[a,108],[a,159]],6,'lane');
  rail([[188,60],[402,60]],7,'back');
  const hinge = [165,899], arm=102, rest=.48, up=-.53;
  const flipper = (s,a) => {
    const x=s?reflect(hinge[0]):hinge[0], y=hinge[1];
    return segment(x,y,x+(s?-1:1)*arm*Math.cos(a),y+arm*Math.sin(a),14,'bat',s);
  };

  // Sample cubic rails by arc length. The launch chute and elevated wireforms
  // are separate levels, so a ball can pass over one on the main playfield.
  function path(start,curves) {
    let [x,y]=start, length=0;
    const samples=[{x,y,d:0}];
    for(const [x1,y1,x2,y2,x3,y3] of curves){
      for(let i=1;i<=48;i++){
        const t=i/48, u=1-t, p=samples[samples.length-1];
        const at=(a,b,c,d)=>u*u*u*a+3*u*u*t*b+3*u*t*t*c+t*t*t*d;
        const X=at(x,x1,x2,x3), Y=at(y,y1,y2,y3);
        length+=dist(X-p.x,Y-p.y);
        samples.push({x:X,y:Y,d:length});
      }
      x=x3; y=y3;
    }
    return {samples,length};
  }
  const ramp = path([121,387],[[97,324,74,275,74,211],[74,94,152,42,C,42],
    [438,42,516,94,516,211],[516,302,548,353,548,457],[548,569,545,578,519,633],[498,672,498,705,498,736]]);
  const launch = x=>path([602,902],[[602,664,602,400,602,240],[602,86,506,46,417,46],
    [x+22,46,x,53,x,115]]);
  function ball(x,y,vx=0,vy=0) {
    return {x,y,vx,vy,rail:null,cd:{},trail:[],stuck:0,markX:x,markY:y};
  }
  const freshBats=()=>[0,1].map(s=>({held:false,angle:rest,omega:0,shape:flipper(s,rest)}));
  class Table {
    constructor(event=()=>{}) {this.event=event; this.reset();}
    reset(){
      Object.assign(this,{time:0,state:'ready',number:1,total:3,score:0,balls:[],bats:freshBats(),
        charging:false,charge:0,grid:false,saved:false,save:0,tilt:0,heat:0,nudgeTime:-5,
        gear:1,lights:0,kick:false,targets:0,nitro:0,chain:0,chainTime:0,prev:'',
        stage:0,wins:0,meters:0,rival:0,headStart:0,multi:false,guard:0,pending:[],
        jackpot:0,extra:false,wait:0,flash:{},spin:0,rpm:0,runTime:0});
    }
    get track(){return tracks[this.stage];}
    get sweet(){return this.charge>=.67 && this.charge<=.82;}
    get count(){return this.balls.length+this.pending.length;}
    message(name,points=0,priority=1){this.event('call',{name,points,priority});}
    press(){if(this.state==='ready'){this.charging=true;this.charge=0;}}
    cancel(){this.charging=false;this.charge=0;}
    release(){
      if(!this.charging||this.state!=='ready')return;
      this.state='live';
      this.save=10;
      this.saved=false;
      this.serve(this.charge);
      this.cancel();
    }
    serve(power){
      const lane=power<.42?2:power<.82?1:0;
      const b=ball(602,902);
      b.rail={route:launch(lanes[lane]),d:0,i:1,speed:1380+power*620,launch:true,s:0,power};
      this.balls.push(b);this.grid=true;
      this.event('launch',{power});
      if(power>=.67 && power<=.82) this.message('Skill shot',this.award(2500),2);
    }
    flip(s,on){
      const bat=this.bats[s];
      if(on && !bat.held && !this.tilt && (this.state==='live'||this.state==='ready')){
        this.lights=s?((this.lights<<1)&7)|(this.lights>>2):(this.lights>>1)|((this.lights&1)<<2);
        this.event('flipper',{s});
      }
      bat.held=on;
    }
    nudge(dir=0){
      if(this.state!=='live'||this.tilt||this.time-this.nudgeTime<.24)return;
      this.nudgeTime=this.time;
      this.heat+=1;
      this.event('shake',{dir});
      if(this.heat>2.45){
        this.heat=0; this.tilt=2.6; this.save=0;this.message('Tilt · flippers off',0,3);return;
      }
      if(this.heat>1.5)this.message('Easy on the nudge',0,2);
      for(const b of this.balls)if(!b.rail){
        b.vx+=(dir||Math.sign(C-b.x)||1)*185;
        b.vy-=195;
      }
    }
    award(base,b=null,tag=''){
      if(this.tilt)return 0;
      if(tag){
        if(this.chainTime>0 && this.prev!==tag) this.chain=Math.min(5,this.chain+1);
        else if(this.chainTime<=0)this.chain=1;
        if(this.prev!==tag||!this.chainTime)this.chainTime=4;
        this.prev=tag;
      }
      const value=(base+(tag?250*Math.max(0,this.chain-1):0))*this.gear;
      this.score+=value;
      if(b) this.event('hit',{x:b.x,y:b.y,value,tag,chain:tag?this.chain:0});
      return value;
    }
    distanceFor(shot){
      // Plunges give a rolling start. Full race pace needs a flipper return.
      const distance=this.track.shot===shot?this.track.gain:gains[shot];
      return (this.grid ? Math.ceil(distance*.18) : distance)*(this.nitro>0?2:1);
    }
    drive(shot){
      if(this.multi||this.tilt)return;
      this.meters+=this.distanceFor(shot);
      if(this.meters<1000)return;
      this.meters=1000; this.wins++;
      this.multi=true; this.guard=7;this.jackpot=0;this.headStart=0;this.save=0;
      this.pending=[.65];
      if(this.stage===2)this.pending.push(1.45);
      this.message(this.stage===2?'Triple multiball':'Race won · multiball',this.award(5000),3);
      this.event('win',{});
    }
    endMulti(){
      this.stage=(this.stage+1)%3; this.multi=false;this.rival=0;this.meters=0;this.jackpot=0;
      this.message(this.track.name,0,2);
    }
    drain(){
      this.chain=this.chainTime=this.save=this.tilt=this.heat=this.nitro=0;
      this.gear=1; this.state='between'; this.wait=1.35;
      this.event('drain',{});
      this.message(this.number<this.total?'Ball '+(this.number+1)+' up next':'Finish line',0,3);
    }
    target(b,id){
      if(this.targets & (1<<id))return;
      this.targets|=1<<id;
      this.flash['t'+id]=this.time;
      this.award(550,b,'target');
      this.event('target',{});
      this.drive('target');
      const mask=id<3?7:56;
      if((this.targets & mask)===mask){
        this.targets&=~mask; this.nitro=15;
        this.message('Nitro · double distance',this.award(2000),2);
      }
    }
    lane(b,id){
      this.lights|=1<<id;
      this.event('lane',{id});
      this.award(300,b);this.drive('lane');
      if(this.lights===7){
        this.lights=0;this.gear=Math.min(5,this.gear+1);this.kick=true;
        this.message(this.gear+'× · kickback lit',this.award(1000),2);
      }
    }
    takeRamp(b,s){
      const entry=path([s?reflect(b.x):b.x,b.y],[[s?reflect(b.x):b.x,b.y-5,125,397,121,387]]);
      b.rail={route:entry,d:0,i:1,speed:1350,s,entry:true};
      this.flash['r'+s]=this.time;
      this.event('ramp',{s});
      if(this.multi){
        const fresh=!(this.jackpot & (1<<s));
        this.jackpot|=1<<s;
        const both=this.jackpot===3;
        const pts=this.award(both?20000:fresh?8000:2500,b,'ramp'+s);
        let text=both?'Super jackpot':fresh?'Jackpot':'Switch ramps';
        if(both){
          this.jackpot=0;
          if(!this.extra){this.total++;this.extra=true;text='Super · extra ball';}
        }
        this.message(text,pts,3);
      }else{
        this.message(s?'East ramp':'West ramp',this.award(1600,b,'ramp'+s));
        this.drive('ramp');
      }
    }
    railStep(b,dt){
      const q=b.rail, list=q.route.samples;
      q.d+=dt*q.speed;
      while(q.i<list.length-1 && list[q.i].d<q.d)q.i++;
      const a=list[q.i-1], z=list[q.i], t=Math.min(1,(q.d-a.d)/(z.d-a.d||1));
      b.x=q.s?reflect(a.x+(z.x-a.x)*t):a.x+(z.x-a.x)*t;
      b.y=a.y+(z.y-a.y)*t;
      if(t<1)return;
      if(q.entry){q.route=ramp;q.i=1;q.d=0; q.entry=false;return;}
      b.rail=null; b.stuck=0;
      b.vx=q.launch?(q.power-.5)*95:(q.s?-1:1)*18;
      b.vy=q.launch?360+q.power*150:290;
    }
    readyHit(b,key,delay){
      if(b.cd[key]>this.time)return false;
      b.cd[key]=this.time+delay; this.flash[key]=this.time;return true;
    }
    collide(b,w,bat){
      if(b.x<w.minX||b.x>w.maxX||b.y<w.minY||b.y>w.maxY)return;
      const t=w.len?clamp(((b.x-w.x)*w.dx+(b.y-w.y)*w.dy)/w.len,0,1):0;
      const dx=b.x-w.x-w.dx*t,dy=b.y-w.y-w.dy*t;
      const radius=R+w.r-(bat?4*t:0);
      if(dx*dx+dy*dy>=radius*radius)return;
      const d=dist(dx,dy)||.001, nx=dx/d,ny=dy/d;
      b.x+=nx*(radius-d+.005);b.y+=ny*(radius-d+.005);
      const closing=-(nx*b.vx+ny*b.vy);
      let kick=0, bounce=.57;
      if(bat){
        const normalSpeed=bat.omega*t*(ny*w.dx-nx*w.dy);
        bounce=.28;
        kick=normalSpeed*1.5;
        if(normalSpeed>0 && ny<0)kick=Math.min(1950,480+normalSpeed*1.35);
      }
      if(kick+closing<=0)return;
      if(w.kind==='sling'&&ny<0&&this.readyHit(b,'s'+w.id,.19)&&!this.tilt){
        kick=510;bounce=.65;
        this.award(80,b);this.event('sling',{});
      }else if(w.kind==='target'&&!this.tilt){
        this.target(b,w.id);kick=140;
      }
      const impulse=Math.max(0,closing)*(1+bounce)+kick;
      b.vx+=nx*impulse; b.vy+=ny*impulse;
      if(bat&&kick>0&&ny<0){
        this.grid=false;
        // Late contact at the tip sends a cross-table shot.
        b.vx+=(w.id?-1:1)*(t-.52)*420;
      }
      if(closing>440&&this.readyHit(b,'metal',.12))this.event('clack',{speed:closing});
    }
    circle(b,x,y,r,id){
      const dx=b.x-x,dy=b.y-y,rr=R+r;
      if(dx*dx+dy*dy>=rr*rr)return;
      const d=dist(dx,dy)||.001,nx=dx/d,ny=dy/d;
      b.x=x+nx*(rr+.01);b.y=y+ny*(rr+.01);
      const closing=-(nx*b.vx+ny*b.vy);
      let impulse=Math.max(0,closing)*1.69;
      if(id!==undefined && !this.tilt && this.readyHit(b,'b'+id,.135)){
        impulse=Math.max(0,closing)*1.18+755;
        // A little tangential variation keeps the pop nest from resonating.
        const side=Math.sin(this.time*73)*90;
        b.vx-=ny*side;b.vy+=nx*side;
        this.event('bumper',{id}); this.award(240,b);this.drive('bumper');
      }
      b.vx+=nx*impulse;b.vy+=ny*impulse;
    }
    move(b,dt){
      if(b.rail){this.railStep(b,dt);return;}
      const old=b.y;
      b.vx*=1-.102*dt;
      b.vy=b.vy*(1-.102*dt)+1330*dt;
      const speed=dist(b.vx,b.vy);
      if(speed>2050){b.vx*=2050/speed;b.vy*=2050/speed;}
      b.x+=b.vx*dt; b.y+=b.vy*dt;
      for(const w of walls){
        if(w.kind==='target'&&(this.targets&(1<<w.id)))continue;
        this.collide(b,w);
      }
      for(const [x,y,r] of posts)this.circle(b,x,y,r);
      bumpers.forEach(([x,y],i)=>this.circle(b,x,y,43,i));
      for(const bat of this.bats)this.collide(b,bat.shape,bat);
      // The bat's rubber is slightly thicker than the feed guide. Carry a
      // slow roll over that seam without disturbing a ball cradled on a bat.
      if(b.y>863 && b.y<881 && Math.abs(Math.abs(b.x-C)-130)<9 &&
        Math.abs(b.vx)<78 && Math.abs(b.vy)<100 && this.bats[+(b.x>C)].angle===rest){
        b.vx=b.x<C?85:-85;
      }
      if(!this.tilt){
        if((old-139)*(b.y-139)<=0 && b.x>190 && b.x<400 && this.readyHit(b,'lane',.36))
          this.lane(b,clamp(Math.floor((b.x-190)/70),0,2));
        if((old-255)*(b.y-255)<=0 && Math.abs(b.x-C)<34 && this.readyHit(b,'spin',.34)){
          this.rpm=Math.min(52,12+Math.abs(b.vy)*.032);
          this.award(450,b,'spin'); this.drive('spin');this.event('spin',{});
        }
        if(b.y<405&&old>=405&&b.vy<0&&Math.abs(b.x-C)>121){
          this.takeRamp(b,+(b.x>C));return;
        }
        if(old<790&&b.y>=790&&Math.abs(b.x-C)>232&&this.kick){
          this.kick=false; b.vy=-1270;b.vx=b.x<C?-38:38;
          this.message('Kickback',this.award(750),2);this.event('ramp',{});
        }
        if(old<768&&b.y>=768&&Math.abs(Math.abs(b.x-C)-209)<22&&this.readyHit(b,'inlane',1)){
          this.award(300,b);this.event('lane',{id:1});
        }
      }
      // A held flipper is a deliberate cradle. Free a stalled ball elsewhere.
      if(dist(b.markX-b.x,b.markY-b.y)>32){
        b.markX=b.x;b.markY=b.y;b.stuck=0;
      }else if(b.y<860||!this.bats[+(b.x>C)].held){
        b.stuck+=dt;
        if(b.stuck>2.5){b.vy=-460;b.vx=(b.x<C?1:-1)*145;b.stuck=0;}
      }
    }
    tick(dt=DT){
      this.time+=dt;
      if(this.state==='between'){
        if((this.wait-=dt)<=0){this.number++;this.state=this.number>this.total?'over':'ready';this.number=Math.min(this.number,this.total);}
        return;
      }
      for(const [i,bat] of this.bats.entries()){
        const next=bat.held&&!this.tilt?Math.max(up,bat.angle-dt*14.8):Math.min(rest,bat.angle+dt*9.4);
        bat.omega=(next-bat.angle)/dt*(i?-1:1);
        if(next!==bat.angle)bat.shape=flipper(i,next);
        bat.angle=next;
      }
      if(this.charging)this.charge=Math.min(1,this.charge+dt/.96);
      if(this.state!=='live')return;
      this.runTime+=dt;
      for(const k of ['save','guard','nitro','chainTime','tilt'])this[k]=Math.max(0,this[k]-dt);
      this.heat=Math.max(0,this.heat-dt*.42);
      this.spin+=this.rpm*dt;this.rpm*=1-2.2*dt;
      if(!this.multi){
        this.rival+=1000*dt/this.track.seconds;
        if(this.rival>=1000){
          this.headStart=Math.min(450,this.headStart+150);
          this.meters=this.headStart;this.rival=0;
          this.message('Rematch · +'+this.headStart+' m',0,2);
        }
      }
      if(this.pending.length)this.pending=this.pending.filter(t=>{
        if(t>dt)return true;
        this.serve(.46);return false;
      }).map(t=>t-dt);
      for(const b of this.balls)this.move(b,dt);
      for(let i=0;i<this.balls.length;i++){
        const a=this.balls[i];if(a.rail)continue;
        for(let j=0;j<i;j++){
          const b=this.balls[j];if(b.rail)continue;
          const dx=a.x-b.x,dy=a.y-b.y,d=dist(dx,dy);
          if(d>=2*R||d===0)continue;
          const nx=dx/d,ny=dy/d,v=Math.max(0,(b.vx-a.vx)*nx+(b.vy-a.vy)*ny)*.93;
          a.x+=nx*(R-d/2);b.x-=nx*(R-d/2);
          a.y+=ny*(R-d/2);b.y-=ny*(R-d/2);
          a.vx+=nx*v;b.vx-=nx*v;a.vy+=ny*v;b.vy-=ny*v;
        }
      }
      for(let n=this.balls.length-1;n>=0;n--){
        if(this.balls[n].y<1020)continue;
        this.balls.splice(n,1);
        if(this.multi && this.guard>0&&!this.tilt){
          this.pending.push(.48);this.message('Ball saved');
        }else if(!this.count && this.save>0 && !this.saved){
          this.saved=true;this.save=0;this.pending.push(.55);this.message('Ball saved',0,2);
        }
      }
      if(this.multi&&this.count<=1)this.endMulti();
      if(!this.count)this.drain();
    }
  }
  globalThis.NightShift={Table,W,H,C,R,DT,bumpers,posts,banks,rubbers,lanes,hinge,arm,reflect,ramp,launch,tracks};
})();
