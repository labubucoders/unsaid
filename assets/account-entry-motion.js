/* Keep account dialog behavior accessible without entrance animation. */
(()=>{
 const opener=document.getElementById('openAccount');
 const modal=document.getElementById('accountModal');
 if(!opener||!modal)return;
 const closeButton=modal.querySelector('#closeAccount');
 let returnFocusElement=null;
 let wasOpen=false;
 const open=()=>{
  modal.classList.add('open');
  modal.setAttribute('aria-hidden','false');
 };
 const close=()=>{
  modal.classList.remove('open');
  modal.setAttribute('aria-hidden','true');
 };
 opener.addEventListener('click',open);
 closeButton?.addEventListener('click',close);
 modal.addEventListener('click',event=>{if(event.target===modal)close()});
 document.addEventListener('keydown',event=>{if(event.key==='Escape'&&modal.classList.contains('open'))close()});
 const syncFocus=()=>{
  const isOpen=modal.classList.contains('open')&&modal.getAttribute('aria-hidden')!=='true';
  if(isOpen&&!wasOpen){
   returnFocusElement=document.activeElement;
   wasOpen=true;
   const first=modal.querySelector('input:not([hidden]):not([disabled]),button:not([disabled]),a[href]');
   (first||closeButton)?.focus({preventScroll:true});
  }else if(!isOpen&&wasOpen){
   wasOpen=false;
   if(returnFocusElement?.isConnected&&typeof returnFocusElement.focus==='function')returnFocusElement.focus({preventScroll:true});
   returnFocusElement=null;
  }
 };
 new MutationObserver(syncFocus).observe(modal,{attributes:true,attributeFilter:['class','aria-hidden']});
 document.addEventListener('keydown',event=>{
  if(event.key!=='Tab'||!modal.classList.contains('open')||modal.getAttribute('aria-hidden')==='true')return;
  const focusable=[...modal.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')]
   .filter(element=>!element.hidden&&element.getClientRects().length);
  if(!focusable.length){event.preventDefault();return;}
  const first=focusable[0],last=focusable[focusable.length-1];
  if(event.shiftKey&&(document.activeElement===first||!modal.contains(document.activeElement))){event.preventDefault();last.focus();}
  else if(!event.shiftKey&&(document.activeElement===last||!modal.contains(document.activeElement))){event.preventDefault();first.focus();}
 });
 if(new URLSearchParams(location.search).get('account')==='1')open();
})();
