(() => {
 const carousel=document.querySelector('.home-hero');
 if(carousel){
  const slides=[...carousel.querySelectorAll('[data-slide]')], tabs=[...carousel.querySelectorAll('[data-slide-to]')], pause=carousel.querySelector('[data-pause]');
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  let index=0, playing=!reduced.matches, timer=null, hover=false, focus=false;
  function display(i){index=(i+slides.length)%slides.length;slides.forEach((s,n)=>s.hidden=n!==index);tabs.forEach((b,n)=>b.setAttribute('aria-pressed',String(n===index)))}
  function schedule(){clearTimeout(timer);if(playing&&!hover&&!focus&&!document.hidden&&!reduced.matches)timer=setTimeout(()=>{display(index+1);schedule()},8500)}
  function paint(){pause.textContent=playing?'Ⅱ':'▶';pause.setAttribute('aria-label',playing?'Pause slideshow':'Play slideshow')}
  function manual(i){display(i);playing=false;paint();schedule()}
  tabs.forEach((b,i)=>b.addEventListener('click',()=>manual(i)));
  carousel.querySelector('[data-prev]').addEventListener('click',()=>manual(index-1));
  carousel.querySelector('[data-next]').addEventListener('click',()=>manual(index+1));
  pause.addEventListener('click',()=>{playing=!playing;paint();schedule()});
  carousel.addEventListener('mouseenter',()=>{hover=true;schedule()});
  carousel.addEventListener('mouseleave',()=>{hover=false;schedule()});
  carousel.addEventListener('focusin',()=>{focus=true;schedule()});
  carousel.addEventListener('focusout',()=>{setTimeout(()=>{focus=carousel.contains(document.activeElement);schedule()},0)});
  document.addEventListener('visibilitychange',schedule);
  reduced.addEventListener('change',()=>{playing=!reduced.matches;paint();schedule()});paint();schedule();
 }
 document.querySelectorAll('.demo-input').forEach(input=>{
  const win=input.closest('.tech-window'), buttons=[...input.querySelectorAll('[data-flow]')], result=win.querySelector('.automation-result');
  buttons.forEach(btn=>btn.addEventListener('click',()=>{
   const complete=btn.dataset.flow==='complete';
   buttons.forEach(b=>{b.classList.toggle('active',b===btn);b.setAttribute('aria-pressed',String(b===btn))});
   win.querySelector('[data-flow-destination]').textContent=complete?'Approved queue':'Review queue';
   win.querySelector('[data-flow-title]').textContent=complete?'Ready for human approval':'Additional information required';
   win.querySelector('[data-flow-desc]').textContent=complete?'All required fields passed validation. No external action has been performed.':'The request is held for review instead of sending an incomplete record. No external action has been performed.';
   result.querySelector('.status-dot').classList.toggle('warning',!complete);
  }));
 });
 const menu=document.querySelector('.mobile-nav');
 if(menu){document.addEventListener('click',e=>{if(menu.open&&!menu.contains(e.target))menu.open=false});menu.addEventListener('keydown',e=>{if(e.key==='Escape'){menu.open=false;menu.querySelector('summary').focus()}})}
})();
