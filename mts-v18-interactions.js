/* Progressive select enhancement: the browser's actual form control remains the source of truth.
   No dependencies, no external services, no custom form submission. */
(()=>{
 'use strict';
 let current=null;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase();
 const make=(tag,cls,text)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el};
 for(const select of document.querySelectorAll('.field select')){
  if(select.multiple||select.disabled||!select.id||select.dataset.enhanced)continue;
  const field=select.closest('.field'),label=field.querySelector('label[for="'+CSS.escape(select.id)+'"]');
  if(!label)continue;
  const id='mts-select-'+select.id,options=[...select.options],searchable=select.id==='country'||options.length>12;
  // Leave the ordinary select untouched until the complete replacement is ready.
  const shell=make('div','smart-select'),trigger=make('button','smart-select-trigger'),value=make('span','smart-select-value'),chevron=make('span','select-chevron');
  trigger.type='button';trigger.id=id+'-trigger';value.id=id+'-value';
  label.id=label.id||id+'-label';trigger.setAttribute('aria-labelledby',label.id+' '+value.id);
  trigger.setAttribute('aria-haspopup','listbox');trigger.setAttribute('aria-expanded','false');trigger.setAttribute('aria-controls',id+'-list');
  chevron.setAttribute('aria-hidden','true');trigger.append(value,chevron);
  const popup=make('div','select-popup');popup.hidden=true;
  const list=make('div','select-list');list.id=id+'-list';list.setAttribute('role','listbox');list.setAttribute('aria-labelledby',label.id);list.tabIndex=-1;
  let search=null;
  if(searchable){
   const searchWrap=make('div','select-search-wrap');const glyph=make('span','select-search-icon');glyph.setAttribute('aria-hidden','true');
   search=make('input','select-search');search.type='search';search.placeholder=select.id==='country'?'Search countries or regions':'Search options';
   search.setAttribute('aria-label',select.id==='country'?'Search countries or regions':'Search '+label.textContent.replace(' *',''));
   search.setAttribute('role','combobox');search.setAttribute('aria-autocomplete','list');search.setAttribute('aria-expanded','true');search.setAttribute('aria-controls',list.id);
   search.autocomplete='off';search.spellcheck=false;searchWrap.append(glyph,search);popup.append(searchWrap);
  }
  const entries=options.map((opt,i)=>{
   const row=make('div','select-option'),txt=make('span','select-option-label',opt.textContent),check=make('span','select-check','✓');
   row.id=id+'-option-'+i;row.dataset.index=String(i);row.setAttribute('role','option');row.setAttribute('aria-selected','false');
   if(opt.disabled)row.setAttribute('aria-disabled','true');
   check.setAttribute('aria-hidden','true');row.append(txt,check);list.append(row);return row;
  });
  const empty=make('p','select-empty','No matching options. Try another search.');empty.setAttribute('role','status');empty.hidden=true;
  const error=make('span','select-error');error.id=id+'-error';error.hidden=true;error.setAttribute('role','alert');
  popup.append(list,empty);shell.append(trigger,popup,error);select.after(shell);
  select.classList.add('native-select-enhanced');select.tabIndex=-1;select.setAttribute('aria-hidden','true');select.dataset.enhanced='true';
  let active=-1,opened=false,searchBuffer='',keyTime=0;
  const api={close:(focus=false)=>close(focus),position:positionPopup,shell};
  const visible=()=>entries.map((row,i)=>!row.hidden&&!options[i].disabled?i:-1).filter(i=>i>=0);
  function sync(){
   const opt=select.options[select.selectedIndex];value.textContent=opt?.textContent||'Choose an option';
   trigger.classList.toggle('is-placeholder',!select.value);
   entries.forEach((row,i)=>row.setAttribute('aria-selected',String(i===select.selectedIndex)));
   if(select.validity.valid){trigger.removeAttribute('aria-invalid');trigger.removeAttribute('aria-describedby');error.hidden=true;}
  }
  function setActive(i,scroll=true){
   active=i;entries.forEach((row,n)=>row.classList.toggle('is-active',n===i));
   const focused=search||list;
   if(i>=0){focused.setAttribute('aria-activedescendant',entries[i].id);if(scroll){const a=entries[i].getBoundingClientRect(),b=list.getBoundingClientRect();if(a.top<b.top)list.scrollTop-=b.top-a.top;else if(a.bottom>b.bottom)list.scrollTop+=a.bottom-b.bottom}}
   else focused.removeAttribute('aria-activedescendant');
  }
  function filter(){
   const q=normalize(search?.value.trim()||'');entries.forEach((row,i)=>row.hidden=!!q&&!normalize(options[i].textContent).includes(q));
   const v=visible();empty.hidden=v.length>0;setActive(v.includes(select.selectedIndex)?select.selectedIndex:(v[0]??-1),false);
   list.scrollTop=0;if(active>=0&&!q)setActive(active,true);
  }
  function positionPopup(){
   if(!opened)return;
   const rect=trigger.getBoundingClientRect(),viewport=window.visualViewport;
   const viewportBottom=(viewport?.offsetTop||0)+(viewport?.height||innerHeight),viewportTop=viewport?.offsetTop||0;
   const spaceBelow=viewportBottom-rect.bottom,spaceAbove=rect.top-viewportTop;
   const above=spaceBelow<285&&spaceAbove>spaceBelow;
   shell.classList.toggle('opens-up',above);
   const available=Math.max(140,Math.min(310,(above?spaceAbove-94:spaceBelow)-16));
   popup.style.setProperty('--select-list-limit',Math.max(100,available-(search?58:0))+'px');
  }
  function open(){
   if(opened)return;if(current&&current!==api)current.close(false);current=api;opened=true;shell.classList.add('is-open');popup.hidden=false;
   trigger.setAttribute('aria-expanded','true');if(search)search.value='';
   positionPopup();filter();(search||list).focus({preventScroll:true});
  }
  function close(focus=false){
   if(!opened)return;opened=false;popup.hidden=true;shell.classList.remove('is-open','opens-up');trigger.setAttribute('aria-expanded','false');
   if(current===api)current=null;if(focus)trigger.focus({preventScroll:true});
  }
  function commit(i){
   if(i<0||options[i]?.disabled)return;
   select.selectedIndex=i;select.dispatchEvent(new Event('input',{bubbles:true}));select.dispatchEvent(new Event('change',{bubbles:true}));sync();close(true);
  }
  function keyboard(event){
   const v=visible();if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close(true);return}
   if(event.key==='Tab'){close(false);trigger.focus({preventScroll:true});return}
   if(['ArrowDown','ArrowUp','Home','End'].includes(event.key)){
    event.preventDefault();const idx=v.indexOf(active);const n=event.key==='Home'?v[0]:event.key==='End'?v.at(-1):event.key==='ArrowDown'?v[Math.min(v.length-1,idx+1)]:v[Math.max(0,idx<0?0:idx-1)];setActive(n??-1);return;
   }
   if(event.key==='Enter'||(!search&&event.key===' ')){event.preventDefault();commit(active);return}
   if(!search&&event.key.length===1&&!event.ctrlKey&&!event.metaKey&&!event.altKey){
    const now=Date.now();searchBuffer=(now-keyTime>850?'':searchBuffer)+normalize(event.key);keyTime=now;
    const match=v.find(i=>normalize(options[i].textContent).startsWith(searchBuffer));if(match!==undefined){event.preventDefault();setActive(match)}
   }
  }
  trigger.addEventListener('click',()=>opened?close(true):open());
  trigger.addEventListener('keydown',ev=>{if(['ArrowDown','ArrowUp','Home','End'].includes(ev.key)){ev.preventDefault();open();if(ev.key==='End')setActive(visible().at(-1)??-1)}});
  (search||list).addEventListener('keydown',keyboard);
  if(search)search.addEventListener('input',filter);
  list.addEventListener('pointermove',event=>{const row=event.target.closest('.select-option');if(row&&!options[Number(row.dataset.index)].disabled&&event.pointerType!=='touch')setActive(Number(row.dataset.index),false)});
  // Keep the active combobox focused through option activation. This prevents the
  // focusout event from hiding the list before a mouse or touch click can select.
  list.addEventListener('mousedown',event=>{if(event.target.closest('.select-option'))event.preventDefault()});
  list.addEventListener('click',event=>{const row=event.target.closest('.select-option');if(row)commit(Number(row.dataset.index))});
  label.addEventListener('click',event=>{event.preventDefault();trigger.focus();});
  shell.addEventListener('focusout',event=>{if(event.relatedTarget&&!shell.contains(event.relatedTarget))queueMicrotask(()=>{if(opened&&!shell.contains(document.activeElement))close(false)})});
  select.addEventListener('change',sync);select.addEventListener('input',sync);
  select.addEventListener('invalid',event=>{event.preventDefault();trigger.setAttribute('aria-invalid','true');trigger.setAttribute('aria-describedby',error.id);error.textContent=select.validationMessage||'Please choose an option.';error.hidden=false;if(select.form?.querySelector(':invalid')===select){trigger.focus();trigger.scrollIntoView({block:'nearest'})}});
  select.form?.addEventListener('reset',()=>setTimeout(sync,0));
  sync();
 }
 document.addEventListener('pointerdown',event=>{if(current&&!current.shell.contains(event.target))current.close(false)});
 window.addEventListener('resize',()=>current?.position());window.visualViewport?.addEventListener('resize',()=>current?.position());
 // Light entrance pacing on related cards, with no hidden content and reduced-motion support.
 if(!reduce.matches){
  const groups=['.case-teasers','.case-gallery','.industry-grid','.process-track','.insights-grid','.case-points','.service-directory'];
  for(const group of document.querySelectorAll(groups.join(',')))Array.from(group.children).forEach((card,i)=>card.style.setProperty('--reveal-order',String(i%4)));
  document.querySelectorAll('.work-filters [data-case-filter]').forEach(button=>button.addEventListener('click',()=>{
   if(reduce.matches)return;
   document.querySelectorAll('.work-gallery .case-teaser:not([hidden])').forEach((card,i)=>{
    if(card.animate)card.animate([{opacity:.72,transform:'translateY(8px)'},{opacity:1,transform:'translateY(0)'}],{duration:320,delay:Math.min(i,4)*42,easing:'cubic-bezier(.22,.8,.22,1)'});
   });
  }));
 }
})();
