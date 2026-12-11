import {mountSidebar} from './modules/sidebar.mjs?v=0.4.1';
import {LIMIT,pathOK,isText,backup,restore,load,store,zip,unpack} from './modules/project.mjs';
import {sampleBody,snippets,lessons} from './modules/latex-library.mjs?v=0.8.3';
import {prepareLatex,rewriteExamMode,upgradeDemoExam,MAIN3_EXAMPLE} from './modules/latex-input.mjs?v=0.8.1';
import {readShelf,starters} from './modules/shelf.mjs?v=0.7.0';
import {chdExam} from './modules/samples.mjs?v=0.8.0';
import {packageDependencies,mergePackageFiles,withCommonStylePaths} from './modules/packs.mjs?v=0.8.4';
import {findText,countText} from './modules/editor-find.mjs';
import {mountWorkspaceSplit} from './modules/workspace-split.mjs';
import {recipeGroups,recipes,buildMathRecipe} from './modules/math-recipes.mjs';
const $=id=>document.getElementById(id),source=$('source'),enc=new TextEncoder();
const text=(tag,str,cls)=>{const n=document.createElement(tag);n.textContent=str;if(cls)n.className=cls;return n};
const fileLabel='main.tex';
let files=Object.assign(Object.create(null),{[fileLabel]:sampleBody}), main=fileLabel, active=main, pdfUrl='',pdfTitle='',saving,timer,compiling,abortController,revision=0,savedRevision=0,pdfRevision=-1,syncResult=null,errorLine=0,errorPath=null;
const practiceKey='chdtex-practice-return-v1';
let practiceReturn=null,openingPractice=false;
try{practiceReturn=JSON.parse(localStorage.getItem(practiceKey))}catch{}
const liveCompile=$('liveCompile'), liveKey='chdtex-live-compile-v1', liveDelay=650;
let liveTimer, livePending=null, attemptedRevision=-1, autoRunning=false, composing=false;
try{liveCompile.checked=localStorage.getItem(liveKey)!=='off'}catch{}
function canLive(){
 return liveCompile.checked&&!$('editor').hidden&&!document.hidden&&!composing&&!!files[main]?.trim()&&attemptedRevision!==revision;
}
function clearLive(){clearTimeout(liveTimer);livePending=null}
function scheduleLive(){
 clearLive();
 if(canLive())liveTimer=setTimeout(()=>{livePending=revision;runLive()},liveDelay);
}
function runLive(){if(!compiling&&livePending===revision&&canLive())void compileNow('auto')}
function markEditedStatus(){
 if(pdfUrl&&!compiling)setStatus(canLive()?'Bản xem trước sẽ tự cập nhật sau khi ngừng gõ.':'Bản PDF đang xem chưa có thay đổi mới. Hãy biên dịch lại.');
}
liveCompile.onchange=()=>{
 try{localStorage.setItem(liveKey,liveCompile.checked?'on':'off')}catch{}
 if(liveCompile.checked){
  if((!compiling||abortController?.signal.aborted)&&pdfRevision!==revision)attemptedRevision=-1;
  scheduleLive();markEditedStatus();
 }else{
  clearLive();
  if(autoRunning)abortController?.abort();
  markEditedStatus();
 }
};
source.addEventListener('compositionstart',()=>{composing=true;clearLive()});
source.addEventListener('compositionend',()=>{composing=false;scheduleLive()});
const setStatus=(message,kind='')=>{$('status').textContent=message;$('status').dataset.kind=kind};
function toast(m){$('toast').textContent=m;$('toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,3900)}
function flush(){
 clearTimeout(saving);
 const r=revision;if(r===savedRevision)return;
 return store('project',{files,main}).then(()=>{savedRevision=Math.max(savedRevision,r);if(r===revision)$('saveState').textContent='Đã lưu trên thiết bị';}).catch(()=>{$('saveState').textContent='Chưa lưu · hãy sao lưu JSON'});
}
function persist(){clearTimeout(saving);$('saveState').textContent='Đang lưu…';saving=setTimeout(flush,250)}
document.addEventListener('visibilitychange',()=>{if(document.hidden){flush();clearLive()}else scheduleLive()});
window.addEventListener('beforeunload',e=>{if(revision!==savedRevision){e.preventDefault();e.returnValue='';flush()}});
function markPdf(){
 const stale=pdfRevision!==revision;
 $('oldPdf').hidden=!pdfUrl||!stale;
 $('openPdf').disabled=$('downloadPdf').disabled=!pdfUrl||stale;
 $('syncOpen').disabled=$('syncLine').disabled=!syncResult?.syncTeX||stale;
}
function edited(){revision++;if(!$('findPanel').hidden)updateFind();updateSourceMode();$('jumpError').hidden=true;markPdf();markEditedStatus();persist();scheduleLive()}
function download(data,name,mime='text/plain;charset=utf-8'){const blob=data instanceof Blob?data:new Blob([data],{type:mime});let a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},3000)}
function count(){const n=source.value.split('\n').length;$('editCount').textContent=n+' dòng'}

let pack=Object.create(null),shelf=[],chosenCode='', aiLoading,wordExamLoading;
const tabCompat=String.raw`\NeedsTeXFormat{LaTeX2e}
\ProvidesPackage{tkz-tab-vn}[2026/12/08 ChdTex compatibility shim using tkz-tab]
\PackageWarningNoLine{tkz-tab-vn}{ChdTex uses standard tkz-tab, not the original tkz-tab-vn}
\RequirePackage{tkz-tab}
\endinput
`;
const builtins={'tkz-tab-vn.sty':tabCompat,'chdexam.sty':chdExam,'slashbox.sty':String.raw`\NeedsTeXFormat{LaTeX2e}
\ProvidesPackage{slashbox}[2026/12/05 ChdTex compatibility shim using diagbox]
\RequirePackage{diagbox}
\endinput
`};
const standardReady=fetch(new URL('./packages/tkz-linknodes.sty',import.meta.url)).then(async response=>{
 if(!response.ok)throw Error('Không tìm thấy tkz-linknodes');
 const sty=await response.text();if(!sty.includes('\\ProvidesPackage{tkz-linknodes}'))throw Error('Gói tkz-linknodes không hợp lệ');
 builtins['tkz-linknodes.sty']=sty;
}).catch(()=>{ });
function currentPackages(){return withCommonStylePaths(files,builtins,pack,main)}
function inferPackageNames(packages){return Object.entries(packages).filter(([,v])=>v!==tabCompat).map(([k])=>k)}
function prepareCurrent(requireOriginalExam=false,packageFiles=currentPackages()){return prepareLatex(files[main],{requireOriginalExam,packages:inferPackageNames(mergePackageFiles(files,packageFiles,main)),profile:$('latexProfile').value,examMode:$('examMode').value,useFourier:$('main3Font').checked})}
function compileFiles(prepared){
 const mode=$('examMode').value;
 const fs={...files,[main]:prepared.source};
 if(mode!=='source')for(const [path,content] of Object.entries(files)){
  if(path!==main&&typeof content==='string'&&/\.tex$/i.test(path))fs[path]=rewriteExamMode(content,mode);
 }
 return fs;
}

function syncProfile(){
 const chosen=$('latexProfile').value==='main3';
 $('main3Options').hidden=$('main3Hint').hidden=!chosen;
}
const modeLabels={prose:'Văn bản / Markdown + Toán',document:'Tài liệu đầy đủ',body:'TeX rời',tikzpicture:'Hình TikZ', 'tikz-commands':'Lệnh TikZ'};
function updateSourceMode(){
 const content=files[main];
 const mode=content?.trim()?prepareCurrent().mode:null;
 $('sourceMode').textContent=mode?(modeLabels[mode]||'Đoạn TeX')+(mode==='document'?'':$('latexProfile').value==='main3'?' · Dùng preamble MAIN3':' · Tự thêm phần khai báo'):'Dán LaTeX, TikZ hoặc Markdown để thử';
 $('wrap').disabled=!mode||mode==='document';
 $('wrap').textContent=mode==='prose'?'Chuyển thành LaTeX':'Hiện mã đầy đủ';
 $('upgradeExam').hidden=mode!=='document'||!upgradeDemoExam(content);
}
function practiceTarget(){
 const r=practiceReturn;
 return r?.practice===main&&r.previous!==main&&Object.hasOwn(files,r.previous)&&typeof files[r.previous]==='string'?r:null;
}
function syncPracticeReturn(){
 const r=practiceTarget(),button=$('practiceReturn');
 button.hidden=!r;
 if(r)button.title='Mở lại '+r.previous;
}
$('practiceReturn').onclick=()=>{
 const r=practiceTarget();if(!r)return;
 if(compiling){toast('Hãy đợi lần biên dịch hiện tại.');return}
 main=r.previous;active=Object.hasOwn(files,r.active)?r.active:main;sync();edited();
 toast('Đã quay lại '+main+'.');
};
function sync(){
 const fill=(el,names,choice)=>{el.replaceChildren(...names.map(x=>new Option(x,x)));el.value=choice};
 const names=Object.keys(files);fill($('activeFile'),names,active);fill($('mainFile'),names.filter(n=>/\.tex$/i.test(n)&&typeof files[n]==='string'),main);
 source.disabled=typeof files[active]!=='string';source.value=source.disabled?'[Tệp nhị phân đi kèm khi biên dịch]':files[active];
 $('remove').disabled=active===main;count();updateSourceMode();syncPracticeReturn();if(!$('findPanel').hidden)updateFind();
}
function route(){
 let id=location.hash.slice(1);if(id==='studio')id='figures';if(!['editor','figures','tools','templates','packages','learn','ai','word-exam'].includes(id))id='editor';
 document.querySelectorAll('.page').forEach(n=>n.hidden=n.id!==id);
 document.querySelectorAll('[data-page]').forEach(n=>{if(n.dataset.page===id){n.setAttribute('aria-current','page');$('breadcrumb').textContent=n.textContent.replace(n.querySelector('i').textContent,'').trim()}else n.removeAttribute('aria-current')});
 if(id==='packages')renderPacks();if(id==='templates')renderShelf();
 if(id==='ai'&&!aiLoading)aiLoading=import('./modules/ai-studio.mjs?v=0.5.0').then(({mountAI})=>mountAI($('aiTools'),{
  onOpen:openAIFile,
  onDownload:code=>download(code,'chdtex-ban-nhap-ai.tex')
 })).catch(e=>{aiLoading=null;$('aiTools').replaceChildren(text('p','Chưa mở được AI → LaTeX. '+e.message,'panel pad'));});
 if(id==='word-exam'&&!wordExamLoading)wordExamLoading=import('./modules/word-exam-ui.mjs?v=0.8.2').then(({mountWordExam})=>mountWordExam($('word-exam'),{
  onOpen:openWordExam,
  onTex:code=>download(code,'de-tu-word.tex'),
  onTemplate:parts=>download(zip(parts),'ChdTex-mau-de-Word.docx'),
  onZip:(code,assets)=>download(zip({'de-tu-word.tex':code,...assets}),'de-tu-word.zip')
 })).catch(e=>{wordExamLoading=null;$('wordExamStatus').textContent='Không mở được công cụ: '+e.message;});
 if(id==='figures')loadFigureTab();
 if(id==='editor')scheduleLive();else clearLive();

}
const figureRoutes={
 solid:[()=>import('./modules/tikz-studio.mjs?v=0.7.0'),'mountTikzStudio','studio-root'],
 graph:[()=>import('./modules/graph-studio.mjs?v=0.6.0'),'mountGraphStudio','graph-root'],
 visual:[()=>import('./modules/math-visuals.mjs?v=0.6.0'),'mountMathVisuals','visual-root']
};
const figureTabs=[...$('figureTabs').querySelectorAll('[role="tab"]')];
let figureTab='solid';
const mountedFigureTabs=new Map();
function insertFigure(code,meta={}){
 if(typeof code==='string'&&code.trim())insertBody(code,{...meta,tikz:/tikzpicture/.test(code)});
}
function downloadFigure(code,filename='chdtex-hinh.tex',packages=[]){
 if(filename&&typeof filename==='object'){packages=filename.packages;filename=filename.name}
 const needed=knownPackages(Array.isArray(packages)?packages:packages?.packages);
 const prefix=needed.length?'\\usepackage{'+needed.join(',')+'}\n':'';
 const safeName=typeof filename==='string'&&/^[a-z0-9._-]+\.tex$/i.test(filename)?filename:'chdtex-hinh.tex';
 download(prepareLatex(prefix+code,{packages:inferPackageNames(currentPackages())}).source,safeName);
}
function loadFigureTab(){
 const id=figureTab,[get,fn,mount]=figureRoutes[id];
 if(mountedFigureTabs.has(id))return;
 const task=get().then(mod=>mod[fn]($(mount),{onInsert:insertFigure,onDownload:downloadFigure})).catch(e=>{
  mountedFigureTabs.delete(id);$(mount).replaceChildren(text('p','Chưa mở được công cụ này. '+e.message,'panel pad'));
 });
 mountedFigureTabs.set(id,task);
}
function selectFigureTab(btn,focus=false){
 figureTab=btn.dataset.figureTab;
 for(const t of figureTabs){const active=t===btn;t.setAttribute('aria-selected',String(active));t.tabIndex=active?0:-1;$(t.getAttribute('aria-controls')).hidden=!active}
 if(focus)btn.focus();
 loadFigureTab();
}
for(const [i,t] of figureTabs.entries()){
 t.onclick=()=>selectFigureTab(t);
 t.onkeydown=e=>{
  const len=figureTabs.length;
  const next=e.key==='ArrowRight'?(i+1)%len:e.key==='ArrowLeft'?(i+len-1)%len:e.key==='Home'?0:e.key==='End'?len-1:-1;
  if(next>=0){e.preventDefault();selectFigureTab(figureTabs[next],true)}
 };
}
async function openNewTex(code,filename){
 await ready;
 if(Object.keys(files).length>=120||Object.values(files).reduce((n,v)=>n+dataSize(v),0)+dataSize(code)>LIMIT)throw Error('Dự án đã gần mức giới hạn. Hãy tải mã .tex thay vì thêm tệp.');
 const stem=filename.replace(/\.tex$/i,'');
 let newName=stem+'.tex';
 for(let i=2;Object.hasOwn(files,newName);i++)newName=stem+'-'+i+'.tex';
 files[newName]=code;main=active=newName;sync();edited();location.hash='editor';
 requestAnimationFrame(()=>source.focus());
 return newName;
}
async function openWordExam(code,assets){
 await ready;
 const add=Object.entries(assets);
 const total=Object.values(files).reduce((n,v)=>n+dataSize(v),0)+dataSize(code)+add.reduce((n,[,v])=>n+dataSize(v),0);
 if(Object.keys(files).length+add.length+1>120||total>LIMIT)throw Error('Dự án đã gần mức giới hạn. Hãy tải .tex hoặc ZIP đề và ảnh.');
 let base='de-tu-word',i=2;
 while(Object.keys(files).some(k=>k.startsWith(base+'/')))base='de-tu-word-'+i++;
 for(const [k,v] of add)files[base+'/'+k]=v;
 main=active=base+'/de-tu-word.tex';files[main]=code;
 $('latexProfile').value='auto';syncProfile();sync();edited();location.hash='editor';
 toast('Đã mở đề Word thành tệp mới. Tệp đang soạn trước đó vẫn còn.');
}
async function openAIFile(code){
 const newName=await openNewTex(code,'ai-ban-nhap.tex');
 toast('Đã mở '+newName+'. Tệp cũ vẫn còn trong dự án.');
}
function insert(s){
 if(source.disabled){toast('Chọn tệp văn bản trước khi chèn.');return}
 source.setRangeText(s,source.selectionStart,source.selectionEnd,'end');
 files[active]=source.value;count();edited();source.focus();
}
function commandIndex(tex,pattern){
 // Ignore comments but keep all offsets (including UTF-16 code units).
 return tex.replace(/(?:\\\\|\\%|%[^\r\n]*)/g,s=>s.startsWith('%')?' '.repeat(s.length):s)
 .search(pattern);
}
const visualPackages=['tikz','pgfplots','tkz-tab','booktabs','amsmath','amssymb','xcolor','graphicx'];
function knownPackages(packages){return Array.isArray(packages)?visualPackages.filter(p=>packages.includes(p)):[]}
const visualLibraries=['calc','angles','quotes','arrows.meta','positioning','intersections','patterns','decorations.markings','shapes.geometric','3d'];
function insertBody(s,{tikz=false,packages=[],libraries=[]}={}){
 let value=files[main];
 const dependencies=packageDependencies(value), asks=new Set(knownPackages(packages));
 if(tikz)asks.add('tikz');
 if(/\\tkzTab(?:Init|Line|Var)\b/.test(s))asks.add('tkz-tab');
 const required=visualPackages.filter(p=>asks.has(p)&&!dependencies.includes(p)
  &&!(p==='tikz'&&/(?:^|\n)\s*\\documentclass\s*\[[^\]]*\btikz\b[^\]]*\]\s*\{standalone\}/.test(value))
  &&!(p==='tkz-tab'&&dependencies.includes('tkz-tab-vn')));
 const declaredLibs=[...value.matchAll(/\\usetikzlibrary\s*\{([^}]*)\}/g)].flatMap(m=>m[1].split(',').map(x=>x.trim()));
 const neededLibs=visualLibraries.filter(p=>Array.isArray(libraries)&&libraries.includes(p)&&!declaredLibs.includes(p));
 const head=(required.length?'\\usepackage{'+required.join(',')+'}\n':'')+(neededLibs.length?'\\usetikzlibrary{'+neededLibs.join(',')+'}\n':'');
 const begin=commandIndex(value,/\\begin\s*\{document\}/);
 if(head){
  if(begin>=0)value=value.slice(0,begin)+head+value.slice(begin);
  else if(!/\\documentclass\b/i.test(value)&&(packages.length||libraries.length)){
   // Explicit dependency declarations may be prepended to a body-only source.
   value=head+value;
  }
 }
 const end=commandIndex(value,/\\end\s*\{document\}/);
 const at=end<0?value.length:end;
 const fragment=(at?'\n':'')+s.trim()+'\n';
 files[main]=value.slice(0,at)+fragment+value.slice(at);
 active=main;sync();edited();location.hash='editor';source.focus();source.setSelectionRange(at,at+fragment.length);
 toast('Đã chèn vào '+main+'.');
}
try{
 const pref=JSON.parse(localStorage.getItem('chdtex-preamble-v1'));
 if(['main3','prose','latex'].includes(pref?.profile))$('latexProfile').value=pref.profile;
 if(['source','dethi','loigiai'].includes(pref?.examMode))$('examMode').value=pref.examMode;
 else if(pref?.solutions===true)$('examMode').value='loigiai';
 $('main3Font').checked=pref?.fourier===true;
}catch{}
for(const id of ['latexProfile','examMode','main3Font'])$(id).onchange=()=>{
 try{localStorage.setItem('chdtex-preamble-v1',JSON.stringify({profile:$('latexProfile').value,examMode:$('examMode').value,fourier:$('main3Font').checked}))}catch{}
 syncProfile();edited();
};
$('main3Example').onclick=async()=>{
 await ready;
 if(stdChanged()&&!confirm('Thay nội dung tệp chính bằng đoạn thử MAIN3? Các tệp phụ vẫn được giữ.'))return;
 files[main]=MAIN3_EXAMPLE; active=main;sync();edited();source.focus({preventScroll:true});
};
source.addEventListener('input',()=>{files[active]=source.value;count();edited()});
source.addEventListener('keydown',e=>{if(e.key==='Tab'&&!e.shiftKey){e.preventDefault();insert('  ')}});
const findPanel=$('findPanel'),findInput=$('findText'),replaceInput=$('replaceText');
let lastReplace;
function findMessage(message){$('findStatus').textContent=message;}
function updateFind(){
 const n=source.disabled?0:countText(source.value,findInput.value);
 for(const id of ['findPrev','findNext','replaceOne','replaceAll'])$(id).disabled=!n;
 $('replaceUndo').disabled=!(lastReplace&&lastReplace.path===active&&lastReplace.revision===revision);
 findMessage((findInput.value?n+' kết quả trong ': 'Chỉ tìm trong ')+active+' · phân biệt hoa thường.');
}
function showFind(open){
 findPanel.hidden=!open;$('findToggle').setAttribute('aria-expanded',String(open));
 if(open){
  const selected=source.disabled?'':source.value.slice(source.selectionStart,source.selectionEnd);
  if(selected&&selected.length<=400&&!selected.includes('\n'))findInput.value=selected;
  updateFind();findInput.focus();findInput.select();
 }else source.focus();
}
function focusMatch(at,length){
 source.focus();source.setSelectionRange(at,at+length);
 const line=source.value.slice(0,at).split('\n').length;
 const height=parseFloat(getComputedStyle(source).lineHeight);
 if(Number.isFinite(height))source.scrollTop=Math.max(0,(line-3)*height);
}
function moveFind(backward=false){
 const q=findInput.value;
 const at=findText(source.value,q,{from:backward?source.selectionStart-q.length:source.selectionEnd,backward});
 if(at>=0)focusMatch(at,q.length);
}
function replaceMatches(all=false){
 const q=findInput.value,withText=replaceInput.value,original=source.value;
 const n=countText(original,q);if(!n||source.disabled)return;
 const total=Object.values(files).reduce((sum,v)=>sum+dataSize(v),0);
 if(total+(all?n:1)*(dataSize(withText)-dataSize(q))>LIMIT){findMessage('Không thay thế: dự án sẽ vượt 30 MB.');return}
 const start=source.selectionStart,end=source.selectionEnd;
 if(!all&&original.slice(start,end)!==q){moveFind();return}
 if(all&&!confirm('Thay '+n+' kết quả trong '+active+'?'))return;
 if(all)source.value=original.replaceAll(q,()=>withText);else source.setRangeText(withText,start,end,'end');
 files[active]=source.value;count();edited();
 lastReplace={path:active,revision,original,start,end};updateFind();
 findMessage('Đã thay '+(all?n:1)+' kết quả trong '+active+'.');
}
$('findToggle').onclick=()=>showFind(findPanel.hidden);
$('findClose').onclick=()=>showFind(false);
$('findPrev').onclick=()=>moveFind(true);
$('findNext').onclick=()=>moveFind();
$('replaceOne').onclick=()=>replaceMatches();
$('replaceAll').onclick=()=>replaceMatches(true);
$('replaceUndo').onclick=()=>{
 if(!lastReplace||lastReplace.revision!==revision||lastReplace.path!==active)return;
 const {original,start,end}=lastReplace;lastReplace=null;
 files[active]=source.value=original;count();edited();focusMatch(start,end-start);findMessage('Đã hoàn tác lần thay gần nhất.');
};
findInput.oninput=updateFind;
findInput.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();moveFind(e.shiftKey)}};
findPanel.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();showFind(false)}};
$('mainFile').onchange=()=>{main=$('mainFile').value;active=main;sync();edited()};
$('activeFile').onchange=()=>{active=$('activeFile').value;sync()};
$('remove').onclick=()=>{if(active!==main&&confirm('Gỡ tệp '+active+' khỏi dự án?')){delete files[active];active=main;sync();edited()}};
$('newTex').onclick=()=>{if(stdChanged()&&!confirm('Xóa nội dung tệp chính để soạn mới? Các tệp phụ sẽ được giữ lại.'))return;
 files[main]='';active=main;sync();edited();source.focus()};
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
document.querySelectorAll('[data-snip]').forEach(b=>b.onclick=()=>insertBody(snippets[b.dataset.snip],{tikz:b.dataset.snip==='tikz'}));
const examRequired='Mã LaTeX đầy đủ dùng ex_test thật, không dùng gói xem thử. Nếu chưa có, hãy thêm ex_test.sty trong Gói LaTeX hoặc cài trên máy biên dịch.';
$('wrap').onclick=async()=>{await standardReady;if(!files[main].trim()){toast('Hãy viết hoặc dán mã trước.');return}const prepared=prepareCurrent(true);
 if(prepared.mode==='document'){toast('Tệp chính đã có cấu trúc tài liệu đầy đủ.');return}
 if(prepared.missingPackages?.includes('ex_test')&&!confirm(examRequired+' Tiếp tục tạo mã?'))return;
 if(prepared.mode==='prose'&&!confirm('Đổi đoạn đang soạn thành mã LaTeX đầy đủ? Chỉ xem PDF thì không cần đổi.'))return;
 files[main]=prepared.source;active=main;sync();edited();toast('Đã thêm cấu trúc tài liệu vào mã nguồn.');
};
$('upgradeExam').onclick=()=>{
 const changed=upgradeDemoExam(files[main]);if(!changed)return;
 if(!confirm('Đổi khai báo chdexam của tệp chính sang ex_test? '+examRequired))return;
 files[main]=changed;active=main;sync();edited();toast('Đã đổi khai báo sang ex_test.');
};
function pdf(data,filename,rev){if(pdfUrl)URL.revokeObjectURL(pdfUrl);pdfUrl=URL.createObjectURL(new Blob([data],{type:'application/pdf'}));pdfTitle=filename.replace(/\.tex$/i,'.pdf');const fr=document.createElement('iframe');fr.src=pdfUrl;fr.title='Bản in PDF';$('viewer').replaceChildren(fr);pdfRevision=rev;markPdf()}
$('openPdf').onclick=()=>{if(pdfUrl&&pdfRevision===revision)window.open(pdfUrl,'_blank','noopener')};
$('downloadPdf').onclick=()=>{if(!pdfUrl||pdfRevision!==revision)return;const a=document.createElement('a');a.href=pdfUrl;a.download=pdfTitle;a.click()};
async function compileNow(mode='manual'){
 const auto=mode==='auto';
 await Promise.all([ready,standardReady]);
 if(auto){
  if(compiling||livePending!==revision||!canLive())return;
 }else if(compiling){clearLive();abortController?.abort();return}
 clearLive();
 const s=files[main];if(!s||!s.trim()){setStatus('Tệp chính chưa có nội dung.','error');return}
 const prepared=prepareCurrent(), packages=currentPackages();
 compiling=true;autoRunning=auto;attemptedRevision=revision;abortController=new AbortController();const signal=abortController.signal,rev=revision,entry=main,fs=compileFiles(prepared);
 $('compile').textContent='■ Dừng biên dịch';$('log').textContent='';$('jumpError').hidden=true;errorLine=0;errorPath=null;$('logbox').open=false;setStatus('Đang khởi tạo bộ TeX… lần đầu có thể chậm hơn.');
 try{
  const {compile}=await import('./modules/engine.mjs?v=0.5.1');
  if(signal.aborted)throw new DOMException('Đã dừng','AbortError');
  const result=await compile(fs,entry,{engine:$('engine').value,packageFiles:packages,onStatus:m=>{if(!signal.aborted&&(!auto||rev===revision))setStatus(typeof m==='string'?m:'Đang chạy bộ TeX…')},signal});
  if(signal.aborted)throw new DOMException('Đã dừng','AbortError');
  if(auto&&rev!==revision)return;
  syncResult={pdf:result.pdf,syncTeX:result.syncTeX,paths:Object.keys(fs),mapLine:(path,line)=>path===entry?prepared.toOriginalLine(line):line};pdf(result.pdf,entry,rev);$('log').textContent=result.log||'Biên dịch thành công.';
  const logText=result.log||'';
  const examInfo=/Package:\s*ex_test\b/.test(logText)
   ? ' Gói: ex_test'+($('examMode').value==='source'?' (theo mã nguồn).':' · ['+$('examMode').value+'].')
   : /Package:\s*chdexam\b/.test(logText)||prepared.loadedPackages?.includes('chdexam')
   ? ' Đang dùng bộ tương thích ChdTex, không phải ex_test. Thêm ex_test.sty nếu cần định dạng gốc.' : '';
  setStatus(rev===revision?(prepared.mode==='document'?'Biên dịch thành công. PDF sẵn sàng để xem hoặc tải.'+examInfo:(prepared.mode==='prose'?'Đã biên dịch văn bản / Markdown thành PDF. Nội dung đã dán không thay đổi.':'Đã tạo PDF với phần khai báo tự động. Mã đang soạn không thay đổi.')+examInfo):(canLive()?'Đã biên dịch bản trước khi chỉnh sửa. Bản xem trước sẽ tự cập nhật.':'Đã biên dịch bản trước khi chỉnh sửa. Bấm biên dịch lại để cập nhật.'),'success');
 }catch(e){if(e.name==='AbortError')setStatus('Đã dừng lần biên dịch này.');else{if(auto&&rev!==revision)return;$('log').textContent=[e.message,e.log].filter(Boolean).join('\n\n');if(rev===revision){
 const log=e.log||'';
 const misses=prepared.missingPackages||[];
 const diag=log.match(/(?:^|\n)(?:\.\/)?([^\n:]+\.tex):(\d+):/i);
 const fallback=log.match(/(?:^|\n)l\.(\d+)/);let path=(diag?.[1]||entry).replaceAll('\\','/').replace(/^(?:\.\/|\/)+/,'');
 let line=Number(diag?.[2]||fallback?.[1]||0);
 if(path===entry&&line)line=prepared.toOriginalLine(line);
 if(typeof files[path]==='string'&&line>0&&line<=files[path].split('\n').length){errorLine=line;errorPath=path;$('jumpError').hidden=false;}
 if(misses.length)$('log').textContent+='\n\nGói có thể cần: '+misses.join(', ')+'. Mở Gói LaTeX để thêm tệp.';
 }const missingEx=/File [`'](?:[^\r\n'`]*\/)?ex_test\.sty['`] not found/i.test(e.log||'');
 if(!auto||missingEx)$('logbox').open=true;
 setStatus(missingEx?'Tài liệu gọi gói ex_test gốc nhưng chưa có tệp này. Thêm ex_test.sty trong Gói LaTeX.':'Chưa tạo được PDF. Xem nhật ký biên dịch để biết lỗi.','error')}}
 finally{
  compiling=false;autoRunning=false;abortController=null;$('compile').textContent='▶ Biên dịch PDF';
  if(auto&&rev!==revision&&!signal.aborted){
   if(pdfUrl)markEditedStatus();else setStatus(canLive()?'Đang chờ biên dịch nội dung mới…':'Chưa có bản PDF cho nội dung hiện tại.');
  }
  runLive();
 }
}
$('compile').onclick=()=>void compileNow();document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key==='Enter'&&!$('editor').hidden){e.preventDefault();if(!compiling)compileNow()}});
const box=(title)=>{let el=text('article','','panel pad starter-card');el.append(text('h2',title));return el};
const btn=(s,cb)=>{const n=text('button',s);n.onclick=cb;return n};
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
 if(!openPdfSync){const {mountPdfSync}=await import('./modules/pdfsync.mjs?v=0.4.0');openPdfSync=mountPdfSync($('syncDialog'),{onLine:(path,line)=>jumpEditor(path,line)})}
 const focus=useLine?{path:active,line:source.value.slice(0,source.selectionStart).split('\n').length}:null;
 await openPdfSync({...syncResult,focus});
}
$('syncOpen').onclick=()=>showSync(false).catch(e=>toast(e.message));$('syncLine').onclick=()=>showSync(true).catch(e=>toast(e.message));
const desktopModule=()=>import('./modules/desktop.mjs?v=0.8.4');
function makeDesktopInventory(){
 const standard=withCommonStylePaths(files,builtins,{},main);
 const selected=$('desktopPack').checked?currentPackages():standard;
 const project=compileFiles(prepareCurrent(true,selected));
 const inventory=mergePackageFiles(project,selected,main);
 const defaultInventory=mergePackageFiles(project,standard,main);
 const personal=Object.keys(inventory).filter(path=>inventory[path]!==defaultInventory[path]).sort();
 return {project,selected,inventory,personal};
}
function renderDesktopInventory(d,state){
 const {included,external}=d.inspectDesktopExamStyle(state.inventory,main);
 const caption=$('desktopNeeds');
 caption.textContent=[included.length?'Kèm trong ZIP: '+included.join(', '):'',external.length?'Cần có trên máy (không kèm trong ZIP): '+external.join(', '):''].filter(Boolean).join(' · ')||'Không phát hiện khai báo ex_test trực tiếp.';
 const list=$('desktopFiles');
 list.replaceChildren(...Object.keys(state.inventory).sort().map(name=>text('li',name+(state.personal.includes(name)?' (kho cá nhân)':''))));
 $('desktopPersonalInfo').textContent=state.personal.length?'Có '+state.personal.length+' mục từ kho cá nhân trong ZIP. Kiểm tra tên tệp trước khi chia sẻ.':'Không kèm tệp từ kho cá nhân.';
 return external;
}
async function refreshDesktopInventory(){
 try{
  await Promise.all([ready,standardReady]);
  const d=await desktopModule();
  renderDesktopInventory(d,makeDesktopInventory());
  $('goDesktop').disabled=false;
 }catch(e){$('desktopNeeds').textContent=e.message;$('goDesktop').disabled=true;}
}
$('desktopExport').onclick=()=>{
 $('goDesktop').disabled=true;$('desktopPack').checked=false;$('desktopDialog').showModal();void refreshDesktopInventory();
};
$('desktopPack').onchange=()=>void refreshDesktopInventory();
$('goDesktop').onclick=async()=>{try{
 await Promise.all([ready,standardReady]);const d=await desktopModule(), state=makeDesktopInventory();
 const external=renderDesktopInventory(d,state);
 if(external.length&&!confirm('ZIP không kèm '+external.join(', ')+'. Máy nhận phải có đúng gói mới biên dịch được. Tiếp tục tải ZIP?'))return;
 const r=d.exportDesktopProject(state.project,main,{engine:$('desktopEngine').value,packageFiles:state.selected,personalIncluded:state.personal.length>0});
 download(r.bytes,r.filename);$('desktopDialog').close();
}catch(e){toast(e.message)}};

const dataSize=x=>typeof x==='string'?enc.encode(x).length:x.byteLength;
const byteName=x=>x>1048576?(x/1048576).toFixed(1)+' MB':Math.max(1,Math.ceil(x/1024))+' KB';
function packChanged(){const clean=revision===savedRevision;revision++;if(clean)savedRevision=revision;else persist();markPdf();markEditedStatus();scheduleLive()}
function renderPacks(){
 const area=$('packList');const names=Object.keys(pack).sort((a,b)=>a.localeCompare(b,'vi'));
 area.replaceChildren(text('h2',names.length?names.length+' tệp đã lưu':'Chưa có gói cá nhân'));
 $('downloadPack').disabled=!names.length;
 updateSourceMode();
 if(!names.length)area.append(text('p','Chọn các tệp .sty hoặc mở một ZIP chứa chúng. ChdTex giữ các gói đã thêm trên trình duyệt này.'));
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
function stdChanged(){return (!!files[main]?.trim()&&files[main]!==sampleBody) || Object.keys(files).some(n=>n!==fileLabel)}
function renderShelf(){
 const list=$('shelfList'),q=lookup($('shelfSearch').value.trim()), kind=$('shelfKind').value;
 list.replaceChildren();for(const i of [...starters,...shelf].filter(i=>(!kind||(kind==='main'?Boolean(i.preview):i.kind===kind))&&lookup(i.name+' '+i.description+' '+(i.category||'')).includes(q))){
 const card=box(i.name),row=text('div','','row');
 if(i.preview){
  card.classList.add('main-template');
  const thumb=text('a','','main-thumb'),img=document.createElement('img');
  thumb.href=i.preview;thumb.target='_blank';thumb.rel='noopener';thumb.title='Xem ảnh toàn trang';
  img.src=i.preview;img.alt='Xem trang PDF mẫu: '+i.name;img.loading='lazy';img.width=700;img.height=990;
  thumb.append(img);card.prepend(thumb);
 }
 card.append(text('span',i.category||(i.kind==='project'?'Mẫu dự án':'Đoạn mã'),'tag'),text('p',i.description));
 if(i.preview){
  const open=btn('Mở tệp mới',async()=>{
   try{const filename=await openNewTex(i.code,i.filename);toast('Đã mở '+filename+'. Không ghi đè tệp cũ.')}catch(e){toast(e.message)}
  });open.classList.add('primary');row.append(open,btn('Tải .tex',()=>download(i.code,i.filename)));
 }else row.append(btn(i.kind==='project'?'Mở mẫu':'Chèn mã',()=>i.kind==='project'?useTemplate(i):insertBody(i.value,{tikz:/\\begin\s*\{tikzpicture\}/.test(i.value)})));
 if(i.code||i.kind==='snippet'){const peek=text('details'), label=text('summary','Xem mã nguồn'), pre=text('pre',i.code||i.value,'code-preview');peek.append(label,pre);card.append(peek)}
 if(!i.id.startsWith('std-'))row.append(btn('Gỡ',async()=>{if(!confirm('Gỡ mục '+i.name+' khỏi thư viện?'))return;
  try{const next=shelf.filter(o=>o.id!==i.id);await store('shelf',next);shelf=next;renderShelf()}catch{toast('Không cập nhật được thư viện.')}}));
 card.append(row);list.append(card);
 }if(!list.childElementCount)list.append(text('p','Không tìm thấy mẫu phù hợp.','note'));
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

const lookup=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replaceAll('đ','d');
$('shelfSearch').oninput=renderShelf;$('shelfKind').onchange=renderShelf;
const learn=$('learnList');
for(const [title,description,code] of lessons){
 const card=box(title),row=text('div','','row');
 card.append(text('p',description),text('pre',code,'code-preview'),row);
 const complete=prepareLatex(code,{profile:'auto'}).source;
 const practiceFilename=title.startsWith('01')?'thuc-hanh-dao-ham.tex':'thuc-hanh-latex.tex';
 const full=text('details',''), summary=text('summary','Xem mã .tex đầy đủ');
 full.append(summary,text('pre',complete,'code-preview'));card.append(full);
 row.append(btn('Mở bản thực hành & xem PDF',async()=>{
  if(openingPractice)return;
  openingPractice=true;
  try{
   await ready;
   if(compiling){toast('Hãy đợi lần biên dịch hiện tại.');return}
   const old=practiceTarget(),previous=old?.previous??main, previousActive=old?.active??active;
   const actual=await openNewTex(complete,practiceFilename);
   practiceReturn={practice:actual,previous,active:previousActive};
   try{localStorage.setItem(practiceKey,JSON.stringify(practiceReturn))}catch{}
   syncPracticeReturn();
   await compileNow();
  }catch(e){toast(e.message)}finally{openingPractice=false}
 }),btn('Tải .tex đầy đủ',()=>download(complete,practiceFilename)));
 learn.append(card);
}
let currentRecipe='',currentRecipeId;
const recipeDrafts=new Map();
function recipeUi(){
 const kind=$('buildKind').value;
 const item=recipes.get(kind);
 currentRecipeId=kind;
 const values=recipeDrafts.get(kind)??[];
 $('buildHelp').textContent=item?.help??'Thử tìm bằng tên khác hoặc xóa ô tìm kiếm.';
 const inputs=(item?.fields??[]).map(({label,value,multi,options},i)=>{
  const wrapper=text('label',label,multi?'builder-wide':undefined);
  const input=document.createElement(options?'select':multi?'textarea':'input');
  if(options)input.replaceChildren(...options.map(([v,l])=>new Option(l,v)));
  else {input.maxLength=2000;input.spellcheck=false;input.autocomplete='off';}
  if(multi)input.rows=3;
  input.value=values[i]??value;wrapper.append(input);return {wrapper,input};
 });
 const render=()=>{
  const values=inputs.map(x=>x.input.value);
  if(item)recipeDrafts.set(kind,values);
  let error='';
  try{currentRecipe=item?buildMathRecipe(kind,values):''}catch(e){currentRecipe='';error=e.message}
  $('buildCode').textContent=currentRecipe;
  $('buildError').textContent=error||(!currentRecipe&&item?'Điền các ô bắt buộc để tạo mã.':'');
  $('buildInsert').disabled=$('buildCopy').disabled=!currentRecipe;
 };
 $('buildInputs').replaceChildren(...inputs.map(x=>x.wrapper));
 for(const x of inputs)x.input.addEventListener('input',render);
 $('buildReset').disabled=!item;
 render();
}
function filterRecipes(){
 const select=$('buildKind'),old=select.value,q=lookup($('buildSearch').value.trim());
 const groups=recipeGroups.map(group=>{
  const el=text('optgroup');el.label=group.label;
  for(const item of group.items)if(!q||lookup([item.label,item.keywords,item.help,group.label].join(' ')).includes(q))el.append(new Option(item.label,item.id));
  return el;
 }).filter(e=>e.childElementCount);
 const count=groups.reduce((n,e)=>n+e.childElementCount,0);
 select.replaceChildren(...(count?groups:[new Option('Không tìm thấy nội dung','')]));
 if([...select.options].some(o=>o.value===old))select.value=old;
 select.disabled=!count;
 $('buildCount').textContent=(q?count+'/'+recipes.size:count)+' dạng';
 if(select.value!==currentRecipeId)recipeUi();
}
$('buildKind').onchange=recipeUi;
$('buildSearch').oninput=filterRecipes;
$('buildReset').onclick=()=>{recipeDrafts.delete(currentRecipeId);recipeUi()};
filterRecipes();
$('buildInsert').onclick=()=>{
 if(!currentRecipe)return;
 const packages=currentRecipe.startsWith('\\[')?['amsmath',...(/\\(?:mathbb|varnothing)\b/.test(currentRecipe)?['amssymb']:[])]:[];
 insertBody(currentRecipe,{packages});
};
$('buildCopy').onclick=async()=>{if(!currentRecipe)return;try{await navigator.clipboard.writeText(currentRecipe);toast('Đã sao chép mã.')}catch{$('buildCode').focus();toast('Hãy bôi đen và sao chép mã trong khung.')}};
mountSidebar();mountWorkspaceSplit($('editorWorkspace'),$('workspaceSplitter'));syncProfile();sync();route();window.addEventListener('hashchange',route);
const startingRevision=revision;
const ready=Promise.all([load('project'),load('pack'),load('shelf')]).then(([p,g,l])=>{
 if(g&&!Object.keys(pack).length)pack=Object.assign(Object.create(null),g);
 if(p?.files&&typeof p.files[p.main]==='string'&&revision===startingRevision&&!compiling){files=Object.assign(Object.create(null),p.files);main=active=p.main;sync()}
 if(Array.isArray(l)&&!shelf.length)shelf=l;
 updateSourceMode();route();
}).catch(()=>setStatus('Không truy cập được kho lưu trên trình duyệt. Hãy sao lưu bằng JSON.','error'));
if('serviceWorker' in navigator&&window.isSecureContext)navigator.serviceWorker.register('./offline.js?v=0.8.4').catch(()=>{});
