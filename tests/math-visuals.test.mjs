import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makeVisual,VISUALS} from '../modules/math-visuals.mjs';
test('all visualization presets emit nonempty TeX and no non-finite drawing coordinates',()=>{
 for(const [name,v] of Object.entries(VISUALS)){
  const q=makeVisual(name,v.sample);
  assert.match(q.code,/\\begin\{/);assert.match(q.preview,/<(?:svg|div)/);
  assert.doesNotMatch(q.preview,/NaN|Infinity/);
 }
});
test('labels are escaped for TeX and rendered only as text in SVG/HTML',()=>{
 const q=makeVisual('flow','<img src=x>\n% A & B_2');
 assert.doesNotMatch(q.preview,/<img/);
 assert.match(q.preview,/&lt;img/);
 assert.match(q.code,/\\% A \\& B\\_2/);
});
test('the probability tree requires valid and normalized pairs',()=>{
 assert.throws(()=>makeVisual('tree',VISUALS.tree.sample.replace('1/2','3/4')),/tổng/);
 assert.throws(()=>makeVisual('tree',VISUALS.tree.sample.replace('1/2','2/1')),/0 đến 1/);
 assert.match(makeVisual('tree',VISUALS.tree.sample).code,/\\frac\{2\}\{3\}/);
});
test('histogram layouts use frequency densities for unequal bins and reject gaps',()=>{
 const q=makeVisual('histogram','0; 2; 8\n2; 6; 8');
 assert.match(q.code,/axis cs:2,4/);
 assert.match(q.code,/axis cs:6,2/);
 assert.throws(()=>makeVisual('histogram','0; 2; 8\n3; 6; 8'),/kề nhau/);
});
test('number lines honor open ends, infinite endpoints and valid ordering',()=>{
 const q=makeVisual('intervals','(-inf,-2]\n(0,3)');
 assert.match(q.code,/fill=teal/);assert.match(q.code,/fill=white/);
 assert.throws(()=>makeVisual('intervals','[3,inf]'),/vô cực/);
 assert.throws(()=>makeVisual('intervals','[1,3]\n(2,4)'),/chồng/);
});
test('sign and variation tables validate their data instead of blindly drawing slopes',()=>{
 const q=makeVisual('signs','-inf; -1; 1; inf\n+; -; +');
 assert.match(q.code,/\\tkzTabLine\{,\+,0,-,0,\+,\}/);
 assert.throws(()=>makeVisual('variation','-inf;0;inf\n+;-\n1;0;2'),/khớp/);
});
