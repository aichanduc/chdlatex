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

test('conflicting tables do not mark a false key and a part-less key cannot cross duplicate numbers',()=>{
 const table=v=>({table:[['Câu','1'].map(x=>[[{text:x}]]),['Đáp án',v].map(x=>[[{text:x}]])]});
 const q=[p('Câu 1. [MC] Chọn.'),p('A. Một'),p('B. Hai'),p('C. Ba'),p('D. Bốn')];
 const section=p('PHẦN I. Trắc nghiệm');
 const conflict=convertWordExam([section,...q,p('BẢNG ĐÁP ÁN PHẦN I'),table('A'),table('B')]);
 assert.doesNotMatch(conflict.tex,/\\True/);
 assert.match(conflict.warnings.join('\n'),/Phần I.*Câu 1.*mâu thuẫn: A \/ B/);
 const same=convertWordExam([section,...q,p('BẢNG ĐÁP ÁN PHẦN I'),table('A'),table('A')]);
 assert.match(same.tex,/\\True Một/);
 const ambiguous=convertWordExam([section,...q,p('PHẦN IV. Khác'),...q,p('BẢNG ĐÁP ÁN'),table('A')]);
 assert.doesNotMatch(ambiguous.tex,/\\True/);
 assert.equal(ambiguous.warnings.filter(w=>w.includes('không ghi phần')).length,2);
 const own=convertWordExam([section,...q,p('Đáp án: C'),p('BẢNG ĐÁP ÁN PHẦN I'),table('A'),table('B')]);
 assert.match(own.tex,/\\True Ba/);assert.match(own.warnings.join('\n'),/mâu thuẫn/);
});

test('numeric Word Equation answers survive both line and table, nonnumeric ones warn',()=>{
 const q=p('Câu 1. [SA] Tính.');
 const value={p:[{text:'Đáp án: '},{math:'−1,5'}]};
 const r=convertWordExam([q,value]);
 assert.match(r.tex,/\\shortans\[oly\]\{-1,5\}/);
 const table={table:[[[[{text:'Câu'}]],[[{text:'1'}]]],[[[{text:'Đáp án'}]],[[{math:'10'}]]]]};
 assert.match(convertWordExam([q,p('BẢNG ĐÁP ÁN'),table]).tex,/\\shortans\[oly\]\{10\}/);
 const other=convertWordExam([q,{p:[{text:'Đáp án: '},{math:t`\frac{1}{2}`}]}]);
 assert.doesNotMatch(other.tex,/¤|\\shortans/);assert.match(other.warnings.join('\n'),/chứa công thức/);
});

test('matching rejects the entire key rather than discarding an invalid pair',()=>{
 const q=['Câu 1. [MATCH] Ghép nối.','Cột A:','1. Cây','2. Trời','Cột B:','A. Lam','B. Lục'].map(p);
 const r=convertWordExam([...q,p('Đáp án: 1-B, 2-A, 3-?')]);
 assert.doesNotMatch(r.tex,/\\match|\\with/);
 assert.match(r.warnings.join('\n'),/không tự đoán/);
});
