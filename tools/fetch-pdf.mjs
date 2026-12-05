import {readFile,writeFile,mkdir,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {execFile as spawn} from 'node:child_process';
import {promisify} from 'node:util';
const run=promisify(spawn);
const version='6.5.438', integrity='vg8Pw1x+AFKy4AMDvhuWl5cOYV8d698UoEANoFFhc79hqXDnZQqnOXoxw3HG907WHOg1JYOvLhP756boddFxpA==';
const target=new URL('../vendor/pdf/runtime/',import.meta.url);
const names=['build/pdf.mjs','build/pdf.worker.mjs','LICENSE'];
const tmp=await mkdtemp(join(tmpdir(),'chdtex-pdf-'));
try{
 const tgz=join(tmp,'p.tgz');
 await run('curl',['--fail','--silent','--show-error','--location','--retry','2','--max-time','60','--output',tgz,`https://registry.npmjs.org/pdfjs-dist/-/pdfjs-dist-${version}.tgz`]);
 if(createHash('sha512').update(await readFile(tgz)).digest('base64')!==integrity)throw Error('PDF.js: archive checksum mismatch');
 await mkdir(target,{recursive:true});
 for(const n of names){await run('tar',['-xzf',tgz,'-C',tmp,'package/'+n]);await writeFile(new URL(n.split('/').pop(),target),await readFile(join(tmp,'package',n)))}
 console.log('PDF.js '+version+' staged and verified');
}finally{await rm(tmp,{recursive:true,force:true})}
