import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {mainTemplates} from '../modules/main-templates.mjs';
import {prepareLatex} from '../modules/latex-input.mjs';
import {starters} from '../modules/shelf.mjs';
import {restore} from '../modules/project.mjs';

test('mains are complete, named distinctly, and have matching real previews',async()=>{
 assert.equal(mainTemplates.length,6);
 assert.equal(new Set(mainTemplates.map(x=>x.filename)).size,6);
 for(const item of mainTemplates){
  const {code,filename,id}=item;
  assert.match(filename,/^chdtex-[a-z-]+\.tex$/);
  assert.match(code,/\\documentclass\[a4paper,11pt\]\{article\}/);
  assert.match(code,/\\usepackage\[T5\]\{fontenc\}/);
  assert.match(code,/\\begin\{document\}[\s\S]+\\end\{document\}/);
  assert.doesNotMatch(code,/ex_test|\\input\{|\\includegraphics|\\write18/);
  assert.equal(prepareLatex(code).source,code);
  const shelf=starters.find(x=>x.id==='std-main-'+id);
  assert.equal(restore(shelf.value).files['main.tex'],code);
  const preview=await readFile(new URL('../'+shelf.preview,import.meta.url));
  assert.equal(preview.toString('ascii',8,12),'WEBP');
 }
});
