/* Extract document material inside the browser, without calling an AI service. */
export const AI_DOC_LIMITS=Object.freeze({
 media:16*1024*1024, pdfText:20*1024*1024, docx:16*1024*1024, docxXML:6*1024*1024, plain:1024*1024, pages:60, text:200000
});

const WORD='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const WORD_STRICT='http://purl.oclc.org/ooxml/wordprocessingml/main';
const MATH='http://schemas.openxmlformats.org/officeDocument/2006/math';
const MATH_STRICT='http://purl.oclc.org/ooxml/officeDocument/math';
const WORDS=new Set([WORD,WORD_STRICT]), MATHS=new Set([MATH,MATH_STRICT]);
const ascii=(b,p,s)=>p+s.length<=b.length&&[...s].every((ch,i)=>b[p+i]===ch.charCodeAt(0));
const invalid=message=>Error(message);
const aborted=()=>new DOMException('Đã dừng đọc tệp.','AbortError');
function check(signal){if(signal?.aborted)throw aborted();}
function bounded(text,notes){
  if(text.length<=AI_DOC_LIMITS.text)return text;
  notes.push('Văn bản vượt 200.000 ký tự; chỉ giữ phần đầu. Hãy chia tài liệu để lấy nội dung còn lại.');
  let s=text.slice(0,AI_DOC_LIMITS.text);
  if(/[\uD800-\uDBFF]$/u.test(s))s=s.slice(0,-1);
  return s;
}
function basename(s){return String(s??'').split(/[\\/]/u).at(-1).replace(/[\x00-\x1f\x7f]/gu,'').slice(0,180)||'tep';}
const b64=bytes=>{
  let str='';
  const segment=16384;
  for(let i=0;i<bytes.length;i+=segment)str+=String.fromCharCode(...bytes.subarray(i,i+segment));
  return btoa(str);
};
function decodePlain(bytes){
  const fmt=bytes[0]===0xff&&bytes[1]===0xfe?'utf-16le':bytes[0]===0xfe&&bytes[1]===0xff?'utf-16be':'utf-8';
  try{
    const result=new TextDecoder(fmt,{fatal:true}).decode(bytes);
    if(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/u.test(result))throw Error('controls');
    return result.replace(/\r\n?/gu,'\n');
  }catch {throw invalid('Tệp văn bản không đúng mã UTF-8/UTF-16 hoặc chứa dữ liệu nhị phân.');}
}
function mediaType(ext,bytes){
  if(ext==='png'&&bytes[0]===0x89&&ascii(bytes,1,'PNG\r\n\x1a\n'))return 'image/png';
  if(['jpg','jpeg'].includes(ext)&&bytes[0]===0xff&&bytes[1]===0xd8&&bytes[2]===0xff)return 'image/jpeg';
  if(ext==='webp'&&ascii(bytes,0,'RIFF')&&ascii(bytes,8,'WEBP'))return 'image/webp';
  if(ext==='pdf'){
    for(let i=0;i<Math.min(bytes.length,1024);i++)if(ascii(bytes,i,'%PDF-'))return 'application/pdf';
  }
  throw invalid('Định dạng bên trong tệp không khớp với phần mở rộng.');
}
export function parsePDFRange(value,total){
  if(!Number.isSafeInteger(total)||total<1||total>1e6)throw invalid('Không xác định được số trang PDF hợp lệ.');
  if(value==null||typeof value==='string'&&!value.trim()){
    if(total>AI_DOC_LIMITS.pages)throw invalid('PDF có '+total+' trang. Hãy chọn tối đa '+AI_DOC_LIMITS.pages+' trang cho mỗi lần lấy chữ.');
    return {start:1,end:total};
  }
  let start,end;
  if(typeof value==='string'){
    const m=/^\s*(\d{1,7})(?:\s*[-–]\s*(\d{1,7}))?\s*$/u.exec(value);
    if(m){start=Number(m[1]);end=Number(m[2]??m[1]);}
  }else if(typeof value==='object'){start=value.start;end=value.end;}
  if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<1||start>end||end>total)
    throw invalid('Khoảng trang không hợp lệ. Nhập 1–'+total+' (ví dụ 1-5 hoặc 3).');
  if(end-start+1>AI_DOC_LIMITS.pages)throw invalid('Chỉ lấy tối đa '+AI_DOC_LIMITS.pages+' trang mỗi lần.');
  return {start,end};
}

const table=Uint32Array.from({length:256},(_,v)=>{
  for(let i=0;i<8;i++)v=v&1?0xedb88320^(v>>>1):v>>>1;
  return v>>>0;
});
function crc(b){let n=0xffffffff;for(const q of b)n=table[(n^q)&255]^(n>>>8);return (n^0xffffffff)>>>0;}
async function inflate(bytes,size,signal){
  let r;
  try{r=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();}
  catch{throw invalid('Trình duyệt chưa hỗ trợ giải nén DOCX. Hãy thử Chrome, Edge hoặc chuyển sang PDF.');}
  const out=new Uint8Array(size);
  const stop=()=>r.cancel().catch(()=>{});
  signal?.addEventListener('abort',stop,{once:true});
  try{
    let p=0;for(;;){
      check(signal);const {value,done}=await r.read();check(signal);if(done)break;
      if(p+value.length>size){await r.cancel();throw invalid('DOCX khai sai kích thước XML.');}
      out.set(value,p);p+=value.length;
    }
    if(p!==size)throw invalid('Không giải nén đủ nội dung XML DOCX.');
    return out;
  }finally{signal?.removeEventListener('abort',stop);r.releaseLock();}
}
// Only the fixed main XML part is ever inflated. No relationship parts, macros, images or embedded links are opened.
async function readDOCXPart(bytes,entryName,limit,{signal}={}){
  check(signal);
  if(!(bytes instanceof Uint8Array))bytes=new Uint8Array(bytes);
  if(bytes.length<22||bytes.length>AI_DOC_LIMITS.docx)throw invalid('DOCX quá lớn hoặc không hợp lệ.');
  const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),
    u=p=>d.getUint16(p,true),l=p=>d.getUint32(p,true);
  let e=-1;
  for(let p=bytes.length-22;p>=Math.max(0,bytes.length-65557);p--){
    if(l(p)===0x06054b50&&p+22+u(p+20)===bytes.length){e=p;break;}
  }
  if(e<0||u(e+4)||u(e+6)||u(e+8)!==u(e+10))throw invalid('DOCX không có thư mục ZIP hợp lệ.');
  let cur=l(e+16), count=u(e+10),found=null;
  if(count>1500||cur+l(e+12)!==e)throw invalid('DOCX sử dụng bố cục ZIP không hỗ trợ.');
  const central=cur;
  for(let i=0;i<count;i++){
    if(cur+46>e||l(cur)!==0x02014b50)throw invalid('Mục ZIP của DOCX bị lỗi.');
    const nameLength=u(cur+28), next=cur+46+nameLength+u(cur+30)+u(cur+32);
    if(next>e)throw invalid('Mục ZIP của DOCX bị cắt.');
    if(nameLength===entryName.length&&ascii(bytes,cur+46,entryName)){
      if(found)throw invalid('DOCX chứa nhiều bản XML nội dung chính.');
      found={flags:u(cur+8),mode:u(cur+10),hash:l(cur+16),comp:l(cur+20),size:l(cur+24),at:l(cur+42),disk:u(cur+34)};
    }
    cur=next;
  }
  if(cur!==e||!found)throw invalid('Không tìm thấy '+entryName+' trong DOCX.');
  const {flags,mode,hash,comp,size,at,disk}=found;
  if(flags&0x2041||disk||![0,8].includes(mode)||size<1||size>limit||
     comp<1||at+30>central||l(at)!==0x04034b50||u(at+8)!==mode||u(at+6)!==flags)
    throw invalid('DOCX được mã hóa, có XML quá lớn hoặc cấu trúc không hỗ trợ.');
  const nameLen=u(at+26), extra=u(at+28), offset=at+30+nameLen+extra;
  if(nameLen!==entryName.length||!ascii(bytes,at+30,entryName)||offset+comp>central)
    throw invalid('Dữ liệu XML DOCX không khớp thư mục ZIP.');
  const entry=bytes.subarray(offset,offset+comp), data=mode===8?await inflate(entry,size,signal):entry;
  check(signal);
  if(data.length!==size||crc(data)!==hash)throw invalid('DOCX bị lỗi kiểm tra tính toàn vẹn.');
  return data;
}
export async function readDOCXMainXML(bytes,options){
  return safeDOCXXML(await readDOCXPart(bytes,'word/document.xml',AI_DOC_LIMITS.docxXML,options));
}
export async function readDOCXExamAsset(bytes,part,options){
  if(part==='word/_rels/document.xml.rels')return safeDOCXXML(await readDOCXPart(bytes,part,512*1024,options));
  if(!/^word\/media\/[A-Za-z0-9._-]+\.(?:png|jpe?g)$/i.test(part))throw invalid('Loại ảnh Word không được hỗ trợ.');
  return readDOCXPart(bytes,part,4*1024*1024,options);
}
function safeDOCXXML(data){
  const xml=decodePlain(data);
  if(/<!\s*(?:DOCTYPE|ENTITY)\b/iu.test(xml))throw invalid('DOCX có khai báo XML bên ngoài không được phép.');
  return xml;
}

const isWord=(el,name)=>WORDS.has(el.namespaceURI)&&el.localName===name;
const isMath=(el,name)=>MATHS.has(el.namespaceURI)&&el.localName===name;
const matching=(el,n)=>Array.from(el.children??[]).filter(x=>isMath(x,n));
const mChild=(el,n)=>matching(el,n)[0];
function mathChar(el,n,fallback){
  const target=mChild(el,n);
  const value=target?.getAttributeNS(MATH,'val')??target?.getAttributeNS(MATH_STRICT,'val');
  // Fence and operator in this presentation-only fallback are from a narrow safe list.
  return typeof value==='string'&&/^[()\[\]{}|∣‖√∑∏∫∮∬∭⋂⋃^˙¯~→↔]$/u.test(value)?value:fallback;
}
const glyphs={'·':'\\cdot ','∉':'\\notin ','∅':'\\varnothing ','∪':'\\cup ','∩':'\\cap ','⊂':'\\subset ','∥':'\\parallel ','⊥':'\\perp ','°':'^{\\circ}','−':'-','×':'\\times ','÷':'\\div ','≤':'\\le ','≥':'\\ge ','≠':'\\ne ','±':'\\pm ','∞':'\\infty ','∑':'\\sum ','∏':'\\prod ','∫':'\\int ','√':'\\sqrt{}','∈':'\\in ','→':'\\to ','π':'\\pi ','α':'\\alpha ','β':'\\beta ','γ':'\\gamma ','θ':'\\theta ','λ':'\\lambda ','μ':'\\mu ','Δ':'\\Delta '};
const combiningMath={'\u0304':'overline','\u0305':'overline','\u0302':'hat','\u0307':'dot','\u0308':'ddot','\u0303':'tilde','\u20d7':'vec'};
function mathLeaf(s){
 return s.replace(/[A-Za-z][\u0304\u0305\u0302\u0307\u0308\u0303\u20d7]|[\\{}_%#&$−×÷≤≥≠±∞∑∏∫√∈∉∅∪∩⊂∥⊥·°→παβγθλμΔ]/gu,
  c=>c.length===2?'\\'+combiningMath[c[1]]+'{'+c[0]+'}':glyphs[c]??(c==='\\'?'\\backslash{}':'\\'+c));
}
export function equation(el,diagnostic,level=0){
  if(!el)return '';
  if(level>90)throw invalid('Công thức trong DOCX lồng quá sâu.');
  if(!MATHS.has(el.namespaceURI)&&!WORDS.has(el.namespaceURI))return '';
  const name=el.localName;
  const content=x=>Array.from(x.children??[]).map(y=>equation(y,diagnostic,level+1)).join('');
  const get=n=>equation(mChild(el,n),diagnostic,level+1);
  switch(name){
    case 't':return mathLeaf(el.textContent??'');
    case 'f':return '\\frac{'+get('num')+'}{'+get('den')+'}';
    case 'rad':{
      const degree=get('deg');return '\\sqrt'+(degree?'['+degree+']':'')+'{'+get('e')+'}';
    }
    case 'sSup':return '{'+get('e')+'}^{'+get('sup')+'}';
    case 'sSub':return '{'+get('e')+'}_{'+get('sub')+'}';
    case 'sSubSup':return '{'+get('e')+'}_{'+get('sub')+'}^{'+get('sup')+'}';
    case 'd':{
      const prop=mChild(el,'dPr'), left=prop?mathChar(prop,'begChr','('):'(', right=prop?mathChar(prop,'endChr',')'):')';
      const f=c=>c==='{'||c==='}'?'\\'+c:c==='‖'?'\\Vert ':c==='∣'?'|':c;
      return '\\left'+f(left)+matching(el,'e').map(x=>equation(x,diagnostic,level+1)).join(', ')+ '\\right'+f(right);
    }
    case 'm':return '\\begin{matrix}'+matching(el,'mr').map(row=>matching(row,'e').map(x=>equation(x,diagnostic,level+1)).join(' & ')).join(' \\\\ ')+'\\end{matrix}';
    case 'eqArr':return '\\begin{gathered}'+matching(el,'e').map(x=>equation(x,diagnostic,level+1)).join(' \\\\ ')+'\\end{gathered}';
    case 'limLow':return '\\underset{'+get('lim')+'}{'+get('e')+'}';
    case 'limUpp':return '\\overset{'+get('lim')+'}{'+get('e')+'}';
    case 'bar':return '\\overline{'+get('e')+'}';
    case 'acc':{
      const p=mChild(el,'accPr'), symbol=p?mathChar(p,'chr','^'):'^';
      const kind={'→':'vec','↔':'overleftrightarrow','¯':'bar','~':'tilde','˙':'dot','^':'hat'}[symbol]||'hat';
      return '\\'+kind+'{'+get('e')+'}';
    }
    case 'nary':{
      const p=mChild(el,'naryPr'), symbol=p?mathChar(p,'chr','∫'):'∫';
      const op={'∑':'sum','∏':'prod','∫':'int','∮':'oint','∬':'iint','∭':'iiint','⋂':'bigcap','⋃':'bigcup'}[symbol]||'int';
      const sub=get('sub'),sup=get('sup');
      return '\\'+op+(sub?'_{'+sub+'}':'')+(sup?'^{'+sup+'}':'')+' '+get('e');
    }
    case 'r':case 'oMath':case 'oMathPara':case 'e':case 'num':case 'den':case 'sub':case 'sup':
    case 'deg':case 'lim':case 'mr':case 'box':case 'borderBox':case 'func':case 'fName':
      return content(el);
    default:
      if(name.endsWith('Pr'))return '';
      diagnostic.approx=true;
      return content(el);
  }
}
export function extractDOCXText(xml,{parser=globalThis.DOMParser}={}){
  if(typeof xml!=='string'||xml.length>AI_DOC_LIMITS.docxXML||/<!\s*(?:DOCTYPE|ENTITY)\b/iu.test(xml))
    throw invalid('XML DOCX không hợp lệ hoặc có thực thể không được hỗ trợ.');
  if(!parser)throw invalid('Trình duyệt không có trình đọc XML.');
  const doc=new parser().parseFromString(xml,'application/xml'), root=doc.documentElement;
  if(root?.localName==='parsererror'||doc.getElementsByTagName('parsererror').length||!root||!isWord(root,'document'))
    throw invalid('Không đọc được XML Word trong DOCX.');
  const body=Array.from(root.children).find(e=>isWord(e,'body'));
  if(!body)throw invalid('DOCX không có phần nội dung chính.');
  const diagnostic={math:0,approx:false,figures:0}, notes=['Trích nội dung chính DOCX trên thiết bị. Không lấy ảnh, đồ vật nhúng, liên kết ngoài, đầu/chân trang hoặc chú thích.'];
  let chars=0;
  function visit(el,level=0){
    if(level>90)throw invalid('Cấu trúc DOCX lồng quá sâu.');
    if(chars>AI_DOC_LIMITS.text+500||!el)return '';
    const name=el.localName, child=()=>Array.from(el.children).map(x=>visit(x,level+1)).join('');
    if(MATHS.has(el.namespaceURI)&&(name==='oMath'||name==='oMathPara')){
      const model=equation(el,diagnostic).trim();if(!model)return '';
      diagnostic.math++;chars+=model.length;
      return name==='oMathPara'?'\n\\['+model+'\\]\n':'$'+model+'$';
    }
    if(!WORDS.has(el.namespaceURI))return '';
    switch(name){
      case 't':{const t=el.textContent??'';chars+=t.length;return t;}
      case 'tab':chars++;return '\t';
      case 'br':case 'cr':chars++;return '\n';
      case 'p':chars++;return child()+'\n';
      case 'tr':{
        const cells=Array.from(el.children).filter(x=>isWord(x,'tc')).map(x=>visit(x,level+1).trim().replace(/\n+/gu,' / '));
        chars+=cells.length*3;return cells.join(' | ')+'\n';
      }
      case 'drawing':case 'pict':case 'object':case 'altChunk':diagnostic.figures++;return '';
      case 'del':case 'moveFrom':case 'delText':case 'fldChar':case 'instrText':return '';
      default:return child();
    }
  }
  const text=bounded(visit(body).replace(/\n{3,}/gu,'\n\n').trim(),notes);
  if(!text)notes.push('Không thấy văn bản có thể lấy từ nội dung chính DOCX. Nếu là đề chụp, hãy chọn ảnh hoặc PDF gốc.');
  if(diagnostic.math)notes.push('Đã chuyển '+diagnostic.math+' cụm Equation Word thông dụng sang cú pháp LaTeX gần đúng. Kiểm tra lại công thức trước khi dùng.');
  if(diagnostic.approx)notes.push('Một số cấu trúc Equation không có ánh xạ và chỉ giữ phần nội dung đọc được.');
  if(diagnostic.figures)notes.push('Không trích xuất '+diagnostic.figures+' mục hình hoặc đối tượng nhúng.');
  return {text,notes};
}

const ROOT=new URL('../vendor/pdf/runtime/',import.meta.url);
let loader;
async function pdfJS(){
  return loader??=import(new URL('pdf.mjs',ROOT).href).then(api=>{
    api.GlobalWorkerOptions.workerSrc=new URL('pdf.worker.mjs',ROOT).href;
    return api;
  }).catch(e=>{loader=null;throw e;});
}
async function pdfText(bytes,{pageRange,signal,loadPDF=pdfJS}){
  const api=await loadPDF();check(signal);
  const task=api.getDocument({data:bytes,isEvalSupported:false,enableXfa:false,useWasm:false,useWorkerFetch:false,
    disableFontFace:true,useSystemFonts:false,stopAtErrors:true});
  const notes=['Chỉ lấy lớp chữ sẵn có trong PDF trên thiết bị, không OCR, không đọc ảnh và có thể sai thứ tự hoặc ký hiệu Toán.'];
  let stopped=false,timedOut=false;
  const stop=()=>{stopped=true;Promise.resolve(task.destroy()).catch(()=>{});};
  const timer=setTimeout(()=>{timedOut=true;stop();},45000);
  signal?.addEventListener('abort',stop,{once:true});
  try{
    const doc=await task.promise;check(signal);
    const {start,end}=parsePDFRange(pageRange,doc.numPages);
    const chunks=[];let chars=0, empty=0, processed=0;
    for(let number=start;number<=end&&chars<AI_DOC_LIMITS.text;number++){
      check(signal);
      const page=await doc.getPage(number);
      const reader=page.streamTextContent?.().getReader();
      const pageChunks=[];let pageChars=0;
      const add=items=>{
        for(const item of items??[]){
          if(typeof item?.str!=='string')continue;
          if(chars+pageChars>AI_DOC_LIMITS.text)break;
          const str=item.str.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/gu,'').slice(0,AI_DOC_LIMITS.text+1);
          const x=str+(item.hasEOL?'\n':' ');
          pageChunks.push(x);pageChars+=x.length;
        }
      };
      if(reader){
        try{
          for(;;){
            check(signal);const {value,done}=await reader.read();check(signal);
            if(done)break;add(value.items);
            if(chars+pageChars>AI_DOC_LIMITS.text){await reader.cancel();break;}
          }
        }finally{reader.releaseLock();}
      }else add((await page.getTextContent()).items);
      page.cleanup?.();
      const piece=pageChunks.join('').trim();
      if(piece){const entry='[Trang '+number+']\n'+piece;chunks.push(entry);chars+=entry.length+2;}
      else empty++;
      processed++;
    }
    if(empty)notes.push(empty+' / '+processed+' trang đã đọc không có lớp chữ; có thể đó là PDF scan.');
    if(!chunks.length)notes.push('Chưa lấy được chữ. Hãy dùng ảnh/scan hoặc chế độ gửi nguyên PDF sau khi kiểm tra quyền chia sẻ.');
    if(processed<end-start+1)notes.push('Dừng trước hết khoảng trang vì đã đạt giới hạn văn bản.');
    return {text:bounded(chunks.join('\n\n'),notes),notes};
  }catch(error){
    if(signal?.aborted)throw aborted();
    if(timedOut)throw invalid('Quá thời gian đọc lớp chữ PDF. Hãy chọn ít trang hơn.');
    if(error?.name==='PasswordException')throw invalid('PDF được bảo vệ bằng mật khẩu; không thể lấy chữ.');
    if(error?.message?.includes('trang'))throw error;
    throw invalid('Không đọc được lớp chữ của PDF. Kiểm tra tệp hoặc chọn chế độ nguyên PDF.');
  }finally{
    clearTimeout(timer);signal?.removeEventListener('abort',stop);
    if(!stopped)try{await task.destroy();}catch{}
  }
}

export async function inspectAIInput(file,{pdfMode='file',pageRange,signal,loadPDF,xmlParser}={}){
  check(signal);
  if(!file||typeof file.arrayBuffer!=='function')throw invalid('Chưa có tệp để đọc.');
  const name=basename(file.name),ext=name.split('.').at(-1).toLowerCase();
  if(!['pdf','docx','png','jpg','jpeg','webp','txt','md','tex'].includes(ext))
    throw invalid('Chỉ hỗ trợ PDF, DOCX, PNG/JPG/WebP, TXT, MD và TEX.');
  if(!['file','text'].includes(pdfMode))throw invalid('Chế độ đọc PDF không hợp lệ.');
  const localPDF=ext==='pdf'&&pdfMode==='text',plain=['txt','md','tex'].includes(ext);
  if(ext==='pdf'&&!localPDF&&pageRange!=null&&String(pageRange).trim())throw invalid('Gửi PDF nguyên tệp không lọc trang. Chuyển sang lấy chữ PDF để chỉ đọc phạm vi trang chọn.');
  const cap=localPDF?AI_DOC_LIMITS.pdfText:plain?AI_DOC_LIMITS.plain:ext==='docx'?AI_DOC_LIMITS.docx:AI_DOC_LIMITS.media;
  if(!Number.isFinite(file.size)||file.size<1||file.size>cap)throw invalid('Tệp rỗng hoặc quá lớn. Giới hạn '+cap/(1024*1024)+' MB cho chế độ này.');
  const bytes=new Uint8Array(await file.arrayBuffer());check(signal);
  if(bytes.length!==file.size||bytes.length>cap)throw invalid('Kích thước nội dung không khớp tệp đã chọn.');
  if(plain){
    const notes=['Tệp văn bản được đọc trên thiết bị. Kiểm tra phần văn bản sẽ gửi trước khi dùng AI.'];
    return {kind:'text',text:bounded(decodePlain(bytes),notes),media:null,notes};
  }
  if(ext==='docx'){
    const xml=await readDOCXMainXML(bytes,{signal});
    check(signal);
    return {kind:'docx',...extractDOCXText(xml,{parser:xmlParser}),media:null};
  }
  const mime=mediaType(ext,bytes);
  if(localPDF){
    const result=await pdfText(bytes,{pageRange,signal,loadPDF});
    return {kind:'pdf',...result,media:null};
  }
  return {kind:ext==='pdf'?'pdf':'image',text:'',media:{mime,data:b64(bytes),name},
    notes:[ext==='pdf'?'Chế độ nguyên PDF chuẩn bị toàn bộ tệp để gửi khi anh xác nhận, không chỉ các trang đang xem.':'Chế độ ảnh chuẩn bị nguyên ảnh để gửi khi anh xác nhận, có thể kèm metadata có trong tệp.']};
}
