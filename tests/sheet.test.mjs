import assert from 'node:assert/strict';
import test from 'node:test';
import {gradeSheetCSV,normalizeCounts,parseResponseCSV,parseSheetKeys,sheetCSV,sheetHeaders,sheetHTML} from '../modules/sheet.mjs';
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
