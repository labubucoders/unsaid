(()=>{
 const page=document.querySelector('[data-settings-page]');
 if(!page)return;
 const root=document.documentElement;
 const status=document.getElementById('settingsStatus');
 const themeControls=[...page.querySelectorAll('input[name="theme"]')];
 const textSize=document.getElementById('textSize');
 const reducedMotion=document.getElementById('reducedMotion');
 const analyticsConsent=document.getElementById('analyticsConsent');
 const showStatus=message=>{
  if(status)status.textContent=message;
 };
 const persist=(key,value)=>{
  try{
   localStorage.setItem(key,value);
   return true;
  }catch{
   showStatus('Your browser could not save this setting. Check its storage permissions and try again.');
   return false;
  }
 };
 const setTheme=theme=>{
  const dark=theme==='dark';
  root.dataset.theme=dark?'dark':'light';
  const toggle=document.getElementById('themeToggle');
  if(toggle){
   toggle.setAttribute('aria-pressed',String(dark));
   toggle.setAttribute('aria-label',dark?'Switch to light mode':'Switch to dark mode');
   toggle.title=dark?'Switch to light mode':'Switch to dark mode';
  }
  if(persist('unsaid-theme',dark?'dark':'light'))showStatus('Appearance preference saved.');
 };
 const readAnalyticsConsent=()=>{
  try{
   const saved=JSON.parse(localStorage.getItem('unsaid-cookie-consent')||'null');
   return saved?.analytics===true;
  }catch{
   showStatus('Your saved privacy preference could not be read. Choose it again to replace it.');
   return false;
  }
 };

 let savedTheme='light';
 let savedTextSize='normal';
 let savedReducedMotion=false;
 try{
  savedTheme=localStorage.getItem('unsaid-theme')==='dark'?'dark':'light';
  const storedTextSize=localStorage.getItem('unsaid-text-size');
  if(['small','normal','large'].includes(storedTextSize))savedTextSize=storedTextSize;
  savedReducedMotion=localStorage.getItem('unsaid-reduced-motion')==='true';
 }catch{
  showStatus('Your browser did not allow saved settings to be read. Changes may not persist.');
 }
 themeControls.forEach(control=>{control.checked=control.value===savedTheme});
 textSize.value=savedTextSize;
 reducedMotion.checked=savedReducedMotion;
 analyticsConsent.checked=readAnalyticsConsent();

 themeControls.forEach(control=>control.addEventListener('change',()=>{
  if(control.checked)setTheme(control.value);
 }));
 textSize.addEventListener('change',()=>{
  root.dataset.textSize=textSize.value;
  if(persist('unsaid-text-size',textSize.value))showStatus('Text size preference saved.');
 });
 reducedMotion.addEventListener('change',()=>{
  if(reducedMotion.checked)root.dataset.reducedMotion='true';
  else delete root.dataset.reducedMotion;
  if(persist('unsaid-reduced-motion',String(reducedMotion.checked)))showStatus('Motion preference saved.');
 });
 analyticsConsent.addEventListener('change',()=>{
  const consent={choice:analyticsConsent.checked?'settings':'essential',analytics:analyticsConsent.checked};
  if(persist('unsaid-cookie-consent',JSON.stringify(consent)))showStatus('Privacy preference saved for this browser.');
 });
 document.getElementById('clearSiteData')?.addEventListener('click',()=>{
  if(!window.confirm('Clear Unsaid data saved in this browser, including drafts, tool entries and preferences? Your account data is not deleted.'))return;
  try{
   const keys=Array.from({length:localStorage.length},(_,index)=>localStorage.key(index))
    .filter(key=>key?.startsWith('unsaid'));
   keys.forEach(key=>localStorage.removeItem(key));
   root.dataset.theme='light';
   root.dataset.textSize='normal';
   delete root.dataset.reducedMotion;
   const toggle=document.getElementById('themeToggle');
   if(toggle){
    toggle.setAttribute('aria-pressed','false');
    toggle.setAttribute('aria-label','Switch to dark mode');
    toggle.title='Switch to dark mode';
   }
   themeControls.forEach(control=>{control.checked=control.value==='light'});
   textSize.value='normal';
   reducedMotion.checked=false;
   analyticsConsent.checked=false;
   showStatus('Unsaid data saved in this browser has been cleared. Account data was not changed.');
  }catch{
   showStatus('Some saved data could not be cleared. Check your browser storage permissions and try again.');
  }
 });
})();
