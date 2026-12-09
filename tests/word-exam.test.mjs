import test from 'node:test';
import assert from 'node:assert/strict';
import {convertWordExam} from '../modules/word-exam.mjs';
const t=String.raw;
const p=s=>({p:[{text:s}]});
test('copies marked answers, answer table, group and explicit short answer',()=>{
 const d=convertWordExam([p('[HƯỚNG DẪN]'),p('Câu 9. hướng dẫn'),p('[HẾT HƯỚNG DẪN]'),p('PHẦN I. Trắc nghiệm'),p('Câu 1. [L10 | Toán | C | D | NB] Tính?'),
 {p:[{text:'A. 1\t'},{text:'B.',mark:true},{text:' 2\tC. 3\tD. 4'}]},
 p('Câu 2. Dữ kiện chung'),p('Câu 2.1. [SA] Tính?'),p('Đáp án: 2,4'),p('Câu 2.2. [TF] Xét đúng sai.'),p('a) Một'),p('b) Hai'),p('c) Ba'),p('d) Bốn'),p('Đáp án: ĐSĐS'),
 p('BẢNG ĐÁP ÁN PHẦN I'),{table:[['Câu','1'].map(x=>[[{text:x}]]),['Đáp án','B'].map(x=>[[{text:x}]])]}]);
 assert.equal(d.counts.MC,1);assert.equal(d.counts.GROUP,1);assert.equal(d.counts.SA,1);assert.equal(d.counts.TF,1);
 assert.deepEqual(d.warnings,[]);
 assert.match(d.tex,/\\choice\n\{1\}\n\{\\True 2\}/);
 assert.ok(d.tex.includes(t`\sochc{2}`));
 assert.ok(d.tex.includes(t`\shortans[oly]{2,4}`));
 assert.ok(d.tex.includes(t`{\True Ba}`));
 assert.doesNotMatch(d.tex,/hướng dẫn|L10/);
});
test('explicit matching keeps distractors; unknown keys and conflicting MC are not invented',()=>{
 const q=[p('Câu 1. [MATCH] Ghép nối.'),p('Cột A:'),p('1. Cây'),p('2. Trời'),p('Cột B:'),p('A. Xanh lam'),p('B. Xanh lá'),p('C. Đỏ')];
 const r=convertWordExam([...q,p('Đáp án: 1-B, 2-A'),p('Câu 2. [MC] Hai dấu.'),p('*A. 1'),p('*B. 2'),p('C. 3'),p('D. 4')]);
 assert.match(r.tex,/\\match\n\{Cây\}\n\{Trời\}\n\\with\n\[2\]\{Xanh lam\}\n\[1\]\{Xanh lá\}\n\{Đỏ\}/);
 assert.equal(r.warnings.length,1);
 assert.doesNotMatch(r.tex,/\\True/);
 const un=convertWordExam(q);
 assert.match(un.warnings[0],/không tự đoán/);
 assert.doesNotMatch(un.tex,/\\match/);
});

test('unkeyed true/false items are not turned into four false answers',()=>{
 const q=[p('Câu 1. [TF] Xét đúng sai.'),p('a) Một'),p('b) Hai'),p('c) Ba'),p('d) Bốn')];
 const unknown=convertWordExam(q);
 assert.doesNotMatch(unknown.tex,/\\choiceTF/);
 assert.equal(unknown.warnings.length,1);
 const explicit=convertWordExam([...q,p('Đáp án: SSSS')]);
 assert.match(explicit.tex,/\\choiceTF/);assert.doesNotMatch(explicit.tex,/\\True/);
});
