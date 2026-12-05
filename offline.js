// Offline shell + same-origin engine artifacts already used. No file, key,
// document export, Google requests or browser-storage project data is cached.
const shell='chdtex-shell-v032', runtime='chdtex-runtime-v031';
const scope=new URL(self.registration.scope);
const base=scope.pathname;
const staticPaths=[
 './','./index.html','./app.mjs','./style.css','./mark.svg','./manifest.webmanifest','./icon-192.png','./icon-512.png',
 './modules/project.mjs','./modules/question-source.mjs','./modules/samples.mjs','./modules/exam.mjs','./modules/figures.mjs','./modules/figures.css',
 './modules/docx.mjs','./modules/shelf.mjs','./modules/sheet.mjs','./modules/sheet.css','./modules/omr.mjs','./modules/omr.css',
 './modules/packs.mjs','./modules/engine.mjs','./modules/ocr.mjs','./modules/drive.mjs','./modules/ai.mjs','./modules/desktop.mjs',
 './modules/slides.mjs','./modules/converter.mjs','./modules/pdfsync.mjs','./modules/synctex.mjs'
];
self.addEventListener('install', e=>e.waitUntil((async()=>{const c=await caches.open(shell);await c.addAll(staticPaths.map(path=>new Request(new URL(path,scope),{cache:'reload'})));await self.skipWaiting();})()));
self.addEventListener('activate', e=>e.waitUntil((async()=>{
 const keys=await caches.keys();await Promise.all(keys.filter(k=>/^chdtex-(shell|runtime)-v/.test(k)&&k!==shell&&k!==runtime).map(k=>caches.delete(k)));
 await self.clients.claim();
})()));
function withBudget(registry,maxMs){return Promise.race([registry,new Promise((_,reject)=>setTimeout(()=>reject(Error('network timeout')),maxMs))]);}
self.addEventListener('fetch',e=>{
 const req=e.request,u=new URL(req.url);if(req.method!=='GET'||u.origin!==scope.origin||!u.pathname.startsWith(base))return;
 const rel=u.pathname.slice(base.length);const canCache=/^vendor\/(?:tex|pdf\/runtime|ocr\/runtime)\//.test(rel);
 if(req.mode==='navigate'&&(rel===''||rel==='index.html')){
  e.respondWith((async()=>{try{return await withBudget(fetch(req),4500)}catch{return (await caches.match(new URL('./index.html',scope)))||Response.error()}})());return;
 }
 if(canCache&&!req.headers.has('Range')){
  e.respondWith((async()=>{
   const cache=await caches.open(runtime);const found=await cache.match(req);if(found)return found;
   const response=await fetch(req);if(response.ok&&response.type==='basic')try{await cache.put(req,response.clone())}catch{}
   return response;
  })());return;
 }
 if(!staticPaths.includes('./'+rel))return;
 e.respondWith((async()=>{try{return await fetch(req)}catch{return (await caches.match(new URL('./'+rel,scope)))||Response.error()}})());
});
