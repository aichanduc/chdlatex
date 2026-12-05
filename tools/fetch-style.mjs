// Stage .sty from the pinned, unchanged official CTAN archive in packages/.
// Keep the full upstream work (sources, docs and license notice) available.
// Source: https://ctan.org/pkg/tkz-linknodes
import {createHash} from 'node:crypto';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const run=promisify(execFile), dir=new URL('../packages/',import.meta.url), archive=new URL('ctan-tkz-linknodes.zip',dir);
const hash='0f26e833ac8039229022d1a0d282db1e25ad4f9f336dadd7da70338b468cccfc';
if(createHash('sha256').update(await readFile(archive)).digest('hex')!==hash)throw new Error('Unexpected CTAN tkz-linknodes archive checksum.');
const {stdout}=await run('unzip',['-p',fileURLToPath(archive),'tkz-linknodes/latex/tkz-linknodes.sty'],{encoding:'buffer'});
await writeFile(new URL('tkz-linknodes.sty',dir),stdout);
