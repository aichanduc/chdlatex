import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
const {default:p}=await import(process.env.CHDTEX_PUPPETEER||'puppeteer-core');
const base=process.env.CHDTEX_URL||'http://127.0.0.1:8764/';
const b=await p.launch({executablePath:process.env.CHROMIUM_BIN||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
const page=await b.newPage();const pageErrors=[],external=[];
page.on('pageerror',e=>pageErrors.push(e.message));
page.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(base))external.push({url:r.url(),method:r.method(),post:r.hasPostData()})});
const visit=async hash=>{await page.click('[data-page='+hash+']');await page.waitForSelector('#'+hash,{visible:true})};
const compile=async()=>{await page.click('#compile');await page.waitForFunction(()=>document.querySelector('#compile').textContent.includes('Biên dịch'),{timeout:150000});return page.$eval('#status',e=>[e.dataset.kind,e.textContent]);};
try{
 await page.setViewport({width:1440,height:1000});await page.goto(base,{waitUntil:'networkidle0'});await page.waitForFunction(()=>document.querySelector('#source').value.includes('Ôn tập Toán'));
 if(process.env.CHDTEX_SCREENSHOT)await page.screenshot({path:process.env.CHDTEX_SCREENSHOT,fullPage:true});
 await visit('matrix');assert.match(await page.$eval('#matrixBody',e=>e.textContent),/4 câu phát hiện/);
 await visit('bank');await page.click('#bankAdd');await page.waitForFunction(()=>document.querySelectorAll('#bankList article').length===4);await page.waitForFunction(()=>document.querySelector('#toast').textContent.includes('Đã lưu'));await page.reload({waitUntil:'networkidle0'});await page.waitForFunction(()=>document.querySelectorAll('#bankList article').length===4);
 await visit('variants');await page.click('#generate');assert.equal(await page.$$eval('#variantList article',v=>v.length),5);
 await visit('omr');await page.waitForFunction(()=>document.querySelector('#sheet').textContent.match(/PHIẾU TRẢ LỜI/i));
 await visit('figures');assert.ok(await page.$('#figureMount svg'));
 await visit('tools');assert.ok(await page.$('#docx:not([disabled])'));
 await visit('templates');assert.ok(await page.$$eval('#shelfList article',a=>a.length>=7));
 await visit('convert');await page.$eval('#convertSource',e=>{e.value='Câu 1. Tính đạo hàm.\nA. 1\nB. 2\nC. 3\nD. 4\nĐáp án: A';e.dispatchEvent(new Event('input',{bubbles:true}))});await page.click('#runConvert');await page.waitForFunction(()=>document.querySelector('#convertOutput').value.includes('choice'));
 await visit('packages');
 if(process.env.CHDTEX_PACK){
  const input=await page.$('#packPick');await input.uploadFile(process.env.CHDTEX_PACK);
  await page.waitForFunction(()=>document.querySelector('#packList').textContent.includes('4 tệp đã lưu'));
  await page.reload({waitUntil:'networkidle0'});await page.waitForFunction(()=>document.querySelector('#packList').textContent.includes('ex_test.sty'));
 }
 await visit('editor');
 await page.click('#quick');await page.waitForSelector('#quickView[open]');await page.click('#closeQuick');
 if(process.env.CHDTEX_RUN_TEX!=='0'){
  const result=await compile();if(result[0]!=='success')console.error(await page.$eval('#log',e=>e.textContent));assert.equal(result[0],'success',result[1]);
  const pdf=Uint8Array.from(await page.evaluate(async()=>Array.from(new Uint8Array(await (await fetch(document.querySelector('#viewer iframe').src)).arrayBuffer()))));
  assert.equal(new TextDecoder().decode(pdf.slice(0,5)),'%PDF-');if(process.env.CHDTEX_PDF)await writeFile(process.env.CHDTEX_PDF,pdf);
  await page.$eval('#source',e=>{e.value=e.value.replace('\\begin{document}','\\usepackage{chdpackage_missing_this_test}\n\\begin{document}');e.dispatchEvent(new Event('input',{bubbles:true}))});
  const missing=await compile();assert.equal(missing[0],'error');assert.match(await page.$eval('#log',e=>e.textContent),/chdpackage_missing_this_test/i);
 }
 await page.setViewport({width:393,height:850});await page.reload({waitUntil:'networkidle0'});await page.waitForFunction(()=>document.querySelector('#source').value.length>10);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
 assert.deepEqual(pageErrors,[]);assert.equal(external.some(x=>x.method!=='GET'||x.post),false);
 console.log(JSON.stringify({result:'PASS',tex:process.env.CHDTEX_RUN_TEX!=='0',external:external.length,pageErrors}));
}finally{await b.close()}
