import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { recognizeImage } from '../modules/ocr.mjs';

test('OCR rejects oversized, invalid and cancelled files before browser initialization',async()=>{
 await assert.rejects(recognizeImage(null),/chọn một ảnh/);
 await assert.rejects(recognizeImage(new Blob(['a'],{type:'image/svg+xml'})),/Chỉ nhận ảnh/);
 await assert.rejects(recognizeImage(new Blob([new Uint8Array(13*1024*1024)],{type:'image/png'})),/12 MB/);
 const signal=AbortSignal.abort();
 await assert.rejects(recognizeImage(new Blob(['a'],{type:'image/png'}),{signal}),{name:'AbortError'});
});
test('real Chromium OCR uses only self-hosted assets and recognizes Vietnamese text',{timeout:65_000},async t=>{
 const chrome=process.env.CHD_BROWSER, pptr=process.env.CHD_PUPPETEER;
 if(!chrome||!pptr)return t.skip('set CHD_BROWSER and CHD_PUPPETEER for end-to-end browser testing');
 await access(new URL('../vendor/ocr/runtime/vie.traineddata.gz',import.meta.url));
 const require=createRequire(import.meta.url);
 const {launch}=require(pptr);
 const root=new URL('../',import.meta.url);
 const served=[];
 const server=createServer(async(req,res)=>{
  try{
   const pathname=new URL(req.url,'http://localhost').pathname;
   served.push([req.method,pathname]);
   if(pathname==='/'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end('<!doctype html><html lang="vi"><meta charset="utf-8"><div id="ocr"></div></html>');return;}
   if(!/^\/(?:modules\/ocr\.mjs|vendor\/ocr\/runtime\/[A-Za-z0-9._-]+)$/.test(pathname)){res.writeHead(404);res.end();return;}
   const buffer=await readFile(new URL(pathname.slice(1),root));
   res.writeHead(200,{'Content-Type':/\.(?:js|mjs)$/.test(pathname)?'text/javascript':'application/octet-stream'});res.end(buffer);
  }catch{res.writeHead(404);res.end();}
 });
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
 const host='http://127.0.0.1:'+server.address().port;
 let browser;
 try{
  browser=await launch({headless:true,executablePath:chrome,args:['--no-sandbox','--disable-dev-shm-usage','--disable-background-networking']});
  const page=await browser.newPage();
  const outside=[], browserErrors=[];
  page.on('workercreated',worker=>{if(!worker.url().startsWith(host+'/'))outside.push(worker.url());});
  page.on('pageerror',e=>browserErrors.push(e.message));
  await page.setRequestInterception(true);
  page.on('request',req=>{
   if(req.url().startsWith('data:')){void req.continue();return;} // Embedded WASM, not a network origin.
   if(!req.url().startsWith(host+'/')){outside.push(req.url().slice(0,300));void req.abort();return;}
   if(req.method()!=='GET'){outside.push(req.method()+' '+req.url());void req.abort();return;}
   void req.continue();
  });
  await page.goto(host);
  const result=await page.evaluate(async()=>{
   const {mountOCR}=await import('/modules/ocr.mjs');
   let received='';
   mountOCR(document.getElementById('ocr'),{onText:text=>{received=text;}});
   const canvas=document.createElement('canvas');canvas.width=1850;canvas.height=400;
   const ctx=canvas.getContext('2d');
   ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle='black';
   ctx.font='70px "DejaVu Sans", sans-serif';
   ctx.fillText('KIỂM TRA CUỐI KỲ',70,125);
   ctx.font='58px "DejaVu Sans", sans-serif';
   ctx.fillText('Tính giá trị lớn nhất của hàm số.',70,235);
   ctx.fillText('Find the maximum value of the function.',70,325);
   const png=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
   const files=new DataTransfer();files.items.add(new File([png],'sample.png',{type:'image/png'}));
   const get=name=>document.querySelector('[data-field="'+name+'"]');
   get('file').files=files.files;get('file').dispatchEvent(new Event('change'));
   get('go').click();
   await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>{observer.disconnect();reject(new Error(get('status').textContent));},25000);
    const observer=new MutationObserver(()=>{
     if(!get('go').disabled){clearTimeout(timer);observer.disconnect();resolve();}
    });
    observer.observe(get('go'),{attributes:true});
   });
   get('insert').click();
   return {text:get('output').value,received,status:get('status').textContent};
  });
  assert.match(result.text,/KIỂM TRA CUỐI KỲ/);
  assert.match(result.text,/Tính giá trị lớn nhất của hàm số/);
  assert.match(result.text,/Find the maximum value of the function/);
  assert.equal(result.received,result.text,result.status);
  assert.deepEqual(browserErrors,[]);
  assert.deepEqual(outside,[]);
  assert.ok(served.some(([,p])=>p.endsWith('vie.traineddata.gz')));
  assert.ok(served.some(([,p])=>p.endsWith('eng.traineddata.gz')));
  assert.ok(served.every(([method])=>method==='GET'));
 }finally{
  await browser?.close();
  await new Promise(resolve=>server.close(resolve));
 }
});
