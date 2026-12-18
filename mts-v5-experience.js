(()=> {
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const root=document.documentElement;
 root.classList.toggle('js-motion',!reduced.matches);
 const tracked=[...document.querySelectorAll('.section-title,.statement>div,.capability,.case-item,.industry-grid article,.editorial-rows article,.editorial-photo,.process-track,.partner-models article,.detail-heading,.notice,.reading section,.cta-inner,.footer-invitation')];
 let observer;
 if('IntersectionObserver' in window&&!reduced.matches){
  observer=new IntersectionObserver(entries=>entries.forEach(x=>{if(x.isIntersecting){x.target.classList.add('is-visible');observer.unobserve(x.target)}}),{threshold:.025,rootMargin:'0px 0px 10px 0px'});
  tracked.forEach(el=>{if(el.getBoundingClientRect().top>innerHeight*.9&&!el.closest('[data-slide]')){el.classList.add('reveal-pending');observer.observe(el)}else el.classList.add('is-visible')});
 }else tracked.forEach(el=>el.classList.add('is-visible'));
 reduced.addEventListener('change',()=>{root.classList.toggle('js-motion',!reduced.matches);if(reduced.matches){observer?.disconnect();tracked.forEach(el=>el.classList.add('is-visible'))}});
 const header=document.querySelector('.site-header');let raf=0;
 const drawProgress=()=>{raf=0;const max=root.scrollHeight-innerHeight;header?.style.setProperty('--progress',Math.min(100,Math.max(0,max?scrollY/max*100:0))+'%')};drawProgress();
 addEventListener('scroll',()=>{if(!raf)raf=requestAnimationFrame(drawProgress)},{passive:true});addEventListener('resize',drawProgress,{passive:true});
 // A real native accordion. Content remains accessible and available even without scripts.
 document.querySelectorAll('.capability-list').forEach(list=>list.querySelectorAll('.capability').forEach(item=>item.addEventListener('toggle',()=>{if(item.open)list.querySelectorAll('.capability[open]').forEach(other=>{if(other!==item)other.open=false})})));
 const carousel=document.querySelector('.home-hero');
 if(carousel){
  const slides=[...carousel.querySelectorAll('[data-slide]')],tabs=[...carousel.querySelectorAll('[data-slide-to]')],pause=carousel.querySelector('[data-pause]');
  let index=0,playing=!reduced.matches,timer=null,hover=false,focus=false;
  function display(i){index=(i+slides.length)%slides.length;carousel.dataset.theme=String(index);slides.forEach((s,n)=>{s.hidden=n!==index;s.classList.remove('is-entering');if(n===index){requestAnimationFrame(()=>s.classList.add('is-entering'))}});tabs.forEach((b,n)=>b.setAttribute('aria-pressed',String(n===index)))}
  function schedule(){clearTimeout(timer);if(playing&&!hover&&!focus&&!document.hidden&&!reduced.matches)timer=setTimeout(()=>{display(index+1);schedule()},11000)}
  function paint(){pause.textContent=playing?'Ⅱ':'▶';pause.setAttribute('aria-label',playing?'Pause slideshow':'Play slideshow')}
  function manual(i){display(i);playing=false;paint();schedule()}
  tabs.forEach((b,i)=>b.addEventListener('click',()=>manual(i)));carousel.querySelector('[data-prev]').addEventListener('click',()=>manual(index-1));carousel.querySelector('[data-next]').addEventListener('click',()=>manual(index+1));pause.addEventListener('click',()=>{playing=!playing;paint();schedule()});carousel.addEventListener('mouseenter',()=>{hover=true;schedule()});carousel.addEventListener('mouseleave',()=>{hover=false;schedule()});carousel.addEventListener('focusin',()=>{focus=true;schedule()});carousel.addEventListener('focusout',()=>{setTimeout(()=>{focus=carousel.contains(document.activeElement);schedule()},0)});document.addEventListener('visibilitychange',schedule);reduced.addEventListener('change',()=>{playing=!reduced.matches;paint();schedule()});display(0);paint();schedule();
 }
 const menu=document.querySelector('.mobile-nav');if(menu){document.addEventListener('click',e=>{if(menu.open&&!menu.contains(e.target))menu.open=false});menu.addEventListener('keydown',e=>{if(e.key==='Escape'){menu.open=false;menu.querySelector('summary').focus()}})}
})();
