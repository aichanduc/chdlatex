import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {zip} from '../modules/project.mjs';

const {default:puppeteer}=await import(process.env.CHDTEX_PUPPETEER||'puppeteer-core');
const modules=new Set(['/modules/ai-documents.mjs','/vendor/pdf/runtime/pdf.mjs','/vendor/pdf/runtime/pdf.worker.mjs']);
const server=createServer(async(req,res)=>{
  res.setHeader('content-type','text/html; charset=utf-8');
  if(req.url==='/'){res.end('<!doctype html><meta charset="utf-8"><title>ChdTex QA</title>');return;}
  if(!modules.has(req.url)){res.writeHead(404).end();return;}
  try{const code=await readFile(new URL('..'+req.url,import.meta.url));res.setHeader('content-type','text/javascript');res.end(code);}
  catch{res.writeHead(500).end();}
});
function demoPdf(){
 const L1='BT /F1 14 Tf 64 640 Td (First page hidden) Tj ET';
 const L2='BT /F1 14 Tf 64 640 Td (Second page found: 2 + 2 = 4) Tj ET';
 const objects=[
 '<< /Type /Catalog /Pages 2 0 R >>',
 '<< /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 >>',
 '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 5 0 R >> >> /Contents 6 0 R >>',
 '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 5 0 R >> >> /Contents 7 0 R >>',
 '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
 '<< /Length '+L1.length+' >>\nstream\n'+L1+'\nendstream',
 '<< /Length '+L2.length+' >>\nstream\n'+L2+'\nendstream'
 ];
 let draft='%PDF-1.4\n',off=[];
 for(const [i,x] of objects.entries()){off.push(draft.length);draft+=(i+1)+' 0 obj\n'+x+'\nendobj\n';}
 let end=draft.length;
 return draft+'xref\n0 8\n0000000000 65535 f \n'+off.map(x=>String(x).padStart(10,'0')+' 00000 n \n').join('')+
   'trailer\n<< /Size 8 /Root 1 0 R >>\nstartxref\n'+end+'\n%%EOF\n';
}
const docx=zip({'word/document.xml':`<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math">
<w:body><w:p><w:r><w:t>Tính</w:t><w:tab/></w:r><m:oMath><m:f><m:num><m:r><m:t>1</m:t></m:r></m:num><m:den><m:r><m:t>2</m:t></m:r></m:den></m:f></m:oMath></w:p>
<w:tbl><w:tr><w:tc><w:p><w:r><w:t>Hàng 1</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>Ô 2</w:t></w:r></w:p></w:tc></w:tr></w:tbl>
<w:p><w:drawing/><w:del><w:r><w:t>Phần đã xóa</w:t></w:r></w:del></w:p>
</w:body></w:document>`,'word/_rels/document.xml.rels':'<Relationship TargetMode="External" Target="https://not-fetched.invalid/" />'});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try{
 browser=await puppeteer.launch({executablePath:process.env.CHROMIUM_BIN||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 const page=await browser.newPage();
 const host='http://127.0.0.1:'+server.address().port;
 const remote=[];
 page.on('request',r=>{if(!r.url().startsWith(host))remote.push(r.url());});
 await page.goto(host);
 const out=await page.evaluate(async({pdf,docx})=>{
   const {inspectAIInput}=await import('/modules/ai-documents.mjs');
   const doc=await inspectAIInput(new File([new Uint8Array(docx)],'bai.docx'));
   const pag=await inspectAIInput(new File([pdf],'bai.pdf'),{pdfMode:'text',pageRange:'2'});
   return {doc,pag};
 },{pdf:demoPdf(),docx:[...new Uint8Array(await docx.arrayBuffer())]});
 assert.equal(out.doc.text,'Tính\t$\\frac{1}{2}$\nHàng 1 | Ô 2');
 assert.equal(out.doc.media,null);
 assert.ok(out.doc.notes.some(x=>x.includes('1 mục hình')));
 assert.equal(out.pag.text,'[Trang 2]\nSecond page found: 2 + 2 = 4');
 assert.equal(out.pag.media,null);
 assert.deepEqual(remote,[]);
 console.log('PASS: actual Chromium DOMParser Word Equation, table, relationship isolation and PDF.js page range');
}finally{
 try{await browser?.close();}finally{server.close();}
}
