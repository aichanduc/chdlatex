// ChdTex: offline, deterministic import of labelled plain text and Moodle XML export.
import {parseExam} from './exam.mjs';

const heading=/^\s*(?:(?:Câu|Question)\s+(\d{1,4})\s*(?:[.():–—-]\s*)?|(?:(\d{1,4})[.)]\s+))(.*)$/iu;
const choiceLine=/^\s*(\*\s*)?(?:\(([A-D])\)|([A-D])[.)])\s*(.*)$/u;
const answerLine=/^\s*(?:Đáp\s+án|Dap\s+an|Answer(?:\s+key)?)\s*[:=–—-]\s*(.*)$/iu;
const answerHeading=/^\s*(?:Bảng\s+)?(?:Đáp\s+án|Dap\s+an|Answers?|Answer\s+key)\s*[:=–—-]?\s*$/iu;
const solutionLine=/^\s*(?:Lời\s+giải|Loi\s+giai|Giải|Solution|Explanation)\s*[:=–—-]\s*(.*)$/iu;
const idPrefix=/^\[(\d+[A-ZĐ]\d+[NHVC]\d+(?:[-.]\d+)*)\]\s*/iu;

function mathSegments(s) {
  // Recognize explicit, closed TeX math delimiters; don't infer math from punctuation.
  const out=[]; let last=0;
  const open=/\\\(|\\\[|\$\$|\$/gu;
  function escapedAt(p) {let n=0; while(p>0&&s[--p]==='\\') n++;return n%2===1;}
  for (let m;(m=open.exec(s));) {
    if(escapedAt(m.index))continue;
    const from=open.lastIndex;
    const opener=m[0], closer={'\\(':'\\)','\\[':'\\]','$':'$','$$':'$$'}[opener];
    let p=s.indexOf(closer,from);
    while(p>=0&&(escapedAt(p)||(closer==='$'&&(s[p-1]==='$'||s[p+1]==='$'))))p=s.indexOf(closer,p+closer.length);
    if(p<0)continue;
    out.push({text:s.slice(last,m.index)},{math:s.slice(from,p),display:opener==='$$'||opener==='\\['});
    last=p+closer.length;open.lastIndex=last;
  }
  out.push({text:s.slice(last)});
  return out;
}
const reTex=/[\\{}$&%#_^~]/gu;
const specials={'\\':'\\textbackslash{}','{':'\\{','}':'\\}','&':'\\&','%':'\\%','#':'\\#','_':'\\_','$':'\\$','^':'\\textasciicircum{}','~':'\\textasciitilde{}'};
function toTex(s) {
  return mathSegments(s).map(x=>x.text!==undefined?x.text.replace(reTex,c=>specials[c]):x.display?'\\['+x.math+'\\]':'$'+x.math+'$').join('').trim();
}
function stripMarked(raw,star=false) {
  let text=raw.trim();let marked=!!star;
  const start=/^(?:\*\s*|\[x\]\s*|[✓✔✅]\s*|\\True(?:\s+|$))/iu;
  const end=/\s*(?:\(\s*đúng\s*\)|\[\s*đúng\s*\]|[✓✔✅])\s*$/iu;
  if(start.test(text)){text=text.replace(start,'');marked=true;}
  if(end.test(text)){text=text.replace(end,'');marked=true;}
  return {text,marked};
}
function inlineChoices(s) {
  // Parse inline only when every label A-D appears exactly once and in order.
  // Math segments are blanked with same UTF-16 width before looking for label tokens.
  const matches=[];
  const re=/(?:^|[ \t])(?:\*\s*)?(?:\(([A-D])\)|([A-D])[.)])(?=\s|\*)/gu;
  const masked=s.replace(/\\\([\s\S]*?\\\)|\\\[[\s\S]*?\\\]|\$\$[\s\S]*?\$\$|\$(?:\\.|[^$])*\$/gu,m=>' '.repeat(m.length));
  for(const m of masked.matchAll(re))matches.push({index:m.index,end:m.index+m[0].length,label:m[1]||m[2],star:m[0].includes('*')});
  if(matches.map(x=>x.label).join('')!=='ABCD')return null;
  return {stem:s.slice(0,matches[0].index),choices:matches.map((x,i)=>({label:x.label,...stripMarked(s.slice(x.end,matches[i+1]?.index??s.length),x.star)}))};
}
function keyPairs(s) {
  const pairs=[];
  // A range of readability separators is accepted; the key needs explicit numbers.
  const re=/(?:^|[ \t,;|])(?:câu\s+)?(\d{1,4})\s*(?:[.):-]\s*|\s+)([A-D])(?=$|[\s,;|])/giu;
  for(const m of s.matchAll(re))pairs.push([Number(m[1]),m[2].toUpperCase()]);
  return pairs;
}
function parseDraft(text) {
  const lines=text.replace(/^\uFEFF/u,'').replace(/\r\n?/gu,'\n').split('\n');
  const questions=[],warnings=[],keys=new Map(),prelude=[];
  let draft=null, state='stem', table=false;
  function start(number,first) {
    const match=idPrefix.exec(first);
    draft={number,id:match?.[1]?.toUpperCase()??'',stem:[match?first.slice(match[0].length):first],
      choices:[],answers:[],solution:[]};
    questions.push(draft);state='stem';
  }
  function saveKeys(list) {for(const [number,key] of list) {
    if(keys.has(number)&&keys.get(number)!==key) {keys.set(number,null);warnings.push('Khóa đáp án câu '+number+' có nhiều giá trị.');}
    else keys.set(number,key);
  }}
  for(let i=0;i<lines.length;i++) {
    const line=lines[i],numbered=heading.exec(line), named=answerLine.exec(line), sol=solutionLine.exec(line);
    if(answerHeading.test(line)&&!named?.[1]?.trim()) {table=true;continue;}
    if(named?.[1]&&keyPairs(named[1]).length){table=true;saveKeys(keyPairs(named[1]));continue;}
    if(table) {
      if(!line.trim())continue;
      const p=keyPairs(line);
      if(p.length) {saveKeys(p);continue;}
      // A numbered line with full question text can start a new section after the key.
      if(numbered)table=false;
      else {warnings.push('Không đọc được dòng '+(i+1)+' trong bảng đáp án.');continue;}
    }
    if(numbered){
      start(Number(numbered[1]||numbered[2]),numbered[3].trim());continue;
    }
    if(!draft) {
      if(line.trim())prelude.push(line);
      continue;
    }
    if(named) {draft.answers.push(named[1].trim());state='answer';continue;}
    if(sol) {draft.solution.push(sol[1]);state='solution';continue;}
    const multiple=state!=='solution'?inlineChoices(line):null;
    if(multiple){
      if(multiple.stem.trim()) draft.stem.push(multiple.stem.trimEnd());
      draft.choices.push(...multiple.choices);state='choice';continue;
    }
    const choice=state!=='solution'?choiceLine.exec(line):null;
    if(choice) {
      const [,star,op1,op2,raw]=choice;
      draft.choices.push({label:op1||op2,...stripMarked(raw,star)});state='choice';continue;
    }
    if(state==='solution')draft.solution.push(line);
    else if(state==='choice')draft.choices.at(-1).text+='\n'+line;
    else if(state==='answer'&&line.trim()) {
      warnings.push('Câu '+draft.number+': dòng '+(i+1)+' sau đáp án chưa rõ vai trò, em giữ lại ở cuối nội dung.');
      draft.stem.push(line);
    } else draft.stem.push(line);
  }
  if(!questions.length&&prelude.length) {
    warnings.push('Không thấy số câu. Toàn bộ văn bản được giữ làm một câu tự luận.');
    start(1,prelude.join('\n'));
    prelude.length=0;
  }
  if(prelude.length)warnings.push('Tiêu đề trước câu đầu được giữ dưới dạng chú thích LaTeX.');
  for(const q of questions) {
    const inHead=inlineChoices(q.stem[0]??'');
    if(inHead) {q.stem[0]=inHead.stem;q.choices.unshift(...inHead.choices);}
  }
  for(const n of keys.keys()) if(!questions.some(q=>q.number===n))warnings.push('Bảng đáp án nhắc đến câu '+n+' không có trong nội dung.');
  return {questions,warnings,keys,prelude};
}
export function textToExam(value) {
  const {questions:drafts,warnings,keys,prelude}=parseDraft(String(value??''));
  const numbers=new Map();
  for(const q of drafts)numbers.set(q.number,(numbers.get(q.number)??0)+1);
  const blocks=drafts.map(q=>{
    const warn=msg=>warnings.push('Câu '+q.number+': '+msg);
    if(numbers.get(q.number)>1)warn('số câu bị lặp; không áp khóa đáp án theo số.');
    const stem=q.stem.join('\n').trim(), solution=q.solution.join('\n').trim();
    const alt=q.choices.map(a=>({...a,text:a.text.trim()}));
    let type='TL', selected=null, body=toTex(stem);
    if(!stem)warn('chưa có nội dung câu hỏi.');
    const complete=alt.length===4&&new Set(alt.map(x=>x.label)).size===4&&alt.every(x=>x.text);
    const ext=numbers.get(q.number)===1?keys.get(q.number):undefined;
    if(complete) {
      type='TN';
      const declared=q.answers.map(x=>/^\s*\(?([A-D])\)?[.)]?\s*$/iu.exec(x)?.[1]?.toUpperCase());
      if(declared.some(x=>!x))warn('đáp án cần là một chữ cái A–D.');
      const marks=new Set([...alt.filter(x=>x.marked).map(x=>x.label),...declared.filter(Boolean),...(ext?[ext]:[])]);
      if(marks.size===1&&!declared.some(x=>!x)&&ext!==null)selected=[...marks][0];
      else if(marks.size>1||ext===null)warn('các đáp án được đánh dấu mâu thuẫn; không gán \\True.');
      else if(!declared.some(x=>!x))warn('không tìm thấy đáp án rõ ràng; không tự đoán.');
      body+='\n\\choice'+[...alt].sort((a,b)=>a.label.localeCompare(b.label)).map(x=>'\n  {'+(selected===x.label?'\\True ':'')+toTex(x.text)+'}').join('');
    } else if(alt.length){
      warn('phương án không đủ A–D hoặc có nhãn lặp/rỗng; giữ nguyên nhãn dưới dạng nội dung.');
      body+='\n\n'+alt.map(x=>x.label+'. '+toTex(x.text)).join('\\par\n');
      if(q.answers.length||ext)body+='\n% Đáp án đã nhập: '+[...q.answers,ext].filter(Boolean).join('; ');
    } else if(q.answers.length===1&&q.answers[0]){
      type='TLN';selected=q.answers[0];body+='\n\\shortans[oly]{'+toTex(selected)+'}';
    } else if(q.answers.length||ext)warn('chưa xác định được đáp án do thiếu phương án hoặc nhiều giá trị.');
    if(solution || (type!=='TL'))body+='\n\\loigiai{'+toTex(solution)+'}';
    let env=type==='TL'?'bt':'ex';
    return '\\begin{'+env+'}'+(q.id?'%['+q.id+']':'')+'\n'+body+'\n\\end{'+env+'}';
  });
  const tex=[...prelude.map(x=>'% '+x),...(prelude.length?['']:[]),...blocks].join('\n\n')+(blocks.length?'\n':'');
  return {tex,questions:parseExam(tex).questions,warnings};
}

function cleanXML(s) {
  // XML 1.0 permits these Unicode scalar ranges; strip controls and lone surrogates.
  return String(s??'').replace(/[^\u0009\u000A\u000D\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu,'');
}
const xmlEsc=s=>cleanXML(s).replace(/[&<>"']/gu,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
function stripComments(source){
  let s=String(source??''),out='';
  for(let i=0;i<s.length;i++){
    if(s[i]==='\\'&&i+1<s.length){out+=s[i]+s[++i];continue;}
    if(s[i]==='%'){const end=s.indexOf('\n',i);if(end<0)break;i=end;}
    out+=s[i];
  }
  return out;
}
function stripTrue(tex) {return stripComments(tex).trimStart().replace(/^\\True\b\s*/u,'');}
function simpleProse(x) {
  const escapes={'textbackslash':'\\','textasciicircum':'^','textasciitilde':'~'};
  return x.replace(/\\(textbackslash|textasciicircum|textasciitilde)\{\}/gu,(_,k)=>escapes[k])
    .replace(/\\([{}$&%#_])/gu,'$1')
    .replace(/\\(?:textbf|textit|emph)\{([^{}]*)\}/gu,'$1');
}
function htmlFor(tex) {
  const clean=stripComments(tex).trim();
  return mathSegments(clean).map(x=>x.text!==undefined?xmlEsc(simpleProse(x.text)).replace(/\n{2,}/gu,'<br /><br />').replace(/\n/gu,' '):
    (x.display?'\\[':'\\(')+xmlEsc(x.math)+(x.display?'\\]':'\\)')).join('');
}
function formatQuestion(type,name,stem,extra,solution){
  return '  <question type="'+type+'">\n    <name><text>'+xmlEsc(name)+'</text></name>\n'+
    '    <questiontext format="html"><text>'+xmlEsc(stem)+'</text></questiontext>\n'+
    (solution?'    <generalfeedback format="html"><text>'+xmlEsc(solution)+'</text></generalfeedback>\n':'')+
    extra+'\n  </question>';
}
function ans(text,yes,format='html') {
  return '    <answer fraction="'+(yes?'100':'0')+'" format="'+format+'"><text>'+xmlEsc(text)+'</text></answer>';
}
function literalShort(raw) {
  let internal=stripComments(raw).trim();
  const bits=mathSegments(internal);
  if(bits.length===3&&bits[0].text?.trim()===''&&bits[2].text?.trim()==='')internal=bits[1].math.trim();
  return simpleProse(internal).replace(/\\(?:d?frac|tfrac)\{([+-]?\d+)\}\{([+-]?\d+)\}/gu,'$1/$2').trim();
}
function complex(tex) {
  return /\\(?:begin\s*\{|end\s*\{|includegraphics\b|input\b|include\b|immini\b|tikz\b|tkz\w*\b)/u.test(stripComments(tex));
}
export function moodleXML(sourceOrParsed,opts={}) {
  const {title='ChdTex'}=opts;
  const parsed=sourceOrParsed&&Array.isArray(sourceOrParsed.questions)?sourceOrParsed:parseExam(sourceOrParsed);
  const blocks=[],warnings=[];
  for(const d of parsed.diagnostics??[]) if(d.severity==='error')warnings.push('Dòng '+d.line+': '+d.message);
  for(const [i,q] of parsed.questions.entries()) {
    const label='Câu '+(i+1), warn=x=>warnings.push(label+': '+x);
    const name=String(title)+' | '+label+(q.id?' ['+q.id+']':'');
    if(complex(q.stem)||q.options?.some(a=>complex(a.tex))) {
      warn('bỏ qua vì có hình, lệnh nhập tệp hoặc môi trường LaTeX không chuyển được sang Moodle.');
      continue;
    }
    const stem=htmlFor(q.stem);
    let feedback=q.solution&&!complex(q.solution)?htmlFor(q.solution):'';
    if(q.solution&&complex(q.solution))warn('lời giải có lệnh hình hoặc LaTeX phức tạp; không xuất lời giải của câu này.');
    if(!stem) {warn('bỏ qua vì không có nội dung câu hỏi.');continue;}
    if(q.type==='TN'&&q.answer&&q.options?.length===4) {
      const lines=q.options.map(a=>ans(htmlFor(stripTrue(a.tex)),a.correct));
      blocks.push(formatQuestion('multichoice',name,stem,
        '    <single>true</single>\n    <shuffleanswers>0</shuffleanswers>\n    <answernumbering>ABCD</answernumbering>\n'+lines.join('\n'),feedback));
    } else if(q.type==='DS'&&q.answer&&q.options?.length===4) {
      warn('tách Đ/S thành 4 câu riêng, không giữ cách tính điểm theo nhóm; không đưa lời giải cả nhóm vào từng câu.');
      for(const [k,a] of q.options.entries())blocks.push(formatQuestion('truefalse',name+' · '+'abcd'[k],stem+'<br />'+
        '<strong>Mệnh đề '+ 'abcd'[k]+')</strong> '+htmlFor(stripTrue(a.tex)),
        [ans('true',a.correct,'moodle_auto_format'),ans('false',!a.correct,'moodle_auto_format')].join('\n'),''));
    } else if(q.type==='TLN'&&q.answer) {
      const literal=literalShort(q.answer);
      if(!literal||/[\\{}$*]/u.test(literal)) {warn('bỏ qua đáp án LaTeX phức tạp; câu trả lời ngắn Moodle chỉ so khớp văn bản.');continue;}
      warn('trả lời ngắn Moodle so khớp văn bản, không tự nhận công thức hay số tương đương.');
      blocks.push(formatQuestion('shortanswer',name,stem,'    <usecase>0</usecase>\n'+ans(literal,true,'plain_text'),feedback));
    } else {
      warn(q.type==='TL'?'bỏ qua câu tự luận: phiên bản này không xuất dạng bài luận.':'bỏ qua vì chưa có đáp án hợp lệ.');
    }
  }
  return {xml:'<?xml version="1.0" encoding="UTF-8"?>\n<quiz>\n'+blocks.join('\n')+'\n</quiz>\n',
    count:blocks.length,warnings};
}
