import assert from 'node:assert/strict';
import {setTimeout as pause} from 'node:timers/promises';
import {writeFile} from 'node:fs/promises';
const {default:puppeteer}=await import(process.env.CHDTEX_PUPPETEER||'puppeteer-core');
const browser=await puppeteer.launch({executablePath:process.env.CHROMIUM_BIN||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
try{
 const page=await browser.newPage(), errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto(process.env.CHDTEX_URL||'http://127.0.0.1:8764/',{waitUntil:'domcontentloaded'});
 const checked=()=>page.$eval('#liveCompile',el=>el.checked);
 const fill=value=>page.$eval('#source',(el,value)=>{el.value=value;el.dispatchEvent(new Event('input',{bubbles:true}))},value);
 const pdfUrl=()=>page.$eval('#viewer',el=>el.querySelector('iframe')?.src||'');
 const waitForPdf=(old='')=>page.waitForFunction(old=>!document.querySelector('#downloadPdf').disabled&&document.querySelector('#viewer iframe')?.src!==old,{timeout:90000},old);
 const fixture=name=>String.raw`\documentclass{article}
\begin{document}
${name}
\end{document}`;
 assert.equal(await checked(),true,'Default is enabled');
 await waitForPdf(); // starter document compiles on entry
 const starter=await pdfUrl();
 await fill(fixture('First draft'));
 await fill(fixture('Latest draft'));
 await waitForPdf(starter);
 const latest=await pdfUrl();
 await fill(fixture(String.raw`\CHDBadCommand`));
 await page.waitForFunction(()=>document.querySelector('#status').dataset.kind==='error',{timeout:90000});
 assert.equal(await pdfUrl(),latest,'Failed auto compilation keeps prior PDF');
 assert.equal(await page.$eval('#logbox',el=>el.open),false,'Automatic errors do not force open the log');
 await fill(fixture('Corrected draft'));
 await waitForPdf(latest);
 const corrected=await pdfUrl();
 await fill(fixture('Manual only'));
 await page.click('#liveCompile');
 assert.equal(await checked(),false);
 await pause(1250);
 assert.equal(await pdfUrl(),corrected,'Unchecking cancels queued compilation');
 await page.click('#compile');
 await waitForPdf(corrected);
 await page.reload({waitUntil:'domcontentloaded'});
 assert.equal(await checked(),false,'Remembers disabled preference');
 await pause(1250);assert.equal(await pdfUrl(),'');
 await page.click('#liveCompile');
 await waitForPdf();
 const manual=await pdfUrl();
 await page.$eval('#source',el=>el.dispatchEvent(new CompositionEvent('compositionstart')));
 await fill(fixture('IME draft'));
 await pause(1250);assert.equal(await pdfUrl(),manual,'No compilation during IME composition');
 await page.$eval('#source',el=>el.dispatchEvent(new CompositionEvent('compositionend')));
 await waitForPdf(manual);
 const current=await pdfUrl();
 if(process.env.CHDTEX_LIVE_PDF)await writeFile(process.env.CHDTEX_LIVE_PDF,new Uint8Array(await page.evaluate(async()=>Array.from(new Uint8Array(await (await fetch(document.querySelector('#viewer iframe').src)).arrayBuffer())))));
 await fill('   ');
 await pause(1250);
 assert.equal(await pdfUrl(),current,'Empty source is not compiled');
 assert.equal(await page.$eval('#downloadPdf',el=>el.disabled),true,'Stale PDF cannot be downloaded as current');
 await page.setViewport({width:390,height:844});
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 assert.deepEqual(errors,[]);
 console.log('Live compile browser QA passed');
}finally{await browser.close()}
