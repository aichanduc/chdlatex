// Fetch the unchanged official CTAN distribution, checked against the
// archived digest; keep the full upstream work (sources, docs, license notice)
// available on the same server, and mount only its .sty in the browser.
import {createHash} from 'node:crypto';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const run=promisify(execFile), dir=new URL('../packages/',import.meta.url), archive=new URL('ctan-tkz-linknodes.zip',dir);
await mkdir(dir,{recursive:true});
const hash='0f26e833ac8039229022d1a0d282db1e25ad4f9f336dadd7da70338b468cccfc';
const validate=bytes=>createHash('sha256').update(bytes).digest('hex')===hash;
let ready=false;
try{ready=validate(await readFile(archive));}catch{}
if(!ready){
 await run('curl',['-fLsS','--retry','2','--connect-timeout','12','--max-time','60','-o',fileURLToPath(archive),'https://mirrors.ctan.org/obsolete/macros/latex/contrib/tkz/tkz-linknodes.zip']);
 if(!validate(await readFile(archive)))throw new Error('Unexpected official tkz-linknodes archive checksum.');
}
const {stdout}=await run('unzip',['-p',fileURLToPath(archive),'tkz-linknodes/latex/tkz-linknodes.sty'],{encoding:'buffer'});
await writeFile(new URL('tkz-linknodes.sty',dir),stdout);
