import {invalidateCurrentKeySource} from './modules/sheet.mjs?v=0.3.2';
import {questionSource,variantProjectSupported} from './modules/question-source.mjs';
import {LIMIT,pathOK,isText,backup,restore,load,store,zip,unpack} from './modules/project.mjs';
import {samples,snippet,preamble,end,chdExam} from './modules/samples.mjs';
import {parseExam,examMatrix,makeVariant,keysCSV,normalizeForDuplicates} from './modules/exam.mjs';
import {mountFigures} from './modules/figures.mjs';
import {examDocx} from './modules/docx.mjs';
import {readShelf,starters} from './modules/shelf.mjs';
const $=id=>document.getElementById(id),source=$('source'),enc=new TextEncoder();
const text=(tag,str,cls)=>{const n=document.createElement(tag);n.textContent=str;if(cls)n.className=cls;return n};
const fileLabel='main.tex', styleLabel='chdexam.sty';
let files=Object.assign(Object.create(null),{[fileLabel]:samples.exam,[styleLabel]:chdExam}), main=fileLabel, active=main, bank=[], pdfUrl='',pdfTitle='',saving,timer,compiling,abortController,revision=0,savedRevision=0,pdfRevision=-1,syncResult=null,errorLine=0,errorPath=null;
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
 $('syncOpen').disabled=$('syncLine').disabled=!syncResult?.syncTeX||stale;
}
function edited(){invalidateCurrentKeySource();revision++;$('jumpError').hidden=true;markPdf();if(pdfUrl)setStatus('Bản PDF đang xem không chứa các thay đổi mới. Hãy biên dịch lại.');persist()}
function download(data,name,mime='text/plain;charset=utf-8'){const blob=data instanceof Blob?data:new Blob([data],{type:mime});let a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},3000)}
function count(){const n=source.value.split('\n').length;$('editCount').textContent=n+' dòng'}
let chosenQuestion="", previousFiles=files;
function sync(){
 if(previousFiles!==files){chosenQuestion="";previousFiles=files}
 const fill=(el,names,choice)=>{el.replaceChildren(...names.map(x=>new Option(x,x)));el.value=choice};
 const names=Object.keys(files);fill($('activeFile'),names,active);fill($('mainFile'),names.filter(n=>/\.tex$/i.test(n)&&typeof files[n]==='string'),main);
 const choice=$('questionFile');choice.replaceChildren(new Option('Tự chọn',''),...names.filter(n=>/\.tex$/i.test(n)&&typeof files[n]==='string').map(n=>new Option(n,n)));
 if(chosenQuestion&&!names.includes(chosenQuestion))chosenQuestion='';choice.value=chosenQuestion;
 source.disabled=typeof files[active]!=='string';source.value=source.disabled?'[Tệp nhị phân đi kèm khi biên dịch]':files[active];
 $('remove').disabled=active===main;count();
}
function route(){
 let id=location.hash.slice(1);if(!['editor','bank','matrix','variants','omr','figures','tools','templates','packages','convert'].includes(id))id='editor';
 document.querySelectorAll('.page').forEach(n=>n.hidden=n.id!==id);
 document.querySelectorAll('[data-page]').forEach(n=>{if(n.dataset.page===id){n.setAttribute('aria-current','page');$('breadcrumb').textContent=n.textContent.replace(n.querySelector('i').textContent,'').trim()}else n.removeAttribute('aria-current')});
 if(id==='bank')renderBank();if(id==='matrix')renderMatrix();if(id==='packages')renderPacks();if(id==='templates')renderShelf();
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
function currentPath(){return questionSource(files,main,chosenQuestion)}
function current(){return parseExam(files[currentPath()]||'')}
$('questionFile').onchange=()=>{chosenQuestion=$('questionFile').value;invalidateCurrentKeySource();if(!$('matrix').hidden)renderMatrix();toast('Đang đọc câu hỏi từ '+currentPath()+'.')};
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
 $('compile').textContent='■ Dừng biên dịch';$('log').textContent='';$('jumpError').hidden=true;errorLine=0;errorPath=null;$('logbox').open=false;setStatus('Đang khởi tạo bộ TeX… lần đầu có thể chậm hơn.');
 try{
  const {compile}=await import('./modules/engine.mjs?v=0.3.1');
  if(signal.aborted)throw new DOMException('Đã dừng','AbortError');
  const result=await compile(fs,entry,{engine:$('engine').value,packageFiles:{...pack},onStatus:m=>{if(!signal.aborted)setStatus(typeof m==='string'?m:'Đang chạy bộ TeX…')},signal});
  syncResult={pdf:result.pdf,syncTeX:result.syncTeX,paths:Object.keys(fs)};pdf(result.pdf,entry,rev);$('log').textContent=result.log||'Biên dịch thành công.';
  setStatus(rev===revision?'Biên dịch thành công. PDF sẵn sàng để xem hoặc tải.':'Đã biên dịch bản trước khi chỉnh sửa. Bấm biên dịch lại để cập nhật.','success');
 }catch(e){if(e.name==='AbortError')setStatus('Đã dừng lần biên dịch này.');else{$('log').textContent=[e.message,e.log].filter(Boolean).join('\n\n');if(rev===revision){const log=e.log||'';const m=log.match(/(?:^|\n)l\.(\d+)/)||log.match(/(?:^|\n)[^\n:]+\.tex:(\d+):/i);if(m){errorLine=Number(m[1]);errorPath=entry;$('jumpError').hidden=false;}}$('logbox').open=true;setStatus('Chưa tạo được PDF. Xem nhật ký biên dịch để biết lỗi.','error')}}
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
let matrixQuota={};
const quotaTypes=['TN','DS','TLN','TL'];
function drawQuota(m){
 const panel=$('matrixQuota');panel.replaceChildren(text('h2','Đối chiếu số lượng câu'));
 panel.append(text('p','Chỉ tiêu ở đây tính theo khối câu, không phải số mệnh đề hoặc điểm.'));
 const scroll=text('div','','table-scroll'), tab=text('table'), head=tab.createTHead().insertRow();
 for(const key of ['Dạng câu','Trong đề','Chỉ tiêu','So với chỉ tiêu'])head.append(text('th',key));
 const body=tab.createTBody();
 for(const type of quotaTypes){
  const r=body.insertRow(), actual=m.byType[type]||0;
  r.insertCell().textContent=types[type];r.insertCell().textContent=actual;
  const input=document.createElement('input');input.type='number';input.min='0';input.max='999';input.value=matrixQuota[type]??'';input.setAttribute('aria-label','Chỉ tiêu '+types[type]);r.insertCell().append(input);
  const diff=r.insertCell();const score=()=>{const d=Number(matrixQuota[type])-actual;diff.textContent=matrixQuota[type]==null?'Chưa đặt':d===0?'Đủ':d>0?'Thiếu '+d:'Thừa '+(-d);};score();
  input.onchange=()=>{if(!input.value)delete matrixQuota[type];else{matrixQuota[type]=Math.min(999,Math.max(0,Math.trunc(Number(input.value))||0));input.value=matrixQuota[type]}score();saveQuota()};
 }
 scroll.append(tab);panel.append(scroll);
}
const saveQuota=()=>store('matrixQuota',matrixQuota).catch(()=>toast('Không lưu được chỉ tiêu.'));
$('matrix12').onclick=()=>{matrixQuota={TN:12,DS:4,TLN:6,TL:0};saveQuota();renderMatrix()};
$('clearQuota').onclick=()=>{matrixQuota={};saveQuota();renderMatrix()};
const csvField=x=>'"'+String(x??'').replaceAll('"','""')+'"';
$('matrixCsv').onclick=()=>{
 try{const m=examMatrix(current());if(!m.total)throw Error('Chưa có dữ liệu ma trận.');
 const lines=[['Chương','Dạng câu','Mức độ','Số câu','Mã ID'],...m.rows.map(r=>[r.chapter,types[r.type],r.level,r.count,r.ids.join('; ')])];
 download('\uFEFF'+lines.map(line=>line.map(csvField).join(',')).join('\r\n')+'\r\n','chdtex-ma-tran.csv','text/csv;charset=utf-8');
 }catch(e){toast(e.message)}
};
function renderMatrix(){
 const doc=current(),m=examMatrix(doc),t=$('matrixBody');t.replaceChildren(text('h2',m.total+' câu phát hiện được'),text('p','Tệp câu hỏi: '+currentPath()));drawQuota(m);
 if(!m.total){t.append(text('p','Tệp đã chọn chưa có khối ex hoặc bt hoàn chỉnh.'));return}
 const sc=text('div','','table-scroll'),tab=text('table'),thead=tab.createTHead().insertRow();
 for(const h of ['Chương / nhóm','Dạng câu','Mức độ','Số câu','Mã'])thead.append(text('th',h));
 const body=tab.createTBody();for(let row of m.rows){let r=body.insertRow();for(const a of [row.chapter||'Chưa gán',types[row.type]||row.type,row.level||'Chưa gán',row.count,row.ids.join(', ')])r.insertCell().textContent=a}
 sc.append(tab);t.append(sc,text('p','Trùng thân câu (so khớp sau chuẩn hóa): '+m.duplicates.length),text('p','Nhận dạng theo mã ID LaTeX; chưa suy luận độ khó hoặc tự sinh câu theo chỉ tiêu.'));
 const issues=doc.questions.flatMap((q,i)=>q.issues.map(x=>'Câu '+(i+1)+': '+x));if(issues.length)t.append(text('pre',issues.join('\n')));
}
$('generate').onclick=()=>{
 const area=$('variantList');area.replaceChildren();latestVariants=[];invalidateCurrentKeySource();try{const doc=current(), snapshot={...files},snapshotMain=main,questionPath=currentPath();if(!doc.questions.length){toast('Chưa tìm thấy câu hỏi trong '+questionPath+'.');return}
 const n=Math.min(12,Math.max(1,Math.trunc(Number($('variantsCount').value))||1)), seed=$('seed').value||'chd', variants=[];
 const flags={shuffleQuestions:$('vQuestions').checked,shuffleChoices:$('vOptions').checked};
 for(let i=0;i<n;i++){const code=String(i+101),v=makeVariant(doc,{...flags,seed:seed+'-'+code});variants.push({code,...v});
 const card=box('Mã '+code),row=text('div','','row');
 row.append(btn(questionPath===snapshotMain?'Tải .tex':'Tải thân đề .tex',()=>download(v.tex,'de-'+code+'.tex')),btn('Đáp án CSV',()=>download(keysCSV(codedKeys(v.keys,code)),'dapan-'+code+'.csv','text/csv;charset=utf-8')));
 card.append(text('p','Tệp: '+questionPath+' · Seed: '+v.seed+' · '+v.keys.length+' câu'),row);if(v.warnings?.length)card.append(text('p',v.warnings.join(' · ')));area.append(card)}
 const fullProject=variantProjectSupported(snapshot,snapshotMain,questionPath);const head=box('Tải cả bộ');const batchStatus=text('p','');batchStatus.setAttribute('role','status');let batchAbort;const batch=btn('Biên dịch cả bộ PDF',async()=>{
 if(batchAbort){batchAbort.abort();return}
 const frozenPack={...pack}, controller=new AbortController();batchAbort=controller;batch.textContent='Dừng biên dịch cả bộ';$('generate').disabled=true;const outputs=Object.create(null);let bytes=0;
 try{const {compile}=await import('./modules/engine.mjs?v=0.3.1');for(let i=0;i<variants.length;i++){const v=variants[i];batchStatus.textContent='Đang biên dịch mã '+v.code+' ('+(i+1)+'/'+variants.length+')…';
 const result=await compile({...snapshot,[questionPath]:v.tex},snapshotMain,{engine:'pdflatex',packageFiles:frozenPack,signal:controller.signal});
 bytes+=result.pdf.byteLength;if(bytes>100*1024*1024)throw Error('Bộ PDF vượt 100 MB. Hãy giảm số mã.'); outputs['de-'+v.code+'.pdf']=result.pdf;}
 download(zip(outputs),'chdtex-bo-de-pdf.zip');batchStatus.textContent='Đã tạo '+variants.length+' bản PDF. Hãy mở kiểm tra trước khi in.';
 }catch(e){batchStatus.textContent=e.name==='AbortError'?'Đã dừng. Chưa xuất bộ PDF.':'Chưa xuất được bộ PDF: '+e.message+' Hãy biên dịch đề gốc và xem nhật ký.';}
 finally{batchAbort=null;batch.textContent='Biên dịch cả bộ PDF';$('generate').disabled=false}
 });if(fullProject){head.append(batch,batchStatus);head.append(btn('ZIP đề và đáp án',()=>{const out=Object.create(null);for(const v of variants){for(const [path,value] of Object.entries(snapshot))if(path!==questionPath)out[v.code+'/'+path]=value;out[v.code+'/'+questionPath]=v.tex;out[v.code+'/chdtex-dapan.csv']=keysCSV(codedKeys(v.keys,v.code))}download(zip(out),'chdtex-bo-ma-de.zip')}));}else head.append(text('p','Chỉ xuất thân đề và khóa của tệp đã chọn. Không thể ghép bản in cả dự án khi chưa xác định được tệp câu hỏi duy nhất trong tệp chính.'));area.prepend(head);latestVariants=variants.map(v=>({code:v.code,keys:v.keys}));
 }catch(e){area.replaceChildren(text('p',e.message,'empty'))}
};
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
$('present').onclick=async()=>{try{
 const doc=currentForExport();if(!doc.questions.length)throw Error('Chưa có câu hỏi để xuất.');
 const {examSlides}=await import('./modules/slides.mjs');
 download(examSlides(doc,{title:'Đề Toán · ChdTex',solutions:$('docxSol').checked}),'chdtex-trinh-chieu.html','text/html;charset=utf-8');
}catch(e){toast(e.message)}};
let quickURL;
$('quick').onclick=async()=>{try{
 const doc=currentForExport();if(!doc.questions.length)throw Error('Chưa có câu hỏi trong khối ex hoặc bt.');
 const {examSlides}=await import('./modules/slides.mjs');
 if(quickURL)URL.revokeObjectURL(quickURL);
 quickURL=URL.createObjectURL(new Blob([examSlides(doc,{title:'Xem nhanh · ChdTex'})],{type:'text/html'}));
 $('quickFrame').src=quickURL;$('quickView').showModal();
}catch(e){toast(e.message)}};
$('quickView').addEventListener('close',()=>{if(quickURL){URL.revokeObjectURL(quickURL);quickURL=''}$('quickFrame').removeAttribute('src')});
let latestVariants=[];
function jumpEditor(path,line){
 if(!Object.hasOwn(files,path)||typeof files[path]!=='string'||!line||line<1)return false;
 active=path;sync();location.hash='editor';
 const list=source.value.split('\n');if(line>list.length)return false;
 const start=list.slice(0,line-1).reduce((n,s)=>n+s.length+1,0);
 setTimeout(()=>{source.focus();source.setSelectionRange(start,start+list[line-1].length);source.scrollTop=Math.max(0,(line-3)*parseFloat(getComputedStyle(source).lineHeight));},25);
 toast(path+' · dòng '+line);return true;
}
$('jumpError').onclick=()=>{if(errorLine&&errorPath)jumpEditor(errorPath,errorLine)};
let openPdfSync;
async function showSync(useLine){if(!syncResult?.syncTeX||pdfRevision!==revision)return;
 if(!openPdfSync){const {mountPdfSync}=await import('./modules/pdfsync.mjs');openPdfSync=mountPdfSync($('syncDialog'),{onLine:(path,line)=>jumpEditor(path,line)})}
 const focus=useLine?{path:active,line:source.value.slice(0,source.selectionStart).split('\n').length}:null;
 await openPdfSync({...syncResult,focus});
}
$('syncOpen').onclick=()=>showSync(false).catch(e=>toast(e.message));$('syncLine').onclick=()=>showSync(true).catch(e=>toast(e.message));
$('desktopExport').onclick=()=>$('desktopDialog').showModal();
$('goDesktop').onclick=async()=>{try{const {exportDesktopProject}=await import('./modules/desktop.mjs');const r=exportDesktopProject(files,main,{engine:$('desktopEngine').value,packageFiles:$('desktopPack').checked?pack:undefined});
 download(r.bytes,r.filename);$('desktopDialog').close();}catch(e){toast(e.message)}};
const originalKeys=()=>makeVariant(current(),{seed:'goc',shuffleChoices:false,shuffleQuestions:false}).keys;
const getAllKeys=()=>[{code:'Gốc',keys:originalKeys()},...latestVariants];
const toolPanel=(file,id,fn)=>file.then(fn).catch(e=>{const panel=$(id);panel.replaceChildren(text('p','Chưa mở được công cụ. '+e.message));});
toolPanel(import('./modules/omr.mjs?v=0.3.2'),'omrPhoto',({mountOMR})=>mountOMR($('omrPhoto'),{getKeys:getAllKeys,download}));
toolPanel(import('./modules/ocr.mjs'),'ocrPanel',({mountOCR})=>mountOCR($('ocrPanel'),{onText:value=>{
 if($('convertSource').value.trim()&&!confirm('Thay văn bản đang nhập bằng kết quả OCR đã duyệt?'))return false;
 $('convertSource').value=value;$('convertSource').dispatchEvent(new Event('input'));$('convertSource').focus();
}}));
toolPanel(import('./modules/ai.mjs'),'geminiPanel',({mountGemini})=>mountGemini($('geminiPanel'),{getText:()=>$('convertSource').value,onText:value=>{
 $('convertSource').value=value;$('convertSource').dispatchEvent(new Event('input'));$('convertSource').focus();
}}));
toolPanel(import('./modules/drive.mjs'),'drivePanel',({mountDrive})=>mountDrive($('drivePanel'),{getBackup:()=>backup(files,main),restoreBackup:raw=>{
 const next=restore(raw);files=next.files;main=active=next.main;edited();sync();location.hash='editor';
}}));
import('./modules/sheet.mjs?v=0.3.2').then(({mountSheet})=>mountSheet($('sheet'),{getKeys:()=>[{code:'Gốc',keys:originalKeys()},...latestVariants],download})).catch(e=>{$('sheet').append(text('p',e.message))});
let pack=Object.create(null),shelf=[],chosenCode='';
const dataSize=x=>typeof x==='string'?enc.encode(x).length:x.byteLength;
const byteName=x=>x>1048576?(x/1048576).toFixed(1)+' MB':Math.max(1,Math.ceil(x/1024))+' KB';
function packChanged(){const clean=revision===savedRevision;revision++;if(clean)savedRevision=revision;else persist();markPdf();if(pdfUrl)setStatus('Gói đã thay đổi. Hãy biên dịch lại PDF.')}
function renderPacks(){
 const area=$('packList');const names=Object.keys(pack).sort((a,b)=>a.localeCompare(b,'vi'));
 area.replaceChildren(text('h2',names.length?names.length+' tệp đã lưu':'Chưa có gói cá nhân'));
 $('downloadPack').disabled=!names.length;
 if(!names.length)area.append(text('p','Chọn các tệp .sty hoặc mở một ZIP chứa chúng. Gói đã thêm sẽ không phải chèn lại vào từng đề.'));
 for(const n of names){const row=text('div','','pack-row'),caption=text('span');caption.append(text('code',n),document.createTextNode(' · '+byteName(dataSize(pack[n]))));
 row.append(caption,btn('Gỡ khỏi thư viện',async()=>{if(!confirm('Gỡ '+n+' khỏi thư viện trên máy này?'))return;
 const next=Object.assign(Object.create(null),pack);delete next[n];
 try{await store('pack',next);pack=next;renderPacks();packChanged();}catch{toast('Không lưu được thay đổi.')} }));area.append(row)}
}
$('importPack').onclick=()=>$('packPick').click();
$('packPick').onchange=async e=>{
 const picked=[...e.target.files];e.target.value='';if(!picked.length)return;
 const next=Object.assign(Object.create(null),pack);
 const put=(name,value)=>{if(!pathOK(name))return;if(Object.hasOwn(next,name)&&!confirm('Dùng bản mới của '+name+' trong thư viện?'))return;next[name]=value;count++};
 let count=0;
 try{
  let raw=0;for(const f of picked){raw+=f.size;if(raw>LIMIT)throw Error('Tệp nhập vượt giới hạn 30 MB.')}
  for(const f of picked){
   if(/\.zip$/i.test(f.name)){const x=await unpack(await f.arrayBuffer());for(const [path,value] of Object.entries(x))put(path,value)}
   else if(/\.(?:sty|cls|cfg|def|fd|tex|tikz|ttf|otf|enc|map|tfm|vf|bib|png|jpe?g|pdf)$/i.test(f.name))put(f.name,isText(f.name)?await f.text():new Uint8Array(await f.arrayBuffer()));
  }
  if(Object.keys(next).length>90||Object.values(next).reduce((s,d)=>s+dataSize(d),0)>LIMIT)throw Error('Thư viện gói vượt giới hạn 90 tệp hoặc 30 MB.');
  if(!count){toast('Chưa thêm tệp gói nào.');return}
  await store('pack',next);pack=next;renderPacks();packChanged();toast('Đã lưu '+count+' tệp gói trên máy này.');
 }catch(e){toast(e.message)}
};
$('downloadPack').onclick=()=>download(zip(pack),'chdtex-goi-ca-nhan.zip');
function useTemplate(item){
 if(stdChanged()&&!confirm('Thay dự án đang mở bằng mẫu này? Hãy sao lưu trước nếu cần.'))return;
 try{const p=restore(item.value);files=p.files;main=active=p.main;edited();sync();location.hash='editor';toast('Đã mở '+item.name);}
 catch(e){toast(e.message)}
}
function stdChanged(){return !Object.values(samples).includes(files[main]) || Object.keys(files).some(n=>n!==fileLabel&&n!==styleLabel)}
function renderShelf(){
 const list=$('shelfList');list.replaceChildren();for(const i of [...shelf,...starters]){
 const card=box(i.name),row=text('div','','row');
 card.append(text('span',i.kind==='project'?'Mẫu dự án':'Đoạn mã','tag'),text('p',i.description));
 row.append(btn(i.kind==='project'?'Mở mẫu':'Chèn mã',()=>i.kind==='project'?useTemplate(i):insert('\n'+i.value+'\n',true)));
 if(!i.id.startsWith('std-'))row.append(btn('Gỡ',async()=>{if(!confirm('Gỡ mục '+i.name+' khỏi thư viện?'))return;
  try{const next=shelf.filter(o=>o.id!==i.id);await store('shelf',next);shelf=next;renderShelf()}catch{toast('Không cập nhật được thư viện.')}}));
 card.append(row);list.append(card);
 }
}
source.addEventListener('select',()=>{chosenCode=source.value.slice(source.selectionStart,source.selectionEnd)});
source.addEventListener('input',()=>{chosenCode=''});
async function saveShelf(kind,value){
 if(!value){toast('Bôi đen một đoạn trong trình soạn rồi mở Mẫu & Đoạn mã.');return}
 if(kind==='snippet'&&value.length>120000){toast('Đoạn mã quá lớn.');return}
 const name=prompt(kind==='project'?'Đặt tên cho mẫu':'Đặt tên đoạn mã')?.trim().slice(0,100);
 if(!name)return;
 try{const next=[{id:crypto.randomUUID(),kind,name,value,description:'Mục cá nhân'},...shelf];
 if(next.length>80||JSON.stringify(next).length>LIMIT*2)throw Error('Thư viện đã đạt giới hạn.');
 await store('shelf',next);shelf=next;renderShelf();toast('Đã lưu '+name+'.');}
 catch(e){toast(e.message)}
}
$('saveTemplate').onclick=()=>saveShelf('project',backup(files,main));
$('saveSnippet').onclick=()=>saveShelf('snippet',chosenCode);
$('exportShelf').onclick=()=>download(JSON.stringify({schema:1,items:shelf}),'chdtex-thu-vien.json','application/json');
$('importShelf').onclick=()=>$('shelfPick').click();
$('shelfPick').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{
 if(f.size>LIMIT*2)throw Error('Thư viện quá lớn.');
 const next=[...readShelf(await f.text()),...shelf];if(next.length>80||JSON.stringify(next).length>LIMIT*2)throw Error('Thư viện đã đạt giới hạn.');
 await store('shelf',next);shelf=next;renderShelf();toast('Đã nhập thư viện.');
}catch(e){toast(e.message)}};
$('bankTex').onclick=()=>$('bankTexPick').click();
$('bankTexPick').onchange=async e=>{const list=[...e.target.files];e.target.value='';try{
 if(list.length>100||list.reduce((s,f)=>s+f.size,0)>10*1024*1024)throw Error('Tối đa 100 tệp hoặc 10 MB mỗi lượt nhập.');
 const input=await Promise.all(list.map(f=>f.text()));
 await addBank({questions:input.flatMap(s=>parseExam(s).questions)});
}catch(e){toast(e.message)}};
$('runConvert').onclick=async()=>{try{const s=$('convertSource').value;if(s.length>250000)throw Error('Văn bản quá dài.');
 const {textToExam}=await import('./modules/converter.mjs'), result=textToExam(s);
 $('convertOutput').value=result.tex;$('convertWarnings').textContent=result.warnings.join('\n');$('insertConverted').disabled=$('saveConverted').disabled=!result.tex;
}catch(e){$('convertWarnings').textContent=e.message}};
$('convertSource').oninput=()=>{$('convertOutput').value='';$('convertWarnings').textContent='';$('insertConverted').disabled=$('saveConverted').disabled=true};
$('saveConverted').onclick=()=>download($('convertOutput').value,'chdtex-chuyen-doi.tex');
$('insertConverted').onclick=()=>insert('\n'+$('convertOutput').value+'\n',true);
$('moodle').onclick=async()=>{try{const {moodleXML}=await import('./modules/converter.mjs');const {xml,warnings,count}=moodleXML(currentForExport(),{title:'Đề Toán ChdTex'});
 if(!count){toast(warnings[0]||'Không có câu đủ dữ liệu xuất Moodle.');return}
 if(warnings.length&&!confirm(warnings.slice(0,8).join('\n')+'\n\nVẫn xuất '+count+' mục Moodle?'))return;
 download(xml,'chdtex-moodle.xml','application/xml');}catch(e){toast(e.message)}};
mountFigures($('figureMount'),{insert:x=>insert('\n'+x+'\n',true)});
sync();route();window.addEventListener('hashchange',route);
const startingRevision=revision;
Promise.all([load('project'),load('bank'),load('pack'),load('shelf'),load('matrixQuota')]).then(([p,b,g,l,q])=>{if(p?.files&&typeof p.files[p.main]==='string'&&revision===startingRevision&&!compiling){files=Object.assign(Object.create(null),p.files);main=active=p.main;sync()}
if(Array.isArray(b)&&!bank.length)bank=b;if(g&&!Object.keys(pack).length)pack=Object.assign(Object.create(null),g);if(Array.isArray(l)&&!shelf.length)shelf=l;if(q&&!Object.keys(matrixQuota).length)matrixQuota=q;route()}).catch(()=>setStatus('Không truy cập được kho lưu trên trình duyệt. Hãy sao lưu bằng JSON.','error'));

if('serviceWorker' in navigator&&window.isSecureContext)navigator.serviceWorker.register('./offline.js?v=0.3.2').catch(()=>{});
