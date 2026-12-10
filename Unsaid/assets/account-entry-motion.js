/* Fade in the account panel, then animate each text item in parallel. */
(()=>{
 const opener=document.getElementById('openAccount');
 const modal=document.getElementById('accountModal');
 if(!opener||!modal)return;
 const card=modal.querySelector('.account-card');
 const closeButton=modal.querySelector('#closeAccount');
 let placeholderTimers=[];
 const paceFor=length=>Math.min(73.3,Math.max(12,933/Math.max(1,length)));
 const typeIn=()=>{
  if(!card)return;
  placeholderTimers.forEach(item=>clearTimeout(item.timer));placeholderTimers=[];
  const walker=document.createTreeWalker(card,NodeFilter.SHOW_TEXT);
  const textNodes=[];
  while(walker.nextNode()){
   const node=walker.currentNode;
   if(!node.nodeValue.trim()||node.parentElement?.closest('.social-auth,.account-close,.account-motion-a11y'))continue;
   textNodes.push(node);
  }
  for(const node of textNodes){
   const value=node.nodeValue;
   const letters=Array.from(value);
   const fragment=document.createDocumentFragment();
   const run=document.createElement('span');
   run.className='account-type-run';run.setAttribute('aria-hidden','true');
   run.style.setProperty('--account-char-delay',`${paceFor(letters.length)}ms`);
   letters.forEach((letter,index)=>{
    const span=document.createElement('span');
    span.className='account-type-letter';
    span.style.setProperty('--letter-index',String(index));
    span.textContent=letter;
    run.append(span);
   });
   const accessible=document.createElement('span');
   accessible.className='account-motion-a11y';accessible.textContent=value;
   fragment.append(run,accessible);node.replaceWith(fragment);
  }
  card.querySelectorAll('input[placeholder]:not([hidden])').forEach(input=>{
   const value=input.dataset.accountMotionPlaceholder||input.placeholder;
   if(!value)return;
   input.dataset.accountMotionPlaceholder=value;
   input.placeholder='';
   const letters=Array.from(value),pace=paceFor(letters.length);
   letters.forEach((_,index)=>{
    const timer=setTimeout(()=>{
     if(document.activeElement!==input&&!input.value)input.placeholder=value.slice(0,index+1);
    },index*pace);
    placeholderTimers.push({input,timer});
   });
   if(!input.dataset.accountMotionFocusBound){
    input.addEventListener('focus',()=>{
     placeholderTimers=placeholderTimers.filter(item=>{
      if(item.input===input){clearTimeout(item.timer);return false}
      return true;
     });
     if(!input.value)input.placeholder=input.dataset.accountMotionPlaceholder||'';
    });
    input.dataset.accountMotionFocusBound='true';
   }
  });
 };
 const animate=()=>{
  modal.classList.add('open');modal.setAttribute('aria-hidden','false');
  card?.classList.remove('account-card-entering');
  if(card){
   card.querySelectorAll('.account-motion-a11y').forEach(node=>node.remove());
   card.querySelectorAll('.account-type-run').forEach(run=>run.replaceWith(document.createTextNode(run.textContent||'')));
  }
  typeIn();
  if(card){void card.offsetWidth;card.classList.add('account-card-entering')}
 };
 opener.addEventListener('click',()=>requestAnimationFrame(animate));
 const close=()=>{modal.classList.remove('open');modal.setAttribute('aria-hidden','true');card?.classList.remove('account-card-entering');placeholderTimers.forEach(item=>clearTimeout(item.timer));placeholderTimers=[]};
 closeButton?.addEventListener('click',close);
 modal.addEventListener('click',event=>{if(event.target===modal)close()});
 document.addEventListener('keydown',event=>{if(event.key==='Escape'&&modal.classList.contains('open'))close()});
 if(new URLSearchParams(location.search).get('account')==='1')requestAnimationFrame(animate);
})();
