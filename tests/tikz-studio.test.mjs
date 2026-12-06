import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {tools,newLayer,normalizeScene,layerGeometry,graphSegments,layerPrimitives,curveLabel,sceneSVG,sceneTikz} from '../modules/tikz-studio.mjs';

test('all studio tools render finite SVG and standalone TikZ fragments',()=>{
 const source={layers:Object.keys(tools).map((kind,i)=>({...newLayer(kind,i),labels:true})),axes:false,grid:false};
 assert.equal(source.layers.length,36);
 for(const layer of source.layers){
  const ps=layerPrimitives(layer);
  assert.ok(ps.length,layer.kind+' lacks geometry');
  assert.ok(ps.every(p=>p.tag==='path'?p.pts.length>1&&p.pts.flat().every(Number.isFinite):Number.isFinite(p.x)&&Number.isFinite(p.y)),layer.kind);
 }
 const svg=sceneSVG(source), out=sceneTikz(source);
 assert.doesNotMatch(svg+/;/+out,/\b(?:NaN|Infinity|undefined)\b/);
 assert.match(out,/\\begin\{tikzpicture\}[\s\S]*\\end\{tikzpicture\}/);
 assert.match(out,/\\draw\[[^\]]+\] plot coordinates/);
 assert.match(out,/\\draw\[[^\]]+\] \(chd[^)]*\) ellipse\[x radius=/);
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
 assert.deepEqual(layerPrimitives(circle)[0],{tag:'ellipse',x:2.5,y:-3.4,rx:2.6,ry:1.55,ref:0,rot:30});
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


test('solid exports use projected bases and stable named 3D coordinates with editable labels',()=>{
 const names=['A_1','A_1','M′','Đỉnh B'];
 const l={...newLayer('tetrahedron'),x:2,angle:17,labels:true,vertexNames:names};
 const scene={view:{x:2,y:0,r:7},axes:false,grid:false,layers:[l]};
 const {vertices3,primitives,ids}=layerGeometry(l);
 assert.deepEqual(ids,names);
 assert.equal(vertices3.length,4);
 for(const [i,p] of vertices3.entries())for(const q of vertices3.slice(i+1))assert.ok(Math.abs(Math.hypot(...p.map((v,j)=>v-q[j]))-l.p.w)<1e-9);
 assert.equal(primitives.filter(p=>p.tag==='path'&&!p.face).length,6);
 const svg=sceneSVG(scene),tikz=sceneTikz(scene);
 assert.match(svg,/A_1/);assert.match(svg,/M′/);
 assert.match(tikz,/\\begin\{scope\}\[x=\{\(-?[\d.]+cm,-?[\d.]+cm\)\},y=\{.*?,z=\{/);
 assert.match(tikz,/\\coordinate \(chd1-A-1-1\) at \(-?[\d.]+,-?[\d.]+,-?[\d.]+\);/);
 assert.match(tikz,/\\coordinate \(chd1-A-1-2\)/);
 assert.match(tikz,/\\draw\[[^\]]*\] \(chd1-[^)]*\) -- \(chd1-[^)]*\)/);
 assert.match(tikz,/\\ensuremath\{A_\{1\}\}/);
 assert.doesNotMatch(sceneTikz({layers:[{...l,hiddenEdges:false}],axes:false,grid:false}),/densely dashed/);
 const p=normalizeScene(JSON.parse(JSON.stringify(scene)));
 assert.deepEqual(p.layers[0].vertexNames,names);
});
test('triangle construction points satisfy Euler relation and circle rings retain 3D geometry',()=>{
 const triangle=layerGeometry(newLayer('triangleCenters'));
 const v=triangle.vertices, [a,b,c,O,G,H,I]=v;
 const norm=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 assert.ok(Math.abs(norm(a,O)-norm(c,O))<1e-10);
 assert.ok(Math.abs(norm(b,O)-norm(c,O))<1e-10);
 assert.ok(Math.abs(norm(G,O)*2-norm(G,H))<1e-10);
 assert.ok(norm(I,c)>0);
 const sphere=newLayer('sphere'),m=layerGeometry(sphere), front=layerGeometry({...sphere,hiddenEdges:false});
 assert.ok(m.primitives.some(x=>x.hidden&&x.points3));
 assert.ok(front.primitives.every(x=>!x.hidden));
 assert.ok(m.primitives.filter(x=>x.points3).flatMap(x=>x.points3).every(p=>Math.abs(Math.hypot(...p)-sphere.p.r)<1e-10));
});

test('Oxyz construction preserves coordinates of the point and its projection to the Oxy plane',()=>{
 const layer=newLayer('axes3d'), model=layerGeometry(layer);
 assert.deepEqual(model.vertices3[4],[1.7,1.5,2.4]);
 assert.deepEqual(model.vertices3[5],[1.7,1.5,0]);
 assert.equal(model.basis[2][0],0);
 const output=sceneTikz({layers:[layer],axes:false,grid:false});
 assert.ok(output.includes(String.raw`\def\ChdMx{1.7}`));
 assert.ok(output.includes(String.raw`(\ChdMx,\ChdMy,\ChdMz)`));
 assert.ok(output.includes(String.raw`(\ChdMx,\ChdMy,0)`));
 assert.ok(output.includes(String.raw`(\ChdMx,0,0)`));
 assert.ok(output.includes(String.raw`(0,\ChdMy,0)`));
 assert.match(output,/densely dashed\] \(chd1-M-5\) -- \(chd1-P-6\)/);
 assert.doesNotMatch(sceneTikz({layers:[{...layer,hiddenEdges:false}],axes:false,grid:false}),/densely dashed/);
});

test('cone contour generators lie in the tangent planes containing the view direction',()=>{
 const layer=newLayer('cone'), {r,h}=layer.p,model=layerGeometry(layer),[cy,sy,cp,sp]=model.cam;
 for(const [x,y,z] of model.vertices3.slice(2)){
  assert.equal(y,-h/2);
  assert.ok(Math.abs(Math.hypot(x,z)-r)<1e-10);
  assert.ok(Math.abs(-sy*cp*x/r+sp*r/h+cy*cp*z/r)<1e-10);
 }
 const top={...layer,p:{...layer.p,pitch:84,h:.2,r:4}};
 assert.equal(layerGeometry(top).primitives.filter(x=>x.refs?.includes(1)&&x.tag==='path').length,0);
});

test('multiple Oxyz layers scope component macros and preserve renamed nodes',()=>{
 const a=newLayer('axes3d',0),b=newLayer('axes3d',1);b.p={...b.p,mx:0,my:-2.3,mz:-1.5};
 b.vertexNames=['O','x','y','z','Q','H','X','Y'];
 const code=sceneTikz({layers:[a,b],axes:false,grid:false});
 for(const value of [String.raw`\def\ChdMx{0}`,String.raw`\def\ChdMy{-2.3}`,'chd2-Q-5','chd2-H-6'])assert.ok(code.includes(value),value);
});
