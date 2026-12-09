import assert from 'node:assert/strict';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {zip} from '../modules/project.mjs';
import {starterWordParts} from '../modules/word-exam-ui.mjs';
const {default:puppeteer}=await import(process.env.CHDTEX_PUPPETEER||'puppeteer-core');
const b=await puppeteer.launch({executablePath:process.env.CHROMIUM_BIN||'/usr/bin/chromium',args:['--no-sandbox'],headless:true});
const dir=await mkdtemp(join(tmpdir(),'chd-word-exam-qa-'));
try{
 const paragraphs=['Câu 1. [MATCH] Ghép nối thử.','Cột A:','1. Cây','2. Trời','Cột B:','A. Xanh lam','B. Xanh lá','C. Đỏ','Đáp án: 1-B, 2-A','Lời giải: Lời giải ghép nối.'];
 const doc=join(dir,'match.docx');
 await writeFile(doc,new Uint8Array(await zip({'word/document.xml':`<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${paragraphs.map(s=>`<w:p><w:r><w:t>${s}</w:t></w:r></w:p>`).join('')}</w:body></w:document>`}).arrayBuffer()));
 const answers=join(dir,'answer-integrity.docx');
 const w=s=>`<w:p><w:r><w:t>${s}</w:t></w:r></w:p>`;
 const num='<w:p><w:r><w:t xml:space="preserve">Đáp án: </w:t></w:r><m:oMath><m:r><m:t>−1,5</m:t></m:r></m:oMath></w:p>';
 const pre=['PHẦN I. Thử','Câu 1. [MC] Chọn.','A. Một','B. Hai','C. Ba','D. Bốn','PHẦN III. Đáp số','Câu 2. [SA] Tính.'].map(w).join('');
 const post=['BẢNG ĐÁP ÁN PHẦN I','1: A','1: B'].map(w).join('');
 await writeFile(answers,new Uint8Array(await zip({'word/document.xml':`<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math"><w:body>${pre}${num}${post}</w:body></w:document>`}).arrayBuffer()));
 const starter=join(dir,'starter.docx');
 await writeFile(starter,new Uint8Array(await zip(starterWordParts()).arrayBuffer()));
 const p=await b.newPage(), errors=[], external=[];
 p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(!/^(?:blob:|data:|https?:\/\/127\.0\.0\.1)/.test(r.url()))external.push(r.url())});
 await p.setViewport({width:1440,height:980});
 await p.evaluateOnNewDocument(()=>localStorage.setItem('chdtex-live-compile-v1','off'));
 await p.goto(process.env.CHDTEX_URL||'http://127.0.0.1:8783/#word-exam');
 await p.waitForFunction(()=>!!document.querySelector('#wordExamPick').onchange);
 async function file(name){
  await (await p.$('#wordExamPick')).uploadFile(name);
  await p.waitForFunction(()=>!document.querySelector('#wordExamResult').hidden||/Không|lỗi/.test(document.querySelector('#wordExamStatus').textContent),{timeout:15000});
  assert.equal(await p.$eval('#wordExamResult',e=>e.hidden),false,await p.$eval('#wordExamStatus',e=>e.textContent));
  return p.$eval('#wordExamCode',e=>e.value);
 }
 async function compile(name){
  await p.click('#compile');
  await p.waitForFunction(()=>!document.querySelector('#compile').textContent.includes('Dừng')&&['success','error'].includes(document.querySelector('#status').dataset.kind),{timeout:150000});
  const status=await p.$eval('#status',e=>[e.dataset.kind,e.textContent]);
  assert.equal(status[0],'success',(await p.$eval('#log',e=>e.textContent)).slice(-6500));
  const arr=await p.evaluate(async()=>Array.from(new Uint8Array(await(await fetch(document.querySelector('#viewer iframe').src)).arrayBuffer())));
  const output=join(dir,name+'.pdf');await writeFile(output,Uint8Array.from(arr));
  if(process.env.WORD_OUT&&name==='template-de')await writeFile(process.env.WORD_OUT+'-sample.pdf',Uint8Array.from(arr));
  return {status:status[1],text:execFileSync('pdftotext',[output,'-'],{encoding:'utf8'})};
 }
 const go=async hash=>{await p.evaluate(h=>location.hash=h,hash);await p.waitForSelector('#'+hash,{visible:true});};
 const resolved=await file(answers);
 assert.doesNotMatch(resolved,/\\True|¤/);
 assert.match(resolved,/\\shortans\[oly\]\{-1,5\}/);
 assert.match(await p.$eval('#wordExamWarnings',e=>e.textContent),/mâu thuẫn: A \/ B/);
 assert.match(await file(starter),/\\sochc\{2\}/);
 await p.waitForFunction(()=>document.querySelector('#wordExamWarnings').children.length===0);
 assert.match(await file(doc),/\\match[\s\S]+\\with/);
 await p.click('#wordExamOpen');await p.waitForSelector('#editor',{visible:true});
 assert.match((await compile('match')).text,/Xanh lá/);
 if(process.env.WORD_TEMPLATE){
  await go('word-exam');
  const tex=await file(process.env.WORD_TEMPLATE);
  assert.match(tex,/\\sochc\{4\}/);
  assert.equal((tex.match(/\\begin\{chc\}/g)||[]).length,4);
  assert.equal((tex.match(/\\choice\n/g)||[]).length,3);
  assert.equal((tex.match(/\\choiceTF\n/g)||[]).length,2);
  assert.match(tex,/\\shortans\[oly\]\{1,25\}/);assert.match(tex,/\\shortans\[oly\]\{6,4\}/);
  assert.match(tex,/\\frac\{3\}\{4\}/);assert.match(tex,/\\includegraphics/);
  assert.match(tex,/\\begin\{tabular\}/);assert.doesNotMatch(tex,/CHDWORD2JSON/);
  assert.equal(await p.$eval('#wordExamZip',e=>e.hidden),false);
  if(process.env.WORD_OUT)await writeFile(process.env.WORD_OUT+'-sample.tex',tex);
  await p.click('#wordExamOpen');await p.waitForSelector('#editor',{visible:true});
  assert.equal(await p.$eval('#source',e=>e.value),tex);
  await p.select('#examMode','dethi');const student=await compile('template-de');
  assert.doesNotMatch(student.text,/Hoành độ đỉnh/);
  await p.select('#examMode','loigiai');const teacher=await compile('template-lg');
  assert.match(teacher.text,/Hoành độ đỉnh/);
  if(process.env.CHD_EX_TEST){
   await go('packages');
   await (await p.$('#packPick')).uploadFile(process.env.CHD_EX_TEST);
   await p.waitForFunction(()=>document.querySelector('#packList').textContent.includes('ex_test.sty'));
   await go('editor');await p.select('#examMode','dethi');
   const real=await compile('template-ex-test');
   assert.match(real.status,/Gói: ex_test/);assert.doesNotMatch(real.text,/Hoành độ đỉnh/);
   await go('word-exam');await file(doc);await p.click('#wordExamOpen');await p.waitForSelector('#editor',{visible:true});
   await p.select('#examMode','dethi');const md=await compile('match-real-de');
   assert.match(md.status,/Gói: ex_test/);assert.doesNotMatch(md.text,/Lời giải ghép nối/);
   await p.select('#examMode','loigiai');const ml=await compile('match-real-loigiai');
   assert.match(ml.status,/Gói: ex_test/);assert.match(ml.text,/Lời giải ghép nối/);
  }
 }
 assert.deepEqual(external,[]);assert.deepEqual(errors,[]);
 console.log('Word exam import, editable preview, matching, and student/teacher PDF verified.');
}finally{await b.close();await rm(dir,{force:true,recursive:true})}
