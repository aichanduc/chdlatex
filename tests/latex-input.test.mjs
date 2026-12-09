import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareLatex,rewriteExamMode,upgradeDemoExam} from '../modules/latex-input.mjs';
const t=String.raw;

test('standalone LaTeX is not modified at all',()=>{
 const src=t`% opening line
\documentclass[12pt]{article}
\begin{document}\input{content}\end{document}`;
 const result=prepareLatex(src);
 assert.equal(result.mode,'document');
 assert.equal(result.source,src);
 assert.equal(result.prefixLines,0);
 assert.equal(result.toOriginalLine(2),2);
 assert.equal(result.toEffectiveLine(2),2);
});

test('raw TikZ drawing with false markers in comments becomes a single picture with recoverable line numbers',()=>{
 const src=t`% \documentclass{article}, \begin{tikzpicture}
\draw[->,>=Stealth] (0,0)--(2,0);
\node at (1,1) {Đồ thị};
\fill[red] (0,0) circle (2pt);`;
 const result=prepareLatex(src);
 assert.equal(result.mode,'tikz-commands');
 assert.match(result.source,/\\usepackage\[T5\]\{fontenc\}/);
 assert.equal(result.source.match(/^\\begin\{tikzpicture\}$/gm).length,1);
 assert.match(result.source,/\\usetikzlibrary\{arrows\.meta\}/);
 assert.equal(result.toOriginalLine(result.toEffectiveLine(4)),4);
 assert.equal(result.toOriginalLine(1),null);
 assert.equal(result.toOriginalLine(result.lineMap.length-1),null);
});

test('existing TikZ environment stays intact, package instructions stay ahead of document start',()=>{
 const src=t`\usepackage{tikz}
\usetikzlibrary{calc}
\begin{tikzpicture}
\draw (0,0)--(1,1);
\end{tikzpicture}`;
 const result=prepareLatex(src);
 assert.equal(result.mode,'tikzpicture');
 assert.equal(result.source.match(/\\usepackage\{tikz\}/g).length,1);
 assert.equal(result.source.match(/\\begin\{tikzpicture\}/g).length,1);
 assert.ok(result.source.includes(t`\usetikzlibrary{calc}
\begin{document}
\begin{tikzpicture}`));
 for(let i=1;i<=5;i++) assert.equal(result.toOriginalLine(result.toEffectiveLine(i)),i);
});

test('snippet with its own document boundaries keeps them and receives only a preamble',()=>{
 const src=t`\usepackage{amsmath}
\begin{document}
Tiếng Việt, $x^2 >1$.
\end{document}`;
 const result=prepareLatex(src);
 assert.equal(result.mode,'body');
 assert.equal(result.source.match(/\\begin\{document\}/g).length,1);
 assert.equal(result.source.match(/\\end\{document\}/g).length,1);
 assert.equal(result.source.match(/\\usepackage\{amsmath\}/g).length,1);
 assert.equal(result.toOriginalLine(result.toEffectiveLine(3)),3);
});

test('explicit style packages and available private styles are honored without duplication',()=>{
 const src=t`\begin{ex}
Bảng biến thiên $\mathbb R$. 
\choice{1}{\True 0}{2}{3}
\end{ex}`;
 let out=prepareLatex(src,{packages:{'ex_test.sty':'private style','chdexam.sty':'fallback'}});
 assert.match(out.source,/\\usepackage\[dethi\]\{ex_test\}/);
 assert.ok(!out.source.includes('chdexam'));
 assert.ok(!out.source.includes('fontenc'));
 out=prepareLatex(src,{packages:['chdexam.sty']});
 assert.match(out.source,/\\usepackage\{chdexam\}/);
 assert.match(out.source,/\\usepackage\[T5\]\{fontenc\}/);
 assert.deepEqual(prepareLatex(src).missingPackages,['ex_test']);
});

test('legacy slashbox gets the official diagbox compatibility unless supplied locally',()=>{
 const src=t`\begin{tabular}{cc}
\slashbox{A}{B}& \verb|\usepackage{fake}|
\end{tabular}`;
 const one=prepareLatex(src);
 const two=prepareLatex(src,{packages:{'slashbox.sty':'private style'}});
 assert.deepEqual(one.missingPackages,[]);
 assert.match(one.source,/\\usepackage\{diagbox\}/);
 assert.deepEqual(two.missingPackages,[]);
 assert.match(two.source,/\\usepackage\{slashbox\}/);
});

test('multiline optional braces and same-line source map are preserved',()=>{
 const src=t`\usepackage[
  flavor={a[b]c}
]{example}\draw (0,0)--(1,1);`;
 const result=prepareLatex(src);
 assert.equal(result.mode,'tikz-commands');
 assert.match(result.source,/\]\{example\}\n\\begin\{document\}\n\\begin\{tikzpicture\}\n\\draw/);
 assert.equal(result.toOriginalLine(result.toEffectiveLine(3)),3);
 assert.equal(result.lineMap.filter(x=>x===3).length,2);
});

test('standard graph and geometry packages auto-load while private linknodes is advisory',()=>{
 const graph=prepareLatex(t`\begin{axis}\addplot{x^2};\end{axis}`);
 assert.equal(graph.mode,'tikz-commands');
 assert.ok(graph.loadedPackages.includes('pgfplots'));
 assert.match(graph.source,/\\begin\{tikzpicture\}/);
 const combined=prepareLatex(t`\tkzDefPoint(0,0){A}
\tkzTabInit{$x$/1}{$0$,$1$}
\AddNode`);
 assert.ok(combined.loadedPackages.includes('tkz-euclide'));
 assert.ok(combined.loadedPackages.includes('tkz-tab'));
 assert.deepEqual(combined.missingPackages,['tkz-linknodes']);
});

test('body with explicit document delimiters and bare drawing gets one picture without duplicate delimiters',()=>{
 const src=t`\begin{document}\draw (0,0)--(1,0);\end{document}`;
 const r=prepareLatex(src);
 assert.match(r.source,/\\begin\{document\}\n\\begin\{tikzpicture\}\n\\draw[^\n]+\n\\end\{tikzpicture\}\n\\end\{document\}/);
 assert.equal(r.mode,'tikz-commands');
});

test('MAIN3 profile adds the reference class, geometry, library catalogue and real ex_test modes',()=>{
 const src=String.raw`\begin{ex}
Đề toán tiếng Việt
\loigiai{Lời giải mẫu}
\end{ex}`;
 const withEx=prepareLatex(src,{profile:'main3',packages:['ex_test.sty','tkz-tab-vn.sty','tkz-linknodes.sty'],solutions:true});
 for(const expected of ['a4paper,oneside','left=1.5cm','tkz-tab-vn','tkz-linknodes','fontawesome','wrapfig','tikz-3dplot','fillbetween','decorations.markings','[loigiai]{ex_test}'])assert.ok(withEx.source.includes(expected),expected);
 assert.equal(withEx.toOriginalLine(withEx.toEffectiveLine(2)),2);
 const fallback=prepareLatex(src,{profile:'main3',packages:['chdexam.sty'],solutions:true});
 assert.ok(fallback.source.includes('[solutions]{chdexam}'));
 assert.ok(!fallback.source.includes('{ex_test}'));
 const hidden=prepareLatex(src,{profile:'main3',packages:['ex_test.sty']});
 assert.ok(hidden.source.includes('[dethi]{ex_test}'));
});
test('MAIN3 defaults do not override explicit options or modify a complete document',()=>{
 const explicit=String.raw`\usepackage[margin=3cm]{geometry}
\usepackage[dethi]{ex_test}
\usepackage{tikz}
\usetikzlibrary{calc}
\begin{ex}Nội dung\end{ex}`;
 const result=prepareLatex(explicit,{profile:'main3',solutions:true,packages:['ex_test.sty']});
 assert.ok(result.source.includes('[margin=3cm]{geometry}'));
 assert.ok(!result.source.includes('left=1.5cm'));
 assert.ok(!result.source.includes('[loigiai]{ex_test}'));
 assert.ok(result.source.indexOf('{tikz}')<result.source.indexOf('pgfplots'));
 assert.equal([...result.source.matchAll(/\\usetikzlibrary\{calc\}/g)].length,1);
 const full=String.raw`\documentclass{article}\begin{document}Giữ nguyên.\end{document}`;
 assert.equal(prepareLatex(full,{profile:'main3',useFourier:true,solutions:true}).source,full);
});

test('explicit exam mode rewrites only render copy and keeps original line numbers',()=>{
 const src=t`% \usepackage[loigiai]{ex_test}
\documentclass[12pt]{article}
\PassOptionsToPackage{%
 solcolor,
 option={a,b}
}{ex_test}
\usepackage[loigiai,
 color]{ex_test}
\usepackage{booktabs}
\begin{document}
\begin{ex}Prompt. \loigiai{Solution.}\end{ex}
\end{document}`;
 const result=prepareLatex(src,{examMode:'dethi'});
 assert.match(result.source,/^% \\usepackage\[loigiai\]\{ex_test\}/);
 assert.match(result.source,/\\PassOptionsToPackage\{option=\{a,b\},dethi/);
 assert.match(result.source,/\\usepackage\[dethi\s*\]\{ex_test\}/);
 assert.match(result.source,/\\usepackage\{booktabs\}/);
 assert.equal(result.source.split('\n').length,src.split('\n').length);
 assert.equal(result.toOriginalLine(11),11);
 assert.equal(prepareLatex(src,{examMode:'source'}).source,src);
 assert.equal(rewriteExamMode(t`\usepackage[loigiai]{ex_test}`,'dethi'),t`\usepackage[dethi]{ex_test}`);
 assert.equal(rewriteExamMode(t`\usepackage[opt,dethi]{ex_test,x}`,'loigiai'),t`\PassOptionsToPackage{loigiai}{ex_test}\usepackage[opt]{ex_test,x}`);
 assert.equal(rewriteExamMode(t`\usepackage[loigiai]{sty/ex_test}`,'dethi'),t`\usepackage[dethi]{sty/ex_test}`);
 assert.equal(rewriteExamMode(t`\RequirePackage[solutions]{chdexam}`,'dethi'),t`\RequirePackage{chdexam}`);
});
test('inferred package and mode in both profiles, with independent demo fallback',()=>{
 const src=t`\begin{ex}Prompt. \loigiai{Solution.}\end{ex}`;
 for(const profile of ['auto','main3']){
  assert.match(prepareLatex(src,{profile,examMode:'loigiai',packages:['ex_test.sty','chdexam.sty']}).source,/\\usepackage\[loigiai\]\{ex_test\}/);
  assert.match(prepareLatex(src,{profile,examMode:'dethi',packages:['ex_test.sty']}).source,/\\usepackage\[dethi\]\{ex_test\}/);
  assert.match(prepareLatex(src,{profile,examMode:'loigiai',packages:['chdexam.sty']}).source,/\\usepackage\[solutions\]\{chdexam\}/);
 }
});

test('auto adds adjustbox for snippets, never for comments or twice',()=>{
 const src=t`% optional hint: \usepackage{adjustbox}
\begin{tikzpicture}
\node{\adjustbox{max width=\linewidth}{\begin{tabular}{c}1\end{tabular}}};
\end{tikzpicture}`;
 const result=prepareLatex(src);
 assert.ok(result.loadedPackages.includes('adjustbox'));
 assert.equal(result.toOriginalLine(result.toEffectiveLine(3)),3);
 assert.ok(!prepareLatex(t`% \adjustbox{noop}{noop}
 Text only`).loadedPackages.includes('adjustbox'));
 assert.ok(prepareLatex(t`\begin{adjustbox}{center}A\end{adjustbox}`).loadedPackages.includes('adjustbox'));
 assert.ok(prepareLatex(t`\adjustimage{width=1cm}{a.png}`).loadedPackages.includes('adjustbox'));
 for(const profile of ['auto','main3']){
  const explicit=t`\usepackage[export]{adjustbox}
 `+src;
  const prepared=prepareLatex(explicit,{profile});
  assert.match(prepared.source,/^\\usepackage\[export\]\{adjustbox\}$/m);
  assert.ok(!prepared.loadedPackages.includes('adjustbox'));
 }
});

test('auto supplies mathrsfs for script letters in solutions',()=>{
 const s=t`\begin{ex}Question\loigiai{Let $\mathscr{P}$ be a parabola.}\end{ex}`;
 assert.ok(prepareLatex(s).loadedPackages.includes('mathrsfs'));
 assert.ok(!prepareLatex(t`% \mathscr{P}
 Text`).loadedPackages.includes('mathrsfs'));
});

test('portable wrappers require ex_test even when the preview uses chdexam',()=>{
 const src=t`\begin{ex}Ví dụ.\choice{1}{\True 2}{3}{4}\loigiai{Giải.}\end{ex}`;
 const preview=prepareLatex(src,{packages:['chdexam.sty'],examMode:'loigiai'});
 assert.ok(preview.source.includes(t`\usepackage[solutions]{chdexam}`));
 for(const profile of ['auto','main3'])for(const examMode of ['dethi','loigiai']){
  const r=prepareLatex(src,{profile,examMode,packages:['chdexam.sty'],requireOriginalExam:true});
  assert.ok(r.source.includes('\\usepackage['+examMode+']{ex_test}'));
  assert.deepEqual(r.missingPackages,['ex_test']);
  assert.doesNotMatch(r.source,/chdexam/);
 }
 const real=prepareLatex(src,{packages:['ex_test.sty','chdexam.sty'],requireOriginalExam:true});
 assert.ok(real.source.includes(t`\usepackage[dethi]{ex_test}`));
 assert.deepEqual(real.missingPackages,[]);
});

test('old generated declarations can be upgraded without changing exam body or comments',()=>{
 const src=t`\documentclass{article}
% \usepackage{chdexam}
\usepackage[solutions]{chdexam}
\begin{document}
\begin{ex}Test.\end{ex}
\end{document}`;
 assert.equal(upgradeDemoExam(src),src.replace(t`\usepackage[solutions]{chdexam}`,t`\usepackage[loigiai]{ex_test}`));
 assert.equal(upgradeDemoExam(t`\usepackage{chdexam}`),t`\usepackage[dethi]{ex_test}`);
 assert.equal(upgradeDemoExam(t`\usepackage{amsmath,chdexam}`),null);
 assert.equal(upgradeDemoExam(t`\usepackage[foo]{chdexam}`),null);
 assert.equal(upgradeDemoExam(t`\usepackage{ex_test}\usepackage{chdexam}`),null);
});
