// Resize the two desktop panels without recreating the editor or PDF iframe.
const key='chdtex-workspace-split-v1';
const initial=0.5;
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));

export function mountWorkspaceSplit(workspace,separator){
 const sourcePanel=workspace.querySelector('#sourcePane');
 let ratio=initial, drag=null;
 try{
  const saved=localStorage.getItem(key);
  if(saved!==null&&Number.isFinite(Number(saved)))ratio=clamp(Number(saved),0,1);
 }catch{}
 function geometry(){
  const gap=separator.getBoundingClientRect().width;
  const width=workspace.getBoundingClientRect().width-gap;
  const minPixels=parseFloat(getComputedStyle(workspace).getPropertyValue('--pane-min'))||260;
  const min=width>0?Math.min(minPixels/width,.42):.42;
  return {gap,width,min};
 }
 function readout(){
  const {gap,width,min}=geometry();
  if(!gap||width<=0)return;
  const pct=Math.round(sourcePanel.getBoundingClientRect().width/width*100);
  separator.setAttribute('aria-valuemin',String(Math.round(min*100)));
  separator.setAttribute('aria-valuemax',String(Math.round((1-min)*100)));
  separator.setAttribute('aria-valuenow',String(pct));
  separator.setAttribute('aria-valuetext','Mã nguồn '+pct+'%, PDF '+(100-pct)+'%');
 }
 function render(){
  workspace.style.setProperty('--source-weight',(ratio*100)+'fr');
  workspace.style.setProperty('--pdf-weight',((1-ratio)*100)+'fr');
  readout();
 }
 function save(){try{localStorage.setItem(key,String(ratio))}catch{}}
 function set(value,min){ratio=clamp(value,min,1-min);render()}
 function finish(event){
  if(!drag||event.pointerId!==drag.id)return;
  drag=null;
  document.documentElement.classList.remove('chd-splitting');
  if(separator.hasPointerCapture(event.pointerId))separator.releasePointerCapture(event.pointerId);
  save();
 }
 separator.addEventListener('pointerdown',event=>{
  if(drag||event.button!==0||!event.isPrimary)return;
  const {gap,width,min}=geometry();
  if(!gap||width<=0)return;
  event.preventDefault();
  separator.focus({preventScroll:true});
  separator.setPointerCapture(event.pointerId);
  drag={id:event.pointerId,x:event.clientX,source:sourcePanel.getBoundingClientRect().width,width,min};
  document.documentElement.classList.add('chd-splitting');
 });
 separator.addEventListener('pointermove',event=>{
  if(!drag||event.pointerId!==drag.id)return;
  set((drag.source+event.clientX-drag.x)/drag.width,drag.min);
 });
 for(const type of ['pointerup','pointercancel','lostpointercapture'])separator.addEventListener(type,finish);
 separator.addEventListener('dblclick',()=>{
  const {gap,min}=geometry();
  if(gap){set(initial,min);save()}
 });
 separator.addEventListener('keydown',event=>{
  const {gap,width,min}=geometry();
  if(!gap||width<=0)return;
  const current=sourcePanel.getBoundingClientRect().width/width;
  const step=event.shiftKey?.10:.025;
  const next={ArrowLeft:current-step,ArrowRight:current+step,Home:min,End:1-min,Enter:initial}[event.key];
  if(typeof next!=='number')return;
  event.preventDefault();set(next,min);save();
 });
 render();
 new ResizeObserver(readout).observe(workspace);
}
