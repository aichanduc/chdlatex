// ChdTex exam model. Text ranges are JavaScript UTF-16 offsets; edits preserve source outside replaced blocks.
// Subset parser: standard TeX catcodes, literal environment/command names, no macro expansion.
const TARGET = new Set(['ex', 'bt']);
const RAW = new Set(['verbatim','verbatim*','Verbatim','BVerbatim','LVerbatim','lstlisting','minted','comment']);
const TYPE_ORDER = ['TN', 'DS', 'TLN', 'TL'];
const CTL = /[A-Za-z@]/;
const LEVEL = {N:'NB', H:'TH', V:'VD', C:'VDC'};
const ID = /\[\s*(\d+[A-Za-zĐđ]\d+([NHVC])\d+(?:[-.]\d+)*)\s*\]/i;

function skip(s,i) {
  while(i<s.length) {
    if (/\s/.test(s[i])) i++;
    else if (s[i]==='%') { const n=s.indexOf('\n',i); i=n<0?s.length:n+1; }
    else break;
  }
  return i;
}
function control(s,i) {
  let end=i+1;
  if(CTL.test(s[end]||'')) while(end<s.length&&CTL.test(s[end])) end++;
  else if(end<s.length) end++;
  const name=s.slice(i+1,end);
  if(name==='verb') {
    if(s[end]==='*') end++;
    const delim=s[end++];
    while(end<s.length&&s[end]!==delim&&s[end]!=='\n') end++;
    if(s[end]===delim) end++;
  }
  return {name,end};
}
function readGroup(s,i,open='{') {
  const close=open==='{'?'}':']';
  i=skip(s,i);
  if(s[i]!==open) return null;
  const start=i++;
  let depth=1, braces=0;
  while(i<s.length) {
    const c=s[i];
    if(c==='\\') { i=control(s,i).end; continue; }
    if(c==='%') { i=skip(s,i); continue; }
    if(open==='[') {
      if(c==='{') { braces++; i++; continue; }
      if(c==='}'&&braces) { braces--; i++; continue; }
      if(braces) { i++; continue; }
    }
    if(c===open) depth++;
    else if(c===close&&!--depth) return {start,end:i+1,value:s.slice(start+1,i)};
    i++;
  }
  return null;
}
function rawEnd(s,name,after) {
  const normal='\\end{'+name+'}';
  for(let p=s.indexOf(normal,after); p>=0; p=s.indexOf(normal,p+normal.length)) {
    const lf=s.lastIndexOf('\n',p-1)+1;
    if(!s.slice(lf,p).trim()) return p+normal.length;
    if(lf===s.lastIndexOf('\n',after-1)+1) return p+normal.length;
  }
  return s.length;
}
function lineAt(s,i) {return s.slice(0,i).split('\n').length;}
function previousID(s,at) {
  if(s.slice(s.lastIndexOf('\n',at-1)+1,at).trim()) return at;
  const before=s.slice(0,s.lastIndexOf('\n',at-1)+1);
  const m=/(?:^|\n)([ \t]*%[^\n]*\n)(?:[ \t]*\n)*$/u.exec(before);
  return m&&ID.test(m[1]) ? m.index+(m[0][0]==='\n'?1:0) : at;
}
function commentsAndCode(s) {
  const comments=[]; let code='';
  for(let i=0;i<s.length;) {
    if(s[i]==='\\') { const t=control(s,i); code+=s.slice(i,t.end); i=t.end; }
    else if(s[i]==='%') {
      const n=s.indexOf('\n',i); const e=n<0?s.length:n;
      comments.push(s.slice(i,e)); i=e;
    } else {code+=s[i++];}
  }
  return {comments,code};
}

function firstTruth(s) {const i=skip(s,0);return s[i]==='\\'&&control(s,i).name==='True';}
function findStructure(body) {
  const structures=[], solutions=[];
  let depth=0, env=0;
  for(let i=0;i<body.length;) {
    const c=body[i];
    if(c==='%') {i=skip(body,i);continue;}
    if(c==='{') {depth++;i++;continue;}
    if(c==='}') {depth=Math.max(0,depth-1);i++;continue;}
    if(c!=='\\') {i++;continue;}
    const t=control(body,i);
    if(t.name==='begin'||t.name==='end') {
      const g=readGroup(body,t.end);
      if(g) {
        const name=g.value.trim();
        if(t.name==='begin'&&RAW.has(name)) {i=rawEnd(body,name,g.end);continue;}
        env=Math.max(0,env+(t.name==='begin'?1:-1));i=g.end;continue;
      }
    }
    if(depth||env||!['choice','choiceTF','shortans','loigiai'].includes(t.name)) {i=t.end;continue;}
    const optional=readGroup(body,t.end,'[');
    let p=optional?.end??t.end;
    const n=t.name.startsWith('choice')?4:1;
    const groups=[];
    for(let j=0;j<n;j++) {const g=readGroup(body,p);if(!g)break;groups.push(g);p=g.end;}
    const result={...t,start:i,end:p,optional,groups,complete:groups.length===n};
    (t.name==='loigiai'?solutions:structures).push(result);
    i=Math.max(t.end,p);
  }
  return {structures,solutions};
}

export function classifyQuestion(value) {
  if(typeof value==='string') {
    const one=parseExam(value).questions[0];
    return one?{type:one.type,level:one.level,id:one.id,chapter:one.chapter}:null;
  }
  return value?{type:value.type,level:value.level,id:value.id,chapter:value.chapter}:null;
}
function readQuestion(source,open,close) {
  const start=open.start, end=close.end, body=source.slice(open.after,close.start);
  const {structures,solutions}=findStructure(body);
  const st=structures[0];
  const type=st?({choice:'TN',choiceTF:'DS',shortans:'TLN'}[st.name]):'TL';
  const {comments}=commentsAndCode(source.slice(start,close.start));
  const match=comments.map(x=>ID.exec(x)).find(Boolean);
  const id=match?.[1]?.toUpperCase()||null;
  const options=st?.name.startsWith('choice')&&st.complete?
    st.groups.map((g)=>({tex:g.value,correct:firstTruth(g.value)})):null;
  const marked=options?.map((x,i)=>x.correct?i:-1).filter(x=>x>=0);
  const short=type==='TLN'&&st.complete?commentsAndCode(st.groups[0].value).code.trim():null;
  const answer=structures.length>1?null:type==='TN'?(marked?.length===1?'ABCD'[marked[0]]:null):
    type==='DS'?(options?.map(x=>x.correct?'Đ':'S').join('')??null):
    type==='TLN'?(short||null):null;
  const issues=[];
  if (structures.length>1) issues.push('Nhiều lệnh xác định dạng câu hỏi.');
  if (st&&!st.complete) issues.push('Lệnh \\'+st.name+' thiếu tham số.');
  if (type==='TN'&&st.complete&&marked?.length!==1) issues.push('Câu trắc nghiệm cần đúng một \\True.');
  if (type==='TLN'&&st.complete&&!short) issues.push('Câu trả lời ngắn chưa có đáp án.');
  const earliest=[st?.start,solutions[0]?.start].filter(x=>x!==undefined);
  const stem=body.slice(0,earliest.length?Math.min(...earliest):body.length);
  const refersToChoice=tex=>{
    const plain=commentsAndCode(tex).code.trim().toLowerCase()
      .replace(/\\(?:textbf|textit|emph|mathrm|mathbf|text|boxed)\s*\{\s*([abcd])\s*\}/giu,'$1')
      .replace(/\$\s*([abcd])\s*\$/giu,'$1');
    return /\\(?:label|(?:eq|auto|page|[cC])?ref|counter|stepcounter|addtocounter|input|include|choice)\b/u.test(tex) ||
      /\b[abcd](?:\b[.,):]|\s+(?:và|hoặc|đều|sai|đúng|ở))|(?:ý|án|câu)\s+[abcd](?:\b|[.,)])/iu.test(plain) ||
      /tất cả|cả hai|các (?:ý|đáp án) trên|ở trên|ở dưới|phương án (?:trên|dưới)|trước đó|sau đây|all of|none of|above|below|(?:chọn|đáp án(?: là)?|phương án(?: là)?)\s*[{: ]?\s*[abcd](?:\b|[.,)])/iu.test(plain);
  };
  const sensitiveChoice=options?.some(x=>refersToChoice(x.tex))||refersToChoice(stem)||
    solutions.some(x=>x.groups[0]&&refersToChoice(x.groups[0].value));
  return {
    start,end,environment:open.name,tex:source.slice(start,end),body,stem:stem.trim(),
    type,options,answer,solution:solutions[0]?.groups[0]?.value??null,
    id,level:LEVEL[match?.[2]?.toUpperCase()]||null,
    chapter:id?.match(/^\d+[A-ZĐ]\d+/u)?.[0]||null,
    locked:comments.some(x=>/\[\s*(?:giuy|giữ|keep|lock)\s*\]/iu.test(x)),
    choiceSafe:!!(type==='TN'&&answer&&st.complete&&!st.optional&&!sensitiveChoice),
    choiceRanges:options?st.groups.map(g=>({start:open.after+g.start-start,end:open.after+g.end-start})):null,
    issues
  };
}

export function parseExam(source) {
  const s=String(source??''), questions=[], diagnostics=[], stack=[];
  let braceDepth=0;
  for(let i=0;i<s.length;) {
    if(s[i]==='%') {i=skip(s,i);continue;}
    if(s[i]==='{'){braceDepth++; i++; continue;}
    if(s[i]==='}'){braceDepth=Math.max(0,braceDepth-1); i++; continue;}
    if(s[i]!=='\\') {i++;continue;}
    const t=control(s,i);
    if(t.name!=='begin'&&t.name!=='end') {i=t.end;continue;}
    const g=readGroup(s,t.end);
    if(!g) {i=t.end;continue;}
    const name=g.value.trim();
    if(t.name==='begin') {
      if(RAW.has(name)) {i=rawEnd(s,name,g.end);continue;}
      if(TARGET.has(name)&&!braceDepth) {
        if(stack.length) diagnostics.push({severity:'error',line:lineAt(s,i),message:'Câu hỏi lồng nhau không được trộn tự động.'});
        stack.push({name,start:previousID(s,i),after:g.end});
      }
    } else if(TARGET.has(name)&&!braceDepth) {
      const open=stack.pop();
      if(!open||open.name!==name) diagnostics.push({severity:'error',line:lineAt(s,i),message:'Lệnh đóng môi trường '+name+' không khớp.'});
      else if(!stack.length) {
        const q=readQuestion(s,open,{start:i,end:g.end});
        questions.push(q);
        for(const message of q.issues) diagnostics.push({severity:'warning',line:lineAt(s,open.start),message});
      }
    }
    i=g.end;
  }
  for(const open of stack) diagnostics.push({severity:'error',line:lineAt(s,open.start),message:'Thiếu \\end{'+open.name+'}.'});
  return {source:s,questions,diagnostics};
}
const getParsed=v=>typeof v==='object'&&Array.isArray(v?.questions)?v:parseExam(v);
export function normalizeForDuplicates(value) {
  const tex=typeof value==='object'? value?.stem??value?.tex??'' : String(value??'');
  return commentsAndCode(tex.normalize('NFC')).code.replace(/\s+/gu,' ').trim();
}
export function findDuplicateQuestions(value) {
  const q=Array.isArray(value)?value:getParsed(value).questions;
  const groups=new Map();
  for(const [i,x] of q.entries()) {
    const key=normalizeForDuplicates(x);
    if (!key) continue;
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push({index:i+1,id:x.id,question:x});
  }
  return [...groups.values()].filter(x=>x.length>1);
}
export function examMatrix(value) {
  const {questions}=getParsed(value);
  const byType=Object.fromEntries(TYPE_ORDER.map(t=>[t,0]));
  const byLevel={NB:0,TH:0,VD:0,VDC:0,unknown:0};
  const groupMap=new Map();
  for(const q of questions) {
    byType[q.type]++; byLevel[q.level||'unknown']++;
    const chapter=q.chapter||'Chưa gắn ID';
    const key=chapter+'|'+q.type+'|'+(q.level||'unknown');
    const row=groupMap.get(key)||{chapter,type:q.type,level:q.level, count:0,ids:[]};
    row.count++; if(q.id)row.ids.push(q.id);groupMap.set(key,row);
  }
  return {total:questions.length,byType,byLevel,rows:[...groupMap.values()],duplicates:findDuplicateQuestions(questions)};
}

function rng(seed) {
  let x=2166136261;
  for(const ch of String(seed)) x=Math.imul(x^ch.codePointAt(0),16777619);
  return ()=>{x=(x+0x6D2B79F5)|0;let t=Math.imul(x^x>>>15,x|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296;};
}
function shuffled(a,random) {
  const b=[...a];
  for(let i=b.length-1;i>=1;i--) {const j=Math.floor(random()*(i+1));[b[i],b[j]]=[b[j],b[i]];}
  return b;
}
function shuffleChoice(q, random) {
  const order=shuffled([0,1,2,3],random);
  let output='', pos=0;
  for(const [i,r] of q.choiceRanges.entries()) {
    const old=q.choiceRanges[order[i]];
    output+=q.tex.slice(pos,r.start)+q.tex.slice(old.start,old.end);
    pos=r.end;
  }
  return {tex:output+q.tex.slice(pos),answer:'ABCD'[order.findIndex(i=>q.options[i].correct)]};
}
export function makeVariant(value,options={}) {
  const {seed='101',shuffleQuestions=true,shuffleChoices=true}=options;
  const parsed=getParsed(value);
  if (parsed.diagnostics.some(x=>x.severity==='error')) throw new Error('Vui lòng sửa cấu trúc môi trường ex/bt trước khi trộn đề.');
  const {source,questions}=parsed;
  const random=rng(seed), permutation=[...questions], keys=[], warnings=[];
  // Do not move across structural LaTeX between slots or across different question forms.
  // Any comment in a gap may be teacher metadata; treat it as a barrier.
  function crossesBarrier(a,b) {return source.slice(a.end,b.start).trim()!==''||a.type!==b.type||a.environment!==b.environment;}
  function movable(q) {
    return !q.locked && !/\\(?:label|(?:eq|auto|page|[cC])?ref|counter|stepcounter|addtocounter|input|include)\b/u.test(q.body) && !/(?:câu|bài|ý)\s+(?:số\s+)?(?:\d+|trước|sau|trên|dưới)\b/iu.test(commentsAndCode(q.body).code);
  }
  if(shuffleQuestions) for(let start=0;start<questions.length;) {
    const a=questions[start];
    if(!movable(a)) {start++;continue;}
    let end=start+1;
    while(end<questions.length&&movable(questions[end])&&!crossesBarrier(questions[end-1],questions[end])) end++;
    if(end-start>1) permutation.splice(start,end-start,...shuffled(questions.slice(start,end),random));
    start=end;
  }
  let tex='', last=0;
  const counts={TN:0,DS:0,TLN:0,TL:0};
  for(const [i,slot] of questions.entries()) {
    const q=permutation[i];
    const next=shuffleChoices&&q.choiceSafe&&!q.locked?shuffleChoice(q,random):q;
    tex+=source.slice(last,slot.start)+next.tex;
    last=slot.end;
    // A moved question may include a leading ID comment when this slot begins indented.
    // Its source contains a newline before the actual begin; the comment remains attached.
    keys.push({number:i+1,partNumber:++counts[q.type],type:q.type,id:q.id??'',answer:next.answer??''});
    if(q.type!=='TL'&&!next.answer) warnings.push('Câu '+(i+1)+' chưa có đáp án đã xác thực.');
    if(shuffleChoices&&q.type==='TN'&&(!q.choiceSafe||q.locked)&&next.answer)warnings.push('Câu '+(i+1)+' giữ nguyên phương án để tránh làm sai nội dung.');
  }
  return {tex:tex+source.slice(last),keys,seed:String(seed),warnings};
}
export function keysCSV(keys) {
  const body=[['Mã đề','Câu','Câu trong phần','Dạng','ID','Đáp án'],...keys.map(x=>[x.seed??'',x.number,x.partNumber,x.type,x.id,x.answer])];
  return '\uFEFF'+body.map(row=>row.map(value=>{
    let s=String(value??'');
    // Prevent spreadsheet formulas while keeping simple signed numbers numeric.
    if(/^[\s\uFEFF]*[=+\-@\t\r]/u.test(s)&&!/^[+-]?\d+(?:[.,]\d+)?$/u.test(s))s="'"+s;
    return '"'+s.replace(/"/g,'""')+'"';
  }).join(',')).join('\r\n')+'\r\n';
}

