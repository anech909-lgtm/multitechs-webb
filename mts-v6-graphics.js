(() => {
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const states=[];let loop=0,last=0;
 const TAU=Math.PI*2, W=800,H=460;
 const mix=(a,b,x)=>a+(b-a)*x;
 function rgba(hex,alpha){let v=hex.replace('#','');if(v.length===3)v=v.split('').map(c=>c+c).join('');return 'rgba('+parseInt(v.slice(0,2),16)+','+parseInt(v.slice(2,4),16)+','+parseInt(v.slice(4,6),16)+','+alpha+')'}
 function path(c,pts,stroke,w=2,close=false,fill=null){
  c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));if(close)c.closePath();if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}
 }
 function circle(c,x,y,r,stroke,fill=null,w=2){c.beginPath();c.arc(x,y,r,0,TAU);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}}
 function round(c,x,y,w,h,r,stroke,fill=null,l=2){c.beginPath();c.roundRect(x,y,w,h,r);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=l;c.stroke()}}
 function trace(c,pts,t,accent){const segments=pts.length-1,s=((t%1+1)%1)*segments,i=Math.min(segments-1,Math.floor(s)),f=s-i;let x=mix(pts[i][0],pts[i+1][0],f),y=mix(pts[i][1],pts[i+1][1],f);circle(c,x,y,10,null,rgba(accent,.20));circle(c,x,y,4,null,accent)}
 function node(c,x,y,a,line,sz=12){circle(c,x,y,sz,line,rgba(a,.09),2);circle(c,x,y,sz*.34,null,a)}
 function draw(s,time){
  if(!s.w||!s.h||!s.ctx)return;
  const c=s.ctx, css=getComputedStyle(s.el), line=(css.getPropertyValue('--art-line')||'#a8d9ea').trim(), accent=(css.getPropertyValue('--art-accent')||'#69eef0').trim(), dim=(css.getPropertyValue('--art-dim')||'#6185a4').trim();
  const t=reduced.matches?0:time/1000;const phase=t*.19;const pulse=(Math.sin(t*1.6)+1)/2;
  c.setTransform(s.w/W,0,0,s.h/H,0,0);c.clearRect(0,0,W,H);
  c.lineCap='round';c.lineJoin='round';
  // Fine drafting grid is kept deliberately quiet; graphics are original vector-like drawings on canvas.
  for(let x=40;x<W;x+=34)for(let y=28;y<H-24;y+=34){circle(c,x,y,1,null,rgba(dim,.17));}
  c.save();c.translate((s.mx||0)*8,(s.my||0)*6);
  const type=s.el.dataset.art;
  if(type==='route'){
   for(let k=0;k<7;k++){const off=k*56;path(c,[[25,80+off],[230,80+off],[315,off],[400,off],[555,155+off],[775,155+off]],rgba(dim,.20),1)}
   const pts=[[82,325],[220,325],[286,259],[286,135],[428,135],[501,206],[697,206]];
   path(c,pts,rgba(line,.20),15);path(c,pts,accent,3);trace(c,pts,phase,accent);
   for(const [x,y] of [pts[0],pts[3],pts[6]]){circle(c,x,y,32,rgba(accent,.40),rgba(accent,.07));node(c,x,y,accent,line,15)}
   path(c,[[220,325],[220,395],[400,395],[462,335]],rgba(line,.53),2);path(c,[[501,206],[560,147],[675,147]],rgba(line,.53),2);node(c,462,335,line,line,8);node(c,675,147,line,line,8);
  }else if(type==='signal'){
   const cy=230;for(let k=0;k<7;k++){c.beginPath();for(let x=45;x<=755;x+=4){const band=k-3;const envelope=Math.sin((x-45)/710*Math.PI);const y=cy+band*18+Math.sin(x*.024+t*.9+k*.45)*46*envelope; if(x===45)c.moveTo(x,y);else c.lineTo(x,y)}c.strokeStyle=rgba(k===3?accent:line,k===3?.95:.18+Math.abs(k-3)*.08);c.lineWidth=k===3?3:1.4;c.stroke()}
   circle(c,400,230,103,rgba(line,.42),null,1.2);circle(c,400,230,84,rgba(accent,.40),rgba(dim,.06),2);circle(c,400,230,61,rgba(accent,.9),null,2);
   for(let k=0;k<12;k++){let a=k*TAU/12;let a2=(t*.6)%TAU;node(c,400+103*Math.cos(a),230+103*Math.sin(a),k%3===0?accent:dim,line,5);if(k===0)circle(c,400+103*Math.cos(a2),230+103*Math.sin(a2),6,null,accent)}
   path(c,[[335,230],[365,230],[378,201],[396,260],[414,212],[433,230],[465,230]],accent,3);
  }else if(type==='surface'){
   round(c,142,76,430,294,20,rgba(line,.8),rgba(dim,.06),2.5);round(c,180,111,352,217,12,rgba(line,.38),null,1.2);
   c.lineWidth=1.5;path(c,[[142,113],[572,113]],rgba(line,.55));for(let i=0;i<3;i++)circle(c,161+i*14,95,3,null,line);
   // Editorial page wireframe: a headline, a media frame, and two actual content rules.
   path(c,[[209,155],[382,155]],accent,9);path(c,[[209,177],[338,177]],rgba(line,.45),5);round(c,209,205,170,93,9,rgba(line,.6),rgba(accent,.08));path(c,[[229,281],[275,232],[307,262],[342,226],[361,281]],rgba(accent,.6),2);
   for(let i=0;i<4;i++)path(c,[[403,209+i*24],[497,209+i*24]],rgba(line,.50),3);
   const x=500+Math.sin(t*.75)*4;round(c,x,172,139,225,18,accent,rgba(dim,.12),2.5);round(c,x+14,202,110,164,9,rgba(line,.48),null,1.3);path(c,[[x+26,224],[x+111,224]],accent,5);for(let i=0;i<4;i++)path(c,[[x+27,247+i*24],[x+108,247+i*24]],rgba(line,.55),3);circle(c,x+70,383,4,null,accent);
  }else if(type==='hub'){
   const center=[400,230],end=[[136,120],[664,120],[136,340],[664,340],[400,53],[400,408]];
   for(let i=0;i<end.length;i++){const p=end[i],m=[center[0]+(p[0]-center[0])*.45,center[1]+(p[1]-center[1])*.08];path(c,[p,[m[0],p[1]],m,center],rgba(line,.52),2.2);trace(c,[p,[m[0],p[1]],m,center],phase+i*.145,accent);node(c,p[0],p[1],accent,line,13)}
   const poly=[];for(let k=0;k<6;k++){let a=TAU*k/6-Math.PI/2;poly.push([400+87*Math.cos(a),230+87*Math.sin(a)])}path(c,poly,accent,3,true,rgba(accent,.10));const inner=poly.map(([x,y])=>[400+(x-400)*.68,230+(y-230)*.68]);path(c,inner,rgba(line,.55),1.5,true);
   for(let i=0;i<3;i++){round(c,365,197+i*25,70,15,4,line,rgba(dim,.22),1.1);circle(c,424,204+i*25,2.7,null,accent)}
  }else if(type==='shield'){
   const pts=[[400,64],[543,124],[525,286],[467,360],[400,399],[333,360],[275,286],[257,124]];
   for(let k=0;k<3;k++){const f=1+k*.20;path(c,pts.map(([x,y])=>[400+(x-400)*f,230+(y-230)*f]),rgba(k===0?accent:line,k===0?.95:.18),k===0?3:1.3,true,k===0?rgba(accent,.07):null)}
   c.beginPath();c.arc(400,206,43,Math.PI,0);c.strokeStyle=accent;c.lineWidth=6;c.stroke();round(c,344,205,112,90,12,accent,rgba(dim,.13),3);circle(c,400,241,10,null,line);path(c,[[400,247],[400,265]],line,5);
   for(let k=0;k<5;k++){const x=87+k*156;node(c,x,411,accent,line,7);path(c,[[x,404],[x,372]],rgba(line,.4),1.4)}trace(c,pts.concat([pts[0]]),phase*.9,accent);
  }else if(type==='receipt'){
   const x=255,y=68;round(c,x,y,290,330,13,line,rgba(dim,.12),2);path(c,[[x+23,y+42],[x+267,y+42]],accent,5);for(let i=0;i<6;i++){path(c,[[x+28,y+76+i*31],[x+170,y+76+i*31]],rgba(line,.48),3);path(c,[[x+225,y+76+i*31],[x+263,y+76+i*31]],rgba(line,.48),3)}
   for(let i=0;i<30;i++){let xx=x+29+i*7.9;path(c,[[xx,y+292],[xx,y+312]],i%4===0?accent:line,i%3===0?3:1.2)}
   for(const xx of [95,704]){round(c,xx-48,185,96,94,16,rgba(line,.8),rgba(dim,.12));path(c,[[xx-26,232],[xx+26,232]],accent,3);path(c,[[xx-26,244],[xx+26,244]],rgba(line,.55),2);node(c,xx,174,accent,line,10)}
   const p1=[[143,233],[190,233],[216,208],[255,208]],p2=[[545,270],[593,270],[627,233],[656,233]];path(c,p1,accent,2.5);path(c,p2,accent,2.5);trace(c,p1,phase,accent);trace(c,p2,phase+.42,accent);
   const scan=y+82+(Math.sin(t*.8)+1)*95;path(c,[[x+13,scan],[x+277,scan]],rgba(accent,.6),1.7);
  }else if(type==='decision'){
   const center=[400,90],a1=[224,218],a2=[576,218],b=[[117,356],[329,356],[471,356],[683,356]];
   for(const [start,end] of [[center,a1],[center,a2],[a1,b[0]],[a1,b[1]],[a2,b[2]],[a2,b[3]]]){const mid=[start[0],(start[1]+end[1])/2];const pts=[start,mid,[end[0],mid[1]],end];path(c,pts,rgba(line,.58),2.2);trace(c,pts,phase+end[0]/W,accent)}
   for(const p of [center,a1,a2,...b]){round(c,p[0]-42,p[1]-25,84,50,12,line,rgba(dim,.14),2);circle(c,p[0],p[1],5,null,accent)}
  }else { // architectural layers; traced rails and interconnected data pathways
   for(let k=2;k>=0;k--){const y=115+k*102+Math.sin(t*.7+k*.6)*3;const pts=[[400,y-77],[680,y+35],[400,y+147],[120,y+35]];path(c,pts,rgba(line,.72),2,true,rgba(dim,.08));path(c,[[120,y+35],[120,y+63],[400,y+175],[680,y+63],[680,y+35]],rgba(line,.44),2);path(c,[[400,y+147],[400,y+175]],rgba(accent,.85),2);for(let j=0;j<4;j++){const xx=235+j*80,yy=y+25+j*10;path(c,[[xx,yy],[xx+38,yy-16]],rgba(accent,.72),2)}const p=[pts[3],pts[0],pts[1],pts[2],pts[3]];trace(c,p,phase+k*.25,accent)}
  }
  c.restore();
 }
 function frame(t){loop=0;if(t-last>=32){last=t;for(const s of states)if(s.visible)draw(s,t)}if(states.some(s=>s.visible)&&!reduced.matches&&!document.hidden)loop=requestAnimationFrame(frame)}
 function start(){if(!loop&&!reduced.matches&&!document.hidden)loop=requestAnimationFrame(frame)}
 let observer='IntersectionObserver'in window?new IntersectionObserver(entries=>{for(const e of entries){let s=states.find(x=>x.el===e.target);if(s){s.visible=e.isIntersecting;draw(s,performance.now());if(s.visible)start()}}},{threshold:.015}):null;
 let resize='ResizeObserver'in window?new ResizeObserver(entries=>{for(const e of entries){const s=states.find(x=>x.el===e.target);if(s)size(s)}}):null;
 function size(s){const r=s.el.getBoundingClientRect();if(r.width<1||r.height<1)return;const d=Math.min(devicePixelRatio||1,1.65);s.w=Math.round(r.width*d);s.h=Math.round(r.height*d);s.cv.width=s.w;s.cv.height=s.h;draw(s,performance.now())}
 document.querySelectorAll('[data-art]').forEach(el=>{const cv=el.querySelector('canvas');if(!cv)return;const ctx=cv.getContext('2d');if(!ctx)return;const s={el,cv,ctx,w:0,h:0,visible:!observer,mx:0,my:0};states.push(s);size(s);observer?.observe(el);resize?.observe(el);el.addEventListener('pointermove',ev=>{if(reduced.matches)return;const r=el.getBoundingClientRect();s.mx=(ev.clientX-r.left)/r.width-.5;s.my=(ev.clientY-r.top)/r.height-.5;draw(s,performance.now())},{passive:true});el.addEventListener('pointerleave',()=>{s.mx=s.my=0;draw(s,performance.now())},{passive:true})});
 reduced.addEventListener('change',()=>{if(reduced.matches){if(loop)cancelAnimationFrame(loop);loop=0;states.forEach(s=>draw(s,0))}else start()});document.addEventListener('visibilitychange',()=>{if(document.hidden&&loop){cancelAnimationFrame(loop);loop=0}else start()});addEventListener('resize',()=>states.forEach(size),{passive:true});
 document.addEventListener('mts-graphic-change',()=>{states.forEach(s=>{if(s.el.getBoundingClientRect().width>0)size(s)});start()});start();
})();
