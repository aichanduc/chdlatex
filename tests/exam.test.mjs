import assert from 'node:assert/strict';
import {test} from 'node:test';
import {parseExam,classifyQuestion,examMatrix,makeVariant,keysCSV,findDuplicateQuestions,normalizeForDuplicates} from '../modules/exam.mjs';

const mc=(stem,id='2D1N1-1',sol='Tính trực tiếp.')=>String.raw`\begin{ex}%[${id}]
${stem}
\choice {Bốn} {\True Năm} {Sáu} {Bảy}
\loigiai{${sol}}
\end{ex}`;
const ds=String.raw`\begin{ex}%[2D1V2-1]
Phân tích số.
\choiceTF{\True Mệnh đề một}{Mệnh đề hai}{\True Mệnh đề ba}{Mệnh đề bốn}
\loigiai{Có bốn mệnh đề.}
\end{ex}`;
const sa=String.raw`\begin{ex}%[2D1C1-1]
Tính $a$.
\shortans[oly]{\frac{2}{3}}
\end{ex}`;
const tl=String.raw`\begin{bt}%[2D1H5-1]
Tính $x$.
\loigiai{Ta có $x=\sqrt{1}$.}
\end{bt}`;
const fixture=[String.raw`\documentclass{article}
\begin{document}
% \begin{ex} không phải câu
\begin{verbatim}
\begin{ex}\choice{}{}{}{}\end{ex}
\end{verbatim}
\newcommand{\mau}{\begin{ex}Không tính\end{ex}}
\verb|\begin{ex}\end{ex}|
\section{Phần I}`,
mc('Số thứ nhất.'),mc('Số thứ hai.','2D1N1-2'),
String.raw`\section{Phần II}`,ds,sa,tl,String.raw`\end{document}`].join('\n');
test('lexically reads proper blocks, comments, braces, wrapper, classifications',()=>{
 const p=parseExam(fixture);
 assert.deepEqual(p.diagnostics,[]);
 assert.deepEqual(p.questions.map(x=>x.type),['TN','TN','DS','TLN','TL']);
 assert.deepEqual(p.questions.map(x=>x.answer),['B','B','ĐSĐS',String.raw`\frac{2}{3}`,null]);
 assert.deepEqual(p.questions.map(x=>x.level),['NB','NB','VD','VDC','TH']);
 assert.equal(p.questions[0].stem,'%[2D1N1-1]\nSố thứ nhất.');
 assert.equal(classifyQuestion(sa).type,'TLN');
});
test('matrix identifies repeated stems independently of distinct comment IDs',()=>{
 const p=examMatrix(fixture+'\n'+mc('Số thứ nhất.','2D1N1-6'));
 assert.deepEqual(p.byType,{TN:3,DS:1,TLN:1,TL:1});
 assert.deepEqual(p.byLevel,{NB:3,TH:1,VD:1,VDC:1,unknown:0});
 assert.equal(p.rows.find(x=>x.type==='TN').count,3);
 assert.equal(p.duplicates.length,1);
 assert.equal(p.duplicates[0].length,2);
 assert.notEqual(normalizeForDuplicates(String.raw`$\Delta$`),normalizeForDuplicates(String.raw`$\delta$`));
 assert.equal(findDuplicateQuestions(fixture).length,0);
});
test('variants have stable seeds and recompute answer keys from permuted source',()=>{
 const revised=new Set();
 for(let seed=100;seed<116;seed++){
   const v=makeVariant(fixture,{seed});
   assert.deepEqual(v,makeVariant(fixture,{seed}));
   revised.add(v.tex);
   const qs=parseExam(v.tex).questions;
   assert.deepEqual(v.keys.map(x=>x.answer),qs.map(x=>x.answer??''));
   assert.deepEqual(qs.find(x=>x.type==='DS').options.map(x=>x.tex),parseExam(ds).questions[0].options.map(x=>x.tex));
   assert.match(v.tex,/\\section\{Phần II\}/u);
   assert.ok(v.tex.endsWith(String.raw`\end{document}`));
 }
 assert.ok(revised.size>2);
 assert.equal(makeVariant(fixture,{shuffleQuestions:false,shuffleChoices:false}).tex,fixture);
});
test('explicit locks, choice-text dependencies and solution answer letters stay fixed',()=>{
 const locked=mc('Giữ nguyên.').replace('%[2D1N1-1]','%[2D1N1-1] %[giuy]');
 const sensitive=mc('Nội dung.').replace('Sáu','Cả A và B đều đúng');
 const explained=mc('Khác.','2D1N1-4','Chọn B.');
 for(const value of [locked,sensitive,explained]){
   const q=parseExam(value).questions[0];
   assert.ok(!q.choiceSafe||q.locked);
   assert.equal(makeVariant(value,{seed:133}).tex,value);
 }
});
test('preceding ID follows question when an entire question moves',()=>{
 const a='%[2D1N1-7]\n'+mc('A stem').replace('%[2D1N1-1]','');
 const b='%[2D1N1-8]\n'+mc('B stem').replace('%[2D1N1-1]','');
 for(let seed=0;seed<12;seed++){
   const p=parseExam(makeVariant(a+'\n'+b,{seed}).tex);
   assert.equal(p.questions.find(q=>q.stem==='A stem').id,'2D1N1-7');
   assert.equal(p.questions.find(q=>q.stem==='B stem').id,'2D1N1-8');
 }
});
test('malformed questions produce diagnostics, no silently invented keys',()=>{
 const malformed=String.raw`\begin{ex}\choice {thiếu}\end{ex}`;
 assert.equal(parseExam(malformed).diagnostics[0].severity,'warning');
 assert.equal(makeVariant(malformed).keys[0].answer,'');
 const unclosed=String.raw`\begin{ex} Thiếu dấu kết thúc`;
 assert.equal(parseExam(unclosed).diagnostics[0].severity,'error');
 assert.throws(()=>makeVariant(unclosed),/sửa cấu trúc/u);
 const multi=mc('Lỗi.').replace('{Sáu}',String.raw`{\True Sáu}`);
 assert.equal(parseExam(multi).questions[0].answer,null);
});
test('handles comments, escaped percents and balanced multiline option arguments',()=>{
 const x=String.raw`\begin{ex}
  Tăng 50\%, và công thức $x=\frac{1}{2}$.
  \choice
  {% đóng } giả
  \True Năm}
  {Bốn}
  {\textbf{Sáu}}
  {\verb|}| Bảy}
  \loigiai{\textbf{Bước 1} và $\sqrt{25}$.}
\end{ex}`;
 const p=parseExam(x);
 assert.equal(p.questions[0].answer,'A');
 assert.match(p.questions[0].stem,/50\\%/u);
 assert.equal(p.diagnostics.length,0);
 assert.equal(p.questions[0].options.length,4);
});
test('CSV retains signed numeric answers and neutralizes spreadsheet formulas',()=>{
 const csv=keysCSV([{seed:'101',number:1,partNumber:1,type:'TLN',id:'=SUM(1,2)',answer:'-3.5'}]);
 assert.ok(csv.startsWith('\uFEFF'));
 assert.ok(csv.includes('"101"'));
 assert.ok(csv.includes('"\'=SUM(1,2)"'));
 assert.ok(csv.includes('"-3.5"'));
});

test('locks answer shuffling when the solution names a styled option',()=>{
 const source=String.raw`\begin{ex}
 Which?
 \choice{\True correct}{two}{three}{four}
 \loigiai{Chọn \textbf{A}.}
 \end{ex}`;
 const variant=makeVariant(source,{seed:'x',shuffleQuestions:false});
 assert.equal(variant.keys[0].answer,'A');
 assert.equal(variant.tex,source);
 assert.ok(variant.warnings.length);
});
