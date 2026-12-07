import assert from 'node:assert/strict';
import {mkdtemp,rm,readFile,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {setTimeout as pause} from 'node:timers/promises';
import {mainTemplates} from '../modules/main-templates.mjs';

const {default:puppeteer}=await import(process.env.CHDTEX_PUPPETEER||'puppeteer-core');
const browser=await puppeteer.launch({executablePath:process.env.CHROMIUM_BIN||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
const folder=process.env.CHDTEX_DOWNLOADS||await mkdtemp(join(tmpdir(),'chdtex-downloads-'));
try{
 const page=await browser.newPage(), errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('dialog',d=>d.accept());
 const client=await page.createCDPSession();
 await client.send('Page.setDownloadBehavior',{behavior:'allow',downloadPath:folder});
 await page.setViewport({width:1440,height:900});
 await page.goto(process.env.CHDTEX_URL||'http://127.0.0.1:8768/');
 const marker='No-overwrite QA marker. '+String.raw`\frac{a}{b} \frac{x}{y}`;
 await page.$eval('#source',(el,v)=>{el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))},marker);
 await page.click('#findToggle');
 await page.type('#findText','\\frac');
 await page.type('#replaceText','\\dfrac');
 await page.click('#findNext');
 assert.equal(await page.$eval('#source',e=>e.value.slice(e.selectionStart,e.selectionEnd)),'\\frac');
 await page.click('#replaceAll');
 assert.equal(await page.$eval('#source',e=>e.value),marker.replaceAll('\\frac','\\dfrac'));
 await page.click('#replaceUndo');
 assert.equal(await page.$eval('#source',e=>e.value),marker);
 await page.click('#findClose');
 await page.evaluate(()=>location.hash='templates');
 await page.waitForSelector('.main-template',{visible:true});
 await page.select('#shelfKind','main');
 assert.equal(await page.$$eval('#shelfList article',els=>els.length),6);
 const download=async (selector,name)=>{
  await page.click(selector);
  for(let i=0;i<50;i++){try{return await readFile(join(folder,name),'utf8')}catch{}await pause(100)}
  throw Error('Download not found: '+name);
 };
 const first=mainTemplates[0];
 assert.equal(await download('.main-template .row button:nth-child(2)',first.filename),first.code);
 await page.waitForFunction(()=>document.querySelector('.main-thumb img')?.naturalWidth>0);
 await page.click('.main-template .primary');
 await page.waitForFunction(v=>document.querySelector('#mainFile').value===v,{},first.filename);
 await page.waitForFunction(()=>!document.querySelector('#editor').hidden&&!document.querySelector('#downloadPdf').disabled,{timeout:90000});
 assert.equal(await page.$eval('#source',el=>el.value),first.code);
 await page.select('#activeFile','main.tex');
 assert.equal(await page.$eval('#source',el=>el.value),marker);
 await page.evaluate(()=>location.hash='figures');
 await page.waitForSelector('#studio-root [data-preset]',{visible:true});
 await page.select('#studio-root [data-preset]','oxyz');
 await page.$eval('#studio-root [data-field=label]',e=>{e.value='Điểm M';e.dispatchEvent(new Event('input',{bubbles:true}))});
 const snippet=await page.$eval('#studio-root [data-code]',e=>e.value);
 assert.doesNotMatch(snippet,/\\documentclass/);
 const exact=await download('#studio-root [data-act=tex]','chdtex-ban-ve.tex');
 assert.match(exact,/\\documentclass/);
 assert.match(exact,/\\usepackage\{[^}]*tikz/);
 assert.ok(exact.includes(snippet.trim()),'Unchanged TikZ included in standalone document');
 assert.match(exact,/Điểm M/u);
 await page.evaluate(()=>location.hash='editor');
 await page.waitForSelector('#pick');
 const pick=await page.$('#pick');await pick.uploadFile(join(folder,'chdtex-ban-ve.tex'));
 await page.waitForFunction(()=>document.querySelector('#mainFile').value==='chdtex-ban-ve.tex'&&!document.querySelector('#downloadPdf').disabled,{timeout:90000});
 if(process.env.CHDTEX_DOWNLOADS){
  const bytes=new Uint8Array(await page.evaluate(async()=>Array.from(new Uint8Array(await(await fetch(document.querySelector('#viewer iframe').src)).arrayBuffer()))));
  await writeFile(join(folder,'chdtex-ban-ve.pdf'),bytes);
 }
 await page.evaluate(()=>location.hash='templates');
 await page.waitForSelector('.main-template',{visible:true});
 await page.setViewport({width:390,height:844});
 await page.waitForFunction(()=>document.documentElement.scrollWidth<=innerWidth,{timeout:5000});
 assert.deepEqual(errors,[]);
 console.log('Template gallery, native download, auto compile, no-overwrite and mobile QA passed.');
}finally{
 await browser.close();
 if(!process.env.CHDTEX_DOWNLOADS)await rm(folder,{recursive:true,force:true});
}
