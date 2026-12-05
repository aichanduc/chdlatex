import {keysCSV,makeVariant} from '../modules/exam.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import {createKeySource,describeKeySource,gradeSheetCSV,normalizeCounts,parseResponseCSV,parseSheetKeys,sheetCSV,sheetHeaders,sheetHTML} from '../modules/sheet.mjs';
const c={TN:1,DS:1,TLN:1};
const k=[{type:'TN',partNumber:1,answer:'B'},{type:'DS',partNumber:1,answer:'ĐSĐS'},{type:'TLN',partNumber:1,answer:'-2{,}5'}];
function response(fields={}){
 const head=sheetHeaders(c);
 const row={name:'An, "Lê"',student_id:'00009',class:'12A1',code:'101',TN1:'b',DS1a:'đ',DS1b:'S',DS1c:'đúng',DS1d:'sai',TLN1:'−2,500',...fields};
 return sheetCSV([head,head.map(h=>row[h]??'')]);
}
test('defaults, caps, metadata and custom HTML escaping',()=>{
 assert.deepEqual(normalizeCounts({TN:800,DS:-4,TLN:''}),{TN:60,DS:0,TLN:6});
 assert.equal(sheetHeaders().length,38);
 const html=sheetHTML({TN:0,DS:0,TLN:2},{title:'<script>',school:'A & "B"'});
 assert.match(html,/&lt;script&gt;/);
 assert.match(html,/A &amp; &quot;B&quot;/);
 assert.doesNotMatch(html,/<script>|Đánh dấu Đ/);
 assert.equal((html.match(/chs-tln"/g)||[]).length,2);
});
test('parses CSV with escaped quotes, commas, locale delimiters and multi-line text',()=>{
 assert.deepEqual(parseResponseCSV('\uFEFF"a","b"\r\n"x,\n""y""","-2,5"\r\n'),[['a','b'],['x,\n"y"','-2,5']]);
 assert.deepEqual(parseResponseCSV('"a";"b"\n"c";"-2,5"'),[['a','b'],['c','-2,5']]);
 assert.throws(()=>parseResponseCSV('"test'),/thiếu/);
 assert.throws(()=>parseResponseCSV('col\n"test"oops'),/ký tự/);
 assert.throws(()=>parseResponseCSV('col\nte"st"'),/không hợp lệ/);
 assert.match(sheetCSV([['=1+1','-12.1']]),/"'=1\+1","-12\.1"/);
});
test('selects the exact variant code and compares normalized math answers',()=>{
 const [r]=gradeSheetCSV(response(),[{code:'102',keys:k.map(v=>({...v,answer:'X'}))},{code:'101',keys:k}],c);
 assert.equal(r.total,175);
 assert.deepEqual(r.points,{tn:25,ds:100,tln:50});
 assert.equal(r.name,'An, "Lê"');
 assert.equal(r.student_id,'00009');
});
test('scores partial T/F and unchecked blanks; no total for unrecognized inputs',()=>{
 const set=[{code:'101',keys:k}];
 assert.equal(gradeSheetCSV(response({TN1:'',DS1a:'S',DS1b:'',TLN1:'-3'}),set,c)[0].total,25);
 for(const field of [{TN1:'E'},{DS1b:'Undecided'},{TLN1:'-5/2'},{code:'102'}]){
   const [r]=gradeSheetCSV(response(field),set,c);
   assert.equal(r.total,null);assert.ok(r.notes.length);
 }
});
test('rejects structural mismatches, missing columns, incomplete rows and duplicate codes',()=>{
 const [mismatch]=gradeSheetCSV(response(),[{code:'101',keys:k.slice(0,2)}],c);
 assert.equal(mismatch.total,null);assert.match(mismatch.notes[0],/không khớp/);
 const [r]=gradeSheetCSV(response().replace(/,"−2,500"\r\n/,'\r\n'),[{code:'101',keys:k}],c);
 assert.equal(r.total,null);assert.match(r.notes[0],/Số ô/);
 assert.throws(()=>gradeSheetCSV('name,code\nA,101',k,c),/Thiếu cột/);
 assert.throws(()=>gradeSheetCSV(response(),[{code:'101',keys:k},{code:'101',keys:k}],c),/trùng mã/);
});

test('archived answer-key CSV disambiguates earlier batches with reused variant codes',()=>{
 const head=['Mã đề','Dạng','Câu trong phần','Đáp án'];
 const rows=k.map(({type,partNumber,answer})=>['101',type,partNumber,answer]);
 const archive=parseSheetKeys(sheetCSV([head,...rows]));
 assert.equal(gradeSheetCSV(response(),archive,c)[0].total,175);
 assert.throws(()=>parseSheetKeys(sheetCSV([head,...rows,rows[0]])),/trùng câu/);
 assert.throws(()=>parseSheetKeys(response()),/Không đúng mẫu/);
});

test('uses six-column makeVariant export from a ZIP member without dropping section positions',()=>{
 const docs=String.raw`\begin{ex}
Khẳng định nào đúng?
\choice{\True Một}{Hai}{Ba}{Bốn}
\end{ex}
\begin{ex}
Đúng hay sai?
\choiceTF{\True A}{B}{\True C}{D}
\end{ex}
\begin{ex}
Điền số.
\shortans{-2{,}5}
\end{ex}
\begin{bt}
Câu tự luận không chấm trên phiếu.
\end{bt}`;
 const {keys}=makeVariant(docs,{seed:'zip',shuffleChoices:false,shuffleQuestions:false});
 const keyCSV=keysCSV(keys.map(key=>({...key,seed:'101'})));
 const imported=parseSheetKeys(keyCSV);
 assert.equal(imported.size,1);
 assert.equal(imported.get('101').length,3);
 const [r]=gradeSheetCSV(response({TN1:'A'}),imported,c);
 assert.equal(r.total,175);
 const v=String.fromCharCode(0xfeff)+'"Mã đề","Câu","Câu trong phần","Dạng","ID","Đáp án"\n"101","1","1","TN","a","A"\n"101","1","1","DS","b","SSSS"';
 assert.throws(()=>parseSheetKeys(v),/trùng số câu/);
 assert.throws(()=>parseSheetKeys(sheetCSV([['Mã đề','Dạng','Câu trong phần','Đáp án'],['102','TN',2,'C']])),/thiếu số thứ tự/);
});
const keyFile=(name,code='101',keys=k)=>({
 name,size:300,text:async()=>sheetCSV([
 ['Mã đề','Dạng','Câu trong phần','Đáp án'],
 ...keys.map(({type,partNumber,answer})=>[code,type,partNumber,answer])
 ])
});
test('source is deliberate, archived snapshots never mix with the current batch',async()=>{
 const store=createKeySource(),events=[];
 store.subscribe(s=>events.push(s.mode));
 assert.throws(()=>store.keys(),/Chưa chọn nguồn khóa/);
 const current=[{code:'101',keys:[{...k[0],answer:'A'},...k.slice(1)]}];
 store.chooseCurrent(current);
 assert.equal(gradeSheetCSV(response(),store.keys(),c)[0].total,150);
 await store.loadArchives([keyFile('dot-cu.csv')]);
 assert.equal(store.state().mode,'archive');
 assert.match(describeKeySource(store.state()),/dot-cu\.csv.*101/);
 assert.equal(gradeSheetCSV(response(),store.keys(),c)[0].total,175);
 assert.equal(gradeSheetCSV(response({code:''}),store.keys(),c)[0].total,null);
 assert.equal(gradeSheetCSV(response({code:'999'}),store.keys(),c)[0].total,null);
 store.invalidateCurrent();
 assert.equal(store.state().mode,'archive');
 store.chooseCurrent(current);
 store.invalidateCurrent();
 assert.throws(()=>store.keys(),/Chưa chọn nguồn khóa/);
 assert.deepEqual(events,['none','current','loading','archive','current','none']);
});
test('archives accept disjoint codes and refuse two files declaring the same code',async()=>{
 const store=createKeySource();
 await store.loadArchives([keyFile('a.csv'),keyFile('b.csv','102')]);
 assert.deepEqual(store.state().codes,['101','102']);
 await assert.rejects(store.loadArchives([keyFile('a.csv'),keyFile('other.csv')]),/101 bị trùng.*a\.csv.*other\.csv/);
 assert.throws(()=>store.keys(),/Chưa chọn nguồn khóa/);
});
test('an in-flight archive read cannot replace a newer explicit key choice',async()=>{
 const store=createKeySource();
 const file=keyFile('a.csv');
 let resolve;const promise=new Promise(r=>resolve=r);
 const older=store.loadArchives([{...file,text:()=>promise}]);
 store.chooseCurrent([{code:'Gốc',keys:k}]);
 resolve(await file.text());
 assert.equal(await older,false);
 assert.deepEqual(store.state().codes,['Gốc']);
});

