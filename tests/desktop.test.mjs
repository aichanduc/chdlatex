import test from 'node:test';
import assert from 'node:assert/strict';
import {exportDesktopProject, desktopInstructions,inspectDesktopExamStyle} from '../modules/desktop.mjs';
import {unpack} from '../modules/project.mjs';

test('desktop export carries explicit main and opt-in sidecars at the TeX working directory', async () => {
  const project = {'đề/bản thử.tex':'Tệp chính','đề/common.sty':'project-version','outside.tex':'Sidecar'};
  const pack = new Map([['common.sty','pack-version'],['extra.sty','Extra'],['figure.png',Uint8Array.of(1,2,3)]]);
  const result = exportDesktopProject(project,'đề/bản thử.tex',{engine:'xelatex',packageFiles:pack,personalIncluded:true});
  const unpacked = await unpack(await result.bytes.arrayBuffer());
  assert.equal(result.bytes.type,'application/zip');
  assert.match(result.filename,/\.zip$/);
  assert.equal(unpacked['đề/bản thử.tex'],'Tệp chính');
  assert.equal(unpacked['đề/common.sty'],'project-version');
  assert.equal(unpacked['đề/extra.sty'],'Extra');
  assert.deepEqual(Array.from(unpacked['đề/figure.png']),[1,2,3]);
  assert.equal(unpacked['outside.tex'],'Sidecar');
  const guide=Object.entries(unpacked).find(([name])=>name.startsWith('CHDTEX-HUONG-DAN'));
  assert.match(guide[1],/cd '\.\/đề' && xelatex -no-shell-escape.*'\.\/bản thử\.tex'/);
  assert.match(guide[1],/có kèm các tệp từ kho gói riêng/);
});

test('default omits reusable package data and README paths do not overwrite source', async () => {
  const files={'main.tex':'test','chdtex-huong-dan-bien-dich.txt':'my notes'};
  const result=exportDesktopProject(files,'main.tex');
  const unpacked=await unpack(await result.bytes.arrayBuffer());
  assert.equal(unpacked['chdtex-huong-dan-bien-dich.txt'],'my notes');
  assert.match(unpacked['CHDTEX-HUONG-DAN-BIEN-DICH-2.txt'],/không tự đính kèm/);
});

test('display commands quote filenames and only accept fixed engine names', () => {
  const guide=desktopInstructions("o'connor/$(echo danger).tex",{engine:'lualatex'});
  assert.ok(guide.includes("cd './o'\"'\"'connor' && lualatex"));
  assert.ok(guide.includes("'./$(echo danger).tex'"));
  assert.throws(()=>desktopInstructions('demo.tex',{engine:'xelatex;pwd'}));
});

test('desktop export refuses path traversal, hidden files and portable-name collisions', () => {
  const main={'main.tex':'test'};
  assert.throws(()=>exportDesktopProject({...main,'x/../../bad.tex':'x'},'main.tex'));
  assert.throws(()=>exportDesktopProject({...main,'.latexmkrc':'x'},'main.tex'));
  assert.throws(()=>exportDesktopProject({...main,'MAIN.tex':'x'},'main.tex'));
  assert.throws(()=>exportDesktopProject({...main,'folder.tex':'x','folder.tex/child.tex':'x'},'main.tex'));
  assert.throws(()=>exportDesktopProject({...main,'NUL.tex':'x'},'main.tex'));
});

test('nested mains report actual ex_test ZIP paths from explicit and sidecar declarations',async()=>{
 const project={'de/main.tex':String.raw`\documentclass{article}\input{head}`,'de/head.tex':String.raw`% \usepackage{ex_test}
\usepackage[loigiai]{./sty/ex_test}`};
 const missing=await exportDesktopProject(project,'de/main.tex',{packageFiles:{'chdexam.sty':'compat'}});
 assert.match(missing.instructions,/Cần có trên máy, ZIP không chứa: sty\/ex_test.sty/);
 assert.match(missing.instructions,/không tự đính kèm kho gói riêng/);
 const includes=await exportDesktopProject({...project,'de/sty/ex_test.sty':'project'},'de/main.tex');
 assert.match(includes.instructions,/Kèm trong ZIP \(gói đề\): sty\/ex_test.sty/);
 assert.doesNotMatch(includes.instructions,/Cần có trên máy/);
 assert.equal((await unpack(await includes.bytes.arrayBuffer()))['de/sty/ex_test.sty'],'project');
 assert.deepEqual(inspectDesktopExamStyle({'de/main.tex':String.raw`\usepackage{sty/ex_test}`,'sty/ex_test.sty':'wrong folder'},'de/main.tex'),{included:[],external:['sty/ex_test.sty']});
});
