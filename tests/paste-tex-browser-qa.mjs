import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
const {default:puppeteer}=await import(process.env.CHDTEX_PUPPETEER||'puppeteer-core');
const b=await puppeteer.launch({executablePath:process.env.CHROMIUM_BIN||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
const dir=await mkdtemp(join(tmpdir(),'chd-paste-qa-'));
try{
 const p=await b.newPage(),errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.setViewport({width:1400,height:980});
 await p.goto(process.env.CHDTEX_URL||'http://127.0.0.1:8783/#editor');
 await p.waitForFunction(()=>document.querySelector('#mainFile').options.length>0);
 const def=String.raw`1. **Kiểm tra:** kết quả $85\text{–}90\\%$ và $L\_{\text{rate}}$.
2. **Dữ liệu & kết quả:** đoạn mã `+'`confidence = 0.96`'+'.';
 const text=process.env.USER_MARKDOWN?await readFile(process.env.USER_MARKDOWN,'utf8'):def;
 const enter=s=>p.$eval('#source',(el,content)=>{el.value=content;el.dispatchEvent(new Event('input',{bubbles:true}))},s);
 const get=()=>p.$eval('#source',el=>el.value);
 const compile=async (name,auto=false)=>{
  if(!auto)await p.click('#compile');
  await p.waitForFunction(()=>!document.querySelector('#compile').textContent.includes('Dừng')&&['success','error'].includes(document.querySelector('#status').dataset.kind)&&!document.querySelector('#downloadPdf').disabled,{timeout:120000}).catch(async e=>{
   throw Error((await p.$eval('#log',x=>x.textContent)).slice(-5000),{cause:e});
  });
  const pdf=await p.evaluate(async()=>Array.from(new Uint8Array(await(await fetch(document.querySelector('#viewer iframe').src)).arrayBuffer())));
  const file=join(dir,name+'.pdf');
  await writeFile(file,Uint8Array.from(pdf));
  if(process.env.USER_PDF&&name==='markdown')await writeFile(process.env.USER_PDF,Uint8Array.from(pdf));
  return execFileSync('pdftotext',['-layout',file,'-'],{encoding:'utf8'});
 };
 assert.equal(await p.$eval('#liveCompile',e=>e.checked),true);
 await enter(text);
 assert.match(await p.$eval('#sourceMode',el=>el.textContent),/Markdown/);
 const pdf=await compile('markdown',true);
 assert.match(pdf,/85\s*[–−-]\s*90%/);
 assert.match(pdf,/confidence\s*=\s*0\.96/);
 assert.match(pdf,/rate/);
 assert.doesNotMatch(pdf,/\*\*/);
 if(process.env.USER_MARKDOWN){assert.match(pdf,/Trọng tâm|trọng tâm/);assert.match(pdf,/Block Bootstrap/);assert.match(pdf,/23,9345/)}
 assert.equal(await get(),text);
 await p.click('#liveCompile');
 p.once('dialog',d=>d.dismiss());
 await p.click('#wrap');assert.equal(await get(),text);
 p.once('dialog',d=>d.accept());
 await p.click('#wrap');assert.match(await get(),/\\documentclass/); assert.match(await get(),/\\textbf/);
 await compile('converted');
 await p.select('#latexProfile','prose');
 await enter('Văn bản thường: 100% & mã x_y.');
 assert.match(await compile('plain'),/100% & mã x_y/);
 const worked=String.raw`## Đạo hàm
**Lời giải.**
\[
\begin{aligned}
f'(x)&=2x\\
f'(2)&=4
\end{aligned}
\]
$$
u=73
$$
Kết luận.`;
 for(const profile of ['auto','prose']){
  await p.select('#latexProfile',profile);
  await enter(worked);
  const result=await compile('display-'+profile);
  assert.match(result,/Lời giải/);
  assert.match(result,/2x/);
  assert.match(result,/u\s*=\s*73/);
  assert.doesNotMatch(result,/\*\*|begin|aligned|\$\$/);
  assert.equal(await get(),worked);
 }
 const ai=['## Giải phương trình','1. **Rút gọn.**','','   ```latex',
  String.raw`   \frac{81}{9}=9`,'   ```','','2. **Kết luận.**','```math','u^2=81','```',
  '```python','print("x_1%")','```','```tex',String.raw`\documentclass{article}`,'```'].join('\n');
 for(const profile of ['auto','prose']){
  await p.select('#latexProfile',profile);
  await enter(ai);
  const result=await compile('ai-'+profile);
  assert.match(result,/Rút gọn/);
  assert.match(result,/2\.\s*Kết luận/);
  assert.match(result,/81/);
  assert.match(result,/print\("x_1%"\)/);
  assert.match(result,/documentclass/);
  assert.doesNotMatch(result,/frac|\`\`\`/);
  assert.equal(await get(),ai);
 }
 await p.select('#latexProfile','auto');
 await enter(String.raw`\begin{tikzpicture}\draw (0,0)--(1,0) node {TikZ};\end{tikzpicture}`);
 assert.match(await compile('tikz'),/TikZ/);
 assert.deepEqual(errors,[]);
 console.log('Markdown live compile, source preserved and explicit conversion, prose and TikZ verified.');
}finally{await b.close();await rm(dir,{recursive:true,force:true})}
