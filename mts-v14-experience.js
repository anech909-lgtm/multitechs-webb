(()=> {
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 if('IntersectionObserver' in window&&!reduced.matches){
  const observer=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('is-visible');observer.unobserve(e.target)}}),{threshold:.05});
  for(const el of document.querySelectorAll('.section-title,.statement,.service-directory article,.case-teaser,.sector-card,.process-track li,.wide-editorial,.partner-feature-text,.case-points article,.case-summary,.detail-content .editorial-rows article,.legal-layout .reading section')){if(el.getBoundingClientRect().top>innerHeight){el.classList.add('reveal-pending');observer.observe(el)}}
  reduced.addEventListener('change',()=>{if(reduced.matches){observer.disconnect();document.querySelectorAll('.reveal-pending').forEach(x=>x.classList.add('is-visible'))}});
 }
 const workFilters=document.querySelector('.work-filters'), workGallery=document.querySelector('.work-gallery');
 if(workFilters&&workGallery){
  const buttons=[...workFilters.querySelectorAll('[data-case-filter]')], cards=[...workGallery.querySelectorAll('[data-case-group]')], count=workFilters.querySelector('.work-count');
  workFilters.hidden=false;
  buttons.forEach(button=>button.addEventListener('click',()=>{
   const filter=button.dataset.caseFilter;
   buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
   let visible=0;
   cards.forEach(card=>{card.hidden=filter!=='all'&&card.dataset.caseGroup!==filter;if(!card.hidden)visible++});
   workGallery.classList.toggle('filtered',filter!=='all');
   count.textContent=visible+' '+(visible===1?'brief':'briefs');
  }));
 }
 const menus=[...document.querySelectorAll('.nav-group,.mobile-nav')];
 menus.forEach(menu=>{menu.addEventListener('toggle',()=>{if(menu.open)menus.filter(m=>m!==menu&&m.open).forEach(m=>m.open=false)});menu.addEventListener('keydown',e=>{if(e.key==='Escape'){menu.open=false;menu.querySelector('summary').focus()}})});
 const pointer=matchMedia('(hover: hover) and (pointer: fine)');
 for(const menu of menus.filter(m=>m.classList.contains('nav-group'))){
  let timer;
  const close=()=>{clearTimeout(timer);timer=setTimeout(()=>{if(!menu.matches(':hover')&&!menu.contains(document.activeElement))menu.open=false},150)};
  menu.addEventListener('pointerenter',e=>{if(!pointer.matches||e.pointerType==='touch')return;clearTimeout(timer);menus.filter(m=>m!==menu).forEach(m=>m.open=false);menu.open=true});
  menu.addEventListener('pointerleave',e=>{if(pointer.matches&&e.pointerType!=='touch')close()});
  menu.addEventListener('focusout',()=>{if(!menu.matches(':hover'))close()});
 }
 document.addEventListener('click',e=>menus.forEach(m=>{if(m.open&&!m.contains(e.target))m.open=false}));
 const carousel=document.querySelector('.home-hero');
 if(carousel){
  // Avoid blank-image transitions when changing slides.
  for(const file of ['automation','cloud']){const image=new Image();image.fetchPriority='low';image.src='/mts-v10-bg-'+file+'.webp'}
  const slides=[...carousel.querySelectorAll('[data-slide]')],tabs=[...carousel.querySelectorAll('[data-slide-to]')],pause=carousel.querySelector('[data-pause]');
  let index=0,playing=!reduced.matches&&!matchMedia("(max-width:720px)").matches,timer=null,hover=false,focus=false;
  function display(i){index=(i+slides.length)%slides.length;carousel.dataset.theme=String(index);slides.forEach((s,n)=>{s.hidden=n!==index;s.classList.remove('is-entering');if(n===index){requestAnimationFrame(()=>s.classList.add('is-entering'))}});tabs.forEach((b,n)=>b.setAttribute('aria-pressed',String(n===index)));window.dispatchEvent(new CustomEvent('mts-slide-change'));}
  function schedule(){clearTimeout(timer);if(playing&&!hover&&!focus&&!document.hidden&&!reduced.matches)timer=setTimeout(()=>{display(index+1);schedule()},11000)}
  function paint(){pause.textContent=playing?'Ⅱ':'▶';pause.setAttribute('aria-label',playing?'Pause slideshow':'Play slideshow')}
  function manual(i){display(i);playing=false;paint();schedule()}
  tabs.forEach((b,i)=>b.addEventListener('click',()=>manual(i)));carousel.querySelector('[data-prev]').addEventListener('click',()=>manual(index-1));carousel.querySelector('[data-next]').addEventListener('click',()=>manual(index+1));pause.addEventListener('click',()=>{playing=!playing;paint();schedule()});carousel.addEventListener('mouseenter',()=>{hover=true;schedule()});carousel.addEventListener('mouseleave',()=>{hover=false;schedule()});carousel.addEventListener('focusin',()=>{focus=true;schedule()});carousel.addEventListener('focusout',()=>{setTimeout(()=>{focus=carousel.contains(document.activeElement);schedule()},0)});document.addEventListener('visibilitychange',schedule);reduced.addEventListener('change',()=>{playing=!reduced.matches&&!matchMedia("(max-width:720px)").matches;paint();schedule()});paint();schedule();
 }
})();

// Accessible page navigation and first-party enquiry transport.
(()=>{
 const small=matchMedia('(max-width:720px)');
 const disclosures=[...document.querySelectorAll('.section-disclosure,.legal-disclosure')];
 function setDisclosureDefault(){disclosures.forEach(d=>{if(!d.dataset.interacted)d.open=!small.matches})}
 disclosures.forEach(d=>d.querySelector('summary')?.addEventListener('click',()=>d.dataset.interacted='yes'));
 setDisclosureDefault();small.addEventListener('change',setDisclosureDefault);
 document.querySelectorAll('.section-disclosure nav a').forEach(a=>a.addEventListener('click',()=>{if(small.matches)a.closest('details').open=false}));
 const hero=document.querySelector('.home-hero');
 
 document.querySelectorAll('.enquiry-form').forEach(form=>{
  const button=form.querySelector('button[type=submit]'),status=form.querySelector('.submission-status'),tools=form.querySelector('.submission-tools'),copy=form.querySelector('.copy-enquiry'),back=form.querySelector('.step-back');
  if(!button||!status||!tools||!copy||!window.fetch)return;
  let pending=false;
  const original=button.textContent;const requestId=form.querySelector('[name=request_id]');
  function report(message,state){status.hidden=false;status.dataset.state=state;status.textContent=message;tools.hidden=state!=='error';status.focus({preventScroll:true});if(status.getBoundingClientRect().bottom>innerHeight||status.getBoundingClientRect().top<75)status.scrollIntoView({block:'nearest',behavior:'auto'})}
  const fieldNames={name:'Name',email:'Work email',company:'Organisation',phone:'Telephone',website:'Website',country:'Country or region',service:'Required service',timeline:'Preferred start',budget:'Indicative budget',partnership_model:'Partnership model',engagement:'Expected relationship',requirements:'Details'};
  function getDraft(){const data=new FormData(form);return (data.get('kind')==='partnership'?'Partnership application':'Project enquiry')+' | Multi Techs Solutions\n\n'+Object.entries(fieldNames).map(([key,label])=>[label,data.get(key)]).filter(([,v])=>v&&String(v).trim()).map(([k,v])=>k+': '+v).join('\n')}
  form.addEventListener('input',e=>{if(requestId&&e.target!==requestId&&!pending)requestId.value='' });
  copy.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(getDraft());copy.textContent='Copied';setTimeout(()=>copy.textContent='Copy enquiry',2200)}catch{report('Copying was not available in your browser. Your details remain in the form; you can select and copy them or use the email link.','error')}});
  form.addEventListener('submit',async event=>{
   event.preventDefault();if(pending||!form.reportValidity())return;pending=true;if(requestId&&!requestId.value)requestId.value=crypto.randomUUID?.()||'';const data=new URLSearchParams(new FormData(form));
   button.disabled=true;if(back)back.disabled=true;button.setAttribute('aria-busy','true');button.textContent='Sending…';report('Sending your enquiry securely…','pending');
   const abort=new AbortController();const timer=setTimeout(()=>abort.abort(),24500);
   try{
    const response=await fetch(form.action,{method:'POST',body:data,headers:{Accept:'application/json'},credentials:'same-origin',signal:abort.signal});
    const result=await response.json().catch(()=>({}));
    if(!response.ok||result.ok!==true){report(result.message||'We could not confirm delivery. Your details are still here. You may copy your enquiry and contact us directly.','error');return}
    form.reset();form.querySelectorAll('[data-form-step],.form-steps,.form-group,.form-actions').forEach(e=>e.hidden=true);
    report('Your enquiry has been received securely. Reference: '+result.reference+'. Thank you for contacting Multi Techs Solutions.','success');
   }catch{report('We could not confirm delivery. Your details are still here. Please contact us directly or copy your enquiry. An automatic retry has not been made.','error')}
   finally{clearTimeout(timer);pending=false;button.disabled=false;if(back)back.disabled=false;button.removeAttribute('aria-busy');button.textContent=original}
  })
 })
})();

// Capability explorer: keyboard reachable, meaningful service content, and unique live graphics.
(()=> {
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 document.querySelectorAll('.capability-explorer').forEach(explorer=>{
  const buttons=[...explorer.querySelectorAll('[data-capability]')],panels=[...explorer.querySelectorAll('[data-cap-panel]')];
  if(!buttons.length)return;
  explorer.parentElement.classList.add('is-enhanced');
  const choose=(button)=>{buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));panels.forEach(p=>{p.hidden=p.dataset.capPanel!==button.dataset.capability;if(!p.hidden){p.classList.remove('panel-in');requestAnimationFrame(()=>p.classList.add('panel-in'));p.querySelector('canvas')?.dispatchEvent(new Event('art-refresh'))}})};
  buttons.forEach((b,i)=>{b.addEventListener('click',()=>{choose(b);if(matchMedia('(max-width:650px)').matches){const active=panels.find(p=>!p.hidden);active?.scrollIntoView({block:'start',behavior:reduced.matches?'auto':'smooth'})}});b.addEventListener('keydown',e=>{if(!['ArrowUp','ArrowDown','Home','End'].includes(e.key))return;e.preventDefault();const n=e.key==='Home'?0:e.key==='End'?buttons.length-1:(i+(e.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length;buttons[n].focus();choose(buttons[n])})});
 });
 const C='#15d2de',B='#407fff',L='#a9d2ec',D='#30485d',W='#e2f1f7';
 const PI=Math.PI;
 function draw(canvas,t){
  const g=canvas.getContext('2d'),w=canvas.width,h=canvas.height;g.clearRect(0,0,w,h);g.lineCap='round';g.lineJoin='round';
  const key=canvas.parentElement.dataset.visual;
  const line=(a,col,width=2)=>{g.beginPath();a.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.strokeStyle=col;g.lineWidth=width;g.stroke()};
  const circle=(x,y,r,col,fill=true)=>{g.beginPath();g.arc(x,y,r,0,PI*2);if(fill){g.fillStyle=col;g.fill()}else{g.strokeStyle=col;g.lineWidth=1.6;g.stroke()}};
  const rect=(x,y,ww,hh,r,col,stroke=false)=>{g.beginPath();g.roundRect(x,y,ww,hh,r);if(stroke){g.strokeStyle=col;g.lineWidth=1.5;g.stroke()}else{g.fillStyle=col;g.fill()}};
  const packet=(points,phase,col=C)=>{let f=((t*.25+phase)%1)*(points.length-1),i=Math.floor(f),a=points[i],b=points[Math.min(i+1,points.length-1)],p=f-i;circle(a[0]+(b[0]-a[0])*p,a[1]+(b[1]-a[1])*p,5,col)};
  const block=(x,y,ww,hh,col)=>{rect(x+8,y+9,ww,hh,12,'#0a1724');rect(x,y,ww,hh,12,col);rect(x+10,y+11,ww-20,hh-22,7,'#152d45')};
  // All visuals are generated from independent geometry: no image/template reuse.
  switch(key){
   case 'software-development':{
    for(let j=0;j<3;j++){let x=170+j*150,y=110+Math.sin(t*.7+j)*6;block(x,y,110,125,j===1?B:D);for(let k=0;k<4;k++)rect(x+20,y+24+k*22,40+((k+j)%3)*12,5,3,k===j?C:L);if(j<2){const p=[[x+110,y+63],[x+150,y+63]];line(p,D,3);packet(p,j*.31)}}
    break}
   case 'it-consulting':{
    const a=[350,60],b=[[170,155],[350,155],[530,155]],c=[[100,265],[240,265],[300,265],[400,265],[485,265],[620,265]];
    b.forEach((n,i)=>{let path=[a,[a[0],110],[n[0],110],n];line(path,D,3);packet(path,i*.25);[c[2*i],c[2*i+1]].forEach((z,k)=>{const p=[n,[n[0],213],[z[0],213],z];line(p,D,2);packet(p,(i+k)*.18,B);rect(z[0]-24,z[1]-21,48,42,12,i===1?B:'#456579')});rect(n[0]-35,n[1]-23,70,46,12,B)});
    circle(a[0],a[1],27,C);break}
   case 'digital-platforms':{
    const p=[[130,90],[265,90],[400,90],[540,90],[540,245],[400,245],[265,245],[130,245]];
    line(p,D,4);p.forEach(([x,y],i)=>{rect(x-39,y-31,78,62,15,i===0||i===7?B:'#183852');circle(x-18,y-9,4,C);rect(x-6,y-12,28,6,3,L);rect(x-18,y+4,40,5,3,'#779ab1')});packet(p,0);packet(p,.45,B);break}
   case 'business-systems-crm':{
    const centers=[[140,105],[140,245],[580,105],[580,245]];
    for(let i=0;i<3;i++){g.beginPath();g.ellipse(360,233-i*57,78,28,0,0,2*PI);g.fillStyle=i===2?B:'#24516f';g.fill();g.strokeStyle=L;g.lineWidth=2;g.stroke();if(i<2)line([[282,233-i*57],[282,176-i*57]],D,3)}
    centers.forEach(([x,y],i)=>{let p=[[x,y],[x<360?245:475,y],[x<360?245:475,175],[x<360?283:437,175]];line(p,D,3);packet(p,i*.2,C);rect(x-41,y-27,82,54,13,'#1b3d56');rect(x-20,y-5,40,8,4,L)});break}
   case 'ai-automation':{
    for(let j=0;j<7;j++){const a=[];for(let i=0;i<=140;i++){let f=i/140;a.push([70+580*f,175+(30+j*14)*Math.sin(f*PI*3+j*.27+t*.65)*Math.sin(f*PI)])}line(a,j%3===0?C:(j%2===0?B:D),j===3?3:1.65)}
    for(let i=0;i<5;i++){let x=70+((t*45+i*116)%580),f=(x-70)/580;circle(x,175+72*Math.sin(f*PI*3+.81+t*.65)*Math.sin(f*PI),4,W)}break}
   case 'web-development':{
    rect(135,61,365,217,19,'#2e597d');rect(148,76,339,187,11,'#e2eef8');rect(165,91,305,18,6,B);
    rect(163,124,169,116,9,'#84b9d5');for(let i=0;i<5;i++)rect(346,128+i*21,104-(i%3)*19,8,4,i===2?B:'#799aaa');
    rect(475,106,109,197,18,'#0d243e');rect(485,117,89,173,10,'#e2eef8');rect(493,129,73,49,7,B);for(let i=0;i<4;i++)rect(493,187+i*18,66-i%2*20,6,3,'#7d9ab0');rect(493,263,55,11,4,C);break}
   case 'cloud-infrastructure':{
    const p=[[90,174],[250,174],[410,174],[570,174]];
    p.forEach(([x,y],i)=>{for(let j=0;j<3;j++){rect(x-43,y-50+j*35,86,28,8,i===2?'#345da5':'#223d58');circle(x-29,y-36+j*35,4,i===2?C:B);for(let k=0;k<3;k++)rect(x+4+k*10,y-39+j*35,6,6,2,L)}if(i<3){let l=[[x+43,y],[x+117,y]];line(l,D,3);packet(l,.25*i)}});break}
   case 'cybersecurity':{
    const center=[360,175];for(let i=0;i<3;i++)circle(...center,45+i*38,i===1?B:D,false);
    for(let i=0;i<16;i++){const a=i/16*2*PI+t*.16,x=360+121*cos(a),y=175+121*sin(a);circle(x,y,i%4===0?7:3,i%4===0?C:L);if(i%4===0)line([[x,y],[360+95*cos(a),175+95*sin(a)]],B,2)}
    rect(325,152,70,64,13,B);g.beginPath();g.arc(360,152,22,PI,0);g.strokeStyle=C;g.lineWidth=7;g.stroke();circle(360,177,5,W);line([[360,179],[360,194]],W,4);break}
   case 'web-presence-content':{
    for(let j=0;j<3;j++){rect(120+35*j,75+32*j,225,155,13,'#254664',true);rect(140+35*j,95+32*j,160,8,4,L)}
    rect(190,139,255,155,17,'#1f4270');for(let j=0;j<5;j++)rect(213,164+22*j,190-j%3*35,7,4,j===1?C:L);
    circle(501,177,52,B,false);circle(501,177,44,'#274765',false);line([[537,215],[590,268]],C,15);circle(503+Math.sin(t*.8)*15,177,4,C);break}
   case 'industry-financial-services':{
    for(let i=0;i<5;i++){let y=64+i*51;rect(163,y,394,35,8,'#24435b');rect(183,y+12,75,8,4,L);rect(286,y+12,96,8,4,'#7b9fb7');circle(527,y+17,8,i===Math.floor(t*.6)%5?C:B);line([[523,y+17],[527,y+21],[533,y+13]],W,2)}break}
   case 'industry-healthcare':{
    rect(235,77,250,199,20,'#254864');rect(255,101,95,12,6,W);for(let i=0;i<3;i++)rect(255,130+31*i,170-i*25,8,4,L);rect(255,228,199,19,9,'#186f9b');const pts=[];for(let i=0;i<115;i++){let x=70+i*5,y=174;let ph=(i+Math.floor(t*5))%30;if(ph===14)y-=55;if(ph===16)y+=25;pts.push([x,y])}line(pts,C,2.5);break}
   case 'industry-retail-ecommerce':{
    for(let i=0;i<3;i++){let x=130+i*170;rect(x,103,115,137,16,'#294b65');rect(x+14,119,87,82,10,i%2?B:'#388aa3');for(let j=0;j<9;j++)rect(x+18+j*9,214,3+j%2,12,1,L);if(i<2){let p=[[x+115,173],[x+170,173]];line(p,D,3);packet(p,i*.4)}}break}
   case 'industry-logistics':{
    for(let y=1;y<5;y++)for(let x=1;x<9;x++)rect(30+x*73,10+y*64,48,41,7,'#1f4058');
    const p=[[100,267],[250,267],[250,142],[395,142],[395,76],[590,76]];line(p,'#0e2030',13);line(p,C,4);packet(p,.3,W);[p[0],p[3],p[5]].forEach(([x,y])=>{circle(x,y,13,B);circle(x,y,5,W)});break}
   case 'industry-real-estate':{
    [0,1,2,3].forEach(i=>{let x=150+i*108,h=115+((i*37)%83);rect(x,277-h,89,h,7,i%2?B:'#2a5470');for(let j=0;j<Math.floor(h/26)-1;j++)for(let k=0;k<3;k++)rect(x+13+k*23,285-h+j*25,13,13,3,(j+k+i)%4===Math.floor(t*.5)%4?C:'#8db3c8')});line([[110,280],[598,280]],L,2);break}
   case 'industry-technology':{
    for(let i=0;i<6;i++){let x=165+(i%3)*130,y=78+Math.floor(i/3)*130;block(x,y,105,96,i===Math.floor(t*.5)%6?B:D);for(let j=0;j<3;j++)rect(x+19,y+21+j*20,63-j*10,5,3,j%2?C:L)}break}
   case 'integration':{
    const p=[[85,176],[185,176],[250,104],[362,104],[433,247],[565,247],[635,176]];
    line(p,D,24);line(p,B,3);packet(p,0,C);packet(p,.45,W);
    [p[0],p[3],p[6]].forEach(([x,y],i)=>{circle(x,y,30,'#203b57');circle(x,y,14,i===1?C:B)});break}
   case 'about':{
    for(let i=0;i<6;i++){let a=i*PI/3+t*.09,x=360+180*cos(a),y=175+125*sin(a);line([[360,175],[x,y]],D,2);circle(x,y,24,i%2?B:C);circle(x,y,8,'#15334d')}
    circle(360,175,58,'#204773');circle(360,175,42,B,false);circle(360,175,18,C);break}
  }
 }
 const all=[...document.querySelectorAll('.tech-visual canvas')],visible=new Set();
 function once(c){try{draw(c,reduced.matches?0:performance.now()/1000)}catch{c.dataset.render='unavailable'}}
 all.forEach(c=>{once(c);c.addEventListener('art-refresh',()=>once(c))});
 if('IntersectionObserver'in window){const io=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting)visible.add(entry.target);else visible.delete(entry.target)}),{threshold:.04});all.forEach(c=>io.observe(c))}
 else all.forEach(c=>visible.add(c));
 let frame=0;
 function render(ms){if(!document.hidden&&!reduced.matches&&ms-frame>33){frame=ms;visible.forEach(c=>{if(c.offsetWidth&&c.dataset.render!=='unavailable'){try{draw(c,ms/1000)}catch{c.dataset.render='unavailable'}}})}if(!reduced.matches)requestAnimationFrame(render)}
 if(all.length&&!reduced.matches)requestAnimationFrame(render);
 reduced.addEventListener('change',()=>{if(reduced.matches)all.forEach(once);else if(all.length)requestAnimationFrame(render)});
})();
