// Pin tarball integrity AND the exact bytes copied into the public runtime.
import { createHash } from 'node:crypto';
import { readFile, mkdir, mkdtemp, rename, rm, writeFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const run=promisify(execFile);
const output=fileURLToPath(new URL('../vendor/ocr/runtime/',import.meta.url));
const zipRoot='https://registry.npmjs.org/';
const dependencies=[
 ['tesseract.js/-/tesseract.js-6.0.1.tgz','/sPvMvrCtgxnNRCjbTYbr7BRu0yfWDsMZQ2a/T5aN/L1t8wUQN6tTWv6p6FwzpoEBA0jrN2UD2SX4QQFRdoDbA==',[
  ['dist/tesseract.esm.min.js','tesseract.esm.min.js','da6267cfe5036ae718a59eece3b5744a4655b0b8faa9f16259362b783d74c9bb'],
  ['dist/worker.min.js','worker.min.js','38645599043239c0eb6db08a6504a92dcdc292200535f3e9339cd77c4443b842'],
 ]],
 ['tesseract.js-core/-/tesseract.js-core-6.0.0.tgz','1Qncm/9oKM7xgrQXZXNB+NRh19qiXGhxlrR8EwFbK5SaUbPZnS5OMtP/ghtqfd23hsr1ZvZbZjeuAGcMxd/ooA==',[
  ['tesseract-core-lstm.wasm.js','tesseract-core-lstm.wasm.js','775a35df6f2ae100e02609443e6bd5cafcd07983dd6175454ca4a432a7730687'],
 ]],
 ['@tesseract.js-data/eng/-/eng-1.0.0.tgz','mbTumm6KQPUHyzTPQaF3ObXYnx0SqqfV2nabqFVQBwD6Kl7PhGSLSzOlfFTWy0P3BjghaSKA2W9GB19Jk+ZcTg==',[
  ['4.0.0_best_int/eng.traineddata.gz','eng.traineddata.gz','45b4cb346724ac1774f1c36f42f182b887bcdb28ebe63e6fff90ac41f3fcff91'],
 ]],
 ['@tesseract.js-data/vie/-/vie-1.0.0.tgz','hFxBtxSiCw6+64uxf0psrlLvcYA5kQimYhTSx1RwjbD5jSxe1bWg3EmipAozkzELQIFAMkJC5vu+ONGRem7YLA==',[
  ['4.0.0_best_int/vie.traineddata.gz','vie.traineddata.gz','2284f610f262a1b19ec8df9f196b9ff6ce38ddb4a66329e998941df4b8961c8d'],
 ]],
];
const checksum=(data,fn='sha256',enc='hex')=>createHash(fn).update(data).digest(enc);
await mkdir(output,{recursive:true});
const temp=await mkdtemp(join(tmpdir(),'chdtex-ocr-'));
try{
 const jobs=await Promise.allSettled(dependencies.map(async([url,integrity,items],i)=>{
  const needed=[];
  for(const item of items){
   const old=await readFile(join(output,item[1])).catch(()=>null);
   if(!old||checksum(old)!==item[2])needed.push(item);
  }
  if(!needed.length)return;
  const tar=join(temp,i+'.tgz');
  await run('curl',['-fLsS','--retry','2','--connect-timeout','12','--max-time','80','-o',tar,zipRoot+url],{maxBuffer:65536});
  if(checksum(await readFile(tar),'sha512','base64')!==integrity)throw new Error('OCR tarball integrity mismatch: '+url);
  for(const [source,dest,hash] of needed){
   // tar writes only the selected regular file to stdout, never archive paths to disk.
   const {stdout}=await run('tar',['-xOzf',tar,'package/'+source],{encoding:'buffer',maxBuffer:12*1024*1024});
   if(checksum(stdout)!==hash)throw new Error('OCR asset integrity mismatch: '+dest);
   const final=join(output,dest), pending=final+'.'+process.pid+'.pending';
   try{await writeFile(pending,stdout);await rename(pending,final);}
   finally{await rm(pending,{force:true});}
   console.log('✓ '+dest+' ('+stdout.length+' bytes)');
  }
 }));
 const failed=jobs.filter(r=>r.status==='rejected');
 if(failed.length)throw new AggregateError(failed.map(r=>r.reason),'Pinned OCR assets could not be retrieved.');
 console.log('OCR runtime ready: local worker, WASM, Vietnamese and English models.');
}finally{await rm(temp,{recursive:true,force:true});}
