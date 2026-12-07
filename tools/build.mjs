import {cp,mkdir,rm,writeFile,readdir} from 'node:fs/promises';
const files=['index.html','style.css','mark.svg','manifest.webmanifest','icon-192.png','icon-512.png','offline.js','app.mjs','modules','template-previews','vendor','packages/ctan-tkz-linknodes.zip','packages/tkz-linknodes.sty'];
const root=new URL('../',import.meta.url);
const dist=new URL('dist/',root);
await rm(dist,{recursive:true,force:true});await mkdir(new URL('packages/',dist),{recursive:true});
for(const name of files)await cp(new URL(name,root),new URL(name,dist),{recursive:true,filter:src=>!src.endsWith('.pending')&&!src.includes('/node_modules/')&&!src.includes('/vendor/ocr')});
await writeFile(new URL('.nojekyll',dist),'');
console.log('Build ready: '+(await readdir(dist)).join(', '));
