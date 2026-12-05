import {test} from 'node:test';
import assert from 'node:assert/strict';
import {backup} from '../modules/project.mjs';
import {createDriveClient,DRIVE_SCOPE,DRIVE_LIMIT,isWebClientId} from '../modules/drive.mjs';

const ID='1234567890-nonworkingtestmock.apps.googleusercontent.com';
const T=Date.parse('2026-12-05T17:12:31.051Z');
const name='ChdTex Backup 2026-12-05T17-12-31-051Z.json';
const raw=backup({'main.tex':'Việt Nam & file riêng','lesson.pdf':new Uint8Array([1,2])},'main.tex');
const metadata={id:'abc123',name,mimeType:'application/json',size:String(Buffer.byteLength(raw)),
  createdTime:new Date(T).toISOString(),trashed:false,ownedByMe:true,appProperties:{chdtexProjectBackup:'1'}};
const ok=data=>Response.json(data);
const clientWith=opts=>createDriveClient({clock:()=>T,newNonce:()=> 'durableNonce123',...opts});
function gis(hook,expectedScope=DRIVE_SCOPE) {
 return {
   initTokenClient(cfg){
     assert.equal(cfg.client_id,ID);
     assert.equal(cfg.scope,DRIVE_SCOPE);
     assert.equal(cfg.include_granted_scopes,false);
     return {requestAccessToken(options){
       assert.equal(options.prompt,'consent');
       hook?.(cfg);
       if(expectedScope!==null)cfg.callback({access_token:'MOCK_ONLY',scope:expectedScope,expires_in:3600});
     }};
   }
 };
}
test('no request without authorization; mistyped IDs and broad grants fail closed',async()=>{
 let calls=0;
 const c=clientWith({fetcher:()=>{calls++;}});
 assert.equal(c.connected(),false);
 assert.equal(calls,0);
 await assert.rejects(c.list(),/chưa kết nối/u);
 await assert.rejects(c.authorize('GOCSPX-do-not-paste-secrets',gis()),/Client ID/u);
 await assert.rejects(c.authorize(ID,gis(null,DRIVE_SCOPE+' https://www.googleapis.com/auth/drive')),/quyền drive.file/u);
 assert.equal(c.connected(),false);
 assert.equal(calls,0);
 assert.equal(isWebClientId(ID),true);
});
test('uploads only valid project JSON with bounded multipart and named private app property',async()=>{
 let calls=0;
 const c=clientWith({fetcher:async(url,init)=>{
   calls++;
   const u=new URL(url);
   assert.equal(u.origin,'https://www.googleapis.com');
   assert.equal(u.pathname,'/upload/drive/v3/files');
   assert.equal(u.searchParams.get('uploadType'),'multipart');
   assert.equal(init.method,'POST');
   assert.equal(init.headers.Authorization,'Bearer MOCK_ONLY');
   assert.equal(init.credentials,'omit');
   assert.equal(init.redirect,'error');
   assert.equal(init.headers['Content-Type'],'multipart/related; boundary=chdtex-durableNonce123');
   const body=await init.body.text();
   assert.ok(body.includes(JSON.stringify({name,mimeType:'application/json',appProperties:{chdtexProjectBackup:'1'}})));
   assert.ok(body.includes(raw));
   return ok(metadata);
 }});
 await c.authorize(ID,gis());
 assert.equal(c.connected(),true);
 assert.equal(calls,0);
 await assert.rejects(c.upload('{"not":"project"}'),/định dạng/u);
 await assert.rejects(c.upload('a'.repeat(DRIVE_LIMIT+1)),/tối đa 5 MB/u);
 assert.equal(calls,0);
 assert.equal((await c.upload(raw)).name,name);
 assert.equal(calls,1);
});
test('list and restore only ChdTex-owned tagged names; validate before downloading content',async()=>{
 const calls=[];
 const c=clientWith({fetcher:async(url,init)=>{
   calls.push(url);
   assert.equal(init.headers.Authorization,'Bearer MOCK_ONLY');
   const u=new URL(url);
   if(u.searchParams.has('q')) {
      const q=u.searchParams.get('q');
      for(const text of ['chdtexProjectBackup','application/json',"'me' in owners",'trashed = false',"name contains 'ChdTex Backup '"])assert.ok(q.includes(text));
      return ok({files:[
        metadata,
        {...metadata,id:'other',appProperties:{}},
        {...metadata,id:'notowned',ownedByMe:false},
        {...metadata,id:'big',size:String(DRIVE_LIMIT+1)},
        {...metadata,id:'wrongname',name:'plans.json'}
      ]});
   }
   assert.equal(u.pathname,'/drive/v3/files/abc123');
   return u.searchParams.get('alt')==='media'?new Response(raw):ok(metadata);
 }});
 await c.authorize(ID,gis());
 await assert.rejects(c.download('abc123'),/đã được tìm thấy/u);
 assert.deepEqual((await c.list()).files.map(x=>x.id),['abc123']);
 await assert.rejects(c.download('other'),/đã được tìm thấy/u);
 assert.equal(await c.download('abc123'),raw);
 assert.equal(calls.length,3);
 c.disconnect();
 await assert.rejects(c.download('abc123'),/đã được tìm thấy/u);
 assert.equal(c.connected(),false);
});
test('rechecks remote metadata and never follows attacker-selected external URLs',async()=>{
 let i=0;
 const c=clientWith({fetcher:async(url)=>{
   assert.equal(new URL(url).origin,'https://www.googleapis.com');
   return ++i===1?ok({files:[metadata]}):ok({...metadata,appProperties:{},downloadUrl:'https://irrelevant.invalid'});
 }});
 await c.authorize(ID,gis());
 await c.list();
 await assert.rejects(c.download(metadata.id),/không còn là bản sao/u);
 assert.equal(i,2);
});
test('access expiry and Drive HTTP 401 clear the current session',async()=>{
 let now=T,calls=0;
 const c=clientWith({clock:()=>now,fetcher:async()=>{calls++;return new Response('',{status:401});}});
 await c.authorize(ID,gis());
 now=T+3600*1000;
 assert.equal(c.connected(),false);
 await assert.rejects(c.list(),/hết hạn/u);
 assert.equal(calls,0);
 await c.authorize(ID,gis());
 await assert.rejects(c.list(),/kết nối lại/u);
 assert.equal(c.connected(),false);
 assert.equal(calls,1);
});
test('late OAuth callbacks after disconnect are ignored and a new session can open',async()=>{
 const c=clientWith({});
 let original;
 const request=c.authorize(ID,gis(cfg=>{original=cfg.callback;},null));
 c.disconnect();
 await assert.rejects(request,/Chưa cấp quyền/u);
 original({access_token:'OLD',scope:DRIVE_SCOPE,expires_in:3600});
 assert.equal(c.connected(),false);
 await c.authorize(ID,gis());
 assert.equal(c.connected(),true);
});
