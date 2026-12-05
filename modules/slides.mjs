import { latexToOmml } from './docx.mjs';

const html=s=>String(s??'').replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]));
const attr=(n,k)=>new RegExp('m:'+k+'="([^"]*)"').exec(n?.attr??'')?.[1];
function children(n,k){return n.children.find(x=>x.name===k);}
function ommlTree(xml){
 // Parser of our own limited OMML serialization, not of arbitrary user markup.
 const root={children:[]}, stack=[root];
 for(const tok of xml.matchAll(/<\/?m:([a-zA-Z]+)([^>]*)>|([^<]+)/g)){
  const parent=stack.at(-1);
  if(tok[3]!=null){parent.children.push({name:'text',text:tok[3]});continue;}
  if(tok[0][1]==='/'){if(stack.length>1)stack.pop();continue;}
  const node={name:tok[1],attr:tok[2],children:[]};
  parent.children.push(node);
  if(!tok[2].endsWith('/'))stack.push(node);
 }
 return root;
}
function mathml(n){
 const each=x=>(x?.children??[]).map(mathml).join('');
 const row=k=>'<mrow>'+each(children(n,k))+'</mrow>';
 if(!n.name||n.name==='oMath')return each(n);
 switch(n.name){
  case 'r':{
   const t=children(n,'t')?.children.map(x=>x.text??'').join('')??'';
   const cmd=children(n,'rPr');
   if(!t)return '';
   const normal=cmd&&children(cmd,'nor');
   const regular=cmd&&children(cmd,'sty');
   const tag=normal||/^\\[a-zA-Z]+$/.test(t)?'mtext':/^[0-9]+(?:[.]\d+)?$/.test(t)?'mn':regular||/^\p{L}$/u.test(t)?'mi':'mo';
   return '<'+tag+(regular?' mathvariant="normal"':'')+'>'+t+'</'+tag+'>';
  }
  case 'f':return '<mfrac'+(attr(children(children(n,'fPr')??{children:[]},'type'),'val')==='noBar'?' linethickness="0"':'')+'>'+row('num')+row('den')+'</mfrac>';
  case 'rad': return attr(children(children(n,'radPr')??{children:[]},'degHide'),'val')==='1'?'<msqrt>'+row('e')+'</msqrt>':'<mroot>'+row('e')+row('deg')+'</mroot>';
  case 'sSub':return '<msub>'+row('e')+row('sub')+'</msub>';
  case 'sSup':return '<msup>'+row('e')+row('sup')+'</msup>';
  case 'sSubSup':return '<msubsup>'+row('e')+row('sub')+row('sup')+'</msubsup>';
  case 'd':{
   const pr=children(n,'dPr')??{children:[]};
   return '<mrow><mo fence="true">'+(attr(children(pr,'begChr'),'val')??'(')+'</mo>'+row('e')+'<mo fence="true">'+(attr(children(pr,'endChr'),'val')??')')+'</mo></mrow>';
  }
  case 'acc':return '<mover accent="true">'+row('e')+'<mo>'+(attr(children(children(n,'accPr')??{children:[]},'chr'),'val')??'̂')+'</mo></mover>';
  default:return '';
 }
}
export function slideMath(latex,{display=false}={}){
 return '<math xmlns="http://www.w3.org/1998/Math/MathML"'+(display?' display="block"':'')+'><mrow>'+mathml(ommlTree(latexToOmml(latex)))+'</mrow></math>';
}
function stripComments(s){
 let out='';
 for(let i=0;i<s.length;i++){
  if(s[i]==='\\'&&s[i+1]!=null){out+=s[i]+s[++i];continue;}
  if(s[i]==='%'){while(i+1<s.length&&s[i+1]!=='\n')i++;continue;}
  out+=s[i];
 }
 return out;
}
function visualText(s){
 const group=(i,a,b)=>{
  while(i<s.length&&/\s/.test(s[i]))i++;
  if(s[i]!==a)return null;
  const start=i+1;
  for(let j=start,d=1;j<s.length;j++){
   if(s[j]==='\\'){j++;continue;}
   if(s[j]===a)d++;
   if(s[j]===b&&!--d)return {body:s.slice(start,j),end:j+1};
  }
  return null;
 };
 let parts='',cursor=0;
 for(const m of s.matchAll(/\\immini\**(?![a-zA-Z])/g)){
  if(m.index<cursor)continue;
  let i=m.index+m[0].length;
  i=group(i,'[',']')?.end??i;
  const left=group(i,'{','}'),right=left&&group(left.end,'{','}');
  if(!right)continue;
  parts+=s.slice(cursor,m.index)+left.body+'\n[Hình đi kèm xem trong bản PDF.]\n';
  cursor=right.end;
 }
 return (parts+s.slice(cursor)).replace(/\\begin\{(tikzpicture|axis|tabular\*?|tabularx|pspicture|asy)\}[\s\S]*?\\end\{\1\}/g,'\n[Hình hoặc bảng: xem bản PDF của đề.]\n')
  .replace(/\\includegraphics\*?(?:\s*\[[^\]\n]*\])?\s*\{[^{}]*\}/g,'[Hình xem trong bản PDF.]')
  .replace(/\\(?:begin|end)\{(?:center|flushleft|flushright)\}/g,'');
}
function formulaRuns(value){
 const s=visualText(stripComments(String(value??'').trim()));
 let out='',plain='',i=0;
 const flush=()=>{out+=html(plain.replace(/\\(?:textbf|textit|emph|textrm|underline)\s*\{([^{}]*)\}/g,'$1').replace(/\\(?:\\|newline\b|par\b)/g,'\n').replace(/\\([%#&_$\{\}])/g,'$1').replace(/~/g,' '));plain='';};
 while(i<s.length){
  const start=s.startsWith('\\(',i)?'\\(':s.startsWith('\\[',i)?'\\[':s.startsWith('$$',i)?'$$':s[i]==='$'?'$':'';
  if(start){
   const end=start==='\\('?'\\)':start==='\\['?'\\]':start;
   let j=i+start.length;
   for(;j<s.length;j++){if(s.startsWith(end,j))break;if(s[j]==='\\')j++;}
   if(j<s.length){flush();out+=slideMath(s.slice(i+start.length,j),{display:start==='\\['||start==='$$'});i=j+end.length;continue;}
  }
  if(s[i]==='\\'&&s[i+1]==='$'){plain+='\\$';i+=2;continue;}
  plain+=s[i++];
 }
 flush();return out;
}
const css=`
:root{font:16px/1.45 system-ui, sans-serif;color-scheme:dark;--paper:#14223a;--text:#f4f8ff;--muted:#aebdd6;--mint:#71ebc1;--border:#3c4a64;background:#0f1729;color:var(--text)}
*{box-sizing:border-box}body{margin:0;min-height:100vh}button,select,input{font:inherit}button,select{background:#1b2943;color:var(--text);border:1px solid var(--border);border-radius:.6rem;min-height:2.7rem;padding:.5rem .75rem;cursor:pointer}button:hover:not(:disabled),summary:hover{border-color:var(--mint);color:var(--mint)}:focus-visible{outline:2px solid var(--mint);outline-offset:4px}button:disabled{opacity:.45;cursor:not-allowed}button[aria-pressed=true]{background:var(--mint);color:#102321;border-color:var(--mint)}[hidden]{display:none!important}
.top,.tools,.stepper{display:flex;align-items:center;gap:.7rem;flex-wrap:wrap}.top{justify-content:space-between;padding:1rem clamp(1rem,4vw,3rem);border-bottom:1px solid var(--border)}.mark{color:var(--mint);font-weight:800;letter-spacing:.2em}.badge{font-size:.82rem;color:var(--muted);letter-spacing:.04em}.track{height:3px;background:#263650}.track span{display:block;height:100%;width:100%;transform-origin:left;background:var(--mint);transition:transform .18s}
main{max-width:1200px;margin:2rem auto;padding:0 1rem}.head h1{margin:0;color:var(--text);font-size:clamp(1.6rem,4vw,3.1rem)}.head p{margin:.45rem 0 1.3rem;color:var(--muted)}.stage{position:relative}.slide{min-height:44vh;border:1px solid var(--border);border-radius:1.25rem;background:linear-gradient(145deg,#172742,var(--paper));padding:clamp(1rem,3.4vw,3.4rem);font-size:clamp(1.1rem,2.5vw,1.85rem);overflow-wrap:anywhere}.slide h2{margin:0 0 .8em;color:var(--mint);font-size:.8em;letter-spacing:.05em}.stem,.option,.sol-body{white-space:pre-line}.stem{line-height:1.65}.opts{list-style:none;margin:1.5rem 0 0;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,20rem),1fr));gap:.7rem}.opts li{padding:.5em .7em;border:1px solid var(--border);border-radius:.6rem;background:#0d1a31}.opt-id{color:var(--mint);font-weight:700;margin-right:.3em}.solution{margin-top:1.35rem;padding:.6em .8em;border:1px solid #3c685c;border-radius:.65rem;font-size:.87em;background:#142c32}.solution summary{cursor:pointer;color:var(--mint);font-weight:650}.sol-body{padding:.3em 0}.stepper{justify-content:space-between;margin-top:1rem}.timer{font-variant-numeric:tabular-nums;font-weight:800;color:var(--mint);min-width:3.4em;text-align:center}.timer.expired{color:#ff9c9f}.clock-label{font-size:.85rem;color:var(--muted)}#duration{max-width:5rem;border:1px solid var(--border);background:#132137;color:var(--text);padding:.48rem;border-radius:.5rem}canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none;z-index:2;pointer-events:none}canvas.active{pointer-events:auto;cursor:crosshair}.annotation-tools{display:flex;gap:.35rem;flex-wrap:wrap;align-items:center}.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}.keys{color:var(--muted);font-size:.85rem;margin-top:1rem}math[display="block"]{margin:.5em 0}math{font-size:1.02em}
@media(max-width:600px){main{margin:1.25rem auto}.stepper{gap:.5rem}.stepper .tools{width:100%}.slide{min-height:38vh}.opts{display:block}.opts li+li{margin-top:.65em}}
@media print{:root{color-scheme:light;color:#172038;background:#fff}.tools,.track,canvas,.stepper,.keys,.badge{display:none!important}.head h1,.head p,.mark,.slide h2,.opt-id,.solution summary{color:#172038}.slide[hidden],.slide{display:block!important;border-color:#899bad;background:#fff;color:#172038;min-height:0;margin:0 0 .8em;break-inside:avoid;font-size:16px}.opts li,.solution{background:#fff;border-color:#899bad;color:#172038}}
`;
const script=`
'use strict';
{
 const get=id=>document.getElementById(id);
 const slides=Array.from(document.querySelectorAll('.slide'));
 const state={i:0,pen:false,activeId:null,pointerStroke:null,ink:slides.map(()=>[]),deadline:null,remain:0,tick:null};
 const canvas=get('ink'), ctx=canvas.getContext('2d'), stage=get('stage');
 function draw(){
   if(!ctx)return;
   const bounds=stage.getBoundingClientRect();
   const dpr=Math.min(2,devicePixelRatio||1);
   const w=Math.max(1,Math.round(bounds.width*dpr)),h=Math.max(1,Math.round(bounds.height*dpr));
   if(canvas.width!==w)canvas.width=w;if(canvas.height!==h)canvas.height=h;
   ctx.clearRect(0,0,w,h);
   ctx.strokeStyle='#ffca78';ctx.fillStyle='#ffca78';ctx.lineWidth=3*dpr;ctx.lineJoin='round';ctx.lineCap='round';
   for(const line of state.ink[state.i]){
     if(line.length===0)continue;
     ctx.beginPath();
     if(line.length===1){ctx.arc(line[0][0]*w,line[0][1]*h,1.5*dpr,0,Math.PI*2);ctx.fill();continue;}
     ctx.moveTo(line[0][0]*w,line[0][1]*h);
     for(let j=1;j<line.length;j++)ctx.lineTo(line[j][0]*w,line[j][1]*h);
     ctx.stroke();
   }
 }
 function hasInk(){
   const any=state.ink[state.i].length>0;
   get('undo').disabled=!any;get('erase').disabled=!any;
 }
 function cancelPen(){state.activeId=null;state.pointerStroke=null;}
 function move(delta,absolute=false){
   cancelPen();
   state.i=Math.max(0,Math.min(slides.length-1,absolute?delta:state.i+delta));
   slides.forEach((slide,j)=>{slide.hidden=j!==state.i;});
   get('counter').textContent='Câu '+(state.i+1)+' / '+slides.length;
   get('jump').value=String(state.i);
   get('progress').style.transform='scaleX('+((state.i+1)/slides.length)+')';
   get('prev').disabled=state.i===0;get('next').disabled=state.i===slides.length-1;
   reset();hasInk();draw();
 }
 const input=get('duration'), clock=get('clock'), toggle=get('start');
 function seconds(){
   const s=Math.floor(Number(input.value));
   return Math.max(1,Math.min(3600,Number.isFinite(s)&&s>0?s:90));
 }
 function update(){
   if(state.deadline!==null){
     state.remain=Math.max(0,state.deadline-performance.now());
     if(state.remain===0)pause();
   }
   const sec=Math.ceil(state.remain/1000);
   clock.textContent=String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0');
   clock.classList.toggle('expired',sec===0);
 }
 function pause(){
   if(state.deadline!==null)state.remain=Math.max(0,state.deadline-performance.now());
   state.deadline=null;clearInterval(state.tick);state.tick=null;toggle.textContent='Bắt đầu';
 }
 function reset(){
   pause();input.value=String(seconds());state.remain=seconds()*1000;update();
 }
 const bind=(id,fn)=>get(id).addEventListener('click',fn);
 bind('prev',()=>move(-1));bind('next',()=>move(1));get('jump').addEventListener('change',e=>move(Number(e.target.value),true));
 bind('start',()=>{
   if(state.deadline!==null){pause();update();return;}
   if(state.remain<=0)reset();
   state.deadline=performance.now()+state.remain;
   state.tick=setInterval(update,200);toggle.textContent='Tạm dừng';update();
 });
 bind('reset',reset);input.addEventListener('change',reset);
 bind('full',async()=>{
   try{
    if(document.fullscreenElement)await document.exitFullscreen();
    else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();
    else get('live').textContent='Trình duyệt không hỗ trợ nút toàn màn hình.';
   }catch{get('live').textContent='Không vào được toàn màn hình. Thử phím toàn màn hình của trình duyệt.';}
 });
 bind('pen',()=>{
  if(!ctx){get('live').textContent='Trình duyệt không hỗ trợ bút vẽ.';return;}
  cancelPen();state.pen=!state.pen;
  canvas.classList.toggle('active',state.pen);
  get('pen').setAttribute('aria-pressed',String(state.pen));
 });
 bind('undo',()=>{cancelPen();state.ink[state.i].pop();hasInk();draw();});
 bind('erase',()=>{cancelPen();state.ink[state.i]=[];hasInk();draw();});
 function point(e){const b=canvas.getBoundingClientRect();return [Math.min(1,Math.max(0,(e.clientX-b.left)/b.width)),Math.min(1,Math.max(0,(e.clientY-b.top)/b.height))];}
 canvas.addEventListener('pointerdown',e=>{
   if(!state.pen||!e.isPrimary||e.button!==0)return;
   if(state.ink[state.i].length>=150){get('live').textContent='Đã đạt giới hạn nét vẽ, hãy xóa bớt.';return;}
   e.preventDefault();state.activeId=e.pointerId;state.pointerStroke=[point(e)];state.ink[state.i].push(state.pointerStroke);
   canvas.setPointerCapture(e.pointerId);hasInk();draw();
 });
 canvas.addEventListener('pointermove',e=>{
   if(e.pointerId!==state.activeId||!state.pointerStroke||state.pointerStroke.length>=1800)return;
   state.pointerStroke.push(point(e));draw();
 });
 for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,e=>{if(e.pointerId===state.activeId){cancelPen();draw();}});
 if(window.ResizeObserver)new ResizeObserver(draw).observe(stage);
 else window.addEventListener('resize',draw);
 document.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||/^(INPUT|SELECT|TEXTAREA|SUMMARY|BUTTON)$/.test(e.target.tagName))return;
  if(e.key==='ArrowLeft'){e.preventDefault();move(-1);}
  if(e.key==='ArrowRight'){e.preventDefault();move(1);}
  if(e.key==='Home'){e.preventDefault();move(0,true);}
  if(e.key==='End'){e.preventDefault();move(slides.length-1,true);}
 });
 move(0,true);
}
`;
export function examSlides(exam,{title='Đề Toán · ChdTex',solutions=false,seconds=90}={}){
 const qs=Array.isArray(exam)?exam:exam?.questions;
 if(!Array.isArray(qs)||qs.length===0)throw new Error('Không tìm thấy câu hỏi ex/bt để xuất HTML.');
 const secondsValue=Number.isFinite(Number(seconds))?Math.max(1,Math.min(3600,Math.floor(Number(seconds)))):90;
 const articles=qs.map((q,i)=>{
  const options=(q.options||[]).map((o,j)=>{
   const label=q.type==='DS'?String.fromCharCode(97+j)+')':String.fromCharCode(65+j)+'.';
   const value=stripComments(String(o?.tex??o??'')).replace(/^\s*\\True(?![a-zA-Z])\s*(?:\{\})?/,'');
   return '<li><span class="opt-id">'+label+'</span><span class="option">'+formulaRuns(value)+'</span></li>';
  }).join('');
  const answerBlock=solutions&&(Boolean(q.solution)||q.answer!=null)?
   '<details class="solution"><summary>Xem đáp án và lời giải</summary><div class="sol-body">'
   +(q.answer!=null?'<p><strong>Đáp án: </strong>'+formulaRuns(q.answer)+'</p>':'')
   +(q.solution?'<div>'+formulaRuns(q.solution)+'</div>':'')+'</div></details>':'';
  return '<article class="slide" aria-labelledby="h'+i+'"'+(i?' hidden':'')+'><h2 id="h'+i+'">Câu '+(i+1)+' &middot; '+({TN:'Trắc nghiệm',DS:'Đúng / Sai',TLN:'Trả lời ngắn',TL:'Tự luận'}[q.type]??'Bài tập')+'</h2><div class="stem">'+formulaRuns(q.stem)+'</div>'
  +(options?'<ol class="opts">'+options+'</ol>':'')+answerBlock+'</article>';
 }).join('');
 const options=qs.map((_,i)=>'<option value="'+i+'">Câu '+(i+1)+'</option>').join('');
 return '<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'
 +'<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; base-uri \'none\'; form-action \'none\'; style-src \'unsafe-inline\'; script-src \'unsafe-inline\'">'
 +'<title>'+html(title)+'</title><style>'+css+'</style></head><body><header class="top"><span class="mark">CHDTEX</span><span class="badge">'+(solutions?'BẢN GIÁO VIÊN · CÓ ĐÁP ÁN TRONG TỆP':'BẢN HỌC SINH · KHÔNG KÈM ĐÁP ÁN')+'</span><button id="full" type="button">Toàn màn hình</button></header><div class="track" aria-hidden="true"><span id="progress"></span></div>'
 +'<main><div class="head"><h1>'+html(title)+'</h1><p>Bài chiếu dùng được ngoại tuyến · '+qs.length+' câu.</p></div>'
 +'<div class="stage" id="stage">'+articles+'<canvas id="ink" aria-hidden="true"></canvas></div><div class="stepper">'
 +'<div class="tools"><button id="prev" type="button">← Trước</button><label class="sr" for="jump">Chọn câu</label><select id="jump">'+options+'</select><button id="next" type="button">Tiếp →</button><span class="badge" role="status" id="counter"></span></div>'
 +'<div class="tools"><label class="clock-label" for="duration">Giây/câu</label><input id="duration" type="number" min="1" max="3600" value="'+secondsValue+'"><output class="timer" id="clock" aria-label="Đồng hồ"></output><button id="start" type="button">Bắt đầu</button><button id="reset" type="button">Đặt lại</button></div></div>'
 +'<div class="stepper"><div class="annotation-tools"><button id="pen" type="button" aria-pressed="false">✎ Bút vẽ</button><button id="undo" type="button" disabled>Hoàn tác</button><button id="erase" type="button" disabled>Xóa nét</button></div><div class="keys">Phím ← → chuyển câu · Nét vẽ chỉ giữ trong phiên đang mở.</div></div>'
 +'<div id="live" role="status" class="sr"></div></main><script>'+script+'</script></body></html>';
}
