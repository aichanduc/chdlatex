import assert from 'node:assert/strict';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {zip} from '../modules/project.mjs';
const {default:p}=await import(process.env.CHDTEX_PUPPETEER||'puppeteer-core');
const browser=await p.launch({executablePath:process.env.CHROMIUM_BIN||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
const base=process.env.CHDTEX_URL||'http://127.0.0.1:8764/';
const dir=await mkdtemp(path.join(os.tmpdir(),'chdtex-ai-'));
const page=await browser.newPage(), requests=[],errors=[];
const t=String.raw;
const xml=t`<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math"><w:body>
<w:p><w:r><w:t>Đề toán Word</w:t></w:r></w:p>
<w:p><m:oMath><m:sSup><m:e><m:r><m:t>x</m:t></m:r></m:e><m:sup><m:r><m:t>2</m:t></m:r></m:sup></m:sSup></m:oMath></w:p>
</w:body></w:document>`;
const latex=t`\section*{Bản nháp tiếng Việt}
\[
 x^2-5x+6=0
\]
`;
const imageCode=t`\begin{tikzpicture}
\draw[thick,teal] (0,0)--(2,0)--(1,1.5)--cycle;
\end{tikzpicture}`;
await writeFile(path.join(dir,'math.docx'),new Uint8Array(await zip({'word/document.xml':xml}).arrayBuffer()));
await writeFile(path.join(dir,'photo.png'),Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+4xkwAAAAASUVORK5CYII=','base64'));
// Tiny valid, unencrypted PDF with selectable text and correct cross-reference.
function fixturePDF(){
 const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];
 const stream='BT /F1 15 Tf 60 760 Td (A local PDF math example: x^2+2x+1=0.) Tj ET\n';
 objects.push('<< /Length '+stream.length+' >>\nstream\n'+stream+'endstream');
 let out='%PDF-1.4\n',offsets=[];
 objects.forEach((str,i)=>{offsets.push(out.length);out+=(i+1)+' 0 obj\n'+str+'\nendobj\n'});
 const xref=out.length;out+='xref\n0 '+(objects.length+1)+'\n0000000000 65535 f \n'+offsets.map(x=>String(x).padStart(10,'0')+' 00000 n \n').join('');
 out+='trailer\n<< /Size '+(objects.length+1)+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';return out;
}
await writeFile(path.join(dir,'handout.pdf'),fixturePDF());
try{
 await page.setViewport({width:1420,height:980});
 page.on('pageerror',e=>errors.push(e.message));
 let allow=true;
 page.on('dialog',d=>d[allow?'accept':'dismiss']());
 await page.setRequestInterception(true);
 page.on('request',async req=>{
  const u=new URL(req.url());
  if(!['generativelanguage.googleapis.com','openrouter.ai','api.deepseek.com'].includes(u.hostname))return req.continue();
  const headers={'access-control-allow-origin':'*','access-control-allow-headers':'content-type,x-goog-api-key,authorization','access-control-allow-methods':'GET,POST,OPTIONS','content-type':'application/json'};
  if(req.method()==='OPTIONS')return req.respond({status:204,headers});
  requests.push({host:u.hostname,url:req.url(),method:req.method(),body:req.postData()||'',headers:req.headers()});
  let data;
  if(req.method()==='GET'){
   data=u.hostname==='generativelanguage.googleapis.com'?{models:[{name:'models/gemini-test-vision',displayName:'Gemini QA',supportedGenerationMethods:['generateContent']}]}:{data:[{id:'model-test'}]};
  } else if(u.hostname==='generativelanguage.googleapis.com'){
   data={candidates:[{content:{parts:[{text:latex}]},finishReason:'STOP'}]};
  }else{
   data={choices:[{message:{content:u.hostname==='openrouter.ai'?imageCode:latex},finish_reason:'stop'}]};
  }
  return req.respond({status:200,headers,body:JSON.stringify(data)});
 });
 const set=async(sel,v)=>page.$eval(sel,(el,v)=>{el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}))},v);
 const waitStatus=async(pat)=>page.waitForFunction(pat=>new RegExp(pat).test(document.querySelector('#aiStatus')?.textContent||''),{},pat);
 const pick=async(name)=>{const x=await page.$('#aiFile');await x.uploadFile(path.join(dir,name));};
 const get=sel=>page.$eval(sel,e=>e.value);
 await page.goto(base+'#ai',{waitUntil:'networkidle0'});await page.waitForSelector('#aiRun');
 await page.click('#aiExample');
 assert.match(await get('#aiOutput'),/Ví dụ có sẵn/);
 assert.equal(requests.length,0);
 await set('#aiOutput',''); await set('#aiText','');
 await set('#aiKey','gemini-test-key-never-real');
 assert.equal(await page.evaluate(()=>localStorage.getItem('chdtex-ai-key-v1:gemini')),null);
 await page.click('#aiRemember');assert.equal(await page.evaluate(()=>localStorage.getItem('chdtex-ai-key-v1:gemini')),'gemini-test-key-never-real');
 await page.click('#aiLoadModels');await waitStatus('Đã nạp');
 assert.equal(requests.length,1);assert.equal(requests[0].method,'GET');assert.ok(!requests[0].url.includes('gemini-test-key'));
 await pick('math.docx');await page.click('#aiRun');await waitStatus('Tạo mã LaTeX lần nữa');
 assert.match(await get('#aiText'),/Đề toán Word/);assert.match(await get('#aiText'),/x.*2/s);assert.equal(requests.length,1);
 allow=false;await page.click('#aiRun');await waitStatus('chưa được gửi');
 assert.equal(requests.length,1);
 allow=true;await page.click('#aiRun');await waitStatus('Đã tạo bản nháp');
 assert.equal(requests.length,2);assert.match(requests[1].body,/Đề toán Word/);
 assert.doesNotMatch(requests[1].body,/inlineData|inline_data|gemini-test-key/);
 assert.match(await get('#aiOutput'),/Bản nháp tiếng Việt/);
 await page.click('#aiOpen');await page.waitForSelector('#editor',{visible:true});
 assert.equal(await get('#mainFile'),'ai-ban-nhap.tex');
 assert.equal(await page.$$eval('#mainFile option',a=>a.map(x=>x.value).includes('main.tex')),true);
 assert.equal(await page.$('#viewer iframe'),null);
 await page.click('#compile');
 await page.waitForFunction(()=>document.querySelector('#status').dataset.kind==='success',{timeout:100000});
 await page.click('[data-page=ai]');await page.waitForSelector('#aiRun',{visible:true});
 await set('#aiProvider','openrouter');assert.equal(await get('#aiKey'),'');
 await set('#aiKey','openrouter-test-key-never-real');await set('#aiOutput','');await set('#aiText','');
 await set('#aiMode','tikz');await pick('photo.png');await page.click('#aiRun');await waitStatus('Đã tạo bản nháp');
 assert.equal(requests.at(-1).host,'openrouter.ai');assert.match(requests.at(-1).body,/data:image\/png;base64/);assert.match(await get('#aiOutput'),/tikzpicture/);
 await set('#aiProvider','deepseek');assert.equal(await get('#aiKey'),'');await set('#aiKey','deepseek-test-key-never-real');
 await set('#aiMode','latex');await set('#aiOutput','');await pick('handout.pdf');
 await page.click('#aiExtract');await waitStatus('Đã tách chữ');
 assert.match(await get('#aiText'),/A local PDF math example/);
 await page.click('#aiRun');await waitStatus('Đã tạo bản nháp');
 assert.equal(requests.at(-1).host,'api.deepseek.com');
 assert.match(requests.at(-1).body,/A local PDF math example/);
 assert.doesNotMatch(requests.at(-1).body,/base64|deepseek-test-key/);
 await set('#aiProvider','gemini');assert.equal(await get('#aiKey'),'gemini-test-key-never-real');
 await page.click('#aiForget');assert.equal(await get('#aiKey'),'');
 assert.equal(await page.evaluate(()=>localStorage.getItem('chdtex-ai-key-v1:gemini')),null);
 assert.equal(await page.evaluate(()=>localStorage.getItem('chdtex-ai-key-v1:openrouter')),null);
 await page.setViewport({width:393,height:830});
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
 assert.deepEqual(errors,[]);
 console.log('AI Studio browser PASS: consent, local Word/PDF, three routes, dedicated draft, real pdfLaTeX, key isolation and mobile.');
}finally{await browser.close();await rm(dir,{recursive:true,force:true});}
