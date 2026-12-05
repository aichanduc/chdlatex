import {LIMIT,pathOK,isText,backup,restore,load,store,zip,unpack} from './modules/project.mjs';
import {samples,snippet,preamble,end,chdExam} from './modules/samples.mjs';
import {parseExam,examMatrix,makeVariant,keysCSV,normalizeForDuplicates} from './modules/exam.mjs';
import {mountFigures} from './modules/figures.mjs';
import {examDocx} from './modules/docx.mjs';
const $=id=>document.getElementById(id),source=$('source'),enc=new TextEncoder();
const text=(tag,str,cls)=>{const n=document.createElement(tag);n.textContent=str;if(cls)n.className=cls;return n};
const fileLabel='main.tex', styleLabel='chdexam.sty';
let files=Object.assign(Object.create(null),{[fileLabel]:samples.exam,[styleLabel]:chdExam}), main=fileLabel, active=main, bank=[], pdfUrl='',pdfTitle='',saving,timer,compiling,abortController,revision=0,savedRevision=0,pdfRevision=-1;
const setStatus=(message,kind='')=>{$('status').textContent=message;$('status').dataset.kind=kind};
function toast(m){$('toast').textContent=m;$('toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,3900)}
function flush(){
 clearTimeout(saving);
 const r=revision;if(r===savedRevision)return;
 return store('project',{files,main}).then(()=>{savedRevision=Math.max(savedRevision,r);if(r===revision)$('saveState').textContent='Đã lưu trên thiết bị';}).catch(()=>{$('saveState').textContent='Chưa lưu · hãy sao lưu JSON'});
}
function persist(){clearTimeout(saving);$('saveState').textContent='Đang lưu…';saving=setTimeout(flush,250)}
document.addEventListener('visibilitychange',()=>{if(document.hidden)flush()});
window.addEventListener('beforeunload',e=>{if(revision!==savedRevision){e.preventDefault();e.returnValue='';flush()}});
function markPdf(){
 const stale=pdfRevision!==revision;
 $('oldPdf').hidden=!pdfUrl||!stale;
 $('openPdf').disabled=$('downloadPdf').disabled=!pdfUrl||stale;
}
function edited(){revision++;markPdf();if(pdfUrl)setStatus('Bản PDF đang xem không chứa các thay đổi mới. Hãy biên dịch lại.');persist()}
function download(data,name,mime='text/plain;charset=utf-8'){const blob=data instanceof Blob?data:new Blob([data],{type:mime});let a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},3000)}
function count(){const n=source.value.split('\n').length;$('editCount').textContent=n+' dòng'}
function sync(){
 const fill=(el,names,choice)=>{el.replaceChildren(...names.map(x=>new Option(x,x)));el.value=choice};
 const names=Object.keys(files);fill($('activeFile'),names,active);fill($('mainFile'),names.filter(n=>/\.tex$/i.test(n)&&typeof files[n]==='string'),main);
 source.disabled=typeof files[active]!=='string';source.value=source.disabled?'[Tệp nhị phân đi kèm khi biên dịch]':files[active];
 $('remove').disabled=active===main;count();
}
function route(){
 let id=location.hash.slice(1);if(!['editor','bank','matrix','variants','omr','figures','tools'].includes(id))id='editor';
 document.querySelectorAll('.page').forEach(n=>n.hidden=n.id!==id);
 document.querySelectorAll('[data-page]').forEach(n=>{if(n.dataset.page===id){n.setAttribute('aria-current','page');$('breadcrumb').textContent=n.textContent.replace(n.querySelector('i').textContent,'').trim()}else n.removeAttribute('aria-current')});
 if(id==='bank')renderBank();if(id==='matrix')renderMatrix();
}
function insert(s,fragment=false){
 if(fragment && active!==main){active=main;sync()}
 if(source.disabled){toast('Chọn tệp văn bản trước khi chèn.');return}
 const idx=fragment?source.value.lastIndexOf('\\end{document}'):source.selectionStart;
 const at=idx<0?source.value.length:idx;
 source.setRangeText(s,at,fragment?at:source.selectionEnd,'end');
 files[active]=source.value;count();edited();location.hash='editor';source.focus();
}
source.addEventListener('input',()=>{files[active]=source.value;count();edited()});
source.addEventListener('keydown',e=>{if(e.key==='Tab'&&!e.shiftKey){e.preventDefault();insert('  ')}});
$('mainFile').onchange=()=>{main=$('mainFile').value;active=main;sync();edited()};
$('activeFile').onchange=()=>{active=$('activeFile').value;sync()};
$('remove').onclick=()=>{if(active!==main&&confirm('Gỡ tệp '+active+' khỏi dự án?')){delete files[active];active=main;sync();edited()}};
$('sample').onchange=()=>{let choice=$('sample').value;$('sample').value='';if(!choice||!Object.hasOwn(samples,choice))return;if(files[main]===samples[choice])return;
 if(!Object.values(samples).includes(files[main])&&!confirm('Thay mã trong tệp chính bằng tài liệu mẫu? Các tệp phụ được giữ lại.'))return;
 files[main]=samples[choice];files[styleLabel]??=chdExam;active=main;sync();edited()};
$('import').onclick=()=>$('pick').click();
$('pick').onchange=async e=>{
 const picked=[...e.target.files];e.target.value='';if(!picked.length)return;
 try{
  const total=Object.entries(files).reduce((s,[,d])=>s+(typeof d==='string'?enc.encode(d).length:d.byteLength),0)+picked.reduce((a,f)=>a+f.size,0);
  if(picked.length+Object.keys(files).length>120||total>LIMIT)throw Error('Dự án vượt giới hạn 30 MB hoặc 120 tệp.');
  const put=Object.create(null);let first;
  for(const f of picked){if(!pathOK(f.name))continue;if((Object.hasOwn(files,f.name)||Object.hasOwn(put,f.name))&&!confirm('Thay tệp '+f.name+'?'))continue;put[f.name]=isText(f.name)?await f.text():new Uint8Array(await f.arrayBuffer());if(/\.tex$/i.test(f.name)&&!first)first=f.name;}
  if(!Object.keys(put).length)return;Object.assign(files,put);if(first){main=first;active=first}else active=Object.keys(put)[0];sync();edited();toast('Đã thêm '+Object.keys(put).length+' tệp.');
 }catch(e){toast(e.message)}
};
$('saveTex').onclick=()=>download(files[active],active);
document.querySelectorAll('[data-snip]').forEach(b=>b.onclick=()=>insert(snippet[b.dataset.snip],true));
$('wrap').onclick=()=>{if(/\\documentclass\b/.test(files[main])){toast('Tệp chính đã là tài liệu LaTeX đầy đủ.');return}files[main]=preamble+files[main]+end;files[styleLabel]??=chdExam;active=main;edited();sync()};
function current(){return parseExam(files[main]||'')}
function currentForExport(){
 const doc=current();
 if(doc.diagnostics.some(x=>x.severity==='error'))throw Error('Hãy sửa cấu trúc ex/bt trước khi xuất đề.');
 if(doc.questions.some(q=>/\\(?:loigiai|shortans|choice(?:TF)?|True)\b/.test(clean(q.stem))))throw Error('Có lệnh đáp án nằm trong thân câu. Hãy kiểm tra và sửa trước khi xuất.');
 return doc;
}
const codedKeys=(keys,code)=>keys.map(k=>({...k,seed:code}));
function pdf(data,filename,rev){if(pdfUrl)URL.revokeObjectURL(pdfUrl);pdfUrl=URL.createObjectURL(new Blob([data],{type:'application/pdf'}));pdfTitle=filename.replace(/\.tex$/i,'.pdf');const fr=document.createElement('iframe');fr.src=pdfUrl;fr.title='Bản in PDF';$('viewer').replaceChildren(fr);pdfRevision=rev;markPdf()}
$('openPdf').onclick=()=>{if(pdfUrl&&pdfRevision===revision)window.open(pdfUrl,'_blank','noopener')};
$('downloadPdf').onclick=()=>{if(!pdfUrl||pdfRevision!==revision)return;const a=document.createElement('a');a.href=pdfUrl;a.download=pdfTitle;a.click()};
async function compileNow(){
 if(compiling){abortController?.abort();return}
 const s=files[main];if(!s||!s.trim()){setStatus('Tệp chính chưa có nội dung.','error');return}
 if(!/\\documentclass\b/.test(s)){setStatus('Tệp chính thiếu \\documentclass. Hãy chọn “Bọc thành tài liệu” nếu chỉ đang soạn các câu hỏi.','error');return}
 compiling=true;abortController=new AbortController();const signal=abortController.signal,rev=revision,entry=main,fs={...files};
 $('compile').textContent='■ Dừng biên dịch';$('log').textContent='';$('logbox').open=false;setStatus('Đang khởi tạo bộ TeX… lần đầu có thể chậm hơn.');
 try{
  const {compile}=await import('./modules/engine.mjs');
  if(signal.aborted)throw new DOMException('Đã dừng','AbortError');
  const result=await compile(fs,entry,{engine:$('engine').value,onStatus:m=>{if(!signal.aborted)setStatus(typeof m==='string'?m:'Đang chạy bộ TeX…')},signal});
  pdf(result.pdf,entry,rev);$('log').textContent=result.log||'Biên dịch thành công.';
  setStatus(rev===revision?'Biên dịch thành công. PDF sẵn sàng để xem hoặc tải.':'Đã biên dịch bản trước khi chỉnh sửa. Bấm biên dịch lại để cập nhật.','success');
 }catch(e){if(e.name==='AbortError')setStatus('Đã dừng lần biên dịch này.');else{$('log').textContent=e.log||e.message;$('logbox').open=true;setStatus('Chưa tạo được PDF. Xem nhật ký biên dịch để biết lỗi.','error')}}
 finally{compiling=false;abortController=null;$('compile').textContent='▶ Biên dịch PDF'}
}
$('compile').onclick=compileNow;document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key==='Enter'&&!$('editor').hidden){e.preventDefault();if(!compiling)compileNow()}});
const types={TN:'Trắc nghiệm',DS:'Đúng / Sai',TLN:'Trả lời ngắn',TL:'Tự luận'};
const filters={mc:'TN',tf:'DS',short:'TLN',written:'TL'};
const plainOption=s=>clean(s).replace(/\\True\b/g,'').trim();
const clean=s=>{let out='';for(let i=0;i<s.length;i++){
 if(s[i]==='\\'&&s[i+1]!=null){out+=s[i]+s[++i];continue}
 if(s[i]==='%'){while(i+1<s.length&&s[i+1]!=='\n')i++;continue}
 out+=s[i];
 }return out.replace(/\s+/g,' ').trim()};
const box=(title)=>{let el=text('article','','panel pad');el.append(text('h2',title));return el};
const btn=(s,cb)=>{const n=text('button',s);n.onclick=cb;return n};
const stash=()=>store('bank',bank);
async function addBank(exam){
 const set=new Set(bank.map(q=>normalizeForDuplicates(q.stem)));let count=0;
 for(const q of exam.questions){let key=normalizeForDuplicates(q.stem);if(!key||set.has(key)||bank.length>=12000)continue;set.add(key);bank.push(q);count++}
 renderBank();try{await stash();toast('Đã lưu '+count+' câu chưa trùng.')}catch{toast('Không lưu được ngân hàng. Hãy xuất JSON.');}
}
function renderBank(){
 const filter=filters[$('bankFilter').value],q=$('bankSearch').value.trim().toLocaleLowerCase('vi');
 let results=bank.filter(x=>(!filter||x.type===filter)&&(!q||[x.id,x.stem].join(' ').toLocaleLowerCase('vi').includes(q)));
 $('bankList').replaceChildren();if(!results.length){$('bankList').append(text('p','Chưa có câu hỏi phù hợp.','empty'));return}
 $('bankList').append(text('p','Hiện '+Math.min(100,results.length)+' / '+results.length+' câu phù hợp · Kho: '+bank.length));
 for(const a of results.slice(0,100)){
 const item=box(a.id||types[a.type]);item.append(text('span',types[a.type],'tag'));
 if(a.level)item.append(text('span',a.level,'tag'));item.append(text('p',clean(a.stem).slice(0,240)));
 const r=text('div','','row');r.append(btn('Chèn câu',()=>insert('\n'+a.tex+'\n',true)),btn('Gỡ',()=>{if(!confirm('Gỡ câu khỏi ngân hàng?'))return;bank=bank.filter(x=>x!==a);stash().catch(()=>toast('Không lưu được ngân hàng. Hãy xuất JSON.'));renderBank()}));item.append(r);$('bankList').append(item);}
}
$('bankAdd').onclick=()=>addBank(current());$('bankFilter').onchange=renderBank;$('bankSearch').oninput=renderBank;
$('bankExport').onclick=()=>download(JSON.stringify({schema:1,source:bank.map(q=>q.tex).join('\n')},null,2),'chdtex-ngan-hang.json','application/json');
$('bankImport').onclick=()=>$('bankPick').click();$('bankPick').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{if(f.size>LIMIT)throw Error('Tệp quá lớn');let d=JSON.parse(await f.text());if(d.schema!==1||typeof d.source!=='string')throw Error('Sai dạng bản sao ngân hàng.');addBank(parseExam(d.source))}catch(e){toast(e.message)}};
function renderMatrix(){
 const doc=current(),m=examMatrix(doc),t=$('matrixBody');t.replaceChildren(text('h2',m.total+' câu phát hiện được'));
 if(!m.total){t.append(text('p','Tệp chính chưa có khối ex hoặc bt hoàn chỉnh.'));return}
 const sc=text('div','','table-scroll'),tab=text('table'),thead=tab.createTHead().insertRow();
 for(const h of ['Chương / nhóm','Dạng câu','Mức độ','Số câu','Mã'])thead.append(text('th',h));
 const body=tab.createTBody();for(let row of m.rows){let r=body.insertRow();for(const a of [row.chapter||'Chưa gán',types[row.type]||row.type,row.level||'Chưa gán',row.count,row.ids.join(', ')])r.insertCell().textContent=a}
 sc.append(tab);t.append(sc,text('p','Trùng thân câu (so khớp sau chuẩn hóa): '+m.duplicates.length),text('p','Nhận dạng theo mã ID LaTeX; chưa suy luận độ khó hoặc tự sinh câu theo chỉ tiêu.'));
 const issues=doc.questions.flatMap((q,i)=>q.issues.map(x=>'Câu '+(i+1)+': '+x));if(issues.length)t.append(text('pre',issues.join('\n')));
}
$('generate').onclick=()=>{
 const area=$('variantList');area.replaceChildren();try{const doc=current(), snapshot={...files},snapshotMain=main;if(!doc.questions.length){toast('Chưa tìm thấy câu hỏi trong tệp chính.');return}
 const n=Math.min(12,Math.max(1,Math.trunc(Number($('variantsCount').value))||1)), seed=$('seed').value||'chd', variants=[];
 const flags={shuffleQuestions:$('vQuestions').checked,shuffleChoices:$('vOptions').checked};
 for(let i=0;i<n;i++){const code=String(i+101),v=makeVariant(doc,{...flags,seed:seed+'-'+code});variants.push({code,...v});
 const card=box('Mã '+code),row=text('div','','row');
 row.append(btn('Tải .tex',()=>download(v.tex,'de-'+code+'.tex')),btn('Đáp án CSV',()=>download(keysCSV(codedKeys(v.keys,code)),'dapan-'+code+'.csv','text/csv;charset=utf-8')));
 card.append(text('p','Seed: '+v.seed+' · '+v.keys.length+' câu'),row);if(v.warnings?.length)card.append(text('p',v.warnings.join(' · ')));area.append(card)}
 const head=box('Tải cả bộ');head.append(btn('ZIP đề và đáp án',()=>{const out=Object.create(null);for(const v of variants){for(const [path,value] of Object.entries(snapshot))if(path!==snapshotMain)out[v.code+'/'+path]=value;out[v.code+'/'+snapshotMain]=v.tex;out[v.code+'/chdtex-dapan.csv']=keysCSV(codedKeys(v.keys,v.code))}download(zip(out),'chdtex-bo-ma-de.zip')}));area.prepend(head);
 }catch(e){area.replaceChildren(text('p',e.message,'empty'))}
};
function sheet(){const s=$('sheet');s.append(text('h2','PHIẾU TRẢ LỜI · CHDTEX'),text('p','Họ tên: ....................................................................      Lớp: ...........      Mã đề: ...........'));
 const cols=text('div','','columns'), a=text('div'),b=text('div');
 a.append(text('h3','I. Trắc nghiệm'),text('div',Array.from({length:12},(_,i)=>String(i+1).padStart(2,'0')+'    ◯ A    ◯ B    ◯ C    ◯ D').join('\n'),'answer cells'),text('h3','III. Trả lời ngắn'),text('div',Array.from({length:6},(_,i)=>(i+1)+'  □ □ □ □').join('\n'),'answer cells'));
 b.append(text('h3','II. Đúng / Sai'));for(let i=1;i<=4;i++){b.append(text('b','Câu '+i),text('div','a) ◯ Đ ◯ S     b) ◯ Đ ◯ S\nc) ◯ Đ ◯ S     d) ◯ Đ ◯ S','answer cells'))}
 cols.append(a,b);s.append(cols);s.querySelectorAll('.cells').forEach(el=>el.style.whiteSpace='pre-wrap');
}
$('print').onclick=()=>window.print();$('keyExport').onclick=()=>{try{const doc=current();if(!doc.questions.length)throw Error('Chưa tìm thấy câu hỏi.');download(keysCSV(codedKeys(makeVariant(doc,{seed:'goc',shuffleChoices:false,shuffleQuestions:false}).keys,'Gốc')),'chdtex-dapan-goc.csv','text/csv;charset=utf-8')}catch(e){toast(e.message)}};
$('backup').onclick=()=>download(backup(files,main),'chdtex-du-an.json','application/json');
$('restore').onclick=()=>$('restorePick').click();$('restorePick').onchange=async e=>{let f=e.target.files[0];e.target.value='';if(!f)return;try{if(f.size>LIMIT*2)throw Error('Tệp sao lưu quá lớn.');const next=restore(await f.text());if(!confirm('Nạp bản sao và thay dự án đang mở?'))return;files=next.files;main=active=next.main;edited();sync();toast('Đã nạp dự án.')}catch(e){toast(e.message)}};
$('importZip').onclick=()=>$('zipPick').click();
$('zipPick').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{
 if(f.size>LIMIT)throw Error('ZIP vượt quá 30 MB.');
 const incoming=await unpack(await f.arrayBuffer()), tex=Object.keys(incoming).filter(n=>/\.tex$/i.test(n));
 if(!tex.length)throw Error('Không thấy tệp .tex trong ZIP.');
 if(!confirm('Mở ZIP và thay dự án đang mở? Hãy sao lưu trước nếu cần.'))return;
 const entry=tex.find(n=>n==='main.tex')||tex.find(n=>typeof incoming[n]==='string'&&/\\documentclass\b/.test(incoming[n]))||tex[0];
 files=incoming;main=active=entry;edited();sync();location.hash='editor';toast('Đã mở '+Object.keys(files).length+' tệp từ ZIP.');
 }catch(e){toast(e.message)}};
$('zip').onclick=()=>download(zip(files),'chdtex-du-an.zip');
$('docx').onclick=async()=>{try{const doc=currentForExport();if(!doc.questions.length)throw Error('Chưa tìm thấy khối câu hỏi để xuất Word.');let data=await examDocx(doc,{title:'Đề Toán • ChdTex',solutions:$('docxSol').checked});download(data,'chdtex-de-toan.docx','application/vnd.openxmlformats-officedocument.wordprocessingml.document')}catch(e){toast(e.message)}};
const esc=s=>String(s).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
$('present').onclick=()=>{
 try{const doc=currentForExport();if(!doc.questions.length){toast('Chưa có câu hỏi để xuất.');return}
 const blocks=doc.questions.map((q,i)=>'<article><h2>Câu '+(i+1)+'</h2><p>'+esc(clean(q.stem))+'</p>'+(q.options?'<ol type="A">'+q.options.map(x=>'<li>'+esc(plainOption(x.tex))+'</li>').join('')+'</ol>':'')+'</article>').join('');
 download('<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Đề Toán • ChdTex</title><style>body{max-width:850px;margin:2rem auto;padding:0 1rem;background:#edf5f5;color:#173244;font:16px system-ui}article{background:white;border-radius:12px;padding:15px;margin:12px 0}p{white-space:pre-wrap}small{color:#415c66}</style><h1>Đề Toán • ChdTex</h1><small>Bản trích văn bản TeX, không có đáp án. Dùng PDF để xem công thức và hình đã dàn trang.</small>'+blocks,'chdtex-de-toan.html','text/html;charset=utf-8');
 }catch(e){toast(e.message)}
};
sheet();mountFigures($('figureMount'),{insert:x=>insert('\n'+x+'\n',true)});
sync();route();window.addEventListener('hashchange',route);
const startingRevision=revision;
Promise.all([load('project'),load('bank')]).then(([p,b])=>{if(p?.files&&typeof p.files[p.main]==='string'&&revision===startingRevision&&!compiling){files=Object.assign(Object.create(null),p.files);main=active=p.main;sync()}
if(Array.isArray(b)&&!bank.length)bank=b;route()}).catch(()=>setStatus('Không truy cập được kho lưu trên trình duyệt. Hãy sao lưu bằng JSON.','error'));
