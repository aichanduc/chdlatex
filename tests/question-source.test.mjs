import {test} from 'node:test';
import assert from 'node:assert/strict';
import {questionSource,variantProjectSupported} from '../modules/question-source.mjs';
import {makeVariant} from '../modules/exam.mjs';
const body=String.raw`\begin{ex} Một câu \choice{\True 1}{2}{3}{4}\end{ex}`;
test('literal input reads separate body but leaves root TeX unchanged',()=>{
 const files={'de/main.tex':String.raw`\documentclass{article}\begin{document}\input{than-de}\end{document}`,'de/than-de.tex':body};
 const path=questionSource(files,'de/main.tex');
 assert.equal(path,'de/than-de.tex');
 assert.ok(variantProjectSupported(files,"de/main.tex",path));
 const result=makeVariant(files[path],{seed:'101'});
 assert.equal(result.keys.length,1);
 assert.match(files['de/main.tex'],/\\input\{than-de\}/);
});
test('multiple bodies or no literal input do not pick a hidden subset',()=>{
 const files={'main.tex':String.raw`\input{a}\include{b}`,'a.tex':body,'b.tex':body};
 assert.equal(questionSource(files,'main.tex'),'main.tex');
 assert.equal(questionSource(files,'main.tex','b.tex'),'b.tex');
 assert.equal(variantProjectSupported(files,"main.tex","b.tex"),false);
 files['main.tex']=String.raw`%\input{a}
 \input{../b}`;
 assert.equal(questionSource(files,'main.tex'),'main.tex');
});
