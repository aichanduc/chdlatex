// A focused reader for the uncompressed SyncTeX v1 format produced by pdfTeX.
// Uses glyph boundaries and horizontal boxes. No companion file is uploaded.
const NEWLINE=/\r?\n/;
const recordedPath=s=>s.replaceAll('\\','/').replace(/^\/+/, '').split('/').filter(x=>x&&x!=='.').join('/');
export function parseSyncTeX(raw,projectFiles,mapLine=(path,line)=>line){
 if(typeof raw!=='string'||raw.length>48*1024*1024||!raw.startsWith('SyncTeX Version:1'))return null;
 const allowed=new Set(projectFiles.filter(x=>/\.(?:tex|tikz)$/i.test(x)));
 const tags=new Map(),pages=new Map(),files=new Map(),headers=new Map();
 const lines=raw.split(NEWLINE);let content=false,page=0,total=0;
 for(const line of lines){
  if(!content){
   if(line==='Content:'){content=true;continue}
   const inp=/^Input:(\d+):(.+)$/.exec(line);
   if(inp){const p=recordedPath(inp[2]);if(allowed.has(p))tags.set(+inp[1],p);continue}
   const h=/^(Magnification|Unit|X Offset|Y Offset):(-?\d+(?:\.\d+)?)$/.exec(line);
   if(h)headers.set(h[1],+h[2]);
   continue;
  }
  if(line.startsWith('Postamble:'))break;
  const sheet=/^\{(\d+)$/.exec(line);
  if(sheet){page=+sheet[1];continue}
  if(line[0]==='}'){page=0;continue}
  if(!page)continue;
  const m=/^([x(h])(\d+),(\d+)(?:,\d+)?:(-?\d+),(-?\d+)(?::(-?\d+),(-?\d+),(-?\d+))?$/.exec(line);
  if(!m||!tags.has(+m[2])||!+m[3])continue;
  const unit=(headers.get('Unit')||1)*1000/(headers.get('Magnification')||1000)/65781.76;
  const x=(+m[4]+(headers.get('X Offset')||0))*unit,y=(+m[5]+(headers.get('Y Offset')||0))*unit;
  if(!Number.isFinite(x+y)||Math.abs(x)>15000||Math.abs(y)>15000)continue;
  const w=(+m[6]||0)*unit,h=(+m[7]||0)*unit;
  const glyph=m[1]==='x';
  if(!glyph&&(w<1||h<1||h>45))continue; // exclude page-sized and synthetic boxes
  const path=tags.get(+m[2]),lineNumber=mapLine(path,+m[3]);
  if(!Number.isInteger(lineNumber)||lineNumber<1)continue;
  const hit={path,line:lineNumber,page,x,y,width:glyph?0:w,height:glyph?0:h,glyph};
  if(!pages.has(page))pages.set(page,[]);pages.get(page).push(hit);
  if(!files.has(hit.path))files.set(hit.path,new Map());
  const fl=files.get(hit.path);if(!fl.has(hit.line))fl.set(hit.line,[]);fl.get(hit.line).push(hit);
  if(++total>=350000)break;
 }
 return total?{pages,files,total}:null;
}
export function pdfToSource(index,page,x,y){
 const candidates=index?.pages.get(page)||[];let best=null,bestScore=Infinity;
 for(const h of candidates){
  if(Math.abs(h.y-y)>34)continue;
  const v=Math.abs(h.y-(h.glyph?3:Math.min(6,h.height/2))-y);
  const d=h.glyph?Math.abs(h.x-x):Math.max(h.x-x,x-(h.x+h.width),0);
  if(v>15||d>100)continue;
  const score=v*3+d*.28+(h.glyph?0:7);
  if(score<bestScore){best=h;bestScore=score}
 }
 return best;
}
export function sourceToPDF(index,path,line){
 const numbers=index?.files.get(path);if(!numbers)return null;
 for(const offset of [0,1,-1,2,-2,3,-3]){
  const points=numbers.get(line+offset);if(!points?.length)continue;
  const candidate=points.find(p=>p.glyph)||points[0];
  return {...candidate,nearest:offset!==0};
 }
 return null;
}
