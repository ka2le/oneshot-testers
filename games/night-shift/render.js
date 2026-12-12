(() => {
  'use strict';
  const {W,H,C,R,bumpers,rubbers,banks,posts,lanes,ramp,reflect,launch,arm}=NightShift;
  const pink='#ff1662', cyan='#13eafa', amber='#ffb31e', ink='#05081b', white='#f6fdff';
  const tau=Math.PI*2;
  const field=document.querySelector('#field'), ctx=field.getContext('2d');
  const base=document.createElement('canvas'), staticCtx=base.getContext('2d');
  // Keep the cabinet artwork on a separate high resolution surface. Only
  // transparent moving parts need to be painted on each animation frame.
  base.setAttribute('aria-hidden','true');
  base.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
  field.before(base);
  field.style.position='relative';
  base.width=W*2;base.height=H*2;
  let scale=2;
  const resize=()=>{
    scale=Math.min(2,Math.max(1,Math.ceil(field.clientWidth*devicePixelRatio*1.35/W*4)/4));
    field.width=W*scale;field.height=H*scale;
  };
  new ResizeObserver(resize).observe(field);
  let g=staticCtx;
  g.scale(2,2);
  const art=new Image(), logo=new Image();
  art.src='drift.webp';logo.src='title.webp';
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  function path(points){
    g.beginPath();for(const [x,y] of points)g.lineTo(x,y);
  }
  function line(points,color,w=1){
    path(points);g.strokeStyle=color;g.lineWidth=w;g.stroke();
  }
  function fill(color){g.fillStyle=color;g.fill();}
  function poly(points,color){path(points);g.closePath();fill(color);}
  function rect(x,y,w,h,col,r=0){g.beginPath();g.roundRect(x,y,w,h,r);fill(col);}
  function circle(x,y,r,col){
    g.beginPath();g.arc(x,y,r,0,tau);fill(col);
  }
  function ring(x,y,r,col,w=1,a=0,b=tau){
    g.beginPath();g.arc(x,y,r,a,b);g.strokeStyle=col;g.lineWidth=w;g.stroke();
  }
  function gradient(grad,colors){
    colors.forEach((v,i)=>grad.addColorStop(i/(colors.length-1),v));return grad;
  }
  const linear=(x,y,X,Y,...colors)=>gradient(g.createLinearGradient(x,y,X,Y),colors);
  const radial=(x,y,r,...colors)=>gradient(g.createRadialGradient(x,y,0,x,y,r),colors);
  const metal=(x,y,X,Y)=>linear(x,y,X,Y,'#333859','#bed1eb','#ffffff','#7a8baa','#20263f','#090c1d','#a0b7cb','#495273');
  function halo(x,y,r,color,a=.6){
    g.save();g.globalCompositeOperation='lighter';g.globalAlpha*=a;
    circle(x,y,r,radial(x,y,r,color,color+'40',color+'00'));g.restore();
  }
  const glow=(c,r)=>{g.shadowColor=c;g.shadowBlur=r*scale;};
  function mark(text,x,y,size,c=white,width=220){
    g.fillStyle=c;g.textAlign='center';g.textBaseline='middle';
    g.font='italic 800 '+size+'px Race, Impact, sans-serif';g.fillText(text,x,y,width);
  }
  function local(x,y,a,f){
    g.save();g.translate(x,y);if(a)g.rotate(a);f();g.restore();
  }
  function screw(x,y,r=6){
    circle(x,y+1,r+1,ink);circle(x,y,r,metal(x-r,y-r,x+r,y+r));circle(x,y,r*.58,'#20253a');
    line([[x-r*.45,y+r*.25],[x+r*.45,y-r*.25]],'#131428',r*.31);
    line([[x-r*.42,y+r*.39],[x+r*.48,y-r*.11]],'#8f95b7',r*.13);
  }
  function bolt(x,y,size,c){
    local(x,y,0,()=>{
      g.scale(size/24,size/24);
      poly([[0,-12],[10,-12],[2,-3],[9,-3],[-7,13],[-3,2],[-10,2]],c);
    });
  }
  function chevron(x,y,a,w,c){
    local(x,y,a,()=>poly([[-w,0],[0,-w*.61],[w,0],[w,w*.49],[0,-w*.1],[-w,w*.49]],c));
  }
  function checker(x,y,n,m,w,col){
    for(let i=0;i<n;i++)for(let j=0;j<m;j++)if((i+j)%2===0)rect(x+w*i,y+w*j,w+.25,w+.25,col);
  }
  function chrome(points,width,accent){
    g.save();g.translate(1,5);glow('#000015',8);line(points,'#010516d9',width+5);g.restore();
    line(points,ink,width+4);line(points,'#596885',width);line(points,'#adc7e6',width-3);
    line(points,'#191933',width-5);
    if(accent){g.save();glow(accent,8);line(points,accent,width-7);g.restore();line(points,'#ffffffaa',1.8);}
    g.save();g.translate(-1,-width/2+2);line(points,'#f8faff96',1.3);g.restore();
  }
  function frame(){
    rect(0,0,W,H,'#080d21');
    if(art.naturalWidth)g.drawImage(art,17,1,556,1050);
    rect(0,0,570,1060,linear(0,0,0,1050,'#03062313','#03053a42','#05092533','#02031612','#05021d66'));
    rect(0,0,570,1060,linear(0,0,570,0,'#0b092588','#0b092500','#0b092500','#0b092500','#0b092588'));
    // Cast metal frame, recessed glass and the right-hand shooter channel.
    for(const s of [0,1]){
      g.save();if(s){g.translate(W,0);g.scale(-1,1);}
      rect(0,0,18,H,linear(0,0,18,0,'#151931','#576184','#20223a','#101429','#536483','#151728','#070b18'));
      rect(4,23,2,1004,linear(0,0,0,H,'#445979','#242d48','#9fb0d2','#15192e','#435077'));
      for(let y of [62,540,949])screw(10,y,5);
      g.restore();
    }
    for(const y of [0,H-15])rect(0,y,W,15,linear(0,y,0,y+15,'#525e77','#1e2137','#121325','#3f445c','#0c1124'));
    for(let x of [17,W-17])for(let y of [13,1047])screw(x,y,7);
    rect(570,217,54,820,linear(570,0,624,0,'#060a16','#1a2039','#09091e','#0f1730','#020516'));
    for(let y=333;y<855;y+=33){
      for(const x of [580,615])rect(x,y,4,22,'#202c4a',2);
    }
    for(let y=262;y<480;y+=37)chevron(601,y,0,11,'#385177');
    const chute=launch(365).samples.filter(p=>p.y<256).map(p=>[p.x,p.y]);
    line(chute,'#131a36',42);
    line(chute.map(([x,y])=>[x+20,y-16]),'#8795b6',4);
    g.setLineDash([12,12]);line(chute,'#bdc9ff60',2);g.setLineDash([]);
    chrome([[568,227],[568,870]],14);
    rect(576,878,48,150,ink,8);
    rect(580,997,41,38,metal(580,0,621,0),6);
    rect(584,1001,33,30,'#610f36',5);rect(587,1003,27,19,pink,5);
    halo(601,1011,23,pink,.43);
    for(let y=1007;y<=1017;y+=5)line([[592,y],[610,y]],'#5a172e',2);
  }
  function wireform(){
    // Two separate wire outlines follow the tangent of the raised track.
    const apex=ramp.samples.findIndex(p=>p.x===C);
    const left=ramp.samples.slice(0,apex+1);
    const samples=[...left,...left.slice(0,-1).reverse().map(({x,y})=>({x:reflect(x),y}))];
    const offset=d=>samples.map((p,i)=>{
      const a=samples[Math.max(0,i-1)], b=samples[Math.min(i+1,samples.length-1)];
      const l=Math.hypot(b.x-a.x,b.y-a.y);
      return [p.x+(b.y-a.y)/l*d,p.y-(b.x-a.x)/l*d];
    });
    const main=offset(0),steel=[offset(-23),offset(23)];
    const hue=linear(76,0,514,0,cyan,'#2388ff','#b68aff','#ff36a6',pink);
    g.save();glow('#020316',8);line(main,'#080b1fe0',54);g.restore();
    line(main,'#323752',44);line(main,'#151932',41);
    line(main,hue,36);line(main,'#0a0c27dc',34);
    g.setLineDash([13,15]);line(main,'#aac8ed8c',2.4);g.setLineDash([]);
    const inside=offset(19),outside=offset(-19);
    for(let i=4;i<main.length;i+=9)line([inside[i],outside[i]],'#c8ddff33',2.2);
    for(const wire of steel){
      line(wire,'#080b1d',10);line(wire,'#8294ba',7.4);line(wire,'#262445',5.5);
      g.save();glow('#408bff',8);line(wire,hue,4.7);g.restore();
      line(wire,'#efffffbb',1.8);
    }
    for(const s of [0,1]){
      const hue=s?pink:cyan;
      const x=n=>s?reflect(n):n;
      const a=s?.34:-.34;
      // Narrow raised return, open in the middle to show the switches below.
      const returnLine=ramp.samples.slice(apex+48).map(p=>[x(reflect(p.x)),p.y]);
      line(returnLine,'#0d15363d',34);
      for(const d of [-17,17]){
        const wire=returnLine.map(([X,Y])=>[X+d,Y]);
        line(wire,'#080c20',6);line(wire,'#647292',4);line(wire,'#e2efff',1.45);
      }
      for(let j=12;j<returnLine.length-4;j+=24){
        const [X,Y]=returnLine[j];
        line([[X-17,Y],[X+17,Y]],'#7391c355',3);
        for(const d of [-17,17])circle(X+d,Y,3.8,hue);
      }
      for(let n=0;n<3;n++)chevron(x(124+n*7),402+n*21,a,16,hue);
      local(x(91),317,a,()=>{
        rect(-33,-13,66,26,'#01061b',5);rect(-32,-12,64,24,hue,4);rect(-30,-10,60,20,ink,3);
        mark(s?'EAST':'WEST',0,1,17,white,53);
        for(let xp of [-38,38])screw(xp,0,5);
      });
      // Striped bridge at each ramp entrance.
      local(x(111),369,a,()=>{
        checker(-18,-6,6,2,6,'#ebfaff');
      });
      local(x(62),197,0,()=>{
        for(let n=-2;n<=2;n++)chevron(10,n*21,0,11,hue);
      });
      for(const [a,b] of [[43,167],[110,119],[153,64],[199,29],[26,287]]){
        circle(x(a),b,5,hue);circle(x(a),b,2.4,white);halo(x(a),b,15,hue);
      }
    }
  }
  function apron(){
    for(const s of [0,1]){
      g.save();if(s){g.translate(590,0);g.scale(-1,1);}
      poly([[16,858],[53,902],[185,989],[295,989],[295,1043],[16,1043]],linear(0,902,0,1043,'#334163','#13162e','#080c1a'));
      line([[19,881],[42,910],[151,979]],'#6c7f9e',3);
      line([[19,897],[42,926],[129,981]],pink,5);
      for(let y=977;y<1034;y+=11) {
        line([[40,y],[103,y]],'#444966',7);line([[40,y-2],[103,y-2]],'#040618',7);
      }
      screw(30,1029);screw(58,954);
      g.restore();
    }
  }
  function sling(s){
    const c=s?pink:cyan;
    g.save();if(s){g.translate(590,0);g.scale(-1,1);}
    const pts=[[117,707],[186,839],[117,801],[117,707]];
    line(pts,ink,22);line(pts,'#c7cdef',17);line(pts,'#252440',14);
    glow(c,10);line(pts,c,8);g.shadowBlur=0;line(pts,white,2.5);
    poly(pts,linear(115,760,162,734,'#182042','#212054','#263596','#fb1958'));
    g.save();g.clip();g.translate(110,736);g.rotate(-.43);
    rect(-24,16,76,15,'#ff1757');rect(-24,34,76,4,'#ffbd4f');
    checker(-8,50,6,3,8,'#fafcff');g.restore();
    line([[114,715],[114,793],[176,826]],'#fff9',2);
    g.restore();
  }
  function board(){
    const activeScale=scale;scale=2;
    g=staticCtx;g.lineJoin=g.lineCap='round';frame();
    for(const s of [0,1]){
      g.save();if(s){g.translate(590,0);g.scale(-1,1);}
      poly([[20,285],[70,401],[29,525],[20,584]],'#101427');
      poly([[22,577],[62,636],[23,617]],'#27314c');
      poly([[19,114],[39,62],[94,20],[23,20]],'#202845');
      for(let n=0;n<4;n++)line([[25,46+n*11],[46+n*10,26]],'#080920',5);
      poly([[31,483],[48,416],[31,366]],'#ba2054');
      for(let n=0;n<3;n++)chevron(92,730+21*n,Math.PI,10,s?pink:cyan);
      for(let n=0;n<10;n++)line([[30,672+12*n],[53,672+12*n]],'#9297d01f',5);
      for(let n=0;n<3;n++)chevron(44,739+19*n,0,8,'#9b4866');
      g.restore();
    }
    apron();
    for(const w of rubbers){
      if(['sling','slingback','back'].includes(w.kind))continue;
      chrome(w.points,w.r*2,['island','feed','guide'].includes(w.kind)?(w.points[0][0]<C?cyan:pink):null);
    }
    wireform();
    for(const s of [0,1])sling(s);
    for(const [x,y,r] of posts){
      circle(x+1,y+4,r+2,'#030615b0');circle(x,y,r+1,ink);
      circle(x,y,r,metal(x-r,y-r,x+r,y+r));circle(x,y,r-2,x>C?'#f5245e':'#167eb3');
      circle(x,y,r-4,'#171c3a');screw(x,y,r*.52);
    }
    for(const [x,y] of bumpers){
      circle(x+2,y+7,49,'#030418ba');
      for(let a=0;a<tau-.1;a+=tau/12)ring(x,y,50,'#ffffffb0',3,a,a+.26);
    }
    // Spinner bracket and odometer surrounds.
    line([[263,255],[327,255]],'#040617',12);line([[263,255],[327,255]],'#bed5ef',5);
    screw(265,255,5);screw(325,255,5);
    for(let s of [0,1])local(s?470:120,914,s?-.54:.54,()=>{
      checker(-54,-10,12,2,9,'#929ccba1');
    });
    rect(186,664,218,49,ink,20);
    for(let i=0;i<5;i++){
      const x=C+(i-2)*43;circle(x,688,21,metal(x-12,670,x+16,704));circle(x,688,19,ink);
    }
    if(logo.naturalWidth)g.drawImage(logo,215,736,160,80);
    rect(226,839,138,29,metal(226,830,227,870),15);rect(229,842,132,23,ink,13);
    for(const a of [-1,1])for(let n=0;n<3;n++)chevron(C+a*(85+n*18),853,-a*Math.PI/2,10,'#7c85a8');
    scale=activeScale;
  }
  function pop(x,y,i,flash,featured){
    const c=[cyan,pink,'#ff9920'][i];
    local(x,y,0,()=>{
      if(flash>0)g.scale(1+flash*.085,1+flash*.085);
      circle(0,0,46,metal(-32,-29,32,36));
      circle(0,0,43,'#0e1028');
      ring(0,0,40,c,4);
      ring(0,0,38,'#fffeee',1.8);
      halo(0,0,72,c,featured?.5:.23);
      circle(0,0,34,metal(0,-38,0,30));
      circle(0,0,31,'#15142b');
      for(let j=0;j<12;j++){
        const a=tau*j/12;
        ring(0,0,28,j%3===0?white:c,5,a,a+.34);
      }
      circle(0,0,22,radial(-6,-9,30,c,c,'#100d2e'));
      circle(0,0,19,'#110f2ac7');
      bolt(0,0,29,white);
      ring(0,0,41,'#ffffffd0',3,3.54,4.88);
      if(flash)halo(0,0,80,white,flash);
    });
  }
  function bat(shape,side){
    const {x,y,dx,dy}=shape;
    local(x,y,Math.atan2(dy,dx),()=>{
      const contour=()=>{
        g.beginPath();g.arc(0,0,15,Math.PI/2,Math.PI*1.5);g.arc(arm,0,10,-Math.PI/2,Math.PI/2);g.closePath();
      };
      g.save();g.translate(0,side?-6:6);contour();fill('#030818bf');g.restore();
      contour();fill('#ff1158');g.strokeStyle='#830b37';g.lineWidth=2;g.stroke();
      g.save();g.scale(.985,.69);contour();fill(linear(0,-15,0,15,'#919fb8',white,'#fffbf6','#8c9bbb'));
      g.restore();
      for(let n=0;n<3;n++)poly([[17+n*10,-6],[24+n*10,-6],[19+n*10,6],[12+n*10,6]],n===0?'#14214a':n===1?'#059add':'#e8104e');
      screw(0,0,8);
    });
  }
  function sphere(x,y){
    circle(x+2,y+5,R+2,'#020416aa');
    circle(x,y,R+1,'#22233c');
    circle(x,y,R,linear(x-4,y-R,x+4,y+R,'#ecffff','#c9ecfc','#fff','#536b91','#10112a','#526fac','#fff'));
    circle(x,y,R,radial(x-4,y-6,21,'#ffffff88','#ffffff00','#07123e66','#a8f3ff88'));
    ring(x,y,R-1,'#fff',1.6,2.8,5.25);
    ring(x,y,R-2,'#fb89a7',1.4,.3,1.44);
    circle(x-4,y-6,3.8,white);circle(x+5,y-3,1.5,white);
  }
  function plunger(t){
    const y=902+60*t.charge;
    rect(596,y+12,11,91,metal(596,0,607,0));
    for(let i=0;i<11;i++){
      const a=y+23+(974-y)*i/11;
      line([[589,a],[614,a+5]],'#24263a',7);
      line([[589,a-2],[614,a+3]],'#b1c8de',3);
    }
    rect(580,y+12,42,13,metal(580,0,622,0),4);
    rect(582,y+10,38,6,'#ff3363',3);
    if(t.state==='ready'){halo(602,y,36,cyan,.52);sphere(602,y);}
    for(let n=0;n<20;n++){
      const lit=n<t.charge*20, good=n>=13&&n<=16, color=good?amber:cyan;
      rect(588,833-15*n,27,10,lit?color:good?'#a16a1d':'#314368',2);
      if(good||lit)halo(601,838-15*n,17,color,lit?.72:.24);
    }
  }
  function draw(t,fx,shake){
    g=ctx;
    g.setTransform(scale,0,0,scale,0,0);g.clearRect(0,0,W,H);
    g.lineJoin=g.lineCap='round';
    const flash=(id,d=.21)=>Math.max(0,1-(t.time-(t.flash[id]??-5))/d);
    const pulse=reduced.matches ? .72 : .7+.27*Math.sin(t.time*4);
    plunger(t);
    for(let i=0;i<3;i++){
      const x=lanes[i], lit=t.lights & (1<<i);
      circle(x,131,22,'#080923');ring(x,131,20,lit?amber:'#7099be',2);
      if(lit){circle(x,131,18,amber);halo(x,131,42,amber);}
      mark('RPM'[i],x,132,26,lit?ink:white);
      for(let n=0;n<3;n++)circle(x-9+n*9,99,2.5,lit?amber:cyan);
      pop(...bumpers[i],i,flash('b'+i),!t.multi&&t.stage===0);
    }
    local(C,255,0,()=>{
      g.scale(1,.17+.83*Math.abs(Math.cos(t.spin)));
      rect(-24,-13,48,26,ink,3);rect(-22,-11,44,22,pink,2);
      checker(-22,-11,6,3,7.3,white);
    });
    for(const {x,y,dx,dy,id} of banks){
      const on=!(t.targets & (1<<id));
      local(x+dx/2,y+dy/2,Math.atan2(-dx,dy),()=>{
        rect(-11,-17,22,34,'#0a122d',4);
        rect(-8,-15,16,30,on?'#fa6611':'#453858',3);
        rect(-6,-13,12,26,on?'#ffcd32':'#43485f',3);
        if(on){rect(-4,-10,3,20,white,1.5);halo(0,0,29,amber,t.stage===1?pulse:.33);}
        else line([[-4,0],[0,5],[5,-5]],cyan,2.5);
        if(flash('t'+id))halo(0,0,50,amber,flash('t'+id));
      });
    }
    for(let s=0;s<2;s++){
      const c=s?pink:cyan, x=n=>s?reflect(n):n,lit=t.multi&&!(t.jackpot&(1<<s));
      const chase=reduced.matches?0:Math.floor(t.time*5)%4;
      for(let n=0;n<3;n++){
        const a=x(124+n*7), b=402+n*21;
        if(lit||n===2-chase){chevron(a,b,s?.34:-.34,16,lit?amber:white);halo(a,b,24,lit?amber:c,.65);}
      }
      if(lit)mark('JP',x(102),344,22,amber);
      if(t.kick){for(let n=0;n<3;n++)chevron(x(44),739+19*n,0,8,amber);halo(x(44),760,43,amber,.62);}
      const f=flash('s'+s);
      if(f)halo(x(143),780,92,c,f);
    }
    for(let i=0;i<5;i++){
      const x=C+(i-2)*43,lit=i===t.gear-1;
      if(lit){circle(x,688,17,amber);halo(x,688,40,amber,pulse);}
      mark((i+1)+'×',x,689,19,lit?ink:'#a7b5cf');
    }
    const save=t.guard||t.save;
    mark(t.tilt?'TILT':save?'SAVE  '+Math.ceil(save)+'s':'BALL SAVE',C,855,17,t.tilt?pink:save||t.state==='ready'?amber:'#8085a4');
    if(save)halo(C,853,48,amber,.3);
    t.bats.forEach((b,s)=>bat(b.shape,s));
    if(!reduced.matches)for(const e of fx){
      const life=(t.time-e.time);
      if(life>.6)continue;
      g.save();g.globalAlpha=Math.min(1,(.6-life)*3);
      if(life<.24)for(let k=0;k<8;k++){
        const a=k*tau/8+e.time, d=18+life*172;
        circle(e.x+Math.sin(a)*d,e.y+Math.cos(a)*d,2.4,amber);
      }
      const y=e.y-24-64*life;
      g.shadowColor=ink;g.shadowBlur=5;g.shadowOffsetY=3;
      mark((e.chain>1?e.chain+' HIT  ':'')+'+'+e.value,e.x,y,21,e.chain>1?amber:white);
      g.restore();
    }
    for(const b of t.balls){
      if(!reduced.matches){
        for(let j=0;j<b.trail.length;j++){
          const [x,y]=b.trail[j];circle(x,y,3+j*1.25,'#b3edff36');
        }
        b.trail.push([b.x,b.y]);if(b.trail.length>6)b.trail.shift();
      }
      halo(b.x,b.y,24,'#c6f6ff',.58);sphere(b.x,b.y);
    }
    field.style.transform=base.style.transform=shake&& !reduced.matches?'translateX('+Math.sin(100*t.time)*shake+'px)':'';
  }
  Promise.allSettled([art.decode(),logo.decode(),document.fonts.load('italic 800 24px Race')]).then(board);
  NightShift.draw=draw;
})();
