import assert from 'node:assert/strict';
import test from 'node:test';
import {recipeGroups,recipes,buildMathRecipe,normalizeMath} from '../modules/math-recipes.mjs';
import {makeRecipe} from '../modules/latex-library.mjs';

test('60 distinct classroom forms have usable defaults in seven groups',()=>{
 assert.equal(recipeGroups.length,7);
 assert.equal(recipes.size,60);
 assert.equal(recipeGroups.flatMap(g=>g.items).length,recipes.size);
 for(const [id,r] of recipes){
  assert.ok(r.fields.length>0&&r.help);
  assert.ok(buildMathRecipe(id).trim());
 }
 for(const id of ['fraction','radical','matrix','table','system','list']){
  const values=recipes.get(id).fields.map(f=>f.value);
  assert.equal(buildMathRecipe(id,values),makeRecipe(id,values));
 }
});
test('common pasted symbols expand to standard, scoped LaTeX',()=>{
 assert.equal(normalizeMath('x² ≥ π − 1'),'x^{2} \\ge  \\pi  - 1');
 assert.match(buildMathRecipe('limit',['x','0','+','x²']),/\{0\}\^\{\+\}.*x\^\{2\}/);
 assert.doesNotMatch(buildMathRecipe('limit',['x','∞','+','x']),/\^\{\+\}/);
 assert.match(buildMathRecipe('interval',['−∞','3','[',']']),/^\s*\\\[\s*\(-\\infty .*3\]/);
});
test('actual form variations preserve valid grouping, optional coordinates and validation',()=>{
 assert.match(buildMathRecipe('power-subscript',['a','', '12']),/a\^\{12\}/);
 assert.match(buildMathRecipe('vector',['AB','','','']),/\\overrightarrow\{AB\}/);
 assert.throws(()=>buildMathRecipe('vector',['AB','','','2']),/hai thành phần/);
 assert.doesNotMatch(buildMathRecipe('point',['M','1','2','']),/3/);
 assert.match(buildMathRecipe('line-param',['t','2t','','t\\in\\mathbb{R}']),/\\begin\{cases\}/);
 assert.doesNotMatch(buildMathRecipe('line-param',['t','2t','','t\\in\\mathbb{R}']),/z=/);
 assert.match(buildMathRecipe('derivative',['x^4','x','3']),/\\mathrm d\^\{3\}.*x\^\{3\}/);
 assert.throws(()=>buildMathRecipe('derivative',['x^4','x','0']),/nguyên dương/);
 assert.throws(()=>buildMathRecipe('piecewise',['f(x)','x^2']),/chấm phẩy/);
 assert.throws(()=>buildMathRecipe('frequency',['1;2;3','8;9']),/bằng nhau/);
 assert.match(buildMathRecipe('sphere',['1','-2','','3']),/y\+2.*=9/);
 assert.doesNotMatch(buildMathRecipe('sphere',['1','-2','','3']),/z/);
 assert.equal(buildMathRecipe('frequency',['','1;2']), '');
});
