import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const {default:puppeteer}=await import(process.env.CHDTEX_PUPPETEER||'puppeteer-core');
const b=await puppeteer.launch({executablePath:process.env.CHROMIUM_BIN||'/usr/bin/chromium',args:['--no-sandbox'],headless:true});
const dir=await mkdtemp(join(tmpdir(),'chd-practice-qa-'));
try{
 const p=await b.newPage(), errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.setViewport({width:1440,height:980});
 await p.goto(process.env.CHDTEX_URL||'http://127.0.0.1:8783/#editor');
 await p.waitForFunction(()=>document.querySelector('#mainFile').options.length>0);
 if(await p.$eval('#liveCompile',e=>e.checked))await p.click('#liveCompile');
 const go=async hash=>{await p.evaluate(x=>location.hash=x,hash);await p.waitForSelector('#'+hash,{visible:true})};
 const current=()=>p.$eval('#source',e=>e.value);
 const profile=()=>p.$eval('#latexProfile',e=>e.value);
 const entry=String.raw`\documentclass{article}
\begin{document}
Exam source marker.
\input{exam-part.tex}
\end{document}
`;
 const exam=join(dir,'exam.tex'),part=join(dir,'exam-part.tex');await writeFile(exam,entry);await writeFile(part,'Sidecar fixture.\n');
 await (await p.$('#pick')).uploadFile(exam,part);
 await p.waitForFunction(()=>document.querySelector('#mainFile').value==='exam.tex');
 await p.select('#activeFile','exam-part.tex');
 const checkPdf=async()=>{
  await p.waitForFunction(()=>['success','error'].includes(document.querySelector('#status').dataset.kind)&&!document.querySelector('#downloadPdf').disabled,{timeout:120000});
  const arr=await p.evaluate(async()=>Array.from(new Uint8Array(await(await fetch(document.querySelector('#viewer iframe').src)).arrayBuffer())));
  const out=join(dir,'check.pdf');await writeFile(out,Uint8Array.from(arr));return execFileSync('pdftotext',[out,'-'],{encoding:'utf8'});
 };
 await p.select('#latexProfile','prose');await go('learn');
 await p.click('#learnList article:nth-child(1) button');await p.waitForSelector('#practiceReturn',{visible:true});
 assert.match(await checkPdf(),/Xét hàm số/);
 assert.match(await current(),/\\documentclass/);assert.equal(await profile(),'prose');
 await go('learn');await p.click('#learnList article:nth-child(1) button');
 await p.waitForFunction(()=>document.querySelector('#mainFile').value==='thuc-hanh-dao-ham-2.tex');
 assert.match(await checkPdf(),/Xét hàm số/);
 // Let the existing persistence debounce flush before navigating.
 await p.waitForFunction(()=>!document.querySelector('#saveState')||!/Đang lưu/.test(document.querySelector('#saveState').textContent));
 await p.reload();await p.waitForFunction(()=>document.querySelector('#mainFile').value==='thuc-hanh-dao-ham-2.tex');
 assert.equal(await profile(),'prose');
 await p.click('#practiceReturn');assert.equal(await p.$eval('#mainFile',e=>e.value),'exam.tex');
 assert.equal(await current(),'Sidecar fixture.\n');
 await p.select('#activeFile','exam.tex');assert.equal(await current(),entry);
 await p.click('#compile');assert.match(await checkPdf(),/Sidecar fixture/);
 await p.select('#latexProfile','main3');
 await go('learn');
 // Enabling live in the editor is unnecessary: the practice button compiles
 // once even when live mode is off.
 await p.click('#learnList article:nth-child(4) button');await p.waitForSelector('#practiceReturn',{visible:true});
 await checkPdf(); assert.equal(await profile(),'main3');
 assert.deepEqual(errors,[]);
 console.log('Practice uses new files, preserves multi-file exams through reload, and compiles under prose and MAIN3.');
}finally{await b.close();await rm(dir,{recursive:true,force:true})}
