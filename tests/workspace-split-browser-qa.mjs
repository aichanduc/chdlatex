import assert from 'node:assert/strict';
const {default:puppeteer}=await import(process.env.CHDTEX_PUPPETEER||'puppeteer-core');
const browser=await puppeteer.launch({executablePath:process.env.CHROMIUM_BIN||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
try{
 const page=await browser.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.setViewport({width:1440,height:980});
 await page.goto(process.env.CHDTEX_URL||'http://127.0.0.1:8776/#editor');
 await page.waitForFunction(()=>document.querySelector('#viewer iframe')&&!document.querySelector('#downloadPdf').disabled,{timeout:90000});
 const frames=()=>page.evaluate(()=>['sourcePane','pdfPane'].map(id=>({width:document.getElementById(id).offsetWidth,top:document.getElementById(id).getBoundingClientRect().top})));
 const original=(await frames()).map(x=>x.width);
 assert.ok(Math.abs(original[0]-original[1])<=1);
 const compiled=await page.$eval('#viewer iframe',f=>f.src);
 const editorText=await page.$eval('#source',e=>e.value);
 const drag=async delta=>{
  const el=await page.$('#workspaceSplitter');await el.scrollIntoView();
  const box=await el.boundingBox();const x=box.x+box.width/2,y=Math.min(box.y+box.height/2,850);
  await page.mouse.move(x,y);await page.mouse.down();
  await page.mouse.move(x+delta,y,{steps:12});await page.mouse.up();
 };
 await drag(-245);
 const after=(await frames()).map(x=>x.width);
 assert.ok(after[1]>=original[1]+220,'Drag left widens the PDF panel');
 assert.ok(after[0]<=original[0]-220);
 assert.equal(await page.$eval('#viewer iframe',f=>f.src),compiled,'Changing width keeps the compiled PDF');
 assert.equal(await page.$eval('#source',e=>e.value),editorText);
 assert.ok(!(await page.$eval('html',e=>e.classList.contains('chd-splitting'))),'Pointer capture was cleaned up');
 if(process.env.CHDTEX_SPLIT_SCREENSHOT)await page.screenshot({path:process.env.CHDTEX_SPLIT_SCREENSHOT});

 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(s=>Math.abs(document.querySelector('#pdfPane').offsetWidth-s)<3,{},after[1]);
 await drag(400);
 assert.ok((await frames())[0].width>original[0],'Drag right widens the source panel');
 const sep=await page.$('#workspaceSplitter');await sep.focus();
 await page.keyboard.press('Home');
 assert.ok((await frames())[0].width>=258,'Minimum source panel width is respected');
 await page.keyboard.press('End');
 assert.ok((await frames())[1].width>=258,'Minimum PDF panel width is respected');
 const end=await page.$eval('#workspaceSplitter',n=>Number(n.getAttribute('aria-valuenow')));
 await page.keyboard.press('ArrowLeft');
 assert.ok(await page.$eval('#workspaceSplitter',n=>Number(n.getAttribute('aria-valuenow')))<end);
 await page.click('#workspaceSplitter',{count:2});
 const reset=await frames();
 assert.ok(Math.abs(reset[0].width-reset[1].width)<=1,'Double-click restores equal panels');

 await page.setViewport({width:390,height:844});
 await page.waitForFunction(()=>getComputedStyle(document.querySelector('#workspaceSplitter')).display==='none'&&document.documentElement.scrollWidth<=innerWidth);
 const mobile=await frames();
 assert.ok(mobile[1].top>mobile[0].top&&Math.abs(mobile[0].width-mobile[1].width)<=1);
 assert.deepEqual(errors,[]);
 console.log('Resize drag both ways, keep PDF, remember split, keyboard, reset and mobile passed.');
}finally{await browser.close()}
