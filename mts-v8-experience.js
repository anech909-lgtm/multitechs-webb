(()=> {
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const root=document.documentElement;
 root.classList.toggle('js-motion',!reduced.matches);
 const tracked=[...document.querySelectorAll('.section-title,.statement>div,.case-tile,.case-teaser,.industry-grid article,.editorial-rows article,.editorial-photo,.process-track,.partner-models article,.detail-heading,.reading section,.cta-inner,.footer-invitation')];
 let observer;
 if('IntersectionObserver' in window&&!reduced.matches){
  observer=new IntersectionObserver(entries=>entries.forEach(x=>{if(x.isIntersecting){x.target.classList.add('is-visible');observer.unobserve(x.target)}}),{threshold:.025,rootMargin:'0px 0px 10px 0px'});
  tracked.forEach(el=>{if(el.getBoundingClientRect().top>innerHeight*.9&&!el.closest('[data-slide]')){el.classList.add('reveal-pending');observer.observe(el)}else el.classList.add('is-visible')});
 }else tracked.forEach(el=>el.classList.add('is-visible'));
 reduced.addEventListener('change',()=>{root.classList.toggle('js-motion',!reduced.matches);if(reduced.matches){observer?.disconnect();tracked.forEach(el=>el.classList.add('is-visible'))}});
 const header=document.querySelector('.site-header');let raf=0;
 const drawProgress=()=>{raf=0;const max=root.scrollHeight-innerHeight;header?.style.setProperty('--progress',Math.min(100,Math.max(0,max?scrollY/max*100:0))+'%');const hero=document.querySelector('.home-hero');if(hero&&!reduced.matches&&scrollY<innerHeight){hero.style.setProperty('--hero-scroll',Math.min(45,scrollY*.075)+'px');hero.querySelector('.hero-core')?.style.setProperty('--parallax',Math.min(22,scrollY*.038)+'px')}};drawProgress();
 addEventListener('scroll',()=>{if(!raf)raf=requestAnimationFrame(drawProgress)},{passive:true});addEventListener('resize',drawProgress,{passive:true});
 // A real native accordion. Content remains accessible and available even without scripts.
 document.querySelectorAll('.service-explorer').forEach(explorer=>{
  const list=explorer.querySelector('.capability-list'),stage=explorer.querySelector('.explorer-stage'),panels=[...explorer.querySelectorAll('.explorer-panel')],items=[...list.querySelectorAll('.capability')];let current=panels[0]?.dataset.for;
  const small=matchMedia('(max-width:720px)');
  function place(){const active=items.find(i=>i.dataset.service===current);const target=small.matches&&active?.querySelector('.capability-body')?active.querySelector('.capability-body'):explorer;if(stage.parentElement!==target)target.appendChild(stage);document.dispatchEvent(new Event('mts-graphic-change'))}
  items.forEach(item=>item.addEventListener('toggle',()=>{if(item.open){current=item.dataset.service;items.filter(i=>i!==item&&i.open).forEach(other=>other.open=false);panels.forEach(p=>p.hidden=p.dataset.for!==current);place()}}));
  small.addEventListener('change',place);place();
 });
 const cores=[...document.querySelectorAll('.hero-core')];cores.forEach(core=>{
  const reset=()=>{for(const key of ['--tx','--ty','--rx','--ry'])core.style.removeProperty(key)};
  core.addEventListener('pointermove',event=>{if(reduced.matches||!matchMedia('(pointer:fine)').matches)return;const b=core.getBoundingClientRect();const x=Math.max(-1,Math.min(1,(event.clientX-b.left-b.width/2)/(b.width/2))),y=Math.max(-1,Math.min(1,(event.clientY-b.top-b.height/2)/(b.height/2)));core.style.setProperty('--tx',x*12+'px');core.style.setProperty('--ty',y*8+'px');core.style.setProperty('--rx',-y*7+'deg');core.style.setProperty('--ry',x*8+'deg')},{passive:true});core.addEventListener('pointerleave',reset);reduced.addEventListener('change',reset);
  if('IntersectionObserver' in window)new IntersectionObserver(entries=>entries.forEach(e=>core.dataset.offscreen=String(!e.isIntersecting)),{rootMargin:'20px'}).observe(core);
 });
 // Progressive two-step enquiry: no JavaScript means both native field groups remain visible.
 document.querySelectorAll('.enquiry-form').forEach(form=>{
  const steps=[...form.querySelectorAll('[data-form-step]')],labels=[...form.querySelectorAll('[data-step-label]')],next=form.querySelector('.step-next'),back=form.querySelector('.step-back');if(steps.length!==2||!next||!back)return;
  let step=0;form.classList.add('form-enhanced');next.hidden=false;back.hidden=false;
  function show(n,focus=false){step=n;form.dataset.currentStep=String(n);steps.forEach((el,i)=>el.hidden=i!==n);labels.forEach((el,i)=>{if(i===n)el.setAttribute('aria-current','step');else el.removeAttribute('aria-current')});if(focus){const input=steps[n].querySelector('input:not([type=hidden]),select,textarea');input?.focus({preventScroll:true});if(form.getBoundingClientRect().top<80)form.scrollIntoView({behavior:reduced.matches?'auto':'smooth',block:'start'})}}
  function valid(n){const input=[...steps[n].querySelectorAll('input,select,textarea')].find(e=>!e.checkValidity());if(input){input.reportValidity();return false}return true}
  next.addEventListener('click',()=>{if(valid(0))show(1,true)});back.addEventListener('click',()=>show(0,true));form.addEventListener('invalid',e=>{const idx=steps.findIndex(el=>el.contains(e.target));if(idx>=0&&idx!==step)show(idx)},true);
  form.addEventListener('keydown',e=>{if(e.key==='Enter'&&step===0&&e.target.matches('input:not([type=submit])')){e.preventDefault();if(valid(0))show(1,true)}});
  show(0);
 });
 const carousel=document.querySelector('.home-hero');
 if(carousel){
  const slides=[...carousel.querySelectorAll('[data-slide]')],tabs=[...carousel.querySelectorAll('[data-slide-to]')],pause=carousel.querySelector('[data-pause]');
  let index=0,playing=!reduced.matches,timer=null,hover=false,focus=false;
  function display(i){index=(i+slides.length)%slides.length;carousel.dataset.theme=String(index);slides.forEach((s,n)=>{s.hidden=n!==index;s.classList.remove('is-entering');if(n===index){requestAnimationFrame(()=>s.classList.add('is-entering'))}});tabs.forEach((b,n)=>b.setAttribute('aria-pressed',String(n===index)));document.dispatchEvent(new Event('mts-graphic-change'))}
  function schedule(){clearTimeout(timer);if(playing&&!hover&&!focus&&!document.hidden&&!reduced.matches)timer=setTimeout(()=>{display(index+1);schedule()},11000)}
  function paint(){pause.textContent=playing?'Ⅱ':'▶';pause.setAttribute('aria-label',playing?'Pause slideshow':'Play slideshow')}
  function manual(i){display(i);playing=false;paint();schedule()}
  tabs.forEach((b,i)=>b.addEventListener('click',()=>manual(i)));carousel.querySelector('[data-prev]').addEventListener('click',()=>manual(index-1));carousel.querySelector('[data-next]').addEventListener('click',()=>manual(index+1));pause.addEventListener('click',()=>{playing=!playing;paint();schedule()});carousel.addEventListener('mouseenter',()=>{hover=true;schedule()});carousel.addEventListener('mouseleave',()=>{hover=false;schedule()});carousel.addEventListener('focusin',()=>{focus=true;schedule()});carousel.addEventListener('focusout',()=>{setTimeout(()=>{focus=carousel.contains(document.activeElement);schedule()},0)});document.addEventListener('visibilitychange',schedule);reduced.addEventListener('change',()=>{playing=!reduced.matches;paint();schedule()});display(0);paint();schedule();
 }
 const menu=document.querySelector('.mobile-nav');if(menu){document.addEventListener('click',e=>{if(menu.open&&!menu.contains(e.target))menu.open=false});menu.addEventListener('keydown',e=>{if(e.key==='Escape'){menu.open=false;menu.querySelector('summary').focus()}})}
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
 if(hero&&small.matches){const pause=hero.querySelector('[data-pause]');if(pause?.getAttribute('aria-label')==='Pause slideshow')pause.click()}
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
