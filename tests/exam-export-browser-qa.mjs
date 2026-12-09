import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const {default:puppeteer}=await import(process.env.CHDTEX_PUPPETEER||'puppeteer-core');
const b=await puppeteer.launch({executablePath:process.env.CHROMIUM_BIN||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
const dir=await mkdtemp(join(tmpdir(),'chd-exam-export-'));
const t=String.raw;
try{
 const p=await b.newPage(),errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.setViewport({width:1440,height:980});
 await p.evaluateOnNewDocument(()=>localStorage.setItem('chdtex-live-compile-v1','off'));
 await p.goto(process.env.CHDTEX_URL||'http://127.0.0.1:8783/#editor');
 await p.waitForFunction(()=>document.querySelector('#mainFile').options.length>0);
 const source=s=>p.$eval('#source',(el,v)=>{el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))},s), get=()=>p.$eval('#source',el=>el.value);
 const visit=async h=>{await p.evaluate(h=>location.hash=h,h);await p.waitForSelector('#'+h,{visible:true})};
 const body=t`\begin{ex}
Tính $2+3$.
\choice{1}{\True 5}{3}{4}
\loigiai{EXPORTQA. Phép tính có kết quả là 5.}
\end{ex}`;
 const confirm=async(id,accept,expected)=>{
  const dialog=new Promise(resolve=>p.once('dialog',async d=>{const msg=d.message();if(accept)await d.accept();else await d.dismiss();resolve(msg)}));
  await p.click(id);assert.match(await dialog,expected);
 };
 async function compile(expectedOK){
  await p.click('#compile');
  await p.waitForFunction(()=>!document.querySelector('#compile').textContent.includes('Dừng')&&['success','error'].includes(document.querySelector('#status').dataset.kind),{timeout:150000});
  const status=await p.$eval('#status',e=>[e.dataset.kind,e.textContent]);const log=await p.$eval('#log',e=>e.textContent);
  assert.equal(status[0],expectedOK?'success':'error',log.slice(-5500));
  if(!expectedOK)return status[1];
  const bytes=await p.evaluate(async()=>Array.from(new Uint8Array(await(await fetch(document.querySelector('#viewer iframe').src)).arrayBuffer())));
  const out=join(dir,'check.pdf');await writeFile(out,Uint8Array.from(bytes));
  return {status:status[1],log,text:execFileSync('pdftotext',[out,'-'],{encoding:'utf8'})};
 }
 await source(body);await p.select('#examMode','loigiai');
 const preview=await compile(true);assert.match(preview.status,/không phải ex_test/);assert.match(preview.text,/EXPORTQA/);
 await confirm('#wrap',false,/ex_test/);assert.equal(await get(),body);
 await confirm('#wrap',true,/ex_test/);assert.match(await get(),/\\usepackage\[loigiai\]\{ex_test\}/);assert.doesNotMatch(await get(),/chdexam/);
 assert.match(await compile(false),/gọi gói ex_test gốc/);
 const old=t`\documentclass{article}
\usepackage[T5]{fontenc}
\usepackage{amsmath,amssymb}
\usepackage[solutions]{chdexam}
\begin{document}
`+body+'\n'+t`\end{document}`;
 await source(old);await p.waitForSelector('#upgradeExam',{visible:true});
 await confirm('#upgradeExam',false,/Đổi khai báo/);assert.equal(await get(),old);
 await confirm('#upgradeExam',true,/Đổi khai báo/);assert.match(await get(),/\\usepackage\[loigiai\]\{ex_test\}/);
 await p.waitForSelector('#upgradeExam',{hidden:true});
 const sty=process.env.CHD_EX_TEST;
 if(sty){
  await visit('packages');await (await p.$('#packPick')).uploadFile(sty);
  await p.waitForFunction(()=>document.querySelector('#packList').textContent.includes('ex_test.sty'));
  await visit('editor');await p.select('#examMode','source');
  const real=await compile(true);assert.match(real.log,/Package:\s*ex_test\b/);assert.match(real.text,/EXPORTQA/);
  await p.select('#examMode','dethi');const de=await compile(true);assert.match(de.status,/Gói: ex_test/);assert.doesNotMatch(de.text,/EXPORTQA/);
  await source(body);await p.click('#wrap');await p.waitForFunction(()=>document.querySelector('#source').value.includes('usepackage[dethi]{ex_test}'));
 }
 assert.deepEqual(errors,[]);
 console.log('Portable exam wrapper, no-package warning, confirmed upgrade, and actual package modes verified.');
}finally{await b.close();await rm(dir,{recursive:true,force:true})}
