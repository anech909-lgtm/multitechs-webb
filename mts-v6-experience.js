(()=> {
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const root=document.documentElement;
 root.classList.toggle('js-motion',!reduced.matches);
 const tracked=[...document.querySelectorAll('.section-title,.statement>div,.capability,.case-tile,.case-intro,.industry-grid article,.editorial-rows article,.editorial-photo,.process-track,.partner-models article,.detail-heading,.notice,.reading section,.cta-inner,.footer-invitation,.technical-graphic,.contact-layout')];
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
