/* Simultaneous, stationary crossfade for light/dark theme changes. */
(()=>{
 const root=document.documentElement;
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
 const applySavedPreferences=()=>{
  try{
   const textSize=localStorage.getItem('unsaid-text-size');
   if(['small','normal','large'].includes(textSize))root.dataset.textSize=textSize;
   else delete root.dataset.textSize;
   if(localStorage.getItem('unsaid-reduced-motion')==='true')root.dataset.reducedMotion='true';
   else delete root.dataset.reducedMotion;
  }catch{}
 };
 applySavedPreferences();
 const apply=dark=>{
  root.dataset.theme=dark?'dark':'light';
  try{localStorage.setItem('unsaid-theme',dark?'dark':'light')}catch{}
  const toggle=document.getElementById('themeToggle');
  if(toggle){toggle.setAttribute('aria-pressed',String(dark));toggle.setAttribute('aria-label',dark?'Switch to light mode':'Switch to dark mode');toggle.title=dark?'Switch to light mode':'Switch to dark mode'}
 };
 document.addEventListener('click',event=>{
  const toggle=event.target instanceof Element?event.target.closest('#themeToggle'):null;
  if(!toggle)return;
  event.preventDefault();event.stopImmediatePropagation();
  const dark=root.dataset.theme!=='dark';
  if(reduced.matches||root.dataset.reducedMotion==='true'||typeof document.startViewTransition!=='function'){apply(dark);return}
  root.classList.add('theme-change-active');
  const transition=document.startViewTransition(()=>apply(dark));
  transition.finished.finally(()=>root.classList.remove('theme-change-active'));
 },true);
})();
