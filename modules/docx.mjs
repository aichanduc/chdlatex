// Original client-side Word export. No runtime dependencies or network requests.
const encoder = new TextEncoder();
const xml = s => String(s ?? '').replace(/[^\u0009\u000a\u000d\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/gu, '').replace(/[<>&"']/g, c => ({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'}[c]));
const declaration = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const WORD = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const MATH = 'http://schemas.openxmlformats.org/officeDocument/2006/math';
const REL = 'http://schemas.openxmlformats.org/package/2006/relationships';
const OFFICE_REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const textRun = s => '<w:r><w:t xml:space="preserve">'+xml(s)+'</w:t></w:r>';
const mathRun = s => '<m:r><m:t xml:space="preserve">'+xml(s)+'</m:t></m:r>';
const mathWrap = (tag, inner) => '<m:'+tag+'>'+inner+'</m:'+tag+'>';
const symbol = Object.freeze({
 alpha:'α',beta:'β',gamma:'γ',delta:'δ',epsilon:'ε',varepsilon:'ε',theta:'θ',vartheta:'ϑ',lambda:'λ',mu:'μ',nu:'ν',pi:'π',rho:'ρ',sigma:'σ',tau:'τ',phi:'ϕ',varphi:'φ',omega:'ω',
 Gamma:'Γ',Delta:'Δ',Theta:'Θ',Lambda:'Λ',Pi:'Π',Sigma:'Σ',Phi:'Φ',Omega:'Ω',
 times:'×',cdot:'·',div:'÷',pm:'±',mp:'∓',infty:'∞',le:'≤',leq:'≤',ge:'≥',geq:'≥',ne:'≠',neq:'≠',approx:'≈',equiv:'≡',sim:'∼',
 in:'∈',notin:'∉',subset:'⊂',subseteq:'⊆',cup:'∪',cap:'∩',emptyset:'∅',varnothing:'∅',forall:'∀',exists:'∃',neg:'¬',land:'∧',lor:'∨',
 to:'→',rightarrow:'→',leftarrow:'←',longrightarrow:'⟶',Rightarrow:'⇒',Leftrightarrow:'⇔',implies:'⇒',iff:'⇔',mapsto:'↦',
 parallel:'∥',perp:'⊥',angle:'∠',measuredangle:'∡',triangle:'△',circ:'°',prime:'′',ldots:'…',cdots:'⋯',dots:'…',
 langle:'⟨',rangle:'⟩',lvert:'|',rvert:'|',vert:'|',Vert:'‖',lVert:'‖',rVert:'‖',
 ',':' ',';':' ',':':' ',' ':' ',quad:' ',qquad:'  ','!':'','{':'{','}':'}','%':'%','_':'_','#':'#','&':'&','$':'$','|':'‖',backslash:'∖',
 sum:'∑',prod:'∏',int:'∫',iint:'∬',oint:'∮',partial:'∂',nabla:'∇'
});
const accents = Object.freeze({vec:'⃗',overrightarrow:'⃗',overleftarrow:'⃖',hat:'̂',widehat:'̂',tilde:'̃',widetilde:'̃',bar:'̄',overline:'̅',dot:'̇',ddot:'̈'});

function mathBody(source){
 let i=0, depth=0;
 const ws = () => { while (i<source.length && /\s/.test(source[i])) i++; };
 const groupText = () => { ws(); if(source[i]!=='{') return null;
  const start=++i; let d=1;
  while(i<source.length){if(source[i]==='\\'){i+=2;continue;} if(source[i]==='{')d++; if(source[i]==='}'&&!--d) return source.slice(start,i++); i++;}
  return source.slice(start);
 };
 const unit = (single=false) => {
  ws();
  if(i>=source.length) return '';
  const c = String.fromCodePoint(source.codePointAt(i)); i+=c.length;
  if(c==='{') return seq('}');
  if(c==='\\') {
   const cmd = /^[a-zA-Z]+|^[\s\S]/.exec(source.slice(i))?.[0] || '';
   i+=cmd.length;
   if(['frac','dfrac','tfrac'].includes(cmd)) {
    const n=unit(true), d=unit(true);
    return mathWrap('f',mathWrap('num',n)+mathWrap('den',d));
   }
   if(cmd==='sqrt'){
    ws(); let deg='', has=false;
    if(source[i]==='['){ i++; has=true; deg=seq(']'); }
    const base=unit(true); 
    return mathWrap('rad', '<m:radPr><m:degHide m:val="'+(has?'0':'1')+'"/></m:radPr>'+mathWrap('deg',deg)+mathWrap('e',base));
   }
   if(cmd==='binom' || cmd==='dbinom' || cmd==='tbinom'){
    const n=unit(true), d=unit(true);
    return mathWrap('d','<m:dPr><m:begChr m:val="("/><m:endChr m:val=")"/></m:dPr>'+mathWrap('e',mathWrap('f','<m:fPr><m:type m:val="noBar"/></m:fPr>'+mathWrap('num',n)+mathWrap('den',d))));
   }
   if(Object.hasOwn(accents,cmd)) return mathWrap('acc','<m:accPr><m:chr m:val="'+xml(accents[cmd])+'"/></m:accPr>'+mathWrap('e',unit(true)));
   if(['text','textrm','operatorname','mbox'].includes(cmd)){
    const msg=groupText();
    if(msg!==null) return '<m:r><m:rPr><m:nor/></m:rPr><m:t xml:space="preserve">'+xml(msg.replace(/\\([%#&_$])/g,'$1'))+'</m:t></m:r>';
   }
   if(['mathrm','mathbf','mathit','mathsf','mathtt','mathnormal','boldsymbol'].includes(cmd)) return unit(true);
   if(cmd==='mathbb') { const msg=groupText(); return msg!==null ? mathRun(({N:'ℕ',Z:'ℤ',Q:'ℚ',R:'ℝ',C:'ℂ',P:'ℙ',H:'ℍ'})[msg]||msg) : mathRun('\\mathbb'); }
   if(['left','right','middle','big','Big','bigg','Bigg','bigl','bigr','Bigl','Bigr'].includes(cmd)){
    ws(); if(source[i]==='.') {i++;return '';} return unit(true);
   }
   if(['limits','nolimits','displaystyle','textstyle','scriptstyle'].includes(cmd)) return '';
   if(Object.hasOwn(symbol,cmd)) return mathRun(symbol[cmd]);
   if(['sin','cos','tan','cot','log','ln','exp','lim','min','max','sup','inf','det','deg','gcd','arcsin','arccos','arctan'].includes(cmd)) return '<m:r><m:rPr><m:sty m:val="p"/></m:rPr><m:t>'+cmd+'</m:t></m:r>';
   return mathRun('\\'+cmd);
  }
  if(c==='-' ) return mathRun('−');
  if(!single && /[0-9]/.test(c)) {const m=/^\d*(?:[.]\d+)?/.exec(source.slice(i))[0]; i+=m.length; return mathRun(c+m);}
  return mathRun(c);
 };
 function seq(end){
  if (++depth>100) throw new Error('Công thức lồng quá sâu.');
  let out='';
  while(i<source.length){
   ws(); if(i>=source.length)break;
   if(end && source[i]===end){i++;break;}
   const start=i;
   let base=unit(), sub='',sup='',hasSub=false,hasSup=false;
   ws();
   while(i<source.length && '_^\''.includes(source[i])){
    const s=source[i++];
    if(s==='_'){if(hasSub){i--;break;} hasSub=true;sub=unit(true);}
    else if(s==='^'){if(hasSup){i--;break;}hasSup=true;sup=unit(true);}
    else {sup+=mathRun('′');hasSup=true;}
    ws();
   }
   if(hasSub && hasSup) base=mathWrap('sSubSup',mathWrap('e',base)+mathWrap('sub',sub)+mathWrap('sup',sup));
   else if(hasSub) base=mathWrap('sSub',mathWrap('e',base)+mathWrap('sub',sub));
   else if(hasSup) base=mathWrap('sSup',mathWrap('e',base)+mathWrap('sup',sup));
   out+=base;
   if(i===start)i++;
  }
  depth--;
  return out;
 }
 try{return seq('');}catch{return mathRun(source);}
}

export function latexToOmml(latex) {return mathWrap('oMath',mathBody(String(latex??'')));}

function visibleText(s){ return s
 .replace(/\\(?:noindent|smallskip|medskip|bigskip|par)\b[ \t]*/g,' ')
 .replace(/\\(?:textbf|textit|emph|textrm|underline)\s*\{([^{}]*)\}/g,'$1')
 .replace(/\\(?:\\|newline\b)/g,'\n').replace(/\\([%#&_$\{\}])/g,'$1')
 .replace(/~/g,' ');}
function omitEnvs(s){return s.replace(/\\begin\{(tikzpicture|axis|tabular\*?|tabularx|pspicture|asy)\}[\s\S]*?\\end\{\1\}/g,(_,name)=>'\n[Ghi chú: '+name+' xem trong bản LaTeX hoặc PDF.]\n');}
function uncomment(s){
 let out='';
 for(let i=0;i<s.length;i++){
  if(s[i]==='\\'&&s[i+1]!=null) {out+=s[i]+s[++i];continue;}
  if(s[i]==='%') {while(i+1<s.length&&s[i+1]!=='\n')i++;continue;}
  out+=s[i];
 }
 return out;
}
function groupAt(s,from,opening='{',closing='}'){
 while(from<s.length&&/\s/.test(s[from]))from++;
 if(s[from]!==opening)return null;
 const begin=from+1;
 for(let i=begin,d=1;i<s.length;i++){
  if(s[i]==='\\'){i++;continue;}
  if(s[i]===opening)d++;
  if(s[i]===closing&&!--d)return {text:s.slice(begin,i),end:i+1};
 }
 return null;
}
function simplifyFigures(s){
 return s.replace(/\\(?:includegraphics\*?)(?:\s*\[[^\]\n]*\])?\s*\{[^{}]*\}/g,'[Hình xem trong bản PDF.]')
  .replace(/\\(?:begin|end)\{(?:center|flushleft|flushright)\}/g,'');
}
function expandImmini(s) {
 const match=/\\immini\**(?![a-zA-Z])/g;
 let out='', cursor=0;
 for(const item of s.matchAll(match)){
  if(item.index<cursor)continue;
  let start=item.index+item[0].length;
  start=groupAt(s,start,'[',']')?.end??start;
  const lhs=groupAt(s,start), rhs=lhs&&groupAt(s,lhs.end);
  if(!rhs)continue;
  out+=s.slice(cursor,item.index)+lhs.text+'\n[Hình đi kèm xem trong bản LaTeX hoặc PDF.]\n';
  cursor=rhs.end;
 }
 return out+s.slice(cursor);
}

function runs(content){
 const s=simplifyFigures(omitEnvs(expandImmini(uncomment(String(content ?? '')))));
 let out='', plain='', i=0;
 function flush(){
  const lines=visibleText(plain).split(/\r?\n/);
  out+=lines.map(t=>t?textRun(t):'').join('<w:r><w:br/></w:r>');
  plain='';
 }
 while(i<s.length){
  let delimiter=null,end=null;
  if(s.startsWith('\\(',i)){delimiter='\\(';end='\\)';}
  else if(s.startsWith('\\[',i)){delimiter='\\[';end='\\]';}
  else if(s.startsWith('$$',i)){delimiter=end='$$';}
  else if(s[i]==='$'){delimiter=end='$';}
  if(delimiter){
   let j=i+delimiter.length;
   for(;j<s.length;j++){if(s.startsWith(end,j)) break; if(s[j]==='\\')j++;}
   if(j<s.length){flush(); out+=latexToOmml(s.slice(i+delimiter.length,j)); i=j+end.length; continue;}
  }
  if(s[i]==='\\' && s[i+1]==='$'){plain+='\\$';i+=2;continue;}
  plain+=s[i++];
 }
 flush();return out;
}
const paragraph=(content,style='Normal')=>'<w:p><w:pPr><w:pStyle w:val="'+style+'"/></w:pPr>'+content+'</w:p>';
const styleXml=declaration+'<w:styles xmlns:w="'+WORD+'">'
 +'<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Cambria" w:hAnsi="Cambria" w:eastAsia="Cambria" w:cs="Cambria"/><w:sz w:val="23"/><w:lang w:val="vi-VN"/></w:rPr></w:rPrDefault></w:docDefaults>'
 +'<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:pPr><w:spacing w:after="100" w:line="285" w:lineRule="auto"/></w:pPr></w:style>'
 +'<w:style w:type="paragraph" w:styleId="ChdTitle"><w:name w:val="ChdTex Title"/><w:basedOn w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:after="260"/></w:pPr><w:rPr><w:b/><w:color w:val="173B37"/><w:sz w:val="38"/></w:rPr></w:style>'
 +'<w:style w:type="paragraph" w:styleId="ChdMeta"><w:name w:val="ChdTex Meta"/><w:basedOn w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:after="190"/></w:pPr><w:rPr><w:color w:val="3D6860"/><w:sz w:val="19"/></w:rPr></w:style>'
 +'<w:style w:type="paragraph" w:styleId="ChdQuestion"><w:name w:val="ChdTex Question"/><w:basedOn w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="180" w:after="55"/></w:pPr><w:rPr><w:b/><w:color w:val="17524B"/></w:rPr></w:style>'
 +'<w:style w:type="paragraph" w:styleId="ChdOption"><w:name w:val="ChdTex Option"/><w:basedOn w:val="Normal"/><w:pPr><w:ind w:left="300" w:hanging="240"/></w:pPr></w:style>'
 +'<w:style w:type="paragraph" w:styleId="ChdSolution"><w:name w:val="ChdTex Solution"/><w:basedOn w:val="Normal"/><w:rPr><w:color w:val="264B74"/></w:rPr></w:style></w:styles>';

const crcTable = Uint32Array.from({length:256},(_,n)=>{for(let i=0;i<8;i++) n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0;});
function crc32(bytes){let n=0xffffffff;for(const b of bytes)n=crcTable[(n^b)&255]^(n>>>8);return (n^0xffffffff)>>>0;}
function zip(entries) {
 const items=entries.map(([name,value])=>({name:encoder.encode(name),bytes:encoder.encode(value)}));
 let localSize=0, directorySize=0;
 for(const x of items){x.offset=localSize;x.crc=crc32(x.bytes);localSize+=30+x.name.length+x.bytes.length;directorySize+=46+x.name.length;}
 const bytes=new Uint8Array(localSize+directorySize+22), d=new DataView(bytes.buffer);
 const u16=(offset,n)=>d.setUint16(offset,n,true), u32=(offset,n)=>d.setUint32(offset,n,true);
 let directory=localSize;
 for(const x of items){
  let p=x.offset;
  u32(p,0x04034b50); u16(p+4,20);u16(p+6,0x0800);u16(p+12,33);u32(p+14,x.crc);u32(p+18,x.bytes.length);u32(p+22,x.bytes.length);u16(p+26,x.name.length);
  bytes.set(x.name,p+30);bytes.set(x.bytes,p+30+x.name.length);
  p=directory;
  u32(p,0x02014b50);u16(p+4,20);u16(p+6,20);u16(p+8,0x0800);u16(p+14,33);u32(p+16,x.crc);u32(p+20,x.bytes.length);u32(p+24,x.bytes.length);u16(p+28,x.name.length);u32(p+42,x.offset);
  bytes.set(x.name,p+46);directory+=46+x.name.length;
 }
 u32(directory,0x06054b50);u16(directory+8,items.length);u16(directory+10,items.length);u32(directory+12,directorySize);u32(directory+16,localSize);
 return bytes;
}

// Supported: text, multiple choice / true-false options, solutions, inline/display
// math delimiters and the math subset implemented above. Complex LaTeX such as
// TikZ, tables and custom macros is not translated to Word. Diagrams use a note,
// and unknown commands remain visible rather than failing or inventing content.
export function examDocx(exam,{title='Đề Toán · ChdTex', solutions=false}={}){
 const qs=Array.isArray(exam)?exam:exam?.questions;
 if(!Array.isArray(qs)||qs.length===0) throw new Error('Không tìm thấy câu hỏi ex/bt để xuất Word.');
 const body=[paragraph(textRun(title),'ChdTitle'),paragraph(textRun('CHDTEX  /  '+qs.length+' CÂU  /  '+(solutions?'BẢN GIÁO VIÊN':'BẢN HỌC SINH')),'ChdMeta')];
 for(let i=0;i<qs.length;i++){
  const q=qs[i];
  body.push(paragraph(textRun('Câu '+(i+1)+(solutions&&q.id?'  ·  '+q.id:'')),'ChdQuestion'));
  body.push(paragraph(runs(String(q.stem??'').trim())));
  for(const [j,o] of (q.options||[]).entries()){
   const label=(q.type==='DS' ? String.fromCharCode(97+j)+')' : String.fromCharCode(65+j)+'.')+'  ';
   const opt=uncomment(String(o?.tex??o??'')).replace(/^\s*\\True(?![A-Za-z])\s*(?:\{\})?/,'').trim();
   body.push(paragraph(textRun(label)+runs(opt),'ChdOption'));
  }
  if(solutions&&q.answer!=null&&q.answer!=='')body.push(paragraph(textRun('Đáp án: ')+runs(q.answer),'ChdSolution'));
  if(solutions&&q.solution)body.push(paragraph(textRun('Lời giải: ')+runs(q.solution),'ChdSolution'));
 }
 const sections='<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1050" w:right="1050" w:bottom="1050" w:left="1050" w:header="600" w:footer="600" w:gutter="0"/></w:sectPr>';
 const documentXml=declaration+'<w:document xmlns:w="'+WORD+'" xmlns:m="'+MATH+'"><w:body>'+body.join('')+sections+'</w:body></w:document>';
 const types=declaration+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>';
 const parentRels=declaration+'<Relationships xmlns="'+REL+'"><Relationship Id="rId1" Type="'+OFFICE_REL+'/officeDocument" Target="word/document.xml"/></Relationships>';
 const childrenRels=declaration+'<Relationships xmlns="'+REL+'"><Relationship Id="rId1" Type="'+OFFICE_REL+'/styles" Target="styles.xml"/></Relationships>';
 return zip([['[Content_Types].xml',types],['_rels/.rels',parentRels],['word/document.xml',documentXml],['word/_rels/document.xml.rels',childrenRels],['word/styles.xml',styleXml]]);
}
