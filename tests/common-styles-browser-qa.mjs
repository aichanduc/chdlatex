import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const {default:puppeteer}=await import(process.env.CHDTEX_PUPPETEER||'puppeteer-core');
const b=await puppeteer.launch({executablePath:process.env.CHROMIUM_BIN||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
const dir=await mkdtemp(join(tmpdir(),'chd-common-styles-'));
const t=String.raw;
try{
 const p=await b.newPage();
 await p.setViewport({width:1440,height:980});
 await p.evaluateOnNewDocument(()=>localStorage.setItem('chdtex-live-compile-v1','off'));
 await p.goto(process.env.CHDTEX_URL||'http://127.0.0.1:8783/#editor');
 await p.waitForFunction(()=>document.querySelector('#mainFile').options.length>0);
 const source=s=>p.$eval('#source',(el,v)=>{el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))},s);
 const setMode=s=>p.select('#examMode',s);
 async function run(name,ok=true){
  await p.click('#compile');
  await p.waitForFunction(()=>!document.querySelector('#compile').textContent.includes('Dừng')&&['success','error'].includes(document.querySelector('#status').dataset.kind),{timeout:150000});
  const log=await p.$eval('#log',e=>e.textContent);
  const status=await p.$eval('#status',e=>[e.dataset.kind,e.textContent]);
  assert.equal(status[0],ok?'success':'error',log.slice(-6500));
  console.log(name,status[1]);
  if(!ok)return {log,status:status[1]};
  const bytes=await p.evaluate(async()=>Array.from(new Uint8Array(await(await fetch(document.querySelector('#viewer iframe').src)).arrayBuffer())));
  const path=join(dir,name+'.pdf');await writeFile(path,Uint8Array.from(bytes));
  return {log,status:status[1],text:execFileSync('pdftotext',[path,'-'],{encoding:'utf8'})};
 }
 const snippet=t`\begin{ex}
 Visible question
 \choice{}{\True B}{C}{D}
 \choiceTF{A}{B}{\True C}{D}
 \shortans[oly]{731}
 \loigiai{Solution marker:
 \begin{itemchoice}\itemch First explanation\itemch Second explanation\end{itemchoice}}
 \end{ex}`;
 await source(snippet);
 const de=await run('exam-compat-de');
 assert.match(de.log,/Package:\s*chdexam\b/); assert.match(de.status,/không phải ex_test/);
 assert.doesNotMatch(de.text,/Solution marker|First explanation|731|Đúng/);
 await setMode('loigiai');
 const lg=await run('exam-compat-loigiai');
 assert.match(lg.text,/Solution marker/);assert.match(lg.text,/First explanation/);
 assert.match(lg.text,/731/);assert.match(lg.text,/Đúng/);
 await source(t`\documentclass{article}
 \usepackage{sty/tkz-linknodes}
 \usepackage{sty/tkz-tab-vn}
 \usepackage{sty/slashbox}
 \begin{document}
 \begin{tabular}{|l|c|}\hline\slashbox{A}{B}&7\\\hline\end{tabular}
 \begin{tikzpicture}
 \tkzTabInit{$x$/1,$f(x)$/2}{$0$,$1$}
 \tkzTabVar{-/$0$,+/$1$}
 \end{tikzpicture}
 \end{document}`);
 const std=await run('public-styles');
 assert.match(std.log,/Package:\s*tkz-linknodes/);
 assert.match(std.log,/using tkz-tab/);
 assert.match(std.log,/Package:\s*diagbox/);
 const full=t`\documentclass{article}
 \usepackage{amsmath,amssymb}
 \usepackage[loigiai]{sty/ex_test}
 \begin{document}
 \begin{ex}Visible question\choice{A}{\True B}{C}{D}\loigiai{Solution marker}\end{ex}
 \end{document}`;
 await source(full);
 const missing=await run('explicit-no-real-package',false);
 assert.match(missing.status,/gọi gói ex_test gốc/);
 if(process.env.USER_TEX){
  await (await p.$('#pick')).uploadFile(process.env.USER_TEX);
  await p.waitForFunction(()=>document.querySelector('#source').value.includes('ĐỀ ÔN TẬP SỐ 1'));
  await setMode('dethi');
  assert.doesNotMatch((await run('user-no-upload-de')).text,/Quan sát đồ thị/);
  await setMode('loigiai');
  assert.match((await run('user-no-upload-loigiai')).text,/Quan sát đồ thị/);
 }
 if(process.env.CHDTEX_EX_TEST){
  await p.evaluate(()=>location.hash='packages');await p.waitForSelector('#packages',{visible:true});
  await (await p.$('#packPick')).uploadFile(process.env.CHDTEX_EX_TEST);
  await p.waitForFunction(()=>document.querySelector('#packList').textContent.includes('ex_test.sty'));
  await p.evaluate(()=>location.hash='editor');await p.waitForSelector('#editor',{visible:true});
  await source(full);
  const real=await run('explicit-personal-package');
  assert.match(real.log,/Package:\s*ex_test\b/);assert.match(real.text,/Solution marker/);
  assert.doesNotMatch(real.log,/Package:\s*chdexam\b/);
 }
}finally{await b.close();await rm(dir,{recursive:true,force:true})}
