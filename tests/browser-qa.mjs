import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
const {default:p}=await import(process.env.CHDTEX_PUPPETEER||'puppeteer-core');
const base=process.env.CHDTEX_URL||'http://127.0.0.1:8764/';
const b=await p.launch({executablePath:process.env.CHROMIUM_BIN||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
const page=await b.newPage(), errors=[],posts=[];
// This suite exercises the existing manual workflow.
await page.evaluateOnNewDocument(()=>localStorage.setItem('chdtex-live-compile-v1','off'));
await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);
page.on('pageerror',e=>errors.push(e.message));
page.on('request',r=>{if(r.method()!=='GET'&&r.method()!=='HEAD')posts.push({url:r.url(),method:r.method()})});
page.on('dialog',d=>d.accept());
const opened=()=>page.$eval('#navToggle',e=>e.getAttribute('aria-expanded')==='true');
const visit=async name=>{if(!await opened())await page.click('#navToggle');await page.click('[data-page='+name+']');await page.waitForSelector('#'+name,{visible:true})};
const fill=async source=>page.$eval('#source',(e,value)=>{e.value=value;e.dispatchEvent(new Event('input',{bubbles:true}))},source);
const getSource=()=>page.$eval('#source',e=>e.value);
const pick=async(s,v)=>page.select(s,v);
const t=String.raw;
async function compile(expected='success'){
 await page.click('#compile');await page.waitForFunction(()=>!document.querySelector('#compile').textContent.includes('Dừng')&&['success','error'].includes(document.querySelector('#status').dataset.kind),{timeout:150000});
 const status=await page.$eval('#status',e=>[e.dataset.kind,e.textContent]);
 assert.equal(status[0],expected,await page.$eval('#log',e=>e.textContent.slice(-5000)));
 if(expected==='error')return;
 const bytes=Uint8Array.from(await page.evaluate(async()=>Array.from(new Uint8Array(await (await fetch(document.querySelector('#viewer iframe').src)).arrayBuffer()))));
 assert.equal(new TextDecoder().decode(bytes.slice(0,5)),'%PDF-');return bytes;
}
try{
 await page.setViewport({width:1440,height:980});await page.goto(base,{waitUntil:'networkidle0'});
 assert.equal(await page.$$eval('nav [data-page]',x=>x.length),7);
 assert.equal(await page.$('#matrix,#bank,#variants,#omr'),null);
 assert.ok(await opened());
 await page.click('#navToggle');await page.waitForFunction(()=>document.querySelector('#sidebar').inert);
 await page.reload({waitUntil:'networkidle0'});assert.equal(await opened(),false);
 await page.waitForFunction(()=>document.querySelector('#work').getBoundingClientRect().left===0);
 await page.click('#navToggle');assert.ok(await opened());
 await visit('templates');assert.ok(await page.$$eval('#shelfList article',x=>x.length>=21));
 await page.$eval('#shelfSearch',e=>{e.value='parabol';e.dispatchEvent(new Event('input'))});assert.equal(await page.$$eval('#shelfList article',x=>x.length),1);
 await visit('learn');await pick('#buildKind','matrix');await page.click('#buildInsert');await page.waitForSelector('#editor',{visible:true});
 assert.match(await getSource(),/\\begin\{pmatrix\}/);
 const raw=t`% TikZ chưa có phần đầu
\draw[thick,teal] (0,0)--(2,0)--(1,1.7)--cycle;
\node[above] at (1,1.7) {Tam giác};`;
 await fill(raw);
 assert.match(await page.$eval('#sourceMode',e=>e.textContent),/Lệnh TikZ/);
 const first=await compile();assert.equal(await getSource(),raw);assert.ok(first.length>1000);
 await page.click('#wrap');assert.match(await getSource(),/\\documentclass/);assert.match(await getSource(),/\\begin\{tikzpicture\}/);
 await fill(t`% Dòng 1
Đồ thị và công thức tiếng Việt.
\[
 x^2+3x+1=0.
\]`);
 await compile();
 assert.match(await page.$eval('#status',e=>e.textContent),/khai báo tự động/);
 await page.$eval('#source',e=>e.setSelectionRange(e.value.indexOf('Đồ thị'),e.value.indexOf('Đồ thị')));
 await page.click('#syncLine');await page.waitForFunction(()=>document.querySelector('.sync-status').textContent.includes('main.tex:2'),{timeout:18000});
 await page.click('#syncDialog button[autofocus]');
 await fill(t`Chào bạn.
\CHDUndefinedCommandForQA
Đoạn cuối.`);
 await compile('error');
 await page.waitForSelector('#jumpError',{visible:true});await page.click('#jumpError');
 await page.waitForFunction(()=>document.querySelector('#source').selectionStart===document.querySelector('#source').value.indexOf('\\CHDUndefined'));
 await fill(t`\documentclass{article}
\begin{document}
ChdTex
\end{document}
`);
 await compile();
 await visit('figures');await page.waitForSelector('#studio-root [data-visual] svg',{visible:true});
 await pick('#studio-root [data-preset]','comparison');
 const priorLayers=await page.$$eval('#studio-root [data-select]',x=>x.length);
 await page.click('#studio-root [data-act=add]');
 assert.equal(await page.$$eval('#studio-root [data-select]',x=>x.length),priorLayers+1);
 if(process.env.CHDTEX_SCREENSHOT)await page.screenshot({path:process.env.CHDTEX_SCREENSHOT,fullPage:true});
 await page.click('#studio-root [data-act=insert]');await page.waitForSelector('#editor',{visible:true});
 const compound=await getSource();assert.match(compound,/\\begin\{tikzpicture\}/);assert.match(compound,/\\usepackage\{tikz\}/);
 const pdf=await compile();if(process.env.CHDTEX_PDF)await writeFile(process.env.CHDTEX_PDF,pdf);
 if(process.env.CHDTEX_PACK){
  await visit('packages');const input=await page.$('#packPick');await input.uploadFile(process.env.CHDTEX_PACK);
  await page.waitForFunction(()=>document.querySelector('#packList').textContent.includes('ex_test.sty'));
  await page.reload({waitUntil:'networkidle0'});await page.waitForFunction(()=>document.querySelector('#packList').textContent.includes('ex_test.sty'));
  await visit('editor');await fill(t`\begin{ex}
Một câu hỏi với gói của thầy.
\choice{Một}{\True Hai}{Ba}{Bốn}
\end{ex}`);
  await compile();assert.doesNotMatch(await page.$eval('#status',e=>e.textContent),/tối giản/);
 }
 await visit('templates');
 async function openTemplate(query){
  await page.$eval('#shelfSearch',(e,query)=>{e.value=query;e.dispatchEvent(new Event('input'))},query);
  await page.waitForFunction(()=>document.querySelectorAll('#shelfList article').length===1);
  await page.click('#shelfList article button');
  await page.waitForSelector('#editor',{visible:true});
 }
 await openTemplate('Sổ tay Toán A4 kiểu MAIN3');
 assert.match(await getSource(),/documentclass.*book/);await compile();
 await visit('templates');await openTemplate('cắt sát lề');
 assert.match(await getSource(),/documentclass.*standalone/);
 const cropped=await compile();
 if(process.env.CHDTEX_CROP_PDF)await writeFile(process.env.CHDTEX_CROP_PDF,cropped);
 await pick('#latexProfile','main3');
 await page.click('#main3Example');
 const main3Draft=await getSource();
 assert.match(main3Draft,/tdplotsetmaincoords/);
 assert.doesNotMatch(main3Draft,/documentclass/);
 await compile();assert.equal(await getSource(),main3Draft);
 await page.click('#main3Font');await compile();
 await page.click('#wrap');assert.match(await getSource(),/documentclass.*oneside/);
 await page.setViewport({width:393,height:850});
 await page.waitForFunction(()=>document.documentElement.dataset.rail==='closed');
 assert.equal(await opened(),false);
 await page.click('#navToggle');assert.ok(await opened());
 assert.ok(await page.$eval('#workPages',e=>e.inert));
 await page.keyboard.press('Escape');assert.equal(await opened(),false);
 assert.equal(await page.evaluate(()=>document.activeElement.id),'navToggle');
 await page.click('#navToggle');await page.click('#navShade',{offset:{x:370,y:44}});assert.equal(await opened(),false);
 await visit('figures');assert.equal(await opened(),false);await page.waitForSelector('#studio-root svg',{visible:true});
 const width=await page.evaluate(()=>({scroll:document.documentElement.scrollWidth,viewport:innerWidth}));
 assert.ok(width.scroll<=width.viewport+2,JSON.stringify(width));
 assert.deepEqual(errors,[]);assert.deepEqual(posts,[]);
 console.log(JSON.stringify({status:'PASS',realPrivatePack:!!process.env.CHDTEX_PACK,firstPdf:first.length,compoundPdf:pdf.length,width}));
}finally{await b.close()}
