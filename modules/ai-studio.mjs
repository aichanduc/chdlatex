import {providers,listModels,convertAI,maxMediaBytes} from './ai-providers.mjs?v=0.5.0';
import {inspectAIInput} from './ai-documents.mjs?v=0.5.0';

const pref=id=>'chdtex-ai-key-v1:'+id;
const providerNotes={
 gemini:'Nhận văn bản, ảnh và PDF. Nếu thiếu model mặc định, bấm Nạp model hoặc nhập tên model trong tài khoản Gemini của bạn.',
 openrouter:'Chọn model có thị giác cho ảnh. PDF có thể được xử lý qua OpenRouter và nhà cung cấp model đã chọn.',
 deepseek:'Dùng deepseek-flash cho ảnh hoặc văn bản; deepseek-v4-pro chỉ dùng văn bản. PDF cần tách chữ trước, hoặc chọn Gemini/OpenRouter cho PDF scan.'
};
const names={image:'Ảnh',pdf:'PDF',docx:'Word',text:'Văn bản'};
const sampleText='Ví dụ: Giải phương trình x² − 5x + 6 = 0.\nTa có (x−2)(x−3)=0, nên x=2 hoặc x=3.';
const sampleCode=String.raw`% Ví dụ có sẵn, không gọi AI.
\textbf{Ví dụ.} Giải phương trình $x^2-5x+6=0$.
\[
 (x-2)(x-3)=0.
\]
Vậy $x=2$ hoặc $x=3$.
`;
const templates=`
<div class="ai-grid">
 <article class="panel pad ai-panel">
  <header><span>01 · NGUỒN</span><h2>Chọn nội dung</h2></header>
  <div class="ai-controls"><label class="ai-field">Tệp cần chuyển<input id="aiFile" type="file" accept=".png,.jpg,.jpeg,.webp,.pdf,.docx,.txt,.md,.tex,image/png,image/jpeg,image/webp,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" aria-describedby="aiFileHint"></label>
  <p class="note" id="aiFileHint">Ảnh JPG/PNG/WebP, PDF, Word .docx hoặc tệp chữ. Ảnh/PDF gửi AI tối đa 10 MB. Word đọc chữ và Equation phổ biến, không đọc hình nhúng.</p>
  <div id="aiPdfControls" class="ai-subcard" hidden>
   <label class="ai-field">Xử lý PDF <select id="aiPdfMode"><option value="file">Gửi PDF để AI đọc bố cục &amp; hình</option><option value="text">Tách chữ trên thiết bị</option></select></label>
   <label id="aiRangeBox" class="ai-field" hidden>Trang cần tách <input id="aiRange" placeholder="Ví dụ: 1-5" maxlength="24"></label>
   <p class="note" id="aiPdfHint">Chế độ gửi PDF gửi nguyên tệp; chọn Tách chữ nếu chỉ muốn gửi văn bản đã duyệt.</p>
  </div>
  <div id="aiFileMeta" class="ai-meta" role="status"></div>
  <img id="aiThumb" class="ai-thumb" alt="Ảnh nguồn đã chọn" hidden>
  <div class="row"><button id="aiExtract" type="button">Tách chữ / đọc tệp</button><button id="aiClearFile" type="button" hidden>Bỏ tệp</button></div>
  <label class="ai-field">Nội dung chữ có thể sửa<textarea id="aiText" spellcheck="false" rows="7" maxlength="200000" placeholder="Dán văn bản hoặc xem chữ đã tách từ Word/PDF…"></textarea></label>
  <button id="aiExample" type="button">Thử ví dụ không cần khóa</button></div>
 </article>
 <article class="panel pad ai-panel">
  <header><span>02 · CHUYỂN ĐỔI</span><h2>Chọn cách tạo mã</h2></header>
  <div class="ai-controls">
  <label class="ai-field">Dạng kết quả <select id="aiMode"><option value="latex">Văn bản và công thức LaTeX</option><option value="tikz">Chỉ vẽ lại hình bằng TikZ</option><option value="both">LaTeX kèm TikZ cho các hình</option></select></label>
  <div class="ai-form-grid">
   <label class="ai-field">Nhà cung cấp <select id="aiProvider"></select></label>
   <label class="ai-field">Model <input id="aiModel" list="aiModelOptions" spellcheck="false" autocomplete="off" maxlength="160"><datalist id="aiModelOptions"></datalist></label>
  </div>
  <p class="note" id="aiProviderNote"></p>
  <div class="ai-key">
   <label class="ai-field">API key cá nhân<input id="aiKey" type="password" autocomplete="off" spellcheck="false" maxlength="650" aria-describedby="aiKeyHelp"></label>
   <label class="ai-check"><input id="aiRemember" type="checkbox"> Lưu khóa trên trình duyệt này</label>
   <p class="note" id="aiKeyHelp">Mặc định không lưu. Nếu bật, khóa lưu cục bộ, không mã hóa. Không dùng trên máy chung.</p>
   <div class="row"><button id="aiForget" type="button">Xóa khóa</button><button id="aiLoadModels" type="button" title="Gửi khóa đến nhà cung cấp để lấy danh sách model, không gửi nội dung">Nạp model</button></div>
  </div>
  <p class="ai-privacy" id="aiPrivacy">ChdTex không có máy chủ AI riêng. Khi xác nhận gửi, dữ liệu đi tới nhà cung cấp anh/chị chọn và có thể tính phí. Không gửi đề chưa công bố hoặc dữ liệu học sinh khi chưa được phép.</p>
  <div class="row"><button class="primary" id="aiRun" type="button">Tạo mã LaTeX</button><button id="aiCancel" type="button" hidden>Dừng</button></div>
  <p class="ai-status" id="aiStatus" role="status" aria-live="polite"></p></div>
 </article>
</div>
<article class="panel pad ai-panel ai-result">
 <header><span>03 · DUYỆT</span><h2>Mã kết quả</h2></header>
 <p class="note">Đối chiếu ký hiệu, dấu, số liệu, nhãn hình và các dòng ghi “không rõ”. Mã AI không tự chạy. Đừng chạy mã chưa kiểm tra trên máy cá nhân.</p>
 <label class="ai-field">Bản nháp LaTeX / TikZ<textarea id="aiOutput" rows="10" spellcheck="false" maxlength="200000" placeholder="Mã sẽ hiện tại đây để anh/chị chỉnh sửa…"></textarea></label>
 <div class="row"><button class="primary" id="aiOpen" type="button" disabled>Mở thành tệp .tex mới</button><button id="aiCopy" type="button" disabled>Sao chép</button><button id="aiDownload" type="button" disabled>Tải .tex</button></div>
</article>
`;

export function mountAI(container,{onOpen,onDownload}={}){
 container.innerHTML=templates; // Fixed labels only; file names, result and errors use text/value.
 const $=id=>container.querySelector('#'+id);
 const provider=$('aiProvider'),model=$('aiModel'),key=$('aiKey'),remember=$('aiRemember'),file=$('aiFile'),mode=$('aiMode'),pdfMode=$('aiPdfMode'),range=$('aiRange');
 const input=$('aiText'),output=$('aiOutput'),thumb=$('aiThumb'),meta=$('aiFileMeta'),status=$('aiStatus');
 const providerMem=new Map();
 let thumbURL=null, localFile=null, prepared=null, reviewedSource=null, current=null, job=null;
 const report=(message,kind='')=>{status.textContent=message;status.dataset.kind=kind};
 const resetOutput=()=>{for(const id of ['aiOpen','aiCopy','aiDownload'])$(id).disabled=!output.value.trim()};
 output.oninput=resetOutput;
 const getSaved=id=>{try{return localStorage.getItem(pref(id))||''}catch{return ''}};
 function saveKey(){
  providerMem.set(current,key.value);
  try{
   if(remember.checked&&key.value.trim())localStorage.setItem(pref(current),key.value.trim());
   else localStorage.removeItem(pref(current));
  }catch{if(remember.checked){remember.checked=false;report('Trình duyệt không cho phép lưu khóa. Khóa chỉ giữ trong trang đang mở.','error')}}
 }
 function showModels(rows){
  $('aiModelOptions').replaceChildren(...rows.slice(0,400).map(({id,label})=>{const o=document.createElement('option');o.value=id;if(label)o.label=label;return o}));
 }
 function showProvider(resetMode=true){
  current=provider.value; if(!Object.hasOwn(providers,current))return;
  const info=providers[current];
  const saved=getSaved(current);key.value=providerMem.get(current)??saved;remember.checked=!!saved;
  model.value=info.presets[0]?.id||'';showModels(info.presets);
  $('aiProviderNote').textContent=providerNotes[current];
  if(resetMode&&localFile?.name.toLowerCase().endsWith('.pdf')){
   pdfMode.value=info.pdf?'file':'text';invalidateFile();
  }
  updatePDF();
 }
 function updatePDF(){
  const pdf=localFile?.name.toLowerCase().endsWith('.pdf');
  $('aiPdfControls').hidden=!pdf;
  $('aiRangeBox').hidden=pdfMode.value!=='text';
  $('aiPdfHint').textContent=pdfMode.value==='text'?'Chỉ tách lớp chữ, không nhận dạng PDF scan. Công thức hoặc cột có thể bị đảo thứ tự.':'Chế độ AI đọc PDF gửi nguyên tệp, kể cả trang không nhìn thấy trong bản xem trước.';
 }
 function invalidateFile(){prepared=reviewedSource=null;meta.textContent=localFile?localFile.name+' · '+Math.max(1,Math.ceil(localFile.size/1024))+' KB':''}
 function showFile(next){
  if(thumbURL){URL.revokeObjectURL(thumbURL);thumbURL=null}
  thumb.removeAttribute('src');thumb.hidden=true;localFile=next;
  if(next&&next.size<=maxMediaBytes&&/\.(png|jpe?g|webp)$/i.test(next.name)&&/^image\/(?:png|jpeg|webp)$/.test(next.type)){
   thumbURL=URL.createObjectURL(next);thumb.src=thumbURL;thumb.hidden=false;
  }
  if(next?.name.toLowerCase().endsWith('.pdf'))pdfMode.value=providers[current].pdf?'file':'text';
  invalidateFile();updatePDF();$('aiClearFile').hidden=!next;report(next?'Tệp chỉ đang nằm trong trình duyệt, chưa gửi đi.':'Đã bỏ tệp đã chọn.');
 }
 provider.replaceChildren(...Object.entries(providers).map(([id,p])=>new Option(p.label,id)));
 provider.value='gemini';showProvider(false);
 provider.onchange=()=>{showProvider();report('Đã đổi nhà cung cấp. Chưa gửi dữ liệu.')};
 remember.onchange=saveKey;key.onchange=saveKey;key.oninput=()=>{providerMem.set(current,key.value);if(remember.checked)saveKey()};
 $('aiForget').onclick=()=>{remember.checked=false;key.value='';saveKey();report('Đã xóa khóa lưu cho '+providers[current].label+'.');key.focus()};
 file.onchange=()=>showFile(file.files[0]||null);
 $('aiClearFile').onclick=()=>{file.value='';showFile(null)};
 pdfMode.onchange=()=>{invalidateFile();updatePDF()};
 range.oninput=invalidateFile;
 const freeze=['aiFile','aiPdfMode','aiRange','aiText','aiMode','aiProvider','aiModel','aiKey','aiRemember','aiForget','aiLoadModels','aiExtract','aiClearFile','aiExample','aiRun'];
 async function work(fn){
  if(job)return;
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(new DOMException('Quá thời gian xử lý','TimeoutError')),115000);
  job=controller;
  for(const id of freeze)$(id).disabled=true;$('aiCancel').hidden=false;
  try{await fn(controller.signal)}catch(e){
   report(controller.signal.aborted?(controller.signal.reason?.name==='TimeoutError'?'Quá thời gian xử lý. Thử chia tài liệu nhỏ hơn hoặc chọn model khác.':'Đã dừng yêu cầu. Nếu đã gửi thì nhà cung cấp vẫn có thể tính phí.'):(e?.message||'Không tạo được kết quả.'),'error');
  }finally{clearTimeout(timeout);for(const id of freeze)$(id).disabled=false;$('aiCancel').hidden=true;job=null}
 }
 $('aiCancel').onclick=()=>job?.abort();
 async function readFile(signal){
  if(prepared)return prepared;
  if(!localFile)return null;
  report('Đang đọc tệp trên thiết bị…');
  prepared=await inspectAIInput(localFile,{pdfMode:pdfMode.value,pageRange:pdfMode.value==='text'?range.value.trim()||undefined:undefined,signal});
  const d=prepared;
  meta.textContent=names[d.kind]+' · '+localFile.name+' · '+Math.max(1,Math.ceil(localFile.size/1024))+' KB'+(d.notes?.length?' · '+d.notes.join(' '):'');
  return d;
 }
 $('aiExtract').onclick=()=>work(async signal=>{
  if(!localFile)throw Error('Chọn tệp trước khi đọc.');
  if(localFile.name.toLowerCase().endsWith('.pdf')&&pdfMode.value!=='text'){pdfMode.value='text';invalidateFile();updatePDF()}
  if(/\.(png|jpe?g|webp)$/i.test(localFile.name))throw Error('Ảnh chưa có chữ để tách cục bộ. Chọn Gemini hoặc OpenRouter rồi bấm Tạo mã LaTeX.');
  if(input.value.trim()&&!confirm('Đưa chữ tách được vào ô văn bản và thay nội dung đang nhập?'))return;
  const d=await readFile(signal);input.value=d?.text||'';reviewedSource=d;
  report(input.value?'Đã tách chữ trên thiết bị. Hãy xem và sửa trước khi gửi.':'Không thấy lớp chữ. Nếu là bản scan, dùng AI đọc PDF hoặc ảnh.','success');
 });
 $('aiExample').onclick=()=>{
  if((input.value.trim()||output.value.trim())&&!confirm('Thay chữ và mã kết quả bằng ví dụ có sẵn? Tệp đang soạn không đổi.'))return;
  file.value='';showFile(null);input.value=sampleText;output.value=sampleCode;resetOutput();
  report('Đây là ví dụ có sẵn, không gọi AI. Anh/chị có thể mở thành tệp rồi biên dịch thử.','success');
 };
 $('aiLoadModels').onclick=()=>work(async signal=>{
  if(!key.value.trim())throw Error('Nhập API key để nạp danh sách model.');
  report('Đang nạp model từ '+providers[current].label+'…');
  const rows=await listModels({provider:current,key:key.value,signal});
  showModels(rows.length?rows:providers[current].presets);
  report(rows.length?'Đã nạp '+rows.length+' model; bấm vào ô Model để chọn hoặc gõ tên khác.':'Không nhận được danh sách model. Có thể nhập tên model bằng tay.','success');
 });
 $('aiRun').onclick=()=>work(async signal=>{
  const info=providers[current], sentProvider=current, sentModel=model.value.trim(), secret=key.value.trim(), task=mode.value;
  if(!secret)throw Error('Nhập API key cá nhân của '+info.label+' trước khi tạo mã.');
  if(!sentModel)throw Error('Chọn hoặc nhập tên model.');
  if(output.value.trim()&&!confirm('Tạo kết quả mới và thay mã đang có ở ô kết quả?'))return;
  if(localFile?.name.toLowerCase().endsWith('.pdf')&&pdfMode.value==='file'&&!info.pdf)throw Error(info.label+' không nhận PDF trong chế độ này. Chọn Tách chữ hoặc đổi nhà cung cấp.');
  if(localFile&&/\.(?:png|jpe?g|webp)$/i.test(localFile.name)&&!info.image)throw Error(info.label+' không nhận ảnh trong chế độ này. Chọn nhà cung cấp có thị giác.');
  // Fill the preview first for text documents. The editable field is authoritative
  // after extraction; never silently append an unreviewed copy to a remote payload.
  if(localFile&&(/\.(?:png|jpe?g|webp)$/i.test(localFile.name)||(/\.pdf$/i.test(localFile.name)&&pdfMode.value==='file'))&&localFile.size>maxMediaBytes)throw Error('Tệp gửi AI vượt 10 MB. Hãy cắt ảnh hoặc chia PDF nhỏ hơn.');
  const d=await readFile(signal);
  if(d&&!d.media&&reviewedSource!==d){
   if(!d.text?.trim())throw Error('Không tìm thấy lớp chữ trong tệp này. PDF scan cần chế độ gửi PDF hoặc ảnh.');
   if(input.value.trim()&&!confirm('Thay ô văn bản hiện tại bằng chữ đã tách từ tệp mới?')){report('Chưa dùng tệp mới, chưa gửi nội dung.');return}
   input.value=d.text;reviewedSource=d;
   report('Đã đưa chữ tách được vào ô nguồn. Kiểm tra rồi bấm Tạo mã LaTeX lần nữa để gửi.','success');return;
  }
  const value=input.value.trim();
  if(value.length>120000)throw Error('Ô văn bản vượt 120.000 ký tự. Hãy chia nội dung rồi gửi từng phần.');
  if(!value&&!d?.media)throw Error('Chưa có nội dung để gửi. PDF scan cần chế độ gửi PDF hoặc ảnh.');
  const what=[d?.media?'tệp '+localFile.name+' ('+Math.max(1,Math.ceil(localFile.size/1024))+' KB)':'',value?'ô văn bản ('+value.length+' ký tự)':''].filter(Boolean).join(' và ');
  if(!confirm('Gửi '+what+' tới '+info.label+' ('+info.hostname+') bằng model '+sentModel+'?\n\nNhà cung cấp có thể lưu dữ liệu theo chính sách của họ hoặc tính phí. ChdTex không gửi các tệp khác trong dự án.')){report('Đã hủy. Nội dung chưa được gửi.');return}
  report('Đang chờ '+info.label+' chuyển nội dung thành mã…');
  const result=await convertAI({provider:sentProvider,key:secret,model:sentModel,mode:task,text:value,media:d?.media??null,signal});
  output.value=result.code;resetOutput();
  report(result.truncated?'Kết quả bị cắt. Nên chia nguồn thành phần nhỏ hơn rồi thử lại.':'Đã tạo bản nháp. Hãy duyệt mã trước khi mở thành tệp mới.','success');
  output.focus({preventScroll:true});
 });
 const code=()=>output.value.trim();
 $('aiOpen').onclick=async()=>{if(!code())return;try{await onOpen?.(code())}catch(e){report(e.message,'error')}};
 $('aiCopy').onclick=async()=>{try{await navigator.clipboard.writeText(code());report('Đã sao chép mã.','success')}catch{output.focus();output.select();report('Đã bôi đen mã; dùng Ctrl/⌘ + C để sao chép.')}};
 $('aiDownload').onclick=()=>{if(code())onDownload?.(code())};
}
