import {test} from 'node:test';
import assert from 'node:assert/strict';
import {backup,restore,zip,pathOK} from '../modules/project.mjs';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
test('Backup restores Vietnamese and binary files losslessly',()=>{
 const files={'đề.tex':'Tiếng Việt và x²','tex/gói.sty':'\\relax','hình.png':new Uint8Array([0,1,253,255])};
 const d=restore(backup(files,'đề.tex'));assert.equal(d.main,'đề.tex');assert.deepEqual({...d.files},files);
});
test('Invalid paths and unsafe backups are rejected',()=>{
 for(const name of ['../a.tex','/a.tex','a\\b.tex','a/../../z','a/constructor','a:\u0000.tex'])assert.equal(pathOK(name),false);
 assert.throws(()=>restore(backup({'../a.tex':'x','main.tex':'ok'},'main.tex')));
 assert.throws(()=>restore(backup({'main.tex':new Uint8Array(1)},'main.tex')));
});
test('Project ZIP keeps UTF-8 paths and passes a standard CRC validator',async()=>{
 const tmp=await mkdtemp(join(tmpdir(),'chd-zip-'));try{
  await writeFile(join(tmp,'exam.zip'),new Uint8Array(await zip({'101/main.tex':'Đọc đề','101/chdexam.sty':'\\relax','102/main.tex':'Đề sau'}).arrayBuffer()));
  execFileSync('unzip',['-t',join(tmp,'exam.zip')]);
 }finally{await rm(tmp,{recursive:true,force:true})}
});
test('Opens exported ZIP files and refuses project traversal',async()=>{
 const {unpack}=await import('../modules/project.mjs');
 const b=zip({'example/main.tex':'Đọc đề','example/hinh.png':new Uint8Array([1,2,3])});
 assert.deepEqual({...await unpack(await b.arrayBuffer())},{'main.tex':'Đọc đề','hinh.png':new Uint8Array([1,2,3])});
 const invalid=new Uint8Array(await b.arrayBuffer());invalid[0]=0;
 await assert.rejects(unpack(invalid.buffer));
});
