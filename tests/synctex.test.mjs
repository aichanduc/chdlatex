import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseSyncTeX,pdfToSource,sourceToPDF} from '../modules/synctex.mjs';
const input=`SyncTeX Version:1
Input:1:/main.tex
Input:2:/texlive/package.sty
Input:3://./sub/cau.tex
Magnification:1000
Unit:1
X Offset:0
Y Offset:0
Content:
{1
x1,8:6578176,6578176
x2,5:6578176,6578176
x1,9:9867264,8551628
}
{2
x3,15:6578176,6578176
}
Postamble:
`;
test('scales points and maps between PDF and project source only',()=>{
 const idx=parseSyncTeX(input,['main.tex','sub/cau.tex','texlive/package.sty']);
 assert.equal(idx.total,3);const hit=pdfToSource(idx,1,100,98);
 assert.equal(hit.path,'main.tex');assert.equal(hit.line,8);assert.ok(Math.abs(hit.x-100)<1e-8);
 assert.equal(sourceToPDF(idx,'sub/cau.tex',15).page,2);
 assert.equal(sourceToPDF(idx,'sub/cau.tex',16).nearest,true);
 assert.equal(pdfToSource(idx,2,250,650),null);
 assert.equal(sourceToPDF(idx,'main.tex',55),null);
});
test('absent data and paths unrelated to project produce no links',()=>{
 assert.equal(parseSyncTeX(input,['other.tex']),null);
 assert.equal(parseSyncTeX('not a synctex',['main.tex']),null);
});
test('maps wrapped main lines while leaving other files intact',()=>{
 const map=(file,line)=>file==='main.tex'?(line===8?null:line-7):line;
 const idx=parseSyncTeX(input,['main.tex','sub/cau.tex'],map);
 assert.equal(idx.total,2);
 assert.equal(sourceToPDF(idx,'main.tex',2).line,2);
 assert.equal(sourceToPDF(idx,'sub/cau.tex',15).line,15);
});
