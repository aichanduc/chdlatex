export const defaultCounts=Object.freeze({TN:12,DS:4,TLN:6});
const LIMITS={TN:60,DS:20,TLN:24};
const types=['TN','DS','TLN'];
const letters=['a','b','c','d'];
const meta=['name','student_id','class','code'];
const MIME='text/csv;charset=utf-8';
const integer=(x,max,initial)=>Number.isInteger(Number(x))&&String(x).trim()!==''?Math.min(max,Math.max(0,Number(x))):initial;
export function normalizeCounts(c={}){return Object.fromEntries(types.map(t=>[t,integer(c[t],LIMITS[t],defaultCounts[t])]))}
export function sheetHeaders(counts) {
 const c=normalizeCounts(counts);
 return [...meta,...Array.from({length:c.TN},(_,i)=>'TN'+(i+1)),...Array.from({length:c.DS},(_,i)=>letters.map(x=>'DS'+(i+1)+x)).flat(),...Array.from({length:c.TLN},(_,i)=>'TLN'+(i+1))];
}
function excelSafe(s){
 s=String(s??'');
 return /^\s*[=+\-@\t\r]/u.test(s)&&!/^[+-]?\d+(?:[.,]\d+)?$/.test(s)?"'"+s:s;
}
export function sheetCSV(rows){
 return '\uFEFF'+rows.map(row=>row.map(v=>'"'+excelSafe(v).replace(/"/g,'""')+'"').join(',')).join('\r\n')+'\r\n';
}
export function parseResponseCSV(input){
 const s=String(input).replace(/^\uFEFF/,'');
 if(s.length>1_500_000)throw Error('CSV vượt quá 1,5 MB.');
 const first=s.split(/\r?\n/,1)[0];
 // Template uses a comma; ordinary Excel locale may resave using semicolon.
 const counts={',':0,';':0};let quote=false;
 for(const ch of first){if(ch==='"')quote=!quote;else if(!quote&&Object.hasOwn(counts,ch))counts[ch]++}
 const sep=counts[';']>counts[',']?';':',';
 const out=[];let row=[],v='',st=0,line=1;
 const field=()=>{row.push(v);v='';st=0};
 const end=()=>{field();if(row.some(t=>t.trim()))out.push(row);row=[];line++};
 for(let i=0;i<s.length;i++){
  const c=s[i];
  if(st===1){
   if(c==='"'){if(s[i+1]==='"'){v+='"';i++}else st=2}
   else v+=c;
   continue;
  }
  if(c===sep){field();continue}
  if(c==='\r'||c==='\n'){if(c==='\r'&&s[i+1]==='\n')i++;end();continue;}
  if(st===2){if(c===' '||c==='\t')continue;throw Error('CSV dòng '+line+': ký tự sau dấu ngoặc kép.')}
  if(c==='"'){if(st===3)throw Error('CSV dòng '+line+': dấu ngoặc kép không hợp lệ.');st=1;continue;}
  v+=c;st=3;
 }
 if(st===1)throw Error('CSV: thiếu dấu ngoặc kép kết thúc.');
 if(v!==''||row.length||st===2)end();
 if(out.length>2001)throw Error('Tối đa 2.000 dòng trả lời mỗi lần chấm.');
 return out;
}
const parseCode=x=>String(x??'').normalize('NFC').trim();
export function normalizeKeySets(input) {
 let values=[];
 if(input instanceof Map)values=[...input].map(([code,keys])=>({code,keys}));
 else if(Array.isArray(input)&&input.length&&input.every(k=>k&&typeof k.type==='string'))values=[{code:'Gốc',keys:input}];
 else if(Array.isArray(input))values=input;
 else if(input&&Array.isArray(input.keys))values=[{code:input.code??'Gốc',keys:input.keys}];
 const result=new Map();
 for(const item of values){
  const code=parseCode(item?.code);
  if(!code||!Array.isArray(item?.keys))continue;
  if(result.has(code))throw Error('Hai bộ đáp án trùng mã '+code+'.');
  result.set(code,item.keys);
 }
 return result;
}
export function parseSheetKeys(source){
 const [head,...rows]=parseResponseCSV(source);
 const sheet=['Mã đề','Dạng','Câu trong phần','Đáp án'], variant=['Mã đề','Câu','Câu trong phần','Dạng','ID','Đáp án'];
 const matches=cols=>head?.length===cols.length&&head.every((h,i)=>h.normalize('NFC').trim()===cols[i]);
 const long=matches(variant);
 if(!long&&!matches(sheet))throw Error('Không đúng mẫu khóa ChdTex: dùng CSV của phiếu hoặc chdtex-dapan.csv đã giải nén từ ZIP mã đề.');
 if(!rows.length)throw Error('Tệp chưa có dòng đáp án.');
 const out=new Map(), seen=new Map(), numbers=new Map();
 for(const [i,row] of rows.entries()){
  const code=parseCode(row[0]),type=row[long?3:1]?.trim(),no=row[2],partNumber=Number(no),answer=row[long?5:3];
  const number=long?Number(row[1]):undefined, supported=types.includes(type)||(long&&type==='TL');
  if(row.length!==(long?6:4)||!code||!supported||!/^\d+$/u.test(no?.trim()??'')||!Number.isSafeInteger(partNumber)||partNumber<1||partNumber>(LIMITS[type]??2000)||(long&&(!/^\d+$/u.test(row[1].trim())||!Number.isSafeInteger(number)||number<1)))throw Error('Dòng '+(i+2)+' trong khóa đáp án không hợp lệ.');
  if(!out.has(code)){out.set(code,[]);seen.set(code,new Set());numbers.set(code,new Set());}
  const id=type+partNumber;
  if(seen.get(code).has(id))throw Error('Dòng '+(i+2)+' bị trùng câu '+id+' của mã '+code+'.');
  if(long&&numbers.get(code).has(number))throw Error('Dòng '+(i+2)+' bị trùng số câu '+number+' của mã '+code+'.');
  seen.get(code).add(id);if(long)numbers.get(code).add(number);
  // Essay rows in the six-column export are not machine-graded.
  if(type!=='TL')out.get(code).push({type,partNumber,answer:answer.trim()});
 }
 for(const [code,keys] of out){
  if(!keys.length)throw Error('Mã '+code+' không có câu nào chấm được bằng phiếu.');
  for(const type of types){
   const group=keys.filter(k=>k.type===type);
   if(group.some(k=>k.partNumber>group.length))throw Error('Khóa mã '+code+' thiếu số thứ tự trong phần '+type+'.');
  }
 }
 return out;
}
export function mergeKeyArchives(inputs){
 const all=new Map(), owners=new Map();
 if(!inputs.length)throw Error('Chưa chọn tệp khóa.');
 for(const {name,source} of inputs){
  let parsed;
  try{parsed=parseSheetKeys(source)}catch(error){throw Error(name+': '+error.message)}
  for(const [code,keys] of parsed){
   if(all.has(code))throw Error('Mã '+code+' bị trùng giữa '+owners.get(code)+' và '+name+'. Chỉ mở khóa của một đợt đề.');
   all.set(code,keys);owners.set(code,name);
  }
 }
 return all;
}
function keyFingerprint(sets){
 let hash=2166136261;
 const ordered=[...sets.keys()].sort().map(code=>[code,[...sets.get(code)].sort((a,b)=>a.type.localeCompare(b.type)||a.partNumber-b.partNumber).map(r=>[r.type,r.partNumber,r.answer??''])]);
 for(const ch of JSON.stringify(ordered))hash=Math.imul(hash^ch.codePointAt(0),16777619);
 return (hash>>>0).toString(16).toUpperCase().padStart(8,'0');
}
const noKeyMessage='Chưa chọn nguồn khóa. Mở CSV đúng đợt đề hoặc xác nhận dùng bộ đang soạn.';
export function createKeySource(){
 let state=Object.freeze({mode:'none',label:'Chưa chọn nguồn khóa',version:0,codes:Object.freeze([])}), keys=new Map();
 const subscribers=new Set();
 const update=(mode,label,sets=new Map())=>{
  keys=new Map([...sets].map(([code,rows])=>[code,Object.freeze(rows.map(r=>Object.freeze({...r})))]));
  state=Object.freeze({mode,label,version:state.version+1,codes:Object.freeze([...keys.keys()]),fingerprint:keys.size?keyFingerprint(keys):''});
  for(const f of subscribers)f(state);
  return state;
 };
 return {
  state:()=>state,
  keys:()=>{if(!keys.size)throw Error(noKeyMessage);return new Map(keys);},
  subscribe:f=>{subscribers.add(f);f(state);return ()=>subscribers.delete(f);},
  chooseCurrent(input){
   const next=normalizeKeySets(input);
   for(const [code,rows] of next)if(!rows.some(r=>types.includes(r.type)))next.delete(code);
   if(!next.size)throw Error('Đề đang soạn chưa có khóa trắc nghiệm để chấm.');
   return update('current','Đề đang soạn / bộ mã vừa trộn',next);
  },
  invalidateCurrent(){if(state.mode==='current')update('none','Đề đang soạn hoặc bộ mã đã đổi. Hãy chọn lại khóa.');},
  async loadArchives(files){
   const ticket=update('loading','Đang đọc khóa đã lưu…').version;
   try{
    if(files.length>20||files.reduce((n,f)=>n+f.size,0)>3_000_000)throw Error('Chọn tối đa 20 tệp, tổng dung lượng không quá 3 MB.');
    const inputs=await Promise.all(Array.from(files,async file=>({name:file.name,source:await file.text()})));
    if(ticket!==state.version)return false;
    const sets=mergeKeyArchives(inputs);
    update('archive','Tệp đã mở: '+inputs.map(x=>x.name).join(', '),sets);
    return true;
   }catch(error){
    if(ticket!==state.version)return false;
    update('none','Không nạp được khóa. Hãy chọn lại nguồn.');
    throw error;
   }
  }
 };
}
export const sharedKeySource=createKeySource();
export const invalidateCurrentKeySource=()=>sharedKeySource.invalidateCurrent();
export function describeKeySource(state){
 const codes=state.codes.length?' · Mã: '+state.codes.slice(0,16).join(', ')+(state.codes.length>16?'…':''):'';
 return 'Nguồn khóa: '+state.label+codes+(state.fingerprint?' · Dấu khóa: '+state.fingerprint:'');
}
export function mountKeySourcePicker(element,{getKeys,keySource=sharedKeySource,onChange}={}){
 element.innerHTML='<p data-key-status role="status"></p><div class="chs-actions"><button type="button" data-key-current>Dùng khóa đang soạn</button><button type="button" data-key-load>Mở khóa đã tải (CSV)</button><input type="file" accept=".csv,text/csv" multiple data-key-pick hidden aria-label="Tệp khóa đáp án CSV"><span role="status" data-key-notice></span></div>';
 const q=s=>element.querySelector(s),picker=q('[data-key-pick]'),notice=q('[data-key-notice]');
 keySource.subscribe(state=>{
  q('[data-key-status]').textContent=describeKeySource(state);notice.textContent='';
  q('[data-key-current]').setAttribute('aria-pressed',String(state.mode==='current'));
  onChange?.(state);
 });
 q('[data-key-current]').onclick=()=>{
  try{keySource.chooseCurrent(getKeys());}catch(error){notice.textContent=error.message;}
 };
 q('[data-key-load]').onclick=()=>picker.click();
 picker.onchange=async()=>{
  const files=[...picker.files];picker.value='';if(!files.length)return;
  try{await keySource.loadArchives(files);}catch(error){notice.textContent=error.message;}
 };
}
const normTN=x=>String(x??'').trim().toUpperCase();
function normDS(x){
 const s=String(x??'').normalize('NFC').trim().toLowerCase();
 if(['đ','d','đúng','true','1','t'].includes(s))return 'Đ';
 if(['s','sai','false','0','f'].includes(s))return 'S';
 return '';
}
function splitDS(x){
 const input=String(x??'').normalize('NFC').trim();
 if(/^[đds01tf]{4}$/iu.test(input))return [...input].map(normDS);
 const parts=input.split(/[\s,;|/]+/).filter(Boolean).map(normDS);
 return parts.length===4?parts:[];
}
function normNumeric(x,tex=false){
 let s=String(x??'').normalize('NFC').trim();
 if(tex){
  if(/^'[-+]/.test(s))s=s.slice(1); // Excel-safe archive may prefix signed TeX with an apostrophe.
  if(s.startsWith('$')&&s.endsWith('$'))s=s.slice(1,-1).trim();
  s=s.replace('{,}',',').replace('{.}', '.');
 }
 s=s.replace(/^−/,'-').replace(',','.');
 if(!/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(s))return null;
 const [i,d='']=s.replace(/^[+-]/,'').split('.');
 const n=(i.replace(/^0+(?=\d)/,'')||'0');
 const f=d.replace(/0+$/,'');
 return (s.startsWith('-')&&(n!=='0'||f)?'-':'')+n+(f?'.'+f:'');
}
function gradesOf(keys,answers,c){
 let tn=0,tln=0,ds=0;
 const notes=[], byType={TN:new Map(),DS:new Map(),TLN:new Map()};
 for(const k of keys){
  if(!byType[k.type])continue;
  const part=Number(k.partNumber);
  if(!Number.isSafeInteger(part)||part<1||byType[k.type].has(part))throw Error('Khóa đáp án có số câu lỗi hoặc trùng trong phần '+k.type+'.');
  byType[k.type].set(part,k.answer);
 }
 for(const type of types){
  const nums=byType[type];
  if(nums.size!==c[type]||Array.from({length:c[type]},(_,i)=>i+1).some(n=>!nums.has(n)))throw Error('Cấu hình phiếu không khớp số câu '+type+' của khóa đáp án.');
 }
 for(let i=1;i<=c.TN;i++){
  const ex=normTN(byType.TN.get(i)), got=normTN(answers['TN'+i]);
  if(!/^[ABCD]$/.test(ex)){notes.push('TN'+i+': thiếu đáp án chuẩn');continue}
  if(got&&!/^[ABCD]$/.test(got)){notes.push('TN'+i+': đáp án không hợp lệ');continue}
  if(got===ex)tn++;
 }
 for(let i=1;i<=c.DS;i++){
  const expected=splitDS(byType.DS.get(i));
  if(expected.length!==4||expected.some(x=>!x)){notes.push('DS'+i+': thiếu đáp án chuẩn');continue}
  const got=letters.map(ch=>{
   const code='DS'+i+ch,s=String(answers[code]??'').trim(),n=normDS(s);
   if(s&&!n)notes.push(code+': đáp án không hợp lệ');
   return n;
  });
  const correct=got.filter((x,i)=>x===expected[i]).length;
  ds+=[0,10,25,50,100][correct];
 }
 for(let i=1;i<=c.TLN;i++){
  const expected=normNumeric(byType.TLN.get(i),true),raw=String(answers['TLN'+i]??'').trim(),got=normNumeric(raw);
  if(expected===null){notes.push('TLN'+i+': đáp án chuẩn không phải số thập phân');continue}
  if(raw&&got===null){notes.push('TLN'+i+': câu trả lời cần đối chiếu');continue;}
  if(got===expected)tln++;
 }
 const points={tn:25*tn,ds,tln:50*tln};
 return {points,total:notes.length?null:points.tn+points.ds+points.tln,notes};
}
export function gradeSheetCSV(source,keys,counts){
 const c=normalizeCounts(counts), columns=sheetHeaders(c), sets=normalizeKeySets(keys), data=parseResponseCSV(source);
 if(!sets.size)throw Error('Chưa có đáp án đề gốc hoặc mã đề đã tạo.');
 if(!data.length)throw Error('CSV chưa có dòng cột.');
 const header=data.shift().map(h=>h.trim().toLowerCase());
 if(new Set(header).size!==header.length)throw Error('CSV có cột trùng tên.');
 const indexes=columns.map(h=>header.indexOf(h.toLowerCase()));
 const missing=columns.filter((_,i)=>indexes[i]<0);
 if(missing.length)throw Error('Thiếu cột: '+missing.slice(0,7).join(', ')+'. Hãy dùng tệp mẫu CSV.');
 return data.map((row,pos)=>{
  const answers=Object.fromEntries(columns.map((h,i)=>[h,row[indexes[i]]??'']));
  const rawCode=parseCode(answers.code);
  const code=rawCode;
  const record={line:pos+2, name:answers.name,student_id:answers.student_id,className:answers.class,code};
  if(row.length!==header.length)return {...record,total:null,notes:['Số ô khác tiêu đề. Kiểm tra dấu phân tách và ngoặc kép.']};
  if(!code)return {...record,total:null,notes:['Thiếu mã đề; điền đúng mã trên phiếu (Gốc nếu dùng đề gốc).']};
  if(!sets.has(code))return {...record,total:null,notes:['Mã đề không có trong nguồn khóa đã chọn.']};
  try{return {...record,...gradesOf(sets.get(code),answers,c)}}
  catch(e){return {...record,total:null,notes:[e.message]}}
 });
}
const score=n=>n===null||n===undefined?'':(n/100).toFixed(2);
const resultCSV=(records,keyLabel)=>sheetCSV([['name','student_id','class','code','TN','DS','TLN','total','notes','key_source'],
 ...records.map(r=>[r.name,r.student_id,r.className,r.code,score(r.points?.tn),score(r.points?.ds),score(r.points?.tln),score(r.total),r.notes.join(' · '),keyLabel])]);

const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const indexed=(n,f)=>Array.from({length:n},(_,i)=>f(i+1)).join('');
const bubbles=palette=>palette.map(s=>'<span class="chs-bubble">'+s+'</span>').join('');
export function sheetHTML(counts,{title='PHIẾU TRẢ LỜI',school='',subject='Toán',code=''}={}){
 const c=normalizeCounts(counts);
 const metadata=[['Họ và tên','big'],['Lớp',''],['Số báo danh','big'],['Mã đề',''],['Phòng thi',''],['Ngày','']].map(([label,st])=>'<div class="chs-box '+st+'"><span>'+label+'</span><strong>'+(label==='Mã đề'?esc(code):'')+'</strong></div>').join('');
 const first=c.TN?'<section class="chs-part"><h3><span>I</span> Trắc nghiệm nhiều lựa chọn</h3><p>Chọn một phương án cho mỗi câu.</p><div class="chs-tn-grid">'+indexed(c.TN,i=>'<div class="chs-answer"><b>'+String(i).padStart(2,'0')+'</b>'+bubbles(['A','B','C','D'])+'</div>')+'</div></section>':'';
 const second=c.DS?'<section class="chs-part"><h3><span>II</span> Trắc nghiệm đúng / sai</h3><p>Đánh dấu Đ hoặc S ở từng ý a, b, c, d.</p><div class="chs-ds-grid">'+indexed(c.DS,i=>'<div class="chs-ds-card"><b>Câu '+i+'</b><div>'+letters.map(ch=>'<div class="chs-answer"><small>'+ch+')</small>'+bubbles(['Đ','S'])+'</div>').join('')+'</div></div>')+'</div></section>':'';
 const third=c.TLN?'<section class="chs-part"><h3><span>III</span> Trả lời ngắn</h3><p>Ghi đáp án vào dòng trống, kể cả dấu âm hoặc dấu thập phân nếu có.</p><div class="chs-tln-grid">'+indexed(c.TLN,i=>'<div class="chs-tln"><b>Câu '+i+'</b><span></span></div>')+'</div></section>':'';
 return '<article class="chs-paper" aria-label="Bản xem trước phiếu"><header><div><small>'+esc(school||'CHDTEX · HỌC LIỆU CHD')+'</small><h2>'+esc(title||'PHIẾU TRẢ LỜI')+'</h2><p>Môn: '+esc(subject||'Toán')+'</p></div><span class="chs-tag">CHD<span> / </span>TEX</span></header><div class="chs-candidate">'+metadata+'</div>'+first+second+third+(!first&&!second&&!third?'<p>Chưa chọn phần câu hỏi nào.</p>':'')+'<footer><span>Học sinh kiểm tra họ tên và mã đề trước khi nộp phiếu.</span><span>ChdTex · Phiếu chấm tay</span></footer></article>';
}
export function mountSheet(container,{getKeys=()=>[],download,keySource=sharedKeySource}={}){
 const doc=container.ownerDocument, browser=doc.defaultView;
 const save=download??((content,name,type)=>{
  const url=browser.URL.createObjectURL(new browser.Blob([content],{type})),a=doc.createElement('a');a.href=url;a.download=name;a.click();browser.setTimeout(()=>browser.URL.revokeObjectURL(url),5000);
 });
 container.classList.add('chs-studio');
 container.innerHTML='<div class="chs-settings"><div class="chs-kicker">THIẾT KẾ PHIẾU</div><h2>Phiếu theo cấu trúc đề</h2><p>Mặc định 12 trắc nghiệm, 4 đúng/sai và 6 câu trả lời ngắn. In A4 hoặc lưu PDF; không nhận dạng ảnh phiếu.</p><div class="chs-form"><label>Tiêu đề<input data-s="title" value="PHIẾU TRẢ LỜI" maxlength="85"></label><label>Trường / đơn vị<input data-s="school" maxlength="85" placeholder="Không bắt buộc"></label><label>Môn học<input data-s="subject" value="Toán" maxlength="50"></label><label>Mã đề in sẵn<input data-s="code" maxlength="15" placeholder="Để học sinh điền"></label><label>Số câu trắc nghiệm<input data-s="TN" type="number" value="12" min="0" max="'+LIMITS.TN+'"></label><label>Số câu đúng/sai<input data-s="DS" type="number" value="4" min="0" max="'+LIMITS.DS+'"></label><label>Số câu trả lời ngắn<input data-s="TLN" type="number" value="6" min="0" max="'+LIMITS.TLN+'"></label><div class="chs-file"><span>Nhập câu trả lời CSV</span><input type="file" accept=".csv,text/csv" data-pick hidden aria-label="Tệp câu trả lời CSV"><button type="button" data-op="pick">Chọn CSV…</button></div></div><div class="chs-actions"><button class="primary" type="button" data-op="print">In phiếu / lưu PDF</button><button type="button" data-op="counts">Lấy số câu theo đề</button><button type="button" data-op="template">Tải mẫu CSV</button><button type="button" data-op="keys">Tải khóa đáp án CSV</button><button type="button" data-op="scores" hidden>Tải bảng điểm</button></div><p class="chs-note">Trước khi chấm, chọn khóa đúng đợt. Có thể mở CSV khóa của phiếu hoặc các tệp chdtex-dapan.csv đã giải nén từ ZIP. Luôn điền mã đề trên phiếu (Gốc nếu dùng đề gốc); 101, 102… có thể trùng giữa các lần trộn. TN 0,25/câu; Đ/S 0 / 0,10 / 0,25 / 0,50 / 1,00 điểm tương ứng 0–4 ý đúng; TLN 0,50/câu, đối chiếu số thập phân chính xác. Ô trống được tính sai; dòng thiếu khóa hoặc có dữ liệu chưa nhận diện sẽ cần kiểm tra. Dữ liệu CSV xử lý tại máy và không lưu vào dự án.</p><div class="chs-key-source"></div><div class="chs-status" role="status" aria-live="polite"></div><div class="chs-results"></div></div><div class="chs-preview"></div>';
 const q=s=>container.querySelector(s),fields=Object.fromEntries([...container.querySelectorAll('[data-s]')].map(f=>[f.dataset.s,f]));
 const preview=q('.chs-preview'),status=q('.chs-status'),grid=q('.chs-results'),pick=q('[data-pick]'),scoreBtn=q('[data-op=scores]');
 const settings=()=>Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,v.value]));
 const current=()=>normalizeCounts(settings());
 const redraw=()=>preview.innerHTML=sheetHTML(current(),settings());
 let records=[], resultKey='', responseTicket=0;
 const activeKeys=()=>keySource.state().mode==='none'?normalizeKeySets(getKeys()):keySource.keys();
 function resetResults(){records=[];resultKey='';grid.replaceChildren();scoreBtn.hidden=true;}
 mountKeySourcePicker(q('.chs-key-source'),{getKeys,keySource,onChange:()=>{responseTicket++;resetResults();status.textContent='';}});
 function showResults(){
  scoreBtn.hidden=!records.length;
  if(!records.length)return;
  const cols=['Tên','Số báo danh','Mã đề','Điểm','Ghi chú'];
  grid.innerHTML='<table><thead><tr>'+cols.map(h=>'<th scope="col">'+h+'</th>').join('')+'</tr></thead><tbody>'+records.slice(0,30).map(r=>'<tr><td>'+esc(r.name||'Dòng '+r.line)+'</td><td>'+esc(r.student_id)+'</td><td>'+esc(r.code)+'</td><td>'+(r.total===null?'Cần xem':score(r.total))+'</td><td>'+esc(r.notes.join(' · '))+'</td></tr>').join('')+'</tbody></table>';
 }
 container.addEventListener('input',e=>{if(e.target.dataset.s){if(types.includes(e.target.dataset.s)){responseTicket++;resetResults();status.textContent='';}redraw()}});
 container.addEventListener('click',e=>{
  const op=e.target.closest('[data-op]')?.dataset.op;if(!op)return;
  try{
   if(op==='print'){if(!Object.values(current()).some(Boolean))throw Error('Chọn ít nhất một phần trước khi in.');browser.print()}
   else if(op==='pick'){keySource.keys();pick.click();}
   else if(op==='template'){const headers=sheetHeaders(current());save(sheetCSV([headers,headers.map(h=>h==='code'?fields.code.value:'')]),'chdtex-mau-tra-loi.csv',MIME);status.textContent='Điền câu trả lời theo tên cột rồi mở lại CSV. Trắc nghiệm: A–D; đúng/sai: Đ hoặc S.';}
   else if(op==='scores'){if(records.length)save(resultCSV(records,resultKey),'chdtex-bang-diem.csv',MIME)}
   else{
    const sets=normalizeKeySets(activeKeys());
    if(!sets.size)throw Error('Chưa có khóa đáp án theo đề.');
    if(op==='keys'){
     const rows=[['Mã đề','Dạng','Câu trong phần','Đáp án']];
     for(const [code,keys] of sets)for(const k of keys)if(types.includes(k.type))rows.push([code,k.type,k.partNumber,k.answer]);
     save(sheetCSV(rows),'chdtex-khoa-dap-an.csv',MIME);status.textContent='Đã tải khóa đáp án. Chỉ dùng cho giáo viên.';
    }else if(op==='counts'){
     const code=parseCode(fields.code.value), key=code? sets.get(code) : (sets.get('Gốc')??sets.values().next().value);
     if(!key)throw Error('Không tìm thấy mã đề đang điền. Xóa mã để lấy cấu trúc đề gốc.');
     const counts=Object.fromEntries(types.map(t=>[t,key.filter(x=>x.type===t).length]));
     if(types.some(t=>counts[t]>LIMITS[t]))throw Error('Đề vượt số câu tối đa của phiếu.');
     for(const t of types)fields[t].value=counts[t];
     resetResults();redraw();status.textContent='Đã lấy số câu từ khóa đáp án.';
    }
   }
  }catch(error){status.textContent=error.message}
 });
 pick.addEventListener('change',async()=>{
  const file=pick.files[0];pick.value='';if(!file)return;
  const c=current(),source=keySource.state(),ticket=++responseTicket;resetResults();
  try{
   if(file.size>1_500_000)throw Error('CSV vượt quá 1,5 MB.');
   const keys=keySource.keys(),csv=await file.text();
   if(ticket!==responseTicket||source.version!==keySource.state().version)return;
   records=gradeSheetCSV(csv,keys,c);resultKey=source.label+' · Dấu khóa: '+source.fingerprint;showResults();
   status.textContent=records.length?'Đã xử lý '+records.length+' dòng; '+records.filter(r=>r.total===null).length+' dòng cần đối chiếu. '+describeKeySource(source)+'.'+(records.length>30?' Xem 30 dòng đầu; tải CSV để xem toàn bộ.':''):'Chưa có dòng trả lời trong CSV.';
  }catch(error){if(ticket===responseTicket)status.textContent=error.message}
 });
 redraw();
}

