export const LIMIT=30*1024*1024;
export const pathOK=p=>typeof p==='string' && p.length<=160 && p.split('/').every(s=>s && !['.','..','__proto__','constructor','prototype'].includes(s) && !/[\\:%\x00-\x1f\x7f]/.test(s));
export const isText=n=>/\.(?:tex|sty|cls|cfg|def|fd|bib|txt|tikz|map|enc)$/i.test(n);
const enc=new TextEncoder();
const bytes=x=>typeof x==='string'?enc.encode(x):new Uint8Array(x);
const b64=x=>{const b=bytes(x);let raw='';for(let i=0;i<b.length;i+=16384)raw+=String.fromCharCode(...b.subarray(i,i+16384));return btoa(raw)};
export const backup=(files,main)=>JSON.stringify({schema:1,main,files:Object.entries(files).map(([path,data])=>[path,typeof data==='string'?'text':'bytes',typeof data==='string'?data:b64(data)])});
export function restore(raw){
 if(raw.length>LIMIT*2)throw Error('Tệp sao lưu quá lớn.');
 let d=JSON.parse(raw); if(d?.schema!==1 || !Array.isArray(d.files) || d.files.length>120 || !pathOK(d.main) || !/\.tex$/i.test(d.main))throw Error('Bản sao không đúng định dạng ChdTex.');
 let out=Object.create(null),size=0;
 for(let row of d.files){if(!Array.isArray(row)||row.length!==3)throw Error('Mục tệp không hợp lệ.');
 const [path,format,src]=row;if(!pathOK(path)||Object.hasOwn(out,path)||typeof src!=='string'||!['text','bytes'].includes(format))throw Error('Tệp không hợp lệ.');
 out[path]=format==='text'?src:Uint8Array.from(atob(src),c=>c.charCodeAt(0));size+=bytes(out[path]).length;}
 if(size>LIMIT||typeof out[d.main]!=='string')throw Error('Thiếu tệp chính hoặc dự án quá lớn.');
 return {files:out,main:d.main};
}
let opening;
function db(){return opening??=new Promise((r,j)=>{let q=indexedDB.open('chdtex',1);q.onupgradeneeded=()=>q.result.createObjectStore('state');q.onsuccess=()=>r(q.result);q.onerror=()=>j(q.error);q.onblocked=()=>j(Error('Không thể mở kho lưu trên trình duyệt.'))})}
export async function load(key){let d=await db();return new Promise((r,j)=>{let q=d.transaction('state').objectStore('state').get(key);q.onsuccess=()=>r(q.result);q.onerror=()=>j(q.error)})}
export async function store(key,value){let d=await db();return new Promise((r,j)=>{const t=d.transaction('state','readwrite');t.oncomplete=r;t.onabort=()=>j(t.error);t.onerror=()=>j(t.error);t.objectStore('state').put(value,key)})}
const crcTable=Uint32Array.from({length:256},(_,n)=>{for(let j=0;j<8;j++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0});
const crc=b=>{let v=0xffffffff;for(const a of b)v=crcTable[(v^a)&255]^(v>>>8);return(v^0xffffffff)>>>0};
export function zip(files){
 const local=[],central=[];let pos=0,cSize=0;
 for(const [name,data] of Object.entries(files)){if(!pathOK(name))throw Error('Tên ZIP không hợp lệ.');
 const n=enc.encode(name),b=bytes(data),hash=crc(b),a=new Uint8Array(30+n.length),ad=new DataView(a.buffer),c=new Uint8Array(46+n.length),cd=new DataView(c.buffer);
 const u=(d,p,v)=>d.setUint16(p,v,true),l=(d,p,v)=>d.setUint32(p,v,true);
 l(ad,0,0x04034b50);u(ad,4,20);u(ad,6,2048);u(ad,12,33);l(ad,14,hash);l(ad,18,b.length);l(ad,22,b.length);u(ad,26,n.length);a.set(n,30);
 l(cd,0,0x02014b50);u(cd,4,20);u(cd,6,20);u(cd,8,2048);u(cd,14,33);l(cd,16,hash);l(cd,20,b.length);l(cd,24,b.length);u(cd,28,n.length);l(cd,42,pos);c.set(n,46);
 pos+=a.length+b.length;cSize+=c.length;local.push(a,b);central.push(c);
 }const e=new Uint8Array(22),d=new DataView(e.buffer),count=central.length;d.setUint32(0,0x06054b50,true);d.setUint16(8,count,true);d.setUint16(10,count,true);d.setUint32(12,cSize,true);d.setUint32(16,pos,true);return new Blob([...local,...central,e],{type:'application/zip'});
}

// Parse the central directory first. Reject path traversal, encrypted members,
// ZIP64, malformed offsets and decompression beyond stated project limits.
export async function unpack(buf){
 const a=new Uint8Array(buf);
 if(a.length>LIMIT || a.length<22)throw Error('ZIP vượt giới hạn hoặc không hợp lệ.');
 const d=new DataView(a.buffer), u=p=>d.getUint16(p,true), l=p=>d.getUint32(p,true);
 let end=-1;
 for(let p=a.length-22;p>=Math.max(0,a.length-65557);p--)if(l(p)===0x06054b50 && p+22+u(p+20)===a.length){end=p;break}
 if(end<0||u(end+4)||u(end+6)||u(end+8)!==u(end+10))throw Error('Không nhận dạng được thư mục ZIP.');
 let at=l(end+16), total=0, n=u(end+10);
 if(n>150||at+l(end+12)!==end)throw Error('ZIP có quá nhiều tệp hoặc bố cục không hỗ trợ.');
 const td=new TextDecoder('utf-8',{fatal:true}),out=Object.create(null);
 for(let i=0;i<n;i++){
  if(at+46>end||l(at)!==0x02014b50)throw Error('Mục ZIP lỗi.');
  const flags=u(at+8),method=u(at+10),hash=l(at+16),c=l(at+20),size=l(at+24),len=u(at+28),extra=u(at+30),note=u(at+32),start=l(at+42), next=at+46+len+extra+note;
  if(next>end||flags&1||u(at+34)||!([0,8].includes(method)))throw Error('ZIP mã hóa hoặc nén kiểu không hỗ trợ.');
  const name=td.decode(a.subarray(at+46,at+46+len));
  at=next;
  if(name.endsWith('/')||name.startsWith('__MACOSX/')||name.split('/').pop()==='.DS_Store')continue;
  if(!pathOK(name)||Object.hasOwn(out,name))throw Error('Tên tệp không an toàn hoặc bị trùng.');
  total+=size;
  if(total>LIMIT||start+30>end||l(start)!==0x04034b50)throw Error('ZIP quá lớn hoặc bìa tệp lỗi.');
  const from=start+30+u(start+26)+u(start+28);
  if(from+c>end)throw Error('Dữ liệu ZIP không đầy đủ.');
  let data=a.slice(from,from+c);
  if(method===8){
   const stream=new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
   let ch=[],read=0;
   for(;;){const {value,done}=await stream.read();if(done)break;read+=value.byteLength;if(read>size){await stream.cancel();throw Error('Tệp nén sai kích thước.')}ch.push(value)}
   data=new Uint8Array(read);let p=0;for(let part of ch){data.set(part,p);p+=part.byteLength}
  }
  if(data.length!==size||crc(data)!==hash)throw Error('ZIP hỏng hoặc mất dữ liệu.');
  if(!/\.(?:tex|sty|cls|cfg|def|fd|bib|pdf|png|jpe?g|otf|ttf|enc|map|tfm|vf|txt|tikz)$/i.test(name))continue;
  out[name]=isText(name)?new TextDecoder().decode(data):data;
 }
 const names=Object.keys(out);if(names.length>120)throw Error('ZIP vượt 120 tệp tài liệu.');
 // Drop a single enclosing folder. Preserve internal paths as used by \input.
 const prefix=names[0]?.includes('/')?names[0].split('/')[0]+'/':'';
 if(prefix&&names.every(x=>x.startsWith(prefix)))return Object.assign(Object.create(null),Object.fromEntries(names.map(x=>[x.slice(prefix.length),out[x]])));
 return out;
}
