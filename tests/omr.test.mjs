import {createKeySource,sheetCSV,sheetHeaders,gradeSheetCSV,defaultCounts} from '../modules/sheet.mjs?v=0.3.2';
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {anchors,page,questions,homography,scanOMR,svgOMR,interpret,gradeOMRResponse} from '../modules/omr.mjs';

const {width:W,height:H}=page;
const tag=[65,40];
function pixelImage({filled={},light={},dark=0,paper=243, extras}={}){
 const data=new Uint8ClampedArray(W*H*4);
 const dot=(x,y,v)=>data.set([v,v,v,255],(y*W+x)*4);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++)dot(x,y,paper-Math.round(12*x/W));
 function shape(x,y,r,f){
  for(let xx=Math.round(x-r-2);xx<=x+r+2;xx++)for(let yy=Math.round(y-r-2);yy<=y+r+2;yy++){
   const value=f(xx-x,yy-y);if(value!==undefined)dot(xx,yy,value);
  }
 }
 for(const [x,y] of anchors)shape(x,y,11,(dx,dy)=>Math.max(Math.abs(dx),Math.abs(dy))<=10.5?dark:undefined);
 if(extras!=='noTag')shape(...tag,6,(dx,dy)=>Math.hypot(dx,dy)<5.8?dark:undefined);
 for(const row of questions)for(const b of row.bubbles){
  const options=filled[row.name],yes=Array.isArray(options)?options.includes(b.v):options===b.v;
  const faint=light[row.name]?.[b.v];
  shape(b.x,b.y,11,(dx,dy)=>{
   const d=Math.hypot(dx,dy);
   if(9.2<d&&d<10.8)return 55;
   if(d<9.9&&yes)return dark;
   if(d<9.9&&faint!==undefined)return faint;
  });
 }
 return {width:W,height:H,data};
}
function warped(source,points,{offset=0}={}){
 const width=960,height=1200,data=new Uint8ClampedArray(width*height*4);
 const inv=homography(points,anchors);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  let [sx,sy]=inv(x,y);sx=Math.round(sx);sy=Math.round(sy);
  const inside=sx>=0&&sy>=0&&sx<source.width&&sy<source.height;
  const i=(y*width+x)*4,k=(sy*source.width+sx)*4;
  const fade=Math.round(offset*(y/height+.4*x/width));
  const v=inside?source.data[k]-fade:130+Math.round(y*.04);
  data[i]=v;data[i+1]=v;data[i+2]=v;data[i+3]=255;
 }
 return {width,height,data};
}
test('form geometry validates actual placement and does not print text inside a bubble',()=>{
 assert.equal(questions.length,28);
 assert.equal(questions.flatMap(r=>r.bubbles).length,80);
 const svg=svgOMR({school:'A & <B>'});
 assert.match(svg,/width="210mm" height="297mm"/);
 assert.match(svg,/A &amp; &lt;B&gt;/);
 assert.equal((svg.match(/stroke-width="1.4"/g)||[]).length,80);
 const empty=svgOMR(), marked=svgOMR({filled:{DS1a:'S',TN12:'A'}});
 assert.notEqual(empty,marked);
});
test('perspective projection and inverse recover corners and within-page measurements',()=>{
 const points=[[80,125],[893,60],[816,1125],[151,1150]];
 const map=homography(anchors,points), inv=homography(points,anchors);
 const approx=(p,e)=>assert.ok(p.every((x,i)=>Math.abs(x-e[i])<1e-6));
 anchors.forEach((a,i)=>approx(map(...a),points[i]));
 for(const c of [[355,89],[520,734],[397,528]])approx(inv(...map(...c)),c);
 assert.throws(()=>homography(anchors,[points[0],points[2],points[1],points[3]]),/kim đồng hồ/);
});
test('perspective-skewed marked raster under uneven shadow is read without solving handwritten TLN',()=>{
 const filled={TN1:'C',TN12:'A',DS1a:'Đ',DS4d:'S',TN6:['A','B']};
 const points=[[80,125],[893,60],[816,1125],[151,1150]];
 const photo=warped(pixelImage({filled,light:{TN10:{C:177}},dark:44}),points,{offset:69});
 const adjusted=points.map(([x,y],i)=>[x+(i%2===0?2:-2),y+(i<2?1:-1)]);
 const report=scanOMR(photo,adjusted);
 const m=Object.fromEntries(report.rows.map(r=>[r.name,r]));
 assert.equal(report.marksValidated,true);
 assert.equal(m.TN1.value,'C');assert.equal(m.TN12.value,'A');
 assert.equal(m.DS1a.value,'Đ');assert.equal(m.DS4d.value,'S');
 assert.equal(m.TN6.state,'review');assert.equal(m.TN10.state,'review');assert.equal(m.TN11.state,'blank');
 assert.ok(report.rows.every(r=>r.kind!=='TLN'));
 assert.throws(()=>scanOMR(photo,adjusted.slice(0,3)),/bốn/);
 assert.throws(()=>scanOMR(photo,[...adjusted.slice(1),adjusted[0]]),/Không khớp/);
});
test('multiple, pale and cropped signals are never accepted as marked',()=>{
 const b=questions[0].bubbles;
 assert.equal(interpret([.72,.49,.02,0],b).state,'review');
 assert.equal(interpret([.05,.33,.02,0],b).state,'review');
 assert.equal(interpret([0,null,0,.8],b).state,'review');
 assert.equal(interpret([0,.18,.1,0],b).state,'blank');
 const blank=pixelImage({extras:'noTag'});
 assert.throws(()=>scanOMR(blank,anchors),/dấu căn/);
 assert.throws(()=>scanOMR({width:30,height:40,data:new Uint8Array(4800)},anchors),/quá nhỏ/);
});
test('re-reads vector layout after an independent SVG rasterizer renders the exported print sheet',t=>{
 const inkscape=spawnSync('inkscape',['--version'],{encoding:'utf8'});
 const magick=spawnSync('magick',['-version'],{encoding:'utf8'});
 if(inkscape.status!==0||magick.status!==0){t.skip('Inkscape/ImageMagick unavailable');return;}
 const render=spawnSync('inkscape',['--pipe','--export-filename=-','--export-type=png','--export-width=800'],{
  input:svgOMR({filled:{TN4:'D',DS2a:['Đ','S'],DS3c:'Đ',TN12:'A'}}),maxBuffer:8_000_000
 });
 assert.equal(render.status,0,render.stderr?.toString());
 const p=spawnSync('magick',['png:-','-background','white','-alpha','remove','-resize','800x1131!','-depth','8','rgba:-'],{
  input:render.stdout,maxBuffer:8_000_000
 });
 assert.equal(p.status,0,p.stderr?.toString());
 const report=scanOMR({width:W,height:H,data:p.stdout},anchors);
 const rs=Object.fromEntries(report.rows.map(r=>[r.name,r]));
 assert.equal(report.marksValidated,true);
 assert.equal(rs.TN4.value,'D');assert.equal(rs.TN12.value,'A');assert.equal(rs.DS2a.state,'review');
 assert.equal(rs.DS3c.value,'Đ');assert.equal(rs.DS3d.state,'blank');
 assert.equal(report.rows.filter(r=>r.state==='marked').length,3);
});


test('OMR and CSV grades consume the same selected archive even with a reused current code',async()=>{
 const origin=createKeySource(), headers=sheetHeaders(defaultCounts);
 const makeKey=(v)=>Object.entries(defaultCounts).flatMap(([type,n])=>Array.from({length:n},(_,i)=>({type,partNumber:i+1,answer:type==='TN'?v:type==='DS'?'ĐĐĐĐ':'1'})));
 const live=makeKey('C'),archived=makeKey('A');
 const form=values=>sheetCSV([headers,headers.map(h=>values[h]??'')]);
 const response=form({name:'Học sinh',code:'101',TN1:'A'});
 assert.throws(()=>gradeOMRResponse(response,origin),/Chưa chọn nguồn khóa/);
 origin.chooseCurrent([{code:'101',keys:live}]);
 assert.equal(gradeOMRResponse(response,origin).total,0);
 await origin.loadArchives([{name:'chdtex-dapan.csv',size:600,text:async()=>sheetCSV([
  ['Mã đề','Câu','Câu trong phần','Dạng','ID','Đáp án'],
  ...archived.map((k,i)=>['101',i+1,k.partNumber,k.type,'',k.answer])
 ])}]);
 assert.equal(gradeOMRResponse(response,origin).total,25);
 assert.deepEqual(gradeOMRResponse(response,origin),gradeSheetCSV(response,origin.keys(),defaultCounts)[0]);
 assert.equal(gradeOMRResponse(form({name:'Học sinh',TN1:'A'}),origin).total,null);
 origin.chooseCurrent([{code:'101',keys:live}]);
 origin.invalidateCurrent();
 assert.throws(()=>gradeOMRResponse(response,origin),/Chưa chọn nguồn khóa/);
});
