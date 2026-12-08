import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const {default:puppeteer}=await import(process.env.CHDTEX_PUPPETEER||'puppeteer-core');
const b=await puppeteer.launch({executablePath:process.env.CHROMIUM_BIN||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
const dir=await mkdtemp(join(tmpdir(),'chd-exam-qa-'));
try{
 const page=await b.newPage(), errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.setViewport({width:1440,height:980});
 await page.evaluateOnNewDocument(()=>localStorage.setItem('chdtex-live-compile-v1','off'));
 await page.goto(process.env.CHDTEX_URL||'http://127.0.0.1:8783/#editor');
 await page.waitForFunction(()=>document.querySelector('#mainFile').options.length>0);
 const q=String.raw`\begin{ex}
Chọn kết quả của $2+3$.
\choice{$2$}{\True $5$}{$3$}{$6$}
\loigiai{CHDANSWERQA. Ta có $2+3=5$.}
\end{ex}
`;
 const source=src=>page.$eval('#source',(el,v)=>{el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))},src);
 const reply=()=>page.$eval('#source',el=>el.value);
 const select=mode=>page.select('#examMode',mode);
 const visit=async id=>{await page.evaluate(id=>location.hash=id,id);await page.waitForSelector('#'+id,{visible:true})};
 let run=0;
 async function check(visible,{real=false,mode='dethi'}={}){
  await page.click('#compile');
  await page.waitForFunction(()=>!document.querySelector('#compile').textContent.includes('Dừng')&&['success','error'].includes(document.querySelector('#status').dataset.kind),{timeout:150000});
  const log=await page.$eval('#log',e=>e.textContent);
  const status=await page.$eval('#status',e=>[e.dataset.kind,e.textContent]);
  assert.equal(status[0],'success',log.slice(-6000));
  if(real){
   assert.match(log,/Package:\s*ex_test\b/);
   assert.match(status[1],/Gói: ex_test/);
   if(mode!=='source')assert.ok(status[1].includes('['+mode+']'));
  }else assert.match(status[1],/bộ tương thích ChdTex/);
  const pdf=await page.evaluate(async()=>Array.from(new Uint8Array(await(await fetch(document.querySelector('#viewer iframe').src)).arrayBuffer())));
  const name=join(dir,'check-'+(++run)+'.pdf');
  await writeFile(name,Uint8Array.from(pdf));
  const text=execFileSync('pdftotext',[name,'-'],{encoding:'utf8'});
  assert.equal(text.includes('CHDANSWERQA'),visible,'Solution text: '+mode+' / '+text);
  console.log('Checked',real?'ex_test':'demo fallback',mode,visible?'visible':'hidden');
 }
 await source(q);
 await check(false);
 await select('loigiai');await check(true,{mode:'loigiai'});
 const sty=process.env.CHDTEX_EX_TEST;
 if(sty){
  await visit('packages');
  await (await page.$('#packPick')).uploadFile(sty);
  await page.waitForFunction(()=>document.querySelector('#packList').textContent.includes('ex_test.sty'));
  await visit('editor');
  await select('dethi');await check(false,{real:true});
  await select('loigiai');await check(true,{real:true,mode:'loigiai'});
  await page.select('#latexProfile','main3');
  await select('dethi');await check(false,{real:true});
  await select('loigiai');await check(true,{real:true,mode:'loigiai'});
  const full=String.raw`\documentclass[11pt]{article}
\usepackage{amsmath,amssymb}
\usepackage[loigiai]{ex_test}
\begin{document}
`+q+String.raw`\end{document}`;
  await source(full);
  await select('dethi');await check(false,{real:true});
  assert.equal(await reply(),full,'Source stays unchanged when preview is dethi');
  await select('source');await check(true,{real:true,mode:'source'});
  const fullExam=full.replace('[loigiai]','[dethi]');
  await source(fullExam);
  await select('loigiai');await check(true,{real:true,mode:'loigiai'});
  assert.equal(await reply(),fullExam,'Source stays unchanged when preview is loigiai');
  const side=join(dir,'preamble-qa.tex');
  await writeFile(side,String.raw`\usepackage[loigiai]{ex_test}`);
  await (await page.$('#pick')).uploadFile(side);
  await page.waitForFunction(()=>document.querySelector('#mainFile').value==='preamble-qa.tex');
  await page.select('#mainFile','main.tex');
  const main=full.replace(String.raw`\usepackage[loigiai]{ex_test}`,String.raw`\input{preamble-qa.tex}`);
  await source(main);await select('dethi');await check(false,{real:true});
  await page.select('#activeFile','preamble-qa.tex');
  assert.match(await reply(),/\[loigiai\]/);
 }
 assert.deepEqual(errors,[]);
}finally{await b.close();await rm(dir,{recursive:true,force:true})}
