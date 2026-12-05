// Browser-local optical character recognition, not mathematical transcription.
// The default recognizer is initialized lazily and all runtime files are self-hosted.
const runtime=new URL('../vendor/ocr/runtime/',import.meta.url);
const runtimePath=name=>new URL(name,runtime).href;
const MAX_BYTES=12*1024*1024;
const MAX_DECODE_PIXELS=24_000_000;
const MAX_RENDER_AXIS=3600;
const LANGS=new Set(['vie+eng','vie','eng']);

function abortException(){return new DOMException('Đã hủy nhận dạng.','AbortError');}
async function pixels(file){
 // Decode a local Blob, then flatten onto a white canvas, dropping image metadata.
 let image=null, objectUrl=null;
 if(typeof createImageBitmap==='function'){
  try{image=await createImageBitmap(file);}catch{/* use browser Image decoder fallback */}
 }
 if(!image){
  objectUrl=URL.createObjectURL(file);
  image=new Image();
  image.src=objectUrl;
  try{await image.decode();}
  catch(e){URL.revokeObjectURL(objectUrl);throw new Error('Không mở được ảnh. Hãy thử ảnh PNG hoặc JPG khác.',{cause:e});}
 }
 try{
  const width=image.width,height=image.height;
  if(!width||!height||width*height>MAX_DECODE_PIXELS)throw new Error('Ảnh quá lớn để xử lý. Hãy cắt ảnh xuống dưới 24 megapixel.');
  const k=Math.min(1,MAX_RENDER_AXIS/Math.max(width,height));
  const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(width*k));canvas.height=Math.max(1,Math.round(height*k));
  const ctx=canvas.getContext('2d',{alpha:false});
  if(!ctx)throw new Error('Trình duyệt không mở được khung xử lý ảnh.');
  ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);
  return await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('Không chuyển được ảnh sang PNG.')),'image/png'));
 }finally{
  image.close?.();
  if(objectUrl)URL.revokeObjectURL(objectUrl);
 }
}

/**
 * Read text from a PNG/JPEG/WebP Blob without uploading it. The callback gets
 * Tesseract progress events; result confidence is only a rough engine estimate.
 */
export async function recognizeImage(file,{language='vie+eng',signal,onProgress=()=>{},timeoutMs=90000}={}){
 if(typeof Blob==='undefined'||!(file instanceof Blob)||file.size===0)throw new TypeError('Hãy chọn một ảnh PNG, JPG hoặc WebP.');
 if(file.size>MAX_BYTES)throw new Error('Ảnh lớn hơn 12 MB. Hãy cắt hoặc thu nhỏ ảnh.');
 if(!/^image\/(?:png|jpe?g|webp)$/i.test(file.type))throw new Error('Chỉ nhận ảnh PNG, JPG hoặc WebP.');
 if(!LANGS.has(language))throw new Error('Ngôn ngữ OCR không được hỗ trợ.');
 if(signal?.aborted)throw abortException();
 if(typeof document==='undefined'||typeof WebAssembly==='undefined'||typeof Worker==='undefined')throw new Error('OCR cần trình duyệt hỗ trợ WebAssembly và Web Worker.');

 let worker=null,timer,abort,settled=false;
 const stop=new Promise((_,reject)=>{
  abort=()=>reject(abortException());
  signal?.addEventListener('abort',abort,{once:true});
  const ms=Number.isFinite(timeoutMs)?Math.min(240000,Math.max(10,timeoutMs)):90000;
  timer=setTimeout(()=>reject(new Error('OCR quá thời gian xử lý. Hãy thử ảnh nhỏ hơn hoặc tải lại trang.')),ms);
 });
 const task=async()=>{
  onProgress({status:'preparing image',progress:0});
  const image=await pixels(file);
  if(settled)throw abortException();
  onProgress({status:'loading OCR',progress:0});
  let library;
  try{library=(await import(runtimePath('tesseract.esm.min.js'))).default;}
  catch(e){throw new Error('Không tải được bộ OCR. Trang cần có các tệp OCR đã được dựng và phục vụ cùng miền.',{cause:e});}
  if(settled)throw abortException();
  worker=await library.createWorker(language,library.OEM.LSTM_ONLY,{
   workerPath:runtimePath('worker.min.js'),
   corePath:runtimePath('tesseract-core-lstm.wasm.js'),
   langPath:runtime.href.replace(/\/$/,''),
   workerBlobURL:false,
   legacyCore:false,
   legacyLang:false,
   gzip:true,
   cachePath:'chdtex-ocr-v6-model-1',
   logger:event=>{if(!settled)onProgress(event);},
   errorHandler:()=>{},
  });
  if(settled){await worker.terminate();worker=null;throw abortException();}
  await worker.setParameters({tessedit_pageseg_mode:library.PSM.AUTO,preserve_interword_spaces:'1',user_defined_dpi:'300'});
  const {data}=await worker.recognize(image);
  return {text:String(data?.text??'').trim().normalize('NFC'),confidence:Number.isFinite(data?.confidence)?data.confidence:null};
 };
 try{return await Promise.race([task(),stop]);}
 finally{
  settled=true;clearTimeout(timer);signal?.removeEventListener('abort',abort);
  if(worker){await worker.terminate().catch(()=>{});worker=null;}
 }
}

const translations={
 'preparing image':'Đang chuẩn bị ảnh',
 'loading OCR':'Đang nạp bộ OCR',
 'loading tesseract core':'Đang nạp bộ máy nhận dạng',
 'initializing tesseract':'Đang khởi động bộ máy',
 'loading language traineddata':'Đang tải mô hình ngôn ngữ',
 'initializing api':'Đang chuẩn bị nhận dạng',
 'recognizing text':'Đang nhận dạng chữ',
};
let serial=0;
export function mountOCR(container,{onText}={}){
 if(!container?.replaceChildren)throw new TypeError('Cần một vùng giao diện OCR.');
 const id='chdtex-ocr-'+(++serial);
 const root=document.createElement('div');root.className='chd-ocr';
 root.innerHTML='<p>Nhận dạng chữ trong ảnh ngay trên thiết bị. Lần đầu tải khoảng 8,5 MB. Công cụ chỉ lấy văn bản, không dựng phân số, căn, chỉ số hay công thức LaTeX từ ảnh.</p>'
 +'<div class="row"><label>Ảnh <input data-field="file" type="file" accept="image/png,image/jpeg,image/webp"></label>'
 +'<label>Ngôn ngữ <select data-field="language"><option value="vie+eng">Tiếng Việt + Anh</option><option value="vie">Tiếng Việt</option><option value="eng">Tiếng Anh</option></select></label>'
 +'<button type="button" class="primary" data-field="go" disabled>Nhận dạng chữ</button><button type="button" data-field="cancel" hidden>Hủy</button></div>'
 +'<p data-field="status" role="status">Chọn một ảnh rõ nét để bắt đầu.</p><progress data-field="progress" value="0" max="1" aria-label="Tiến độ nhận dạng" hidden></progress>'
 +'<label>Văn bản nhận dạng <textarea data-field="output" rows="6" spellcheck="false" style="display:block;box-sizing:border-box;width:100%;margin:.45rem 0 .7rem"></textarea></label>'
 +'<div class="row"><button type="button" data-field="copy" disabled>Chép văn bản</button><button type="button" data-field="insert" disabled>Đưa sang ô chuyển đổi</button></div>'
 +'<p>Hãy kiểm tra dấu tiếng Việt, ký hiệu Toán và thứ tự dòng trước khi chèn.</p>';
 root.id=id;container.replaceChildren(root);
 const fields=Object.fromEntries([...root.querySelectorAll('[data-field]')].map(el=>[el.dataset.field,el]));
 let active=null;
 const refresh=()=>{
  fields.file.disabled=!!active;fields.language.disabled=!!active;
  fields.go.disabled=!!active||!fields.file.files.length;
  fields.cancel.hidden=!active;
  fields.progress.hidden=!active;
  const ready=!active&&fields.output.value.trim().length>0;
  fields.copy.disabled=!ready;fields.insert.disabled=!ready;
  fields.insert.hidden=typeof onText!=='function';
 };
 fields.file.addEventListener('change',()=>{
  fields.output.value='';
  fields.status.textContent=fields.file.files.length?'Ảnh đã sẵn sàng. Nhấn Nhận dạng chữ.':'Chọn một ảnh rõ nét để bắt đầu.';
  refresh();
 });
 fields.output.addEventListener('input',refresh);
 fields.cancel.addEventListener('click',()=>active?.abort());
 fields.copy.addEventListener('click',async()=>{
  try{await navigator.clipboard.writeText(fields.output.value);fields.status.textContent='Đã chép văn bản.';}
  catch{fields.output.focus();fields.output.select();fields.status.textContent='Đã chọn văn bản. Hãy nhấn Ctrl/Cmd+C để chép.';}
 });
 fields.insert.addEventListener('click',async()=>{
  if(typeof onText!=='function'||!fields.output.value.trim())return;
  try{
   const accepted=await onText(fields.output.value.trim());
   fields.status.textContent=accepted===false?'Đã giữ nguyên văn bản đang nhập.':'Đã chuyển văn bản sang ô chuyển đổi.';
  }
  catch(e){fields.status.textContent=e?.message||'Chưa chèn được văn bản.';}
 });
 fields.go.addEventListener('click',async()=>{
  if(active||!fields.file.files.length)return;
  const controller=new AbortController();active=controller;fields.progress.removeAttribute('value');refresh();
  try{
   const r=await recognizeImage(fields.file.files[0],{
    language:fields.language.value,signal:controller.signal,
    onProgress:({status,progress})=>{
     if(status==='recognizing text'&&Number.isFinite(progress))fields.progress.value=Math.max(0,Math.min(1,progress));
     else fields.progress.removeAttribute('value');
     fields.status.textContent=(translations[status]||'Đang xử lý ảnh')+'…';
    },
   });
   fields.output.value=r.text;
   fields.status.textContent=r.text?'Nhận dạng xong. Kiểm tra lại văn bản trước khi dùng.':'Không đọc được chữ. Thử ảnh rõ hơn hoặc chọn ngôn ngữ khác.';
  }catch(e){fields.status.textContent=e?.name==='AbortError'?'Đã hủy nhận dạng.':e?.message||'Không thể nhận dạng ảnh.';}
  finally{if(active===controller)active=null;refresh();}
 });
 refresh();
 return {destroy(){active?.abort();root.remove();}};
}
