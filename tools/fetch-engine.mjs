// Retrieve a pinned Siglum runtime from its original release and validate every
// downloaded byte. No engine source is taken from S.Tex.
import {readFile, mkdir, rename, unlink} from 'node:fs/promises';
import {join, dirname} from 'node:path';
import {createHash} from 'node:crypto';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {fileURLToPath} from 'node:url';

const run = promisify(execFile);
const vendor = fileURLToPath(new URL('../vendor/tex/', import.meta.url));
const manifestBytes = await readFile(join(vendor, 'runtime-manifest.json'));
const manifestHash = 'ad16c58e79097e14a148a913adadca9797f6228b7468426ad18b032193f79198';
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
if (hash(manifestBytes) !== manifestHash) throw new Error('Unexpected runtime manifest checksum.');
const manifest = JSON.parse(manifestBytes);
const upstream = `https://packages.siglum.org/releases/${manifest.releaseId}`;
const dest = join(vendor, 'releases', manifest.releaseId);
const requested = process.argv.slice(2);
const common = ['file-manifest.json', 'bundles.json', 'package-deps.json', 'bundle-deps.json', 'registry.json',
  'file-to-package.json', 'font-name-to-package.json', 'xzwasm.js'];
const lock = JSON.parse(await readFile(join(vendor, 'packages-lock.json'), 'utf8'));
if (lock.releaseId !== manifest.releaseId || lock.texLiveYear !== manifest.texLiveYear) throw new Error('Mismatched package lock.');
const index = {...manifest.files, ...lock.files};
const releaseFiles = Object.keys(index);
const defaults = releaseFiles.filter(path => path.startsWith('wasm/') || path.startsWith('api/texlive/') || common.includes(path) || path.endsWith('.data.gz'));
const jobs = [...new Set(requested.length ? requested : defaults)];

async function download(path) {
  if (!/^(?:[\w-]+\/)*[\w.-]+$/.test(path) || path.split('/').includes('..')) throw new Error('Invalid asset path');
  const info = index[path];
  if (!info) throw new Error(`Unexpected runtime asset: ${path}`);
  const isPackage = path.startsWith('api/texlive/');
  const localPath = path.startsWith('wasm/') || isPackage || path === 'xzwasm.js' ? path : `bundles/${path}`;
  const url = `${upstream}/${localPath}${isPackage ? '?tlYear=' + lock.texLiveYear : ''}`;
  const file = join(dest, localPath);
  await mkdir(dirname(file), {recursive: true});
  try {
    const old = await readFile(file);
    if (old.length === info.size && hash(old) === info.sha256) return;
  } catch {}
  const temp = `${file}.${process.pid}.pending`;
  try {
    await run('curl',['-fLsS','--retry','2','--connect-timeout','12','--max-time','100','-o',temp,url],{maxBuffer: 65536});
    const data = await readFile(temp);
    if (data.length !== info.size || hash(data) !== info.sha256) throw new Error(`Bad checksum or byte count: ${path}`);
    await rename(temp, file);
    console.log(`✓ ${path} (${data.length} bytes)`);
  } finally { await unlink(temp).catch(() => {}); }
}

const errors = [];
await Promise.all(Array.from({length: Math.min(jobs.length, 7)},async () => {
  while (jobs.length) {
    const item = jobs.shift();
    try { await download(item); } catch (error) {
      errors.push(item); console.error(`✗ ${item}: ${error.message}`);
    }
  }
}));
if (errors.length) throw new Error(`${errors.length} assets unavailable: ${errors.join(', ')}`);

const byteTotal = (requested.length ? requested : defaults).reduce((n,path)=> n + index[path].size,0);
console.log(`Ready: ${requested.length || defaults.length} pinned assets, ${byteTotal} bytes.`);
