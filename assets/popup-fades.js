/* Share opacity-only popup transitions and keep closed surfaces inert. */
(()=>{
 const wrappers='#toolsDropdown,#standaloneToolsMenu,#navLinks,#toast,.cookie-consent,.account-modal,.tools-modal,.admin-modal,.checkin-modal,.schedule-modal-backdrop,.mood-delete-dialog';
 const selector=`${wrappers},[role="dialog"],.modal-window`;
 const states=new WeakMap(),timers=new WeakMap(),reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const independentMenus='#toolsDropdown,#standaloneToolsMenu';
 const header=document.querySelector('.top');
 if(header){
  const syncHeader=()=>header.classList.toggle('is-scrolled',window.scrollY>24);
  syncHeader();
  window.addEventListener('scroll',syncHeader,{passive:true});
 }
 const candidates=new Set([...document.querySelectorAll(selector)].filter(el=>el.matches(independentMenus)||!el.parentElement?.closest(wrappers)));
 const isOpen=el=>{
  if(el.id==='navLinks'){
   if(el.classList.contains('popup-fade-leaving')&&!el.classList.contains('open'))return false;
   const style=getComputedStyle(el);
   return style.display!=='none'&&style.visibility!=='hidden'&&el.getClientRects().length>0;
  }
  if(el.id==='toolsDropdown'||el.id==='standaloneToolsMenu')return !el.hidden&&states.get(el)!=='closing'&&!el.classList.contains('is-closing');
  if(el.id==='toast')return el.classList.contains('show');
  if(el.classList.contains('schedule-modal-backdrop'))return el.classList.contains('is-open');
  if(el.classList.contains('is-closing'))return false;
  if(el.getAttribute('aria-hidden')==='true')return false;
  const style=getComputedStyle(el);
  return !el.hidden&&style.display!=='none'&&style.visibility!=='hidden'&&el.getClientRects().length>0;
 };
 const open=el=>{
  clearTimeout(timers.get(el));states.set(el,'open');
  if(el.hidden)el.hidden=false;
  el.inert=false;el.setAttribute('aria-hidden','false');el.classList.remove('popup-fade-leaving');
  if(reduced.matches){el.classList.remove('popup-fade-entering');return}
  el.classList.add('popup-fade-entering');
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
   if(states.get(el)==='open')el.classList.remove('popup-fade-entering');
  }));
 };
 const close=el=>{
  el.inert=true;el.setAttribute('aria-hidden','true');
  if(reduced.matches){
   states.set(el,'closed');el.classList.remove('popup-fade-entering','popup-fade-leaving');
   if(el.id==='toolsDropdown'||el.id==='standaloneToolsMenu'){el.hidden=true;el.classList.remove('is-closing')}
   return;
  }
  states.set(el,'closing');el.classList.remove('popup-fade-entering');
  if(el.id==='toolsDropdown'||el.id==='standaloneToolsMenu')el.hidden=false;
  if(el.id==='navLinks'){
   el.classList.add('open');
   el.getBoundingClientRect();
  }
  el.classList.add('popup-fade-leaving');
  if(el.id==='navLinks')el.classList.remove('open');
  const timer=setTimeout(()=>{
   if(isOpen(el)){open(el);return}
   states.set(el,'closed');el.classList.remove('popup-fade-leaving','popup-fade-entering');
   if(el.id==='toolsDropdown'||el.id==='standaloneToolsMenu'){el.hidden=true;el.classList.remove('is-closing')}
  },240);
  timers.set(el,timer);
 };
 const sync=el=>{
  const wanted=isOpen(el),state=states.get(el);
  if(wanted&&state!=='open')open(el);
  else if(!wanted&&state==='open')close(el);
 };
 const register=el=>{
  if(candidates.has(el)||!el.matches(independentMenus)&&el.parentElement?.closest(wrappers))return;
  candidates.add(el);
  const visible=isOpen(el);
  states.set(el,visible?'open':'closed');
  el.inert=!visible;
  el.setAttribute('aria-hidden',String(!visible));
 };
 candidates.forEach(el=>{
  const visible=isOpen(el);
  states.set(el,visible?'open':'closed');
  el.inert=!visible;
  el.setAttribute('aria-hidden',String(!visible));
 });
 const observer=new MutationObserver(records=>{
  for(const record of records){
   if(record.type==='childList'){
    record.addedNodes.forEach(node=>{
     if(!(node instanceof Element))return;
     if(node.matches(selector))register(node);
     node.querySelectorAll(selector).forEach(register);
    });
    continue;
   }
   const el=record.target;
   if(candidates.has(el))sync(el);
  }
 });
 observer.observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['class','hidden','open','aria-hidden','style']});
 window.addEventListener('resize',()=>candidates.forEach(sync));
 document.addEventListener('click',event=>{
  const trigger=event.target instanceof Element?event.target.closest('#openTools,#standaloneToolsBtn'):null;
  if(!trigger)return;
  const menu=document.getElementById(trigger.id==='standaloneToolsBtn'?'standaloneToolsMenu':'toolsDropdown');
  if(!menu||states.get(menu)!=='closing')return;
  event.preventDefault();event.stopImmediatePropagation();open(menu);menu.hidden=false;trigger.setAttribute('aria-expanded','true');
 },true);
})();
