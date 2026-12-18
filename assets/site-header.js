/* Shared header controls for pages adopting the index.html navigation. */
(()=>{const root=document.documentElement;const toggle=document.getElementById('themeToggle');const menuButton=document.getElementById('menuBtn');const links=document.getElementById('navLinks');const toolsButton=document.getElementById('openTools');const tools=document.getElementById('toolsDropdown');
 const setTheme=dark=>{root.dataset.theme=dark?'dark':'light';try{localStorage.setItem('unsaid-theme',dark?'dark':'light')}catch{}if(toggle){toggle.setAttribute('aria-pressed',String(dark));toggle.setAttribute('aria-label',dark?'Switch to light mode':'Switch to dark mode');toggle.title=dark?'Switch to light mode':'Switch to dark mode'}};
 let saved=null;try{saved=localStorage.getItem('unsaid-theme')}catch{}if(saved)setTheme(saved==='dark');
 toggle?.addEventListener('click',()=>setTheme(root.dataset.theme!=='dark'));
 menuButton?.setAttribute('aria-controls','navLinks');
 menuButton?.setAttribute('aria-expanded',String(Boolean(links?.classList.contains('open'))));
 menuButton?.addEventListener('click',()=>{const open=links?.classList.toggle('open')??false;menuButton.setAttribute('aria-expanded',String(open))});
 links?.querySelectorAll('a').forEach(link=>link.addEventListener('click',()=>{
  links.classList.remove('open');menuButton?.setAttribute('aria-expanded','false');
 }));
 toolsButton?.addEventListener('click',event=>{event.stopPropagation();const open=tools?.hidden??true;if(tools)tools.hidden=!open;toolsButton.setAttribute('aria-expanded',String(open))});
 document.addEventListener('click',event=>{if(tools&&!tools.hidden&&!tools.contains(event.target)&&!toolsButton?.contains(event.target)){tools.hidden=true;toolsButton?.setAttribute('aria-expanded','false')}if(links?.classList.contains('open')&&!links.contains(event.target)&&!menuButton?.contains(event.target)){links.classList.remove('open');menuButton?.setAttribute('aria-expanded','false')}});
 document.addEventListener('keydown',event=>{if(event.key==='Escape'){if(tools)tools.hidden=true;toolsButton?.setAttribute('aria-expanded','false');links?.classList.remove('open');menuButton?.setAttribute('aria-expanded','false')}});
})();
