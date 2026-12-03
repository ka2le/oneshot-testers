(() => {
  const {rails,bumpers,targets,lanes,flipperX,flipperY,LENGTH,R}=Hadal;
  const canvas=document.getElementById('field'), ctx=canvas.getContext('2d');
  const plate=document.createElement('canvas'); plate.width=880;plate.height=1440;
  const base=plate.getContext('2d');base.scale(2,2);
  const art=new Image();art.src='playfield.png';
  const ink='#0b262a', mint='#99e7c7', orange='#ff956a', gold='#ffd380';
  function line(g,points,color,width=1,closed=false){
    g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));if(closed)g.closePath();
    g.lineJoin='round';g.lineCap='round';g.strokeStyle=color;g.lineWidth=width;g.stroke();
  }
  function poly(g,points,fill){g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=fill;g.fill();}
  function circle(g,x,y,r,fill,stroke,width=1){g.beginPath();g.arc(x,y,r,0,Math.PI*2);if(fill){g.fillStyle=fill;g.fill();}if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke();}}
  function label(g,s,x,y,n,color,style='bold',family='Consolas,monospace'){
    g.save();g.fillStyle=color;g.font=style+' '+n+'px '+family;g.textAlign='center';g.textBaseline='middle';g.fillText(s,x,y);g.restore();
  }
  function metal(g,points,w=7,accent='#bfd3ba'){
    line(g,points,'#031013',w+5);line(g,points,'#283e3e',w+2);line(g,points,'#6a8278',w);
    line(g,points.map(([x,y])=>[x-.8,y-1.1]),accent,w*.38);line(g,points.map(([x,y])=>[x+.9,y+1.6]),'#344a46',.8);
  }
  function rivet(g,x,y,r=3.1){circle(g,x,y,r,'#203738','#8a9e90',.9);line(g,[[x-r*.45,y+r*.4],[x+r*.45,y-r*.4]],'#a5b7a4',.8);}
  function arrow(g,x,y,angle,c,scale=1){g.save();g.translate(x,y);g.rotate(angle);g.scale(scale,scale);poly(g,[[-7,6],[0,-4],[7,6],[3,6],[0,2],[-3,6]],c);g.restore();}
  function caption(g,s,x,y,angle,c){g.save();g.translate(x,y);g.rotate(angle);const w=s.length*4.8+10;
    g.fillStyle='#061d20e8';g.fillRect(-w/2,-6,w,12);label(g,s,0,.4,8,c);g.restore();}
  function drawBase(){
    const g=base;g.clearRect(0,0,440,720);g.fillStyle='#071e24';g.fillRect(0,0,440,720);
    if(art.complete&&art.naturalWidth)g.drawImage(art,7,9,389,673);
    const shade=g.createLinearGradient(0,0,0,720);shade.addColorStop(0,'#01202263');shade.addColorStop(.4,'#001c210a');shade.addColorStop(.66,'#041b2024');shade.addColorStop(1,'#001015d9');g.fillStyle=shade;g.fillRect(0,0,440,720);
    // Outer orbit plastics enclose the wire run around the bumper nest.
    const orbit=[[42,304],[38,231],[40,177],[48,137],[69,92],[99,64],[139,47],[181,40],[231,40],[273,48],[309,64],[340,92],[361,130],[371,173],[374,232],[370,304]];
    line(g,orbit,'#001013c7',20);line(g,orbit,'#27615f91',15);line(g,orbit,'#76b99f7a',1);
    for(const [x,y,a] of [[41,264,0],[44,155,.17],[76,85,.8],[326,84,-.7],[370,161,-.1],[372,264,0]])arrow(g,x,y,a,mint,.7);
    for(let i=0;i<rails.length;i++){
      if(i===3||i===4)continue;
      metal(g,rails[i],i>=9?5.5:i===7||i===8?5:6.5);
    }
    // Outlane troughs run beneath the inlane guides.
    for(const left of [true,false]){
      const channel=left?[[32,439],[34,503],[46,554],[68,611],[98,668]]:[[378,439],[377,503],[366,554],[345,611],[316,668]];
      line(g,channel,'#092024ad',11);line(g,channel,'#5e716b',.9);
      caption(g,'OUT',left?33:377,457,-Math.PI/2,'#efc1a0');
    }
    // Brushed-steel launch channel and graduated spring housing.
    const chute=g.createLinearGradient(394,0,434,0);['#233c3f','#091a20','#234244','#04181b','#586f64'].forEach((c,i)=>chute.addColorStop(i/4,c));
    g.fillStyle=chute;g.fillRect(397,151,35,558);
    metal(g,[[432,691],[432,145],[426,107],[414,78],[394,47],[355,22],[323,10]],5);
    metal(g,[[392,225],[392,685]],4);
    for(let y=268;y<565;y+=13)line(g,[[425,y],[y%2?421:418,y]],'#a6bbaa8c',1);
    for(let y=337;y<400;y+=15)arrow(g,413,y,0,'#86b4a1',.58);
    g.save();g.translate(413,483);g.rotate(-Math.PI/2);label(g,'P L U N G E R',0,0,8,'#94aaa0');g.restore();
    // Inlane plastics follow the two actual sling faces.
    for(const j of [3,4]){
      const p=rails[j],dir=j===3?1:-1;poly(g,p,'#e1b992');metal(g,p,6,'#efddae');
      const cx=j===3?105:307,lo=dir;
      poly(g,[[cx-34*lo,466],[cx-27*lo,492],[cx+25*lo,550],[cx+13*lo,525]],'#af533b');
      line(g,[[cx-27*lo,477],[cx-23*lo,492],[cx+15*lo,535]],'#fbc68f',1.8);
      for(const [x,y] of [p[0],p[2],p[4]])rivet(g,x,y,2.4);
    }
    targets.forEach(([x,y,ex,ey])=>line(g,[[x-3,y],[ex-3,ey]],'#06191a',12));
    caption(g,'SALVAGE',68,342,1.04,gold);
    caption(g,'UNDERTOW',355,344,-1.34,mint);
    [[49,319],[48,335],[363,315]].forEach(([x,y])=>arrow(g,x,y,0,'#a8e7c1',.57));
    // Twin rails carry a collected vault shot back into the right inlane.
    const wire=Array.from({length:100},(_,i)=>Hadal.pathPoint(Hadal.vaultWire,i/99));
    const left=[],right=[];
    wire.forEach(([x,y],i)=>{
      const prev=wire[Math.max(0,i-1)],next=wire[Math.min(wire.length-1,i+1)];
      const dx=next[0]-prev[0],dy=next[1]-prev[1],length=Math.hypot(dx,dy)||1;
      const nx=-dy/length*5.2,ny=dx/length*5.2;
      left.push([x+nx,y+ny]);right.push([x-nx,y-ny]);
    });
    line(g,wire.map(([x,y])=>[x+2,y+5]),'#00121678',14);
    for(let i=3;i<wire.length;i+=7)line(g,[left[i],right[i]],'#8da89b',2.2);
    metal(g,left,2.1,'#e1e3be');metal(g,right,2.1,'#e1e3be');
    const v=Hadal.vault;
    circle(g,v.x,v.y,18,'#243b38','#adbba1',2);
    circle(g,v.x,v.y,14.4,'#051719','#dfb471',2.4);
    g.save();g.beginPath();g.arc(v.x,v.y,12.2,0,Math.PI*2);g.clip();
    for(let i=-1;i<4;i++)line(g,[[v.x-14,v.y+i*5+4],[v.x+14,v.y+i*5-7]],'#284142',1.8);
    g.restore();
    caption(g,'VAULT',v.x,v.y+23,0,gold);
    // Printed playfield logo sits below the octopus, clear of the standing targets.
    g.save();g.translate(205,516);g.rotate(-.07);g.textAlign='center';g.textBaseline='middle';
    g.font='italic 800 43px Drift, Impact, sans-serif';g.lineJoin='round';
    g.strokeStyle='#082327';g.lineWidth=6;g.strokeText('HADAL DRIFT',0,0);g.fillStyle='#eddfb3';g.fillText('HADAL DRIFT',0,0);
    line(g,[[-78,20],[-44,20]],'#d88960',1);line(g,[[44,20],[78,20]],'#d88960',1);
    label(g,'D E E P   S E A',0,21,8,'#d7c698');g.restore();
    for(let i=0;i<3;i++){const x=lanes[i];circle(g,x,95,11,'#102e30','#537777',1);label(g,String.fromCharCode(65+i),x,96,12,'#bfd0b6');}
    // Drain apron covers the chute below the flippers.
    poly(g,[[4,575],[76,637],[155,669],[177,682],[236,682],[261,664],[339,633],[390,577],[390,714],[4,714]],'#10292c');
    line(g,[[4,578],[76,640],[156,672],[177,685],[236,685],[262,667],[339,636],[390,580]],'#889c8f',3);
    for(let j=0;j<20;j++){line(g,[[13+j*3,663],[38+j*3,688]],'#47635c',1);line(g,[[301+j*3,688],[326+j*3,663]],'#47635c',1);}
    label(g,'B A L L   S A V E',205,696,8.2,'#b4c6b6');
    [21,378].forEach(x=>rivet(g,x,699,3.8));
  }
  art.onload=drawBase;document.fonts.ready.then(drawBase);drawBase();
  function bumper(g,p,i,hit){
    const{x,y}=p;circle(g,x+1,y+5,31,'#031113ce');circle(g,x,y,30,'#203837','#aec1a6',2);
    circle(g,x,y,26.8,'#deaa7a','#543b30',2);
    for(let j=0;j<16;j++){const a=j*Math.PI/8;line(g,[[x+25*Math.cos(a),y+25*Math.sin(a)],[x+27.7*Math.cos(a),y+27.7*Math.sin(a)]],'#583a30',1.6);}
    const shine=g.createRadialGradient(x-6,y-9,1,x,y,24);shine.addColorStop(0,hit>.1?'#fff5b4':'#ffc194');shine.addColorStop(.62,'#ed8656');shine.addColorStop(1,'#86442f');
    circle(g,x,y,22.7,shine,'#382f29',1.8);circle(g,x,y,18.3,null,'#f8c393',1);
    circle(g,x,y,10.3,null,'#87432e',1.3);circle(g,x,y,6,null,'#87432e',1.4);circle(g,x,y,2,'#87432e');
    line(g,[[x,y],[x+8,y-8]],'#87432e',1.7);
    if(hit>0){g.globalAlpha=hit*.75;circle(g,x,y,31+(1-hit)*12,null,'#ffc794',2);g.globalAlpha=1;}
  }
  const violet = '#d1b3ff';
  function researchHardware(g,t) {
    const {left,right,y,capacity} = Hadal.turbine;
    const middle = (left+right)/2;
    for (const x of [left,right]) {
      circle(g,x,y+3,4.5,'#07181c');
      circle(g,x,y,4,'#748e87','#d8dfc8',1);
      rivet(g,x,y,2);
    }
    line(g,[[left,y],[right,y]],'#aab6ab',2);
    g.save();g.translate(middle,y);
    const blade = 2+Math.abs(Math.cos(t.rotorAngle)) * 6;
    g.fillStyle='#192e36';g.fillRect(-18,-blade,36,blade*2);
    line(g,[[-18,-blade],[18,-blade]],'#e4dbff',1.8);
    for(let i=-14;i<=10;i+=8)line(g,[[i,-blade+1],[i+5,blade-1]],violet,2.4);
    g.restore();
    caption(g,'TURBINE',middle,y+17,0,'#e1d3f6');
    for(let i=0;i<capacity;i++){
      circle(g,middle+(i-(capacity-1)/2)*5,y+26,1.8,
        i<t.turbineCharge||t.huntTime>0?violet:'#454856','#968ba5',.7);
    }

    Hadal.specimens.forEach((s,i)=>{
      const found=(t.specimensFound & (1<<i))!==0;
      const lit=t.huntTime>0&&!t.multiball&&!found;
      const light=lit?'#eee0ff':found&&t.huntTime>0?'#99afab':'#b89dc6';
      g.save();g.translate(s.x,s.y);
      if(lit){
        const halo=g.createRadialGradient(0,0,9,0,0,25);
        halo.addColorStop(0,'#c89af887');halo.addColorStop(1,'#b68cf000');
        circle(g,0,0,25,halo);
      }
      circle(g,0,0,13,'#15222be6',light,1.5);
      if(i===0){
        g.beginPath();g.arc(0,0,6,Math.PI,0);g.closePath();g.fillStyle=light;g.fill();
        for(const x of [-4,0,4])line(g,[[x,2],[x-1,4],[x,7]],light,1.4);
      }else{
        const points=Array.from({length:10},(_,k)=>{
          const a=k*Math.PI/5-Math.PI/2,r=k%2?3:8;return [Math.cos(a)*r,Math.sin(a)*r];
        });
        poly(g,points,light);
      }
      if(lit){
        arrow(g,0,21,0,violet,.68);
        g.beginPath();g.arc(0,0,16,-Math.PI/2,-Math.PI/2+Math.PI*2*t.huntTime/Hadal.huntDuration);
        g.strokeStyle=violet;g.lineWidth=1.8;g.stroke();
      }
      g.restore();
    });
  }
  function flipper(g,cx,a,dir){
    g.save();g.translate(cx,flipperY);g.scale(dir,1);g.rotate(a);
    function shape(dy,fill,stroke){g.beginPath();g.moveTo(0,-9+dy);g.lineTo(LENGTH,-5.7+dy);g.arc(LENGTH,dy,5.7,-Math.PI/2,Math.PI/2);g.lineTo(0,9+dy);g.arc(0,dy,9,Math.PI/2,Math.PI*1.5);g.closePath();g.fillStyle=fill;g.fill();g.strokeStyle=stroke;g.lineWidth=1.5;g.stroke();}
    shape(3.2,'#061414','#071518');shape(0,'#df8055','#ffbd8b');
    line(g,[[0,-4],[LENGTH-2,-2.4]],'#fce0a7',3);rivet(g,0,0,3.9);g.restore();
  }
  function ball(g,x,y){
    circle(g,x+1.3,y+3,R+1,'#001014aa');const c=g.createRadialGradient(x-2.8,y-3.5,.4,x,y,R);
    c.addColorStop(0,'#ffffff');c.addColorStop(.24,'#fcfff3');c.addColorStop(.42,'#b5cbc7');c.addColorStop(.54,'#48606a');c.addColorStop(.82,'#879a9a');c.addColorStop(1,'#e4e6cc');circle(g,x,y,R,c,'#112524',.7);
  }
  const scope=document.getElementById('scope'),sc=scope.getContext('2d');
  function radar(table){
    const w=scope.width,h=scope.height,x=w/2,y=h*.53,r=h*.415;
    sc.fillStyle='#0a1e20';sc.fillRect(0,0,w,h);
    for(let i=12;i<w;i+=22)for(let j=12;j<h;j+=22){sc.fillStyle='#39544b';sc.fillRect(i,j,1.5,1.5);}
    sc.save();sc.translate(x,y);
    for(let i=1;i<=4;i++)circle(sc,0,0,r*i/4,null,i===4?'#4c7467':'#294a43',1.5);
    line(sc,[[-r-12,0],[r+12,0]],'#3a5d50',1.4);line(sc,[[0,-r-6],[0,r+6]],'#3a5d50',1.4);
    for(let i=0;i<60;i++){let a=i*Math.PI/30;line(sc,[[Math.cos(a)*(r-3),Math.sin(a)*(r-3)],[Math.cos(a)*(r+(i%5===0?5:0)),Math.sin(a)*(r+(i%5===0?5:0))]],'#577d68',1);}
    const sweep=table.time*.8-.6;
    for(let i=0;i<27;i++){sc.beginPath();sc.moveTo(0,0);sc.arc(0,0,r-1,sweep-(i+1)*.025,sweep-i*.025);sc.fillStyle='rgba(113,225,172,'+(.18*(1-i/27))+')';sc.fill();}
    line(sc,[[0,0],[r*Math.cos(sweep),r*Math.sin(sweep)]],'#8bcba5',1.9);
    const point=(bx,by)=>[(bx-206)*.37,(by-350)*.27];
    bumpers.forEach(p=>{const [px,py]=point(p.x,p.y);circle(sc,px,py,3.5,'#87c4a2');circle(sc,px,py,8,null,'#456654',1);});
    table.balls.forEach(b=>{const [px,py]=point(b.x,b.y);circle(sc,px,py,5,orange);});
    sc.restore();label(sc,'N',x,12,15,'#91aa96');label(sc,'W',x-r-24,y,14,'#68897c');label(sc,'E',x+r+24,y,14,'#68897c');
  }
  const effects=[];
  function fx(data){
    const sameHit=effects.find(e=>e.age===0&&Math.hypot(e.x-data.x,e.y-data.y)<14);
    if(sameHit){sameHit.points+=data.points;return;}
    effects.push({...data,age:0});
    if(effects.length>20)effects.shift();
  }
  function frame(t,dt){
    const g=ctx;g.setTransform(2,0,0,2,0,0);g.save();if(t.shake>0)g.translate(Math.sin(t.time*100)*t.shake*2,0);
    g.drawImage(plate,0,0,440,720);
    lanes.forEach((x,i)=>{if(t.laneMask&(1<<i)){circle(g,x,95,10,'#b9edc3');label(g,String.fromCharCode(65+i),x,96,12,ink);}});
    for(let i=0;i<3;i++)bumper(g,bumpers[i],i,Math.max(0,1-(t.time-(t.lights['p'+i]??-10))*4));
    targets.forEach((p,i)=>{const a=[[p[0],p[1]],[p[2],p[3]]],on=!(t.dropMask&(1<<i));line(g,a,'#192625',9);line(g,a,on?'#dca44b':'#534c34',6);if(on)line(g,a.map(([x,y])=>[x+1.2,y-.8]),'#ffe1a0',2);});
    for(const x of [33,377])arrow(g,x,479,t.kickback?0:Math.PI,t.kickback?mint:'#e8a175',.64);
    researchHardware(g,t);
    const vault=Hadal.vault;
    if(t.multiball){
      [40,370].forEach((x,i)=>{
        if(!(t.jackpotMask & (1<<i))){
          arrow(g,x,282,0,gold,1);
          caption(g,'JP',x,301,0,gold);
        }
      });
      if(t.jackpotMask===3){
        circle(g,vault.x,vault.y,20,null,gold,2.6);
        caption(g,'SUPER',vault.x,vault.y-26,0,gold);
      }
    }
    circle(g,vault.x,vault.y+1,3.8,t.vaultBank>=5000?gold:t.vaultBank?'#84c2a4':'#3e5b55');
    label(g,t.vaultBank.toLocaleString('en-US'),vault.x,vault.y+36,9,'#ffdea4');
    for(let i=0;i<2;i++)flipper(g,flipperX[i],t.angle[i],i?-1:1);
    [0,1,2].forEach((i)=>{const x=181+i*24,y=572+(i===1?8:0),c=[orange,gold,mint][i];circle(g,x,y,7.4,'#132b2c','#a0ac8d',1);
      circle(g,x,y,4.7,t.progress[i]>=[8,3,2][i]?c:'#426059',c,.9);});
    circle(g,158,696,2.5,t.save>0?mint:'#48645c');
    const springTop=639+(t.charging?t.charge*36:0);g.fillStyle='#142a2c';g.fillRect(400,635,23,72);
    for(let i=0;i<8;i++){const yy=springTop+(702-springTop)*i/8;line(g,[[404,yy+3],[420,yy-2]],'#b2ba9e',2.2);}
    metal(g,[[403,springTop],[420,springTop]],6);
    if(t.state==='ready')ball(g,411,springTop-11);
    for(const b of t.balls){if(!t.paused){b.history.push([b.x,b.y]);if(b.history.length>6)b.history.shift();}
      b.history.forEach(([x,y],i)=>circle(g,x,y,1+i*.7,'rgba(215,245,219,'+(.025*i)+')'));ball(g,b.x,b.y);}
    for(let i=effects.length-1;i>=0;i--){const e=effects[i];if(!t.paused)e.age+=dt;if(e.age>.7){effects.splice(i,1);continue;}
      g.globalAlpha=1-e.age/.7;g.shadowColor='#081619';g.shadowBlur=3;label(g,'+'+e.points.toLocaleString('en-US'),e.x,e.y-16-e.age*23,12,'#fff2ca');g.shadowBlur=0;g.globalAlpha=1;}
    g.restore();if(scope.offsetWidth)radar(t);
  }
  window.HadalView={frame,fx,clear(){effects.length=0;}};
})();
