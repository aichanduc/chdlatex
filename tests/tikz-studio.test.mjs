import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {tools,newLayer,normalizeScene,graphSegments,layerPrimitives,curveLabel,sceneSVG,sceneTikz} from '../modules/tikz-studio.mjs';

test('all studio tools render finite SVG and standalone TikZ fragments',()=>{
 const source={layers:Object.keys(tools).map((kind,i)=>({...newLayer(kind,i),labels:true})),axes:false,grid:false};
 assert.equal(source.layers.length,29);
 for(const layer of source.layers){
  const ps=layerPrimitives(layer);
  assert.ok(ps.length,layer.kind+' lacks geometry');
  assert.ok(ps.every(p=>p.tag==='path'?p.pts.length>1&&p.pts.flat().every(Number.isFinite):Number.isFinite(p.x)&&Number.isFinite(p.y)),layer.kind);
 }
 const svg=sceneSVG(source), out=sceneTikz(source);
 assert.doesNotMatch(svg+/;/+out,/\b(?:NaN|Infinity|undefined)\b/);
 assert.match(out,/\\begin\{tikzpicture\}[\s\S]*\\end\{tikzpicture\}/);
 assert.match(out,/\\draw\[[^\]]+\] plot coordinates/);
 assert.match(out,/\\draw\[[^\]]+\] \(-?\d[^)]*\) ellipse\[x radius=/);
 assert.match(out,/densely dashed/);
 assert.match(svg,/^<svg.*<\/svg>$/s);
});
test('fractional and trigonometric branches never bridge their poles',()=>{
 let l=newLayer('reciprocal',0);l.p.b=.13;
 let u=graphSegments(l.kind,l.p);
 assert.equal(u.length,2);
 assert.ok(u[0].every(p=>p[0]<.13)&&u[1].every(p=>p[0]>.13));
 l=newLayer('tangent',0);l.p={...l.p,b:1.8,c:.3,startX:-6,endX:6};
 u=graphSegments(l.kind,l.p);
 assert.ok(u.length>4);
 for(const points of u){
  const a=1.8*points[0][0]+.3,b=1.8*points.at(-1)[0]+.3;
  assert.equal(Math.floor((a+Math.PI/2)/Math.PI),Math.floor((b+Math.PI/2)/Math.PI));
 }
 for(const k of ['logarithm','root']){
  l=newLayer(k);
  assert.ok(graphSegments(l.kind,l.p).flat().every(([x,y])=>x>=l.p.b&&Number.isFinite(y)));
 }
});
test('geometry positions, native ellipses, vector darts and rotation stay coherent',()=>{
 const circle={...newLayer('ellipse'),x:2.5,y:-3.4,angle:30};
 assert.deepEqual(layerPrimitives(circle)[0],{tag:'ellipse',x:2.5,y:-3.4,rx:2.6,ry:1.55,rot:30});
 const vector={...newLayer('vector',1),x:1,y:1,angle:90,p:{w:3}};
 const v=layerPrimitives(vector)[0];
 assert.equal(v.arrow,true);assert.deepEqual(v.pts,[[1,1],[1.0000000000000002,4]]);
 const s={layers:[circle,vector],axes:false,grid:false};
 assert.match(sceneTikz(s),/rotate around=\{30:\(2.5,-3.4\)\}/);
 assert.match(sceneSVG(s),/marker-end="url\(#ts-l-L2\)"/);
 const cube=newLayer('cube');
 assert.notDeepEqual(layerPrimitives(cube),layerPrimitives({...cube,p:{...cube.p,yaw:43}}));
 assert.ok(layerPrimitives(cube).some(p=>p.hidden));
 assert.ok(layerPrimitives({...cube,hiddenEdges:false}).every(p=>!p.hidden));
});
test('untrusted imported JSON is bounded, rejects unknown shapes, and escapes labels',()=>{
 const m='O & <A>_% \\end{tikzpicture}';
 const a={...newLayer('point'),id:'A'.repeat(47),label:m,stroke:'\"><script>',x:999};
 const s=normalizeScene({schema:1,layers:[a,a]});
 assert.deepEqual(normalizeScene(s),s);
 assert.equal(s.layers[0].x,100);assert.notEqual(s.layers[0].id,s.layers[1].id);
 assert.throws(()=>normalizeScene({layers:[{...a,kind:'constructor'}]}),/không đúng/);
 assert.throws(()=>normalizeScene({schema:2,layers:[]}),/Không đúng/);
 assert.throws(()=>normalizeScene({layers:Array(41).fill(a)}),/tối đa/);
 const svg=sceneSVG(s),tex=sceneTikz(s);
 assert.match(svg,/O &amp; &lt;A&gt;_%/);assert.doesNotMatch(svg,/<script>/);
 assert.match(tex,/\\& <A>\\_\\% \\textbackslash\{\}end\\\{/);
 assert.equal((tex.match(/\\end\{tikzpicture\}/g)||[]).length,1);
 const parser=spawnSync('python',['-c','import sys,xml.etree.ElementTree as E;E.fromstring(sys.stdin.read())'],{input:svg,encoding:'utf8'});
 if(parser.status!==null)assert.equal(parser.status,0,parser.stderr);
});
test('visibility and order are preserved in SVG, TikZ and project scene',()=>{
 const scene={axes:false,grid:false,layers:[{...newLayer('point',0),label:'A'},newLayer('circle',1),{...newLayer('square',2),visible:false}]};
 const svg=sceneSVG(scene,{interactive:true});
 assert.match(svg,/data-ts-layer="L1"[\s\S]*data-ts-layer="L2"/);
 assert.doesNotMatch(svg,/data-ts-layer="L3"/);
 const tex=sceneTikz(scene);
 assert.match(tex,/% Điểm[\s\S]*% Đường tròn/);
 assert.doesNotMatch(tex,/% Hình vuông/);
 assert.equal(curveLabel(newLayer('parabola')),'y = 0.55x² − 1');
});

