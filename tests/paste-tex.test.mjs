import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareLatex} from '../modules/latex-input.mjs';
const t=String.raw;
test('auto wraps Markdown list with prose escapes and preserved math',()=>{
 const input='1. **Tiêu đề $x$:** dùng `a_1 = 2%`. &nbsp;\n'+t`2. A & B: $L\_{\text{rate}}$ và $85\text{–}90\\%$.`;
 const result=prepareLatex(input);
 assert.equal(result.mode,'prose');
 assert.match(result.source,/\\usepackage\{amsmath,amssymb\}/);
 assert.match(result.source,/\\begin\{enumerate\}/);
 assert.ok(result.source.includes(t`\textbf{Tiêu đề $x$:}`));
 assert.ok(result.source.includes(t`\texttt{a\_1 = 2\%}`));
 assert.ok(result.source.includes(t`A \& B: $L_{\text{rate}}$ và $85\text{–}90\%$.`));
 assert.ok(!result.source.includes('&nbsp;'));
 assert.equal(result.toOriginalLine(result.toEffectiveLine(2)),2);
});
test('supports heading, bullets, inline/display formulas and list start',()=>{
 const s=['### Tóm tắt',t`- Công thức \(x^2\) và \[\frac{1}{2}\]`,'','3. Dòng cuối'].join('\n');
 const r=prepareLatex(s);
 assert.equal(r.mode,'prose');
 assert.ok(r.source.includes(t`\subsubsection*{Tóm tắt}`));
 assert.ok(r.source.includes(t`\begin{itemize} \item Công thức $x^2$ và \[\frac{1}{2}\] \end{itemize}`));
 assert.ok(r.source.includes(t`\setcounter{enumi}{2}`));
});
test('does not guess Markdown when actual TeX is entered, and manual modes work',()=>{
 const fragment=t`\begin{tikzpicture}
\node {** literal **};
\end{tikzpicture}`;
 assert.equal(prepareLatex(fragment).mode,'tikzpicture');
 const document=t`\documentclass{article}
\begin{document}
** literal **
\end{document}`;
 assert.equal(prepareLatex(document,{profile:'prose'}).source,document);
 assert.equal(prepareLatex('1. **Hi**',{profile:'latex'}).mode,'body');
 const r=prepareLatex(t`Hi A&B, 85%, file_a, $x$; cost $10 and $20.`,{profile:'prose'});
 assert.ok(r.source.includes(t`A\&B, 85\%, file\_a, $x$; cost \$10 and \$20.`));
 assert.equal(prepareLatex(t`\begin{document}**literal**\end{document}`,{profile:'prose'}).mode,'body');
});

test('both Markdown profiles preserve complete multiline math and source lines',()=>{
 for(const delim of [[t`\[`,t`\]`],['$$','$$']]){
  const equation=[t`\begin{aligned}`,t`f'(x)&=2x\\`,t`f'(2)&=4`,t`\end{aligned}`];
  const s=['## Đạo hàm','**Lời giải.**',delim[0],...equation,delim[1],'Kết luận.'].join('\n');
  for(const profile of ['auto','prose']){
   const r=prepareLatex(s,{profile});
   assert.equal(r.mode,'prose');
   assert.ok(r.source.includes(t`\textbf{Lời giải.}`));
   assert.ok(r.source.includes([t`\[`,...equation,t`\]`].join('\n')));
   for(let n=1;n<=9;n++)assert.equal(r.toOriginalLine(r.toEffectiveLine(n)),n);
  }
 }
});

test('native TeX, explicit unmatched markers and plain percentages are unchanged',()=>{
 const math=[t`\[`,t`\frac{1}{2}`,t`\]`].join('\n');
 assert.equal(prepareLatex(math).mode,'body');
 assert.ok(prepareLatex(math).source.includes(math));
 const raw=t`\documentclass{article}
\begin{document}`+'\n## Example\n'+math+'\n'+t`\end{document}`;
 assert.equal(prepareLatex(raw).source,raw);
 const r=prepareLatex('## Ghi chú\n'+t`\[`+'\n85%',{profile:'prose'});
 assert.ok(r.source.includes(t`\textbackslash{}[`));
 assert.ok(r.source.includes(t`85\%`));
});
