(() => {
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
 document.documentElement.classList.toggle('js-motion',!reduced.matches);
 // Motion is deliberately progressive: content is fully visible without JavaScript.
 const reveals=[...document.querySelectorAll('.section-title,.statement>div,.story-copy,.feature-story .sculpture,.case-item,.industry-grid article,.editorial-split>.editorial-rows>article,.editorial-split>h2,.wide-editorial>div,.wide-editorial>.sculpture,.approach-feature>div,.editorial-rows>article,.insights-grid article,.contact-layout>div,.enquiry-form,.reading section,.cta-inner')];
 let revealObserver=null;
 if('IntersectionObserver' in window&&!reduced.matches){
  revealObserver=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('is-visible');revealObserver.unobserve(entry.target)}}),{threshold:.06,rootMargin:'0px 0px -16px 0px'});
  reveals.forEach((el,i)=>{if(el.getBoundingClientRect().top>window.innerHeight*.76){el.classList.add('reveal-pending');el.style.setProperty('--reveal-delay',Math.min(i%3*65,130)+'ms');revealObserver.observe(el)}});
 }
 const figures=[...document.querySelectorAll('.sculpture')];
 if('IntersectionObserver' in window){
  const sceneObserver=new IntersectionObserver(entries=>entries.forEach(entry=>{entry.target.dataset.offscreen=String(!entry.isIntersecting)}),{rootMargin:'70px'});
  figures.forEach((f,i)=>{f.style.setProperty('--float-delay',(-1.4*(i%5))+'s');sceneObserver.observe(f)});
 }
 // A gentle, pointer-responsive perspective tilt of the original 3-D render.
 // No scroll hijacking, cursor replacement or large WebGL payload.
 const precise=window.matchMedia('(pointer:fine)');
 figures.forEach(f=>{
  let raf=null, last=null;
  const reset=()=>{if(raf)cancelAnimationFrame(raf);raf=null;last=null;f.style.setProperty('--rx','0deg');f.style.setProperty('--ry','0deg');f.style.setProperty('--px','0px');f.style.setProperty('--py','0px')};
  f.addEventListener('pointermove',ev=>{if(reduced.matches||!precise.matches)return;last={x:ev.clientX,y:ev.clientY};if(!raf)raf=requestAnimationFrame(()=>{raf=null;if(!last)return;const b=f.getBoundingClientRect(),x=Math.max(-1,Math.min(1,(last.x-b.left-b.width/2)/(b.width/2))),y=Math.max(-1,Math.min(1,(last.y-b.top-b.height/2)/(b.height/2)));f.style.setProperty('--rx',(-y*5)+'deg');f.style.setProperty('--ry',(x*7)+'deg');f.style.setProperty('--px',(x*10)+'px');f.style.setProperty('--py',(y*7)+'px')})},{passive:true});
  f.addEventListener('pointerleave',reset,{passive:true});reduced.addEventListener('change',reset);
 });
 const carousel=document.querySelector('.home-hero');
 if(carousel){
  const slides=[...carousel.querySelectorAll('[data-slide]')],tabs=[...carousel.querySelectorAll('[data-slide-to]')],pause=carousel.querySelector('[data-pause]');
  let index=0,playing=!reduced.matches,timer=null,hover=false,focus=false;
  function display(i){window.dispatchEvent(new Event('mts-slide-change'));index=(i+slides.length)%slides.length;carousel.dataset.theme=String(index);slides.forEach((s,n)=>{s.hidden=n!==index;s.classList.toggle('is-entering',n===index);s.querySelectorAll('.sculpture').forEach(f=>f.dataset.suspended=String(n!==index));if(n===index){const img=s.querySelector('img');if(img)img.loading='eager'}});tabs.forEach((b,n)=>b.setAttribute('aria-pressed',String(n===index)))}
  function schedule(){clearTimeout(timer);if(playing&&!hover&&!focus&&!document.hidden&&!reduced.matches)timer=setTimeout(()=>{display(index+1);schedule()},9000)}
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
  reduced.addEventListener('change',()=>{playing=!reduced.matches;paint();schedule()});
  display(0);paint();schedule();
 }
 reduced.addEventListener('change',()=>{document.documentElement.classList.toggle('js-motion',!reduced.matches);if(reduced.matches){reveals.forEach(e=>e.classList.add('is-visible'));revealObserver?.disconnect()}});
 document.addEventListener('visibilitychange',()=>figures.forEach(f=>f.dataset.suspended=String(document.hidden)));
 const menu=document.querySelector('.mobile-nav');
 if(menu){document.addEventListener('click',e=>{if(menu.open&&!menu.contains(e.target))menu.open=false});menu.addEventListener('keydown',e=>{if(e.key==='Escape'){menu.open=false;menu.querySelector('summary').focus()}})}
})();
