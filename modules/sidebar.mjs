const MQ='(max-width: 770px)', pref='chdtex-sidebar-v1';
export function mountSidebar(){
 const root=document.documentElement,media=matchMedia(MQ),drawer=document.getElementById('sidebar'),
  toggle=document.getElementById('navToggle'), shade=document.getElementById('navShade'), pages=document.getElementById('workPages');
 let desktop=true,mobile=false;
 try{desktop=localStorage.getItem(pref)!=='closed'}catch{}
 const open=()=>media.matches?mobile:desktop;
 function sync(){
  const state=open(),overlay=media.matches&&state;
  root.dataset.rail=state?'open':'closed';
  root.dataset.drawer=overlay?'open':'closed';
  toggle.setAttribute('aria-expanded',String(state));
  drawer.inert=!state;
  pages.inert=overlay;
 }
 function set(state,focus=false){
  if(media.matches)mobile=state;
  else{desktop=state;try{localStorage.setItem(pref,state?'open':'closed')}catch{}}
  sync();
  if(!state&&(focus||drawer.contains(document.activeElement)))toggle.focus();
  if(state&&media.matches&&focus)(drawer.querySelector('[aria-current="page"]')||drawer.querySelector('nav a')).focus();
 }
 toggle.addEventListener('click',()=>set(!open(),true));
 shade.addEventListener('click',()=>{if(media.matches&&mobile)set(false,true)});
 drawer.addEventListener('click',e=>{if(media.matches&&mobile&&e.target.closest('a[href^="#"]'))set(false,true)});
 addEventListener('hashchange',()=>{if(media.matches&&mobile)set(false,true)});
 document.addEventListener('keydown',e=>{
  if(media.matches&&mobile){
   if(e.key==='Escape'){e.preventDefault();set(false,true)}
   if(e.key==='Tab'){
    const items=[toggle,...drawer.querySelectorAll('a[href]')];
    if(e.shiftKey&&document.activeElement===items[0]){e.preventDefault();items.at(-1).focus()}
    else if(!e.shiftKey&&document.activeElement===items.at(-1)){e.preventDefault();items[0].focus()}
   }
  }
 });
 media.addEventListener('change',()=>{mobile=false;sync();if(!open()&&drawer.contains(document.activeElement))toggle.focus()});
 sync();
}
