/* Shared pull-to-refresh: touch and trackpad gestures, with a keyboard-accessible button. */
(()=>{
 const threshold=96;
 const refreshThreshold=threshold*1.15;
 const refreshDelay=1200;
 const interactive='button,a,input,select,textarea,summary,[role=button],[contenteditable=true]';
 let pulling=false,refreshing=false,startY=0,pullAmount=0,wheelDistance=0,wheelTimer=0,refreshTimer=0,settleTimer=0,cancelStartY=null;
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
 const indicator=document.createElement('div');
 indicator.className='pull-refresh-indicator';indicator.setAttribute('role','status');indicator.setAttribute('aria-live','polite');indicator.setAttribute('aria-label','Pull down to refresh');indicator.setAttribute('aria-hidden','true');
 indicator.innerHTML='<span class="pull-refresh-spinner" aria-hidden="true"></span>';
 document.documentElement.append(indicator);
 const resisted=distance=>Math.min(threshold*1.5,threshold*1.8*(1-Math.exp(-distance/(threshold*1.25))));
 const setPull=distance=>{
  pullAmount=resisted(Math.max(0,distance));
  const progress=Math.min(pullAmount/refreshThreshold,1);
  document.body.style.transform=`translateY(${pullAmount}px)`;
  indicator.style.setProperty('--pull-progress',progress);
  const indicatorY=pullAmount/2-21;
  indicator.style.transform=`translate(-50%,${indicatorY}px)`;
  const visible=progress>=.2;
  indicator.classList.toggle('is-visible',visible);
  indicator.setAttribute('aria-hidden',String(!visible));
  indicator.classList.toggle('is-ready',pullAmount>=refreshThreshold);
 };
 const clearBodyTransition=()=>{
  clearTimeout(settleTimer);settleTimer=0;
  document.body.style.transition='';
 };
 const reset=()=>{
  pulling=false;pullAmount=0;wheelDistance=0;
  indicator.classList.remove('is-pulling','is-ready','is-visible','is-refreshing');indicator.setAttribute('aria-label','Pull down to refresh');indicator.setAttribute('aria-hidden','true');
  indicator.style.setProperty('--pull-progress',0);indicator.style.transform='translate(-50%,-52px)';
  document.body.style.transform='';
  if(document.body.style.transition){
   clearTimeout(settleTimer);
   settleTimer=setTimeout(()=>{document.body.style.transition='';settleTimer=0},360);
  }
 };
 const cancelRefresh=()=>{
  if(!refreshing)return;
  clearTimeout(refreshTimer);refreshTimer=0;refreshing=false;
  if(!reduced.matches)document.body.style.transition='transform .32s cubic-bezier(.22,1,.36,1)';
  reset();
 };
 const authModal=document.querySelector('.account-modal');
 const authCard=authModal?.querySelector('.account-auth-card');
 const authPopupOpen=()=>Boolean(authCard&&authModal?.classList.contains('open'));
 const stopForAuthPopup=()=>{
  if(!authPopupOpen())return false;
  cancelStartY=null;clearTimeout(wheelTimer);wheelTimer=0;
  if(refreshing)cancelRefresh();else if(pulling)reset();
  return true;
 };
 if(authModal&&authCard)new MutationObserver(stopForAuthPopup).observe(authModal,{attributes:true,attributeFilter:['class']});
 const refresh=()=>{
  if(refreshing)return;refreshing=true;pulling=false;
  indicator.classList.remove('is-pulling','is-ready');indicator.classList.add('is-refreshing');indicator.setAttribute('aria-label','Refreshing page');indicator.setAttribute('aria-hidden','false');
  pullAmount=Math.max(pullAmount,refreshThreshold);
  indicator.style.transform=`translate(-50%,${pullAmount/2-21}px)`;
  if(!reduced.matches){document.body.style.transition='transform .32s cubic-bezier(.22,1,.36,1)';document.body.style.transform=`translateY(${pullAmount}px)`}
  refreshTimer=setTimeout(()=>location.reload(),refreshDelay);
 };
 const finish=()=>{if(!pulling)return;if(stopForAuthPopup())return;if(pullAmount>=refreshThreshold)refresh();else reset()};
 const blocked=target=>target instanceof Element&&target.closest(interactive);
 document.addEventListener('touchstart',event=>{
  if(event.touches.length!==1)return;
  if(stopForAuthPopup())return;
  if(refreshing){cancelStartY=event.touches[0].clientY;return}
  if(window.scrollY>0||blocked(event.target))return;
  clearBodyTransition();
  startY=event.touches[0].clientY;pulling=true;pullAmount=0;indicator.classList.add('is-pulling');
 },{passive:true});
 document.addEventListener('touchmove',event=>{
  if(event.touches.length!==1)return;
  if(stopForAuthPopup())return;
  if(refreshing){
   if(cancelStartY!==null&&event.touches[0].clientY<cancelStartY-12){event.preventDefault();cancelStartY=null;cancelRefresh()}
   return;
  }
  if(!pulling)return;
  const distance=event.touches[0].clientY-startY;
  if(distance<=0){reset();return}
  event.preventDefault();setPull(distance);
 },{passive:false});
 document.addEventListener('touchend',()=>{cancelStartY=null;if(pulling)finish()},{passive:true});
 document.addEventListener('touchcancel',()=>{cancelStartY=null;if(pulling)reset()},{passive:true});
 // At the top, an upward two-finger trackpad scroll represents pulling the page down.
 document.addEventListener('wheel',event=>{
  if(event.ctrlKey||event.deltaY===0)return;
  if(stopForAuthPopup())return;
  if(refreshing){
   if(event.deltaY>0&&!blocked(event.target)){event.preventDefault();cancelRefresh()}
   return;
  }
  if(blocked(event.target))return;
  if(!pulling){if(window.scrollY>0||event.deltaY>=0)return;clearBodyTransition();pulling=true;wheelDistance=0;indicator.classList.add('is-pulling')}
  if(event.deltaY>=0){wheelDistance=Math.max(0,wheelDistance-event.deltaY);setPull(wheelDistance);if(wheelDistance===0)reset()}
  else{event.preventDefault();wheelDistance=Math.min(240,wheelDistance+Math.abs(event.deltaY));setPull(wheelDistance)}
  clearTimeout(wheelTimer);wheelTimer=setTimeout(finish,180);
 },{passive:false});
})();
