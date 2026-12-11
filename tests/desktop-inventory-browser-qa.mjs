import assert from 'node:assert/strict';
import {mkdtemp,writeFile,readFile,rm,readdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {unpack} from '../modules/project.mjs';
const {default:puppeteer}=await import(process.env.CHDTEX_PUPPETEER||'puppeteer-core');
const b=await puppeteer.launch({executablePath:process.env.CHROMIUM_BIN||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
const dir=await mkdtemp(join(tmpdir(),'chd-inventory-'));
const t=String.raw;
try{
 const p=await b.newPage();await p.setViewport({width:1440,height:980});
 await p.evaluateOnNewDocument(()=>localStorage.setItem('chdtex-live-compile-v1','off'));
 const cdp=await p.createCDPSession();await cdp.send('Page.setDownloadBehavior',{behavior:'allow',downloadPath:dir});
 const sty=join(dir,'ex_test.sty'),other=join(dir,'private-note.tex');
 await writeFile(sty,t`\ProvidesPackage{ex_test}[2026/12/11 Local QA fixture]`);await writeFile(other,'Unrelated notes');
 await p.goto(process.env.CHDTEX_URL||'http://127.0.0.1:8783/#packages');
 await p.waitForSelector('#packages',{visible:true});
 await (await p.$('#packPick')).uploadFile(sty,other);
 await p.waitForFunction(()=>document.querySelector('#packList').textContent.includes('private-note.tex'));
 const go=async h=>{await p.evaluate(x=>location.hash=x,h);await p.waitForSelector('#'+h,{visible:true})};
 await go('editor');
 const source=t`\documentclass{article}
\usepackage[dethi]{sty/ex_test}
\begin{document}Test.\end{document}`;
 await p.$eval('#source',(e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))},source);
 const open=async()=>{
  await go('tools');await p.click('#desktopExport');
  await p.waitForFunction(()=>!document.querySelector('#goDesktop').disabled);
 };
 await open();
 assert.match(await p.$eval('#desktopNeeds',e=>e.textContent),/Cần có trên máy.*sty\/ex_test/);
 assert.doesNotMatch(await p.$eval('#desktopFiles',e=>e.textContent),/private-note|ex_test/);
 const expected='ChdTex-du-an-TeX-tren-may.zip';
 async function readZip(){
  for(let i=0;i<100;i++){if((await readdir(dir)).includes(expected))break;await new Promise(r=>setTimeout(r,100))}
  const data=await readFile(join(dir,expected));await rm(join(dir,expected));return unpack(data);
 }
 const warning=new Promise(resolve=>p.once('dialog',async d=>{const msg=d.message();await d.accept();resolve(msg)}));
 await p.click('#goDesktop');assert.match(await warning,/ZIP không kèm sty\/ex_test/);
 const unmarked=await readZip();
 assert.ok(!unmarked['sty/ex_test.sty']&&!unmarked['private-note.tex']);
 assert.match(unmarked['CHDTEX-HUONG-DAN-BIEN-DICH.txt'],/Cần có trên máy/);
 await open();
 await p.click('#desktopPack');
 await p.waitForFunction(()=>document.querySelector('#desktopNeeds').textContent.includes('Kèm trong ZIP'));
 assert.match(await p.$eval('#desktopFiles',e=>e.textContent),/private-note\.tex \(kho cá nhân\)/);
 await p.click('#goDesktop');
 const opted=await readZip();
 assert.ok(opted['sty/ex_test.sty']);assert.equal(opted['private-note.tex'],'Unrelated notes');
 assert.match(opted['CHDTEX-HUONG-DAN-BIEN-DICH.txt'],/Kèm trong ZIP/);
 assert.doesNotMatch(opted['CHDTEX-HUONG-DAN-BIEN-DICH.txt'],/Cần có trên máy, ZIP/);
 await go('editor');assert.equal(await p.$eval('#source',e=>e.value),source);
 console.log('Archive inventory matches the UI and ZIP guide, without modifying the current draft.');
}finally{await b.close();await rm(dir,{force:true,recursive:true})}
