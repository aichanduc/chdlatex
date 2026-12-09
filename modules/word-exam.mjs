import {AI_DOC_LIMITS,readDOCXMainXML,readDOCXExamAsset,equation} from './ai-documents.mjs?v=0.8.0';
const t=String.raw;
const WORD=/^http:\/\/(?:schemas\.openxmlformats\.org\/wordprocessingml\/2006\/main|purl\.oclc\.org\/ooxml\/wordprocessingml\/main)$/;
const MATH=/^http:\/\/(?:schemas\.openxmlformats\.org\/officeDocument\/2006\/math|purl\.oclc\.org\/ooxml\/officeDocument\/math)$/;
const tag=(el,n)=>el?.localName===n&&WORD.test(el.namespaceURI);
const elements=el=>Array.from(el?.children??[]);
const get=(el,n)=>elements(el).find(x=>tag(x,n));
const attr=(el,n)=>el?.getAttributeNS(el.namespaceURI,n);
const symbols={
 '\\':t`\textbackslash{}`, '{':t`\{`, '}':t`\}`, '$':t`\$`, '&':t`\&`, '%':t`\%`, '#':t`\#`, '_':t`\_`,
 '^':t`\textasciicircum{}`, '~':t`\textasciitilde{}`, '<':t`\textless{}`, '>':t`\textgreater{}`, '|':t`\textbar{}`,
 '−':t`\ensuremath{-}`,'²':t`\textsuperscript{2}`,'³':t`\textsuperscript{3}`,'°':t`\ensuremath{^{\circ}}`,
 '∈':t`\ensuremath{\in}`,'∉':t`\ensuremath{\notin}`,'≤':t`\ensuremath{\leq}`,'≥':t`\ensuremath{\geq}`,
 '∞':t`\ensuremath{\infty}`,'×':t`\ensuremath{\times}`,'±':t`\ensuremath{\pm}`,'π':t`\ensuremath{\pi}`
};
const esc=s=>s.replace(/[\\{}$&%#_^~<>|−²³°∈∉≤≥∞×±π]/gu,c=>symbols[c]);
const fold=s=>s.normalize('NFD').replace(/\p{M}/gu,'').replace(/[đĐ]/g,c=>c==='đ'?'d':'D').toLowerCase();
const plain=s=>s.map(x=>x.text??(x.math?'¤':'')).join('');
function cut(s,pos,end=Infinity){
 let start=0,out=[];
 for(const x of s){
  const len=x.text?.length??(x.math?1:0),next=start+len;
  if(x.text!==undefined){
   if(next>pos&&start<end)out.push({...x,text:x.text.slice(Math.max(0,pos-start),end-start)});
  }else if(start>=pos&&start<end)out.push(x);
  start=next;
 }
 return out;
}
const parts=s=>s.map(x=>x.math?'$'+x.math+'$':x.image?t`\par\noindent\includegraphics[width=.67\linewidth]{`+x.image+t`}\par `:esc(x.text??'')).join('').trim();
const body=s=>s.map(b=>b.table?tableTex(b.table):parts(b.p)).filter(Boolean).join('\n\n');
function cellTex(blocks){
 const p=(blocks??[]).map(parts).filter(Boolean);
 return p.length>1?t`\shortstack[l]{`+p.join(t`\\`)+'}':p[0]||' ';
}
function tableTex(rows){
 const n=Math.max(0,...rows.map(r=>r.length));
 if(!n)return '';
 return t`\begin{center}\adjustbox{max width=\linewidth}{\begin{tabular}{|`+'c|'.repeat(n)+t`}\hline`+'\n'+
  rows.map(r=>Array.from({length:n},(_,i)=>cellTex(r[i])).join(' & ')+t` \\ \hline`).join('\n')+
  '\n'+t`\end{tabular}}\end{center}`;
}
function xmlDoc(xml){
 if(/<!\s*(?:DOCTYPE|ENTITY)\b/iu.test(xml))throw Error('DOCX chứa khai báo XML không được phép.');
 const d=new DOMParser().parseFromString(xml,'application/xml');
 if(d.documentElement.localName==='parsererror'||d.getElementsByTagName('parsererror').length)throw Error('Không đọc được XML Word.');
 return d.documentElement;
}
const signature=(bytes,ext)=>ext==='png'?bytes.length>8&&[137,80,78,71,13,10,26,10].every((x,i)=>bytes[i]===x):bytes.length>3&&bytes[0]===255&&bytes[1]===216&&bytes[2]===255;
export async function readWordExam(file){
 if(!/\.docx$/i.test(file?.name??'')||file.size>AI_DOC_LIMITS.docx)throw Error('Chọn tệp .docx, tối đa 16 MB.');
 const bytes=new Uint8Array(await file.arrayBuffer()), root=xmlDoc(await readDOCXMainXML(bytes));
 if(!tag(root,'document')||!get(root,'body'))throw Error('Không tìm thấy nội dung đề Word.');
 const assets=Object.create(null), links=new Map(), pending=new Map(), notes=new Set();
 const stats={math:0,approx:false,figures:0};let prefix='word-img', bytesUsed=0, parsedChars=0;
 // Names are only local paths; never fetch URLs or open arbitrary ZIP parts.
 try{
  const rel=xmlDoc(await readDOCXExamAsset(bytes,'word/_rels/document.xml.rels'));
  for(const x of elements(rel)){
   const target=x.getAttribute('Target')||'';
   if(x.localName==='Relationship'&&x.getAttribute('Type')?.endsWith('/image')&&!x.getAttribute('TargetMode')&&/^media\/[A-Za-z0-9._-]+\.(?:png|jpe?g)$/i.test(target))links.set(x.getAttribute('Id'),target);
  }
 }catch{/* docs may have no image relations */}
 function paragraph(p){
  const out=[];
  function visit(x,mark=false,depth=0){
   if(depth>80)throw Error('Cấu trúc DOCX lồng quá sâu.');
   if(MATH.test(x.namespaceURI)&&['oMath','oMathPara'].includes(x.localName)){
    const tex=equation(x,stats);if(tex.trim()){stats.math++;parsedChars+=tex.length;out.push({math:tex})}return;
   }
   if(!WORD.test(x.namespaceURI))return;
   const n=x.localName;
   if(['del','moveFrom','rPr','pPr','instrText','fldChar'].includes(n))return;
   if(tag(x,'r')){
    const style=get(x,'rPr'),u=get(style,'u'),color=attr(get(style,'color'),'val')??'';
    mark=!!u&&!['none','0','false'].includes(attr(u,'val'))||/^FF0000$/i.test(color);
   }
   if(n==='t'||n==='tab'||n==='br'||n==='cr'){
    const v=n==='t'?x.textContent:n==='tab'?'\t':'\n';
    parsedChars+=v.length;out.push({text:v,mark});return;
   }
   if(n==='drawing'||n==='pict'||n==='object'){
    let target;
    if(n==='drawing'){
     const b=x.getElementsByTagNameNS('http://schemas.openxmlformats.org/drawingml/2006/main','blip')[0];
     const id=b?.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','embed');
     if(id)target=links.get(id);
    }
    if(!target){notes.add('Có hình, đối tượng hoặc MathType cũ chưa được nhận dạng; kiểm tra lại trong Word.');return}
    if(!pending.has(target)){
     if(pending.size>=24){notes.add('Chỉ giữ tối đa 24 ảnh PNG/JPEG.');return}
     pending.set(target,{name:prefix+'-'+(pending.size+1)+(target.endsWith('.png')||/\.png$/i.test(target)?'.png':'.jpg'),runs:[]});
    }
    const p=pending.get(target), run={image:p.name};p.runs.push(run);out.push(run);return;
   }
   for(const e of elements(x))visit(e,mark,depth+1);
  }
  for(const x of elements(p))visit(x);
  if(parsedChars>200000)throw Error('Nội dung đề vượt giới hạn 200.000 ký tự.');
  return out;
 }
 const blocks=[];
 for(const x of elements(get(root,'body'))){
  if(tag(x,'p'))blocks.push({p:paragraph(x)});
  else if(tag(x,'tbl')){
   const table=elements(x).filter(r=>tag(r,'tr')).map(r=>elements(r).filter(c=>tag(c,'tc')).map(c=>elements(c).filter(p=>tag(p,'p')).map(paragraph)));
   if(x.getElementsByTagNameNS(x.namespaceURI,'gridSpan').length||x.getElementsByTagNameNS(x.namespaceURI,'vMerge').length||x.getElementsByTagNameNS(x.namespaceURI,'tbl').length)
    notes.add('Có bảng gộp ô hoặc bảng lồng; rà lại bố cục bảng chuyển đổi.');
   blocks.push({table});
  }else if(!tag(x,'sectPr'))notes.add('Có một số khối Word đặc biệt không thể đưa vào LaTeX.');
 }
 for(const [path,p] of pending){
  try{
   const a=await readDOCXExamAsset(bytes,'word/'+path),ext=p.name.split('.').at(-1);
   if(!signature(a,ext)||bytesUsed+a.length>12*1024*1024)throw Error();
   assets[p.name]=a;bytesUsed+=a.length;
  }catch{for(const run of p.runs)delete run.image;notes.add('Một số ảnh PNG/JPEG bị lỗi hoặc vượt giới hạn; kiểm tra lại hình minh họa.')}
 }
 if(stats.approx)notes.add('Một số cấu trúc Word Equation được chuyển gần đúng; rà lại công thức.');
 return {...convertWordExam(blocks,[...notes]),assets,math:stats.math};
}

const labels={MC:'Trắc nghiệm 4 phương án',TF:'Trắc nghiệm đúng/sai',SA:'Trả lời ngắn',TL:'Tự luận',GROUP:'Câu hỏi chùm',MATCH:'Ghép nối'};
const qRE=/^\s*Câu[ \t]+(\d+(?:\.\d+)?)(?:[.:])(?=\s|\[|$)\s*/iu;
const sectionRE=/^phan\s+(iv|iii|ii|i)\b/i;
const withTrim=s=>s.replace(/[.;…]+$/u,'').trimEnd();
const mcChoice=/^\s*(\*)?([A-D])[.)][ \t]*/;
const tfChoice=/^\s*(\*)?([a-d])[.)][ \t]*/;
const modeByPart={i:'MC',ii:'TF',iii:'SA',iv:'TL'};
function expand(blocks){
 const rows=[];
 for(const b of blocks){
  if(!b.p){rows.push(b);continue}
  const s=plain(b.p);
  let at=0;
  for(const m of s.matchAll(/\n|\t(?=[ \t]*\*?[A-Da-d][.)])/g)){
   rows.push({p:cut(b.p,at,m.index)});at=m.index+1;
  }
  rows.push({p:cut(b.p,at)});
 }
 return rows;
}
function splitInlineChoices(p){
 const s=plain(p);
 if(!mcChoice.test(s))return [{p}];
 const marks=[...s.matchAll(/(?:^| {2,})(\*?)[A-D][.)](?=[ \t])/g)];
 return marks.length<2?[{p}]:marks.map((m,i)=>({p:cut(p,m.index,marks[i+1]?.index)}));
}
function answerRuns(runs){
 if(runs.some(x=>x.image))return {value:'',invalid:true};
 const value=runs.map(x=>x.text??x.math??'').join('').trim().replace(/−/g,'-');
 if(runs.some(x=>x.math)&&!/^-?\d+(?:[.,]\d+)?$/.test(value))return {value:'',invalid:true};
 return {value,invalid:false};
}
function rememberAnswer(keys,k,{value,invalid}){
 if(!value&&!invalid)return;
 if(!keys.has(k))keys.set(k,{values:new Map(),invalid:false});
 const entry=keys.get(k);
 if(value)entry.values.set(fold(value),value);
 if(invalid)entry.invalid=true;
}
function answerTable(table,keys,section){
 const text=table.map(row=>row.map(cell=>cell.map(plain).join(' ').trim()));
 const put=(id,cell)=>{
  if(!/^\d+(?:\.\d+)?$/.test(id))return;
  rememberAnswer(keys,section+':'+id,answerRuns((cell??[]).flatMap((p,i)=>i?[{text:' '},...p]:p)));
 };
 if(text[0]?.length>=2&&fold(text[0][0])==='cau'&&fold(text[1]?.[0]??'')==='dap an')
  text[0].slice(1).forEach((n,i)=>put(n,table[1]?.[i+1]));
 else text.forEach((row,i)=>{if(row.length===2)put(row[0],table[i][1])});
}
function lineMarker(k){
 const m=fold(k).match(/^(loi giai(?: chi tiet)?|huong dan giai|dap an|dap so)\s*[:：]/);
 if(!m)return null;
 return {type:m[1].startsWith('dap')?'answer':'solution',n:k.indexOf(':')>=0?k.indexOf(':')+1:k.indexOf('：')+1};
}
function parseMatch(q,block,answer,note){
 const left=[],right=[],before=[];
 let col='';
 for(const b of block){
  const s=plain(b.p??[]).trim(),f=fold(s);
  if(/^cot\s*(?:a|1)\s*:?$/.test(f)){col='a';continue}
  if(/^cot\s*(?:b|2)\s*:?$/.test(f)){col='b';continue}
  const a=s.match(/^(\d{1,2})[.)]\s*/),r=s.match(/^([A-Z])[.)]\s*/);
  if(b.p&&col==='a'&&a)left.push([a[1],withTrim(parts(cut(b.p,plain(b.p).indexOf(s)+a[0].length)))]);
  else if(b.p&&col==='b'&&r)right.push([r[1],withTrim(parts(cut(b.p,plain(b.p).indexOf(s)+r[0].length)))]);
  else before.push(b);
 }
 const tokens=(answer??'').toUpperCase().trim().split(/[,;]/);
 const pairs=tokens.map(x=>/^\s*(\d{1,2})\s*[-–:=]\s*([A-Z])\s*$/.exec(x));
 const aToB=new Map(pairs.filter(Boolean).map(m=>[m[1],m[2]]));
 if(left.length<1||left.length>10||right.length<left.length||pairs.length!==left.length||pairs.some(x=>!x)||
    new Set(left.map(x=>x[0])).size!==left.length||new Set(right.map(x=>x[0])).size!==right.length||
    new Set(aToB.values()).size!==left.length||!left.every(([a])=>right.some(([b])=>aToB.get(a)===b))){
   note('Ghép nối chưa đủ hai cột hoặc khóa 1-B, 2-A; giữ nguyên nội dung để chỉnh, không tự đoán.');return body(block);
 }
 const map=new Map(left.map(([a],i)=>[aToB.get(a),i+1]));
 return [body(before),t`\match`,...left.map(([,x])=>'{'+x+'}'),t`\with`,...right.map(([b,x])=>(map.has(b)?'['+map.get(b)+']':'')+'{'+x+'}')].filter(Boolean).join('\n');
}
export function convertWordExam(blocks,notes=[]){
 const warnings=[...notes],sections=[],keys=new Map(), counts=Object.fromEntries(Object.keys(labels).map(k=>[k,0]));
 let section=null,q=null,group=null,guide=false,keyZone=false,keySection='',seenCount=0;
 function newSection(part=null,title=''){section={part,title,questions:[]};sections.push(section);return section}
 function newQ(id,flavor,text,sec){return {id,flavor,sec,blocks:text.length?[{p:text}]:[],children:[]}}
 for(const block of expand(blocks).flatMap(b=>b.p?splitInlineChoices(b.p):[b])){
  const p=block.p??[],s=plain(p).trim(),f=fold(s),h=f.match(sectionRE);
  if(/^\[huong dan\]$/.test(f)){guide=true;continue}
  if(/^\[het huong dan\]$/.test(f)){guide=false;continue}
  if(guide)continue;
  if(/^bang dap an\b/.test(f)){
   keyZone=true;keySection=f.match(/phan\s+(iv|iii|ii|i)\b/)?.[1]??'';q=null;group=null;continue;
  }
  if(h){newSection(h[1],s);q=null;group=null;keyZone=false;continue}
  if(keyZone){
   if(block.table)answerTable(block.table,keys,keySection);
   else {
    const a=s.match(/^(\d+(?:\.\d+)?)\s*[:.)]\s*(.+)$/);
    if(a)rememberAnswer(keys,keySection+':'+a[1],answerRuns(cut(p,plain(p).indexOf(s)+a[0].length-a[2].length)));
   }
   continue;
  }
  if(/^\[(?:nhom|group)\]$|^<(?:group|gr)>$/.test(f)){
   section??=newSection();
   group=newQ('','GROUP',[],section.part);section.questions.push(group);q=group;continue;
  }
  if(/^\[(?:het nhom|\/group)\]$|^<\/(?:group|gr)>$/.test(f)){group=null;q=null;continue}
  const m=plain(p).match(qRE);
  if(m){
   section??=newSection();
   let rest=cut(p,m[0].length),flavor=null;
   for(;;){
    const meta=plain(rest).match(/^\s*\[([^\]\r\n]+)\]\s*/);
    if(!meta)break;
    const type=fold(meta[1]).toUpperCase();
    if(['MC','TF','SA','TL','MATCH'].includes(type)){flavor=type;rest=cut(rest,meta[0].length)}
    else if(meta[1].split('|').length===5)rest=cut(rest,meta[0].length);
    else break;
   }
   const id=m[1],parent=id.split('.')[0];
   q=newQ(id,flavor,rest,section.part);seenCount++;
   if(group)group.children.push(q);
   else if(id.includes('.')&&section.questions.at(-1)?.id===parent)section.questions.at(-1).children.push(q);
   else {if(id.includes('.'))warnings.push('Câu '+id+': không tìm thấy câu dẫn; giữ như câu độc lập.');section.questions.push(q)}
   continue;
  }
  if(q&&(s||block.table||p.some(x=>x.image||x.math)))q.blocks.push(block);
 }
 if(guide)warnings.push('Thiếu [HẾT HƯỚNG DẪN]; phần sau [HƯỚNG DẪN] không được nhập.');
 if(!seenCount)throw Error('Không tìm được câu hỏi. Gõ “Câu 1.” hoặc “Câu 1:” ở đầu dòng theo mẫu Word.');
 const ids=new Map(),scopedIds=new Map();
 function indexQuestion(q){
  if(q.children.length){q.children.forEach(indexQuestion);return}
  const scoped=(q.sec??'')+':'+q.id;
  ids.set(q.id,(ids.get(q.id)??0)+1);scopedIds.set(scoped,(scopedIds.get(scoped)??0)+1);
 }
 sections.forEach(s=>s.questions.forEach(indexQuestion));
 function render(q,env='ex'){
  const note=msg=>warnings.push((q.sec?'Phần '+q.sec.toUpperCase()+' · ':'')+'Câu '+(q.id||'chùm')+': '+msg);
  if(q.children.length){
   counts.GROUP++;
   if(q.id&&q.children.some((x,i)=>x.id.includes('.')&&x.id!==q.id+'.'+(i+1)))note('Số câu con không liên tiếp; giữ thứ tự trong Word.');
   return [t`\begin{ex}`,t`\sochc{`+q.children.length+'}',body(q.blocks),...q.children.map(x=>render(x,'chc')),t`\end{ex}`].filter(Boolean).join('\n');
  }
  let solution=false;const localKeys=new Map();
  const solutionBlocks=[],content=[];
  for(const b of q.blocks){
   const line=plain(b.p??[]),start=line.search(/\S/),m=lineMarker(line.trimStart());
   if(m&&m.type==='answer'){
    rememberAnswer(localKeys,'answer',answerRuns(cut(b.p,start+m.n)));continue;
   }
   if(m&&m.type==='solution'){solution=true;solutionBlocks.push({p:cut(b.p,start+m.n)});continue}
   (solution?solutionBlocks:content).push(b);
  }
  function single(entry,where){
   if(!entry)return null;
   if(entry.values.size>1){note(where+' có khóa mâu thuẫn: '+[...entry.values.values()].join(' / ')+'. Không tự chọn.');return null}
   if(entry.invalid){note(where+' chứa công thức hoặc ảnh chưa thể dùng làm đáp án.');return null}
   return entry.values.values().next().value??null;
  }
  const local=localKeys.get('answer'), scoped=(q.sec??'')+':'+q.id;
  const scopedKey=q.sec?keys.get(scoped):null,generic=keys.get(':'+q.id);
  let key=null;
  if(scopedKey){
   if(scopedIds.get(scoped)>1)note('Số câu lặp trong phần này; không gán khóa theo bảng.');
   else key=single(scopedKey,'Bảng đáp án');
  }else if(generic){
   if(ids.get(q.id)>1)note('Bảng đáp án không ghi phần và số câu bị trùng; không gán khóa theo bảng.');
   else key=single(generic,'Bảng đáp án');
  }
  let answer=single(local,'Các dòng đáp án trong câu');
  if(answer&&key&&fold(answer)!==fold(key))note('Đáp án trong câu khác bảng đáp án; ưu tiên dòng trong câu.');
  if(!local)answer=key;
  const shape=r=>content.filter(b=>b.p&&r.test(plain(b.p))).map(b=>plain(b.p).match(r)[2]).join('');
  const mcShape=shape(mcChoice),tfShape=shape(tfChoice);
  const kind=q.flavor||(mcShape==='ABCD'?'MC':q.sec==='iv'?'TL':tfShape==='abcd'?'TF':modeByPart[q.sec]||((answer||local||scopedKey||generic)?'SA':'TL'));
  counts[kind]=(counts[kind]??0)+1;
  let statement=body(content);
  if(kind==='MC'||kind==='TF'){
   const pattern=kind==='MC'?mcChoice:tfChoice;
   const head=[],opts=[];
   for(const b of content){
    const m=plain(b.p??[]).match(pattern);
    if(m){
     const labelIndex=m[0].search(/\*?[A-Da-d][.)]/);
     const marking=cut(b.p,labelIndex,labelIndex+(m[1]?2:1)).some(x=>x.mark);
     opts.push({label:m[2],mark:marking||!!m[1],blocks:[{p:cut(b.p,m[0].length)}]});
    }else if(opts.length)opts.at(-1).blocks.push(b);
    else head.push(b);
   }
   if(opts.map(x=>x.label).join('')!==(kind==='MC'?'ABCD':'abcd')){
    note('Không đủ đúng 4 phương án; giữ nguyên câu để rà lại.');
   }else{
    let correct=opts.map(x=>x.mark);
    let explicit=null;
    if(kind==='MC'&&/^[A-D][.)]?$/i.test(answer??''))explicit=opts.map(x=>x.label===answer[0].toUpperCase());
    if(kind==='TF'&&answer){
     const yesno=fold(answer).replace(/dung/g,'d').replace(/sai/g,'s').replace(/[\s,;|/.-]/g,'');
     if(/^[ds]{4}$/.test(yesno))explicit=[...yesno].map(x=>x==='d');
    }
    if(explicit){
     if(correct.some(Boolean)&&explicit.some((x,i)=>x!==correct[i]))note('Dấu trên phương án khác khóa đáp án; ưu tiên khóa ghi bằng chữ.');
     correct=explicit;
    }else if(answer)note('Khóa đáp án không đúng mẫu; chỉ dùng dấu trên phương án, nếu có.');
    if(kind==='MC'&&correct.filter(Boolean).length!==1){note('Không xác định được một đáp án duy nhất; không gắn \\True.');correct=correct.map(()=>false)}
    if(kind==='TF'&&!explicit&&!correct.some(Boolean)){
     note('Chưa xác định được đúng/sai. Giữ nguyên các ý, không mặc định cả bốn là sai. Ghi khóa SSSS nếu đều sai.');
    }else statement=[body(head),kind==='MC'?t`\choice`:t`\choiceTF`,...opts.map((x,i)=>'{'+(correct[i]?t`\True `:'')+withTrim(body(x.blocks))+'}')].filter(Boolean).join('\n');
   }
  }else if(kind==='SA'){
   const value=(answer??'').replace(/−/g,'-');
   if(value){
    if(!/^-?\d+(?:[.,]\d+)?$/.test(value)||value.length>4)note('Đáp số không vừa 4 ô; giữ nguyên để rà, không tự làm tròn.');
    statement+='\n'+t`\shortans[oly]{`+esc(value.replace(/^(\-?\d+)\.(\d+)$/,'$1,$2'))+'}';
   }else note('Thiếu đáp số; không tự điền.');
  }else if(kind==='MATCH')statement=parseMatch(q,content,answer,note);
  const sol=body(solutionBlocks);
  return [t`\begin{`+env+'}',statement,sol?t`\loigiai{`+'\n'+sol+'\n}':'',t`\end{`+env+'}'].filter(Boolean).join('\n');
 }
 const tex=sections.filter(x=>x.questions.length).map(s=>[s.title?t`\subsection{`+esc(s.title)+'}\n'+t`\setcounter{ex}{0}`:'',...s.questions.map(q=>render(q))].filter(Boolean).join('\n\n')).join('\n\n')+'\n';
 return {tex,warnings,counts,questionCount:seenCount};
}
