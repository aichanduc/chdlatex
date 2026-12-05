import assert from 'node:assert/strict';
import {test} from 'node:test';
import {File} from 'node:buffer';
import {deflateRawSync} from 'node:zlib';
import {zip} from '../modules/project.mjs';
import {AI_DOC_LIMITS,inspectAIInput,parsePDFRange,readDOCXMainXML} from '../modules/ai-documents.mjs';

const make=(name,bytes)=>new File([bytes],name);
const pdf=()=>make('de-thi.pdf','%PDF-1.5\nMock for text extraction.\n');
const main='word/document.xml';
const validXML='<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Tính thể tích.</w:t></w:r></w:p></w:body></w:document>';
test('paths and common media signatures; PDF sent directly only as whole file',async()=>{
 const header=Uint8Array.of(137,80,78,71,13,10,26,10,0,2);
 const png=await inspectAIInput(make('figure.png',header));
 assert.equal(png.text,'');
 assert.equal(png.kind,'image');
 assert.equal(png.media.mime,'image/png');
 assert.deepEqual(Buffer.from(png.media.data,'base64'),Buffer.from(header));
 const p=await inspectAIInput(pdf());
 assert.equal(p.kind,'pdf');
 assert.equal(p.media.mime,'application/pdf');
 assert.ok(p.notes[0].includes('toàn bộ tệp'));
 await assert.rejects(inspectAIInput(pdf(),{pageRange:'2'}),/không lọc trang/u);
 await assert.rejects(inspectAIInput(make('bad.jpeg','just text')),/không khớp/u);
 await assert.rejects(inspectAIInput(make('web.svg','<svg/>')),/Chỉ hỗ trợ/u);
});
test('text UTF-8 and BOM UTF-16 are offline, reject binary and bound local text',async()=>{
 const source=await inspectAIInput(make('lesson.tex',Buffer.concat([Buffer.from([0xff,0xfe]),Buffer.from('Tiếng Việt\r\n\\sqrt{x}','utf16le')])));
 assert.equal(source.kind,'text');
 assert.equal(source.text,'Tiếng Việt\n\\sqrt{x}');
 assert.equal(source.media,null);
 await assert.rejects(inspectAIInput(make('evil.txt',Uint8Array.of(0,5,255))),/nhị phân/u);
 const large=await inspectAIInput(make('big.md','ắ'.repeat(AI_DOC_LIMITS.text+100)));
 assert.equal(large.text.length,AI_DOC_LIMITS.text);
 assert.equal(large.notes.length,2);
 await assert.rejects(inspectAIInput(make('big.md','a'.repeat(AI_DOC_LIMITS.plain+1))),/quá lớn/u);
});
test('DOCX only reads named XML part, validates CRC and rejects a DTD',async()=>{
 const safe=zip({[main]:validXML,'word/_rels/document.xml.rels':'<Relationship Target="https://unread.invalid/" />'});
 const bytes=new Uint8Array(await safe.arrayBuffer());
 assert.equal(await readDOCXMainXML(bytes),validXML);
 const broken=bytes.slice(), i=30+main.length+4;broken[i]^=1;
 await assert.rejects(readDOCXMainXML(broken),/toàn vẹn/u);
 const ext=zip({[main]:'<!DOCTYPE x [<!ENTITY e SYSTEM "https://unread.invalid">]>'+validXML});
 await assert.rejects(readDOCXMainXML(await ext.arrayBuffer()),/khai báo XML/u);
 await assert.rejects(readDOCXMainXML(await zip({'word/header.xml':validXML}).arrayBuffer()),/Không tìm thấy/u);
});
test('reads ordinary DEFLATE-compressed Word XML and rejects a dishonest declared size',async()=>{
 const stored=Buffer.from(await zip({[main]:validXML}).arrayBuffer());
 const eocd=stored.length-22, directory=stored.readUInt32LE(eocd+16), from=30+main.length;
 const compressed=deflateRawSync(stored.subarray(from,directory));
 const prefix=Buffer.from(stored.subarray(0,from));
 const suffix=Buffer.from(stored.subarray(directory));
 prefix.writeUInt16LE(8,8);prefix.writeUInt32LE(compressed.length,18);
 suffix.writeUInt16LE(8,10);suffix.writeUInt32LE(compressed.length,20);
 suffix.writeUInt32LE(prefix.length+compressed.length,suffix.length-22+16);
 const result=Buffer.concat([prefix,compressed,suffix]);
 assert.equal(await readDOCXMainXML(result),validXML);
 suffix.writeUInt32LE(2,24);
 await assert.rejects(readDOCXMainXML(Buffer.concat([prefix,compressed,suffix])),/sai kích thước/u);
});
test('inclusive PDF page ranges validate bounds and require a range above 60 pages',()=>{
 assert.deepEqual(parsePDFRange('2 – 4',10),{start:2,end:4});
 assert.deepEqual(parsePDFRange('3',10),{start:3,end:3});
 assert.deepEqual(parsePDFRange(undefined,2),{start:1,end:2});
 assert.throws(()=>parsePDFRange('4-2',10),/không hợp lệ/u);
 assert.throws(()=>parsePDFRange('61',60),/không hợp lệ/u);
 assert.throws(()=>parsePDFRange(undefined,61),/tối đa 60/u);
});
test('local extraction reads only selected pages and warns about PDF scans',async()=>{
 const pages=[]; let closed=0;
 const result=await inspectAIInput(pdf(),{pdfMode:'text',pageRange:'2-3',loadPDF:async()=>({
   getDocument(cfg){
     assert.equal(cfg.isEvalSupported,false);
     assert.equal(cfg.enableXfa,false);
     assert.equal(cfg.useWorkerFetch,false);
     assert.ok(!('url' in cfg));
     return {promise:Promise.resolve({numPages:5,getPage:n=>{
       pages.push(n);
       return {getTextContent:async()=>({items:n===3?[]:[{str:'Câu 2',hasEOL:true},{str:'Diện tích'}]})};
     }}), destroy:async()=>{closed++;}};
   }
 })});
 assert.equal(result.media,null);
 assert.deepEqual(pages,[2,3]);
 assert.equal(result.text,'[Trang 2]\nCâu 2\nDiện tích');
 assert.ok(result.notes.some(x=>x.includes('1 / 2')));
 assert.equal(closed,1);
});
test('aborted reads on device do not start PDF loading',async()=>{
 const c=new AbortController();c.abort();
 await assert.rejects(inspectAIInput(pdf(),{signal:c.signal,pdfMode:'text',loadPDF:async()=>assert.fail('must not load')}),{name:'AbortError'});
});
