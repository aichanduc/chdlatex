import {parseSyncTeX,pdfToSource,sourceToPDF} from './synctex.mjs?v=0.4.0';
const ROOT=new URL('../vendor/pdf/runtime/',import.meta.url);
let loader;
async function pdfjs(){return loader??=import(new URL('pdf.mjs',ROOT).href).then(api=>{api.GlobalWorkerOptions.workerSrc=new URL('pdf.worker.mjs',ROOT).href;return api;}).catch(e=>{loader=null;throw e})}
export function mountPdfSync(dialog,{onLine}={}){
 const $=s=>dialog.querySelector(s),canvas=$('canvas'),paper=$('.sync-paper'),marker=$('.sync-mark'), status=$('.sync-status'),sc=$('.sync-scroll');
 let task=null,doc=null,index=null,page=1,vp=null,view=null,work=0,rendering=null;
 const controls=()=>{const ok=!!doc;$('.sync-prev').disabled=!ok||page<=1;$('.sync-next').disabled=!ok||page>=doc.numPages;canvas.hidden=!ok;$('.sync-count').textContent=ok?'Trang '+page+' / '+doc.numPages:''};
 function pointToPx(hit){return vp.convertToViewportPoint(hit.x,view[3]-hit.y);}
 const setText=t=>status.textContent=t;
 function showMarker(hit){
  if(!hit||hit.page!==page||!vp){marker.hidden=true;return}
  let [x,y]=pointToPx(hit);
  const w=Math.min(paper.clientWidth-6,Math.max(42,(hit.width||25)*vp.scale));x=Math.min(Math.max(x-4,0),Math.max(0,paper.clientWidth-w-4));
  const h=Math.max(16,Math.min(28,(hit.height||12)*vp.scale+6));
  marker.hidden=false;marker.style.left=x+'px';marker.style.top=Math.max(0,y-h)+'px';marker.style.width=w+'px';marker.style.height=h+'px';
  sc.scrollTop=Math.max(0,y-sc.clientHeight*.36);
 }
 async function render(number,target){
  if(!doc)return;const generation=work;rendering?.cancel();const old=rendering;rendering=null;
  if(old)try{await old.promise}catch{}
  if(generation!==work||!doc)return;
  marker.hidden=true;const ref=await doc.getPage(number);
  if(generation!==work||!doc)return;
  const normal=ref.getViewport({scale:1}),scale=Math.min(1.6,(Math.max(260,sc.clientWidth-30))/normal.width),dpr=Math.min(2,window.devicePixelRatio||1);
  vp=ref.getViewport({scale});view=ref.view;page=number;
  canvas.style.width=vp.width+'px';canvas.style.height=vp.height+'px';paper.style.width=vp.width+'px';
  canvas.width=Math.ceil(vp.width*dpr);canvas.height=Math.ceil(vp.height*dpr);
  controls();
  rendering=ref.render({canvas,canvasContext:canvas.getContext('2d'),viewport:vp,transform:dpr===1?null:[dpr,0,0,dpr,0,0]});
  try{await rendering.promise}catch(e){if(e?.name==='RenderingCancelledException')return;throw e;}
  if(generation!==work)return;
  if(target){showMarker(target);setText('Trang '+target.page+' · '+target.path+':'+target.line+(target.nearest?' (dòng có nội dung gần nhất)':''))}
  else setText(index?'Bấm vào nội dung PDF để mở dòng LaTeX tương ứng.':'PDF này không có dữ liệu SyncTeX liên kết được.');
 }
 function change(n){if(!doc||n<1||n>doc.numPages)return;render(n).then(()=>sc.scrollTop=0).catch(e=>setText(e.message));}
 $('.sync-prev').onclick=()=>change(page-1);$('.sync-next').onclick=()=>change(page+1);
 canvas.addEventListener('click',event=>{
  if(!index||!vp)return;const b=canvas.getBoundingClientRect(), [x,y]=vp.convertToPdfPoint(event.clientX-b.left,event.clientY-b.top);
  const hit=pdfToSource(index,page,x,view[3]-y);
  if(!hit){setText('Không thấy dòng nguồn sát vị trí đó. Hãy bấm vào một dòng chữ hoặc công thức.');return}
  if(onLine?.(hit.path,hit.line)!==false)dialog.close();
 });
 dialog.addEventListener('close',()=>{work++;rendering?.cancel();rendering=null;task?.destroy().catch(()=>{});task=null;doc=index=vp=view=null;controls();});
 controls();
 return async({pdf,syncTeX,paths,focus,mapLine})=>{
  const generation=++work;doc=null;index=null;page=1;marker.hidden=true;controls();dialog.showModal();setText('Đang mở PDF…');
  try{
   const api=await pdfjs();if(generation!==work)return;
   task=api.getDocument({data:pdf.slice(),isEvalSupported:false,disableFontFace:false,useSystemFonts:true,useWasm:false});
   doc=await task.promise;if(generation!==work)return;
   index=parseSyncTeX(syncTeX,paths,mapLine);
   const target=focus?sourceToPDF(index,focus.path,focus.line):null;
   await render(target?.page||1,target);
   if(focus&&!target&&generation===work)setText('Dòng đang chọn không có vị trí PDF gần đó. Có thể đây là dòng khai báo hoặc chú thích.');
  }catch(e){if(generation===work)setText('Chưa mở được chế độ đồng bộ. Vẫn có thể xem PDF thường. '+e.message);}
 };
}
