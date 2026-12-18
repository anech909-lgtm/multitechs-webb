(()=> {
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 if('IntersectionObserver' in window&&!reduced.matches){
  const observer=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('is-visible');observer.unobserve(e.target)}}),{threshold:.05});
  for(const el of document.querySelectorAll('.section-title,.statement,.service-directory article,.case-teaser,.sector-card,.process-track li,.wide-editorial,.partner-feature-text')){if(el.getBoundingClientRect().top>innerHeight){el.classList.add('reveal-pending');observer.observe(el)}}
  reduced.addEventListener('change',()=>{if(reduced.matches){observer.disconnect();document.querySelectorAll('.reveal-pending').forEach(x=>x.classList.add('is-visible'))}});
 }
 const menus=[...document.querySelectorAll('.nav-group,.mobile-nav')];
 menus.forEach(menu=>{menu.addEventListener('toggle',()=>{if(menu.open)menus.filter(m=>m!==menu&&m.open).forEach(m=>m.open=false)});menu.addEventListener('keydown',e=>{if(e.key==='Escape'){menu.open=false;menu.querySelector('summary').focus()}})});
 document.addEventListener('click',e=>menus.forEach(m=>{if(m.open&&!m.contains(e.target))m.open=false}));
 const carousel=document.querySelector('.home-hero');
 if(carousel){
  const slides=[...carousel.querySelectorAll('[data-slide]')],tabs=[...carousel.querySelectorAll('[data-slide-to]')],pause=carousel.querySelector('[data-pause]');
  let index=0,playing=!reduced.matches&&!matchMedia("(max-width:720px)").matches,timer=null,hover=false,focus=false;
  function display(i){index=(i+slides.length)%slides.length;carousel.dataset.theme=String(index);slides.forEach((s,n)=>{s.hidden=n!==index;s.classList.remove('is-entering');if(n===index){requestAnimationFrame(()=>s.classList.add('is-entering'))}});tabs.forEach((b,n)=>b.setAttribute('aria-pressed',String(n===index)));}
  function schedule(){clearTimeout(timer);if(playing&&!hover&&!focus&&!document.hidden&&!reduced.matches)timer=setTimeout(()=>{display(index+1);schedule()},11000)}
  function paint(){pause.textContent=playing?'Ⅱ':'▶';pause.setAttribute('aria-label',playing?'Pause slideshow':'Play slideshow')}
  function manual(i){display(i);playing=false;paint();schedule()}
  tabs.forEach((b,i)=>b.addEventListener('click',()=>manual(i)));carousel.querySelector('[data-prev]').addEventListener('click',()=>manual(index-1));carousel.querySelector('[data-next]').addEventListener('click',()=>manual(index+1));pause.addEventListener('click',()=>{playing=!playing;paint();schedule()});carousel.addEventListener('mouseenter',()=>{hover=true;schedule()});carousel.addEventListener('mouseleave',()=>{hover=false;schedule()});carousel.addEventListener('focusin',()=>{focus=true;schedule()});carousel.addEventListener('focusout',()=>{setTimeout(()=>{focus=carousel.contains(document.activeElement);schedule()},0)});document.addEventListener('visibilitychange',schedule);reduced.addEventListener('change',()=>{playing=!reduced.matches&&!matchMedia("(max-width:720px)").matches;paint();schedule()});display(0);paint();schedule();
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
