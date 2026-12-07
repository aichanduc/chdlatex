import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
const {default:puppeteer}=await import(process.env.CHDTEX_PUPPETEER||'puppeteer-core');
const browser=await puppeteer.launch({executablePath:process.env.CHROMIUM_BIN||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
try {
 const page=await browser.newPage(),errors=[],posts=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('request',r=>{if(!['GET','HEAD'].includes(r.method()))posts.push(r.url())});
 await page.setViewport({width:1440,height:920});
 await page.evaluateOnNewDocument(()=>localStorage.setItem('chdtex-live-compile-v1','off'));
 const url=new URL(process.env.CHDTEX_URL||'http://127.0.0.1:8778/');url.hash='learn';
 await page.goto(url.href);
 await page.waitForSelector('#learn',{visible:true});
 await page.waitForFunction(()=>document.querySelector('#buildCount').textContent==='60 dạng');
 const all=await page.$eval('#buildKind',el=>[...el.querySelectorAll('optgroup')].map(x=>({label:x.label,options:[...x.children].map(y=>[y.value,y.textContent])})));
 assert.equal(all.length,7);
 assert.equal(all.flatMap(x=>x.options).length,60);
 const input=async(selector,value)=>page.$eval(selector,(el,value)=>{el.value=value;el.dispatchEvent(new Event('input',{bubbles:true}))},value);
 const code=()=>page.$eval('#buildCode',el=>el.textContent);
 const visit=async name=>{await page.evaluate(name=>location.hash=name,name);await page.waitForSelector('#'+name,{visible:true});};
 const compile=async ()=>{
  await page.click('#compile');
  await page.waitForFunction(()=>!document.querySelector('#compile').textContent.includes('Dừng')&&['error','success'].includes(document.querySelector('#status').dataset.kind),{timeout:130000});
  const message=await page.$eval('#status',el=>el.dataset.kind);
  const log=await page.$eval('#log',el=>el.textContent);
  assert.equal(message,'success',log.slice(-4400));
  return log;
 };
 const payload=[];
 for(const [i,group] of all.entries()){
  if(i)payload.push('\\clearpage');
  payload.push('\\section*{'+group.label.replaceAll('·','/')+'}');
  for(const [id,label] of group.options){
   await page.select('#buildKind',id);
   const rendered=await code();
   assert.ok(rendered.length>10,id);
   if(id==='table'||id==='list')payload.push('\\par\\medskip');
   payload.push('\\noindent\\textbf{'+label.replaceAll('·','/').replaceAll('&','\\&').replaceAll('×','x').replaceAll('∑','tổng').replaceAll('∏','tích')+'}\\par',rendered);
  }
 }
 await input('#buildSearch','xac suat co dieu kien');
 assert.equal(await page.$eval('#buildKind',el=>el.value),'conditional');
 assert.match(await code(),/\\mid/);
 await input('#buildSearch','zzzzzz');
 assert.equal(await page.$eval('#buildInsert',el=>el.disabled),true);
 await input('#buildSearch','');
 await page.select('#buildKind','derivative');
 await input('#buildInputs input:nth-child(n)', 'x²');
 await input('#buildInputs label:nth-child(3) input','0');
 assert.match(await page.$eval('#buildError',el=>el.textContent),/nguyên dương/);
 assert.equal(await page.$eval('#buildCopy',el=>el.disabled),true);
 await page.click('#buildReset');
 assert.match(await code(),/x\^3-2x/);
 await page.select('#buildKind','point');
 await input('#buildInputs label:nth-child(4) input','');
 assert.doesNotMatch(await code(),/3/);
 if(process.env.CHDTEX_LEARN_SCREENSHOT)await page.screenshot({path:process.env.CHDTEX_LEARN_SCREENSHOT});
 await visit('editor');
 const file=String.raw`\documentclass{article}
\begin{document}
Keep this original.
\end{document}`;
 await input('#source',file);
 await visit('learn');
 await page.select('#buildKind','function');
 await page.click('#buildInsert');
 await page.waitForSelector('#editor',{visible:true});
 const merged=await page.$eval('#source',el=>el.value);
 assert.match(merged,/Keep this original/);
 assert.match(merged,/\\usepackage\{amsmath,amssymb\}/);
 assert.match(merged,/\\mapsto/);
 await compile();
 const full=String.raw`\documentclass[a4paper,11pt]{article}
\usepackage[utf8]{inputenc}
\usepackage[T5]{fontenc}
\usepackage{amsmath,amssymb}
\begin{document}`+'\n'+payload.join('\n')+'\n\\end{document}';
 await input('#source',full);
 const log=await compile();
 assert.doesNotMatch(log,/Overfull \\hbox/);
 if(process.env.CHDTEX_ALL_RECIPES_PDF){
  const bytes=new Uint8Array(await page.evaluate(async()=>Array.from(new Uint8Array(await(await fetch(document.querySelector('#viewer iframe').src)).arrayBuffer()))));
  await writeFile(process.env.CHDTEX_ALL_RECIPES_PDF,bytes);
 }
 await visit('learn');
 await page.setViewport({width:390,height:844});
 await page.waitForFunction(()=>document.documentElement.scrollWidth<=innerWidth);
 assert.deepEqual(errors,[]);assert.deepEqual(posts,[]);
 console.log('All 60 UI-generated examples compiled, plus search, invalid input, reset, insertion and mobile QA.');
}finally{await browser.close()}
