import assert from 'node:assert/strict';
import {test} from 'node:test';
import {GRAPH_FAMILIES,graphScene,graphSVG,graphTikz} from '../modules/graph-studio.mjs';

const one=(family,params={},extra={})=>graphScene({family,params,...extra});
const qs=(family,params={},extra={})=>one(family,params,extra).curves[0];
const interval=(curve,x)=>curve.segments.find(s=>x>=s.from&&x<=s.to);
const approx=(actual,value,tol=1e-8)=>assert.ok(Math.abs(actual-value)<tol,actual+' ≠ '+value);
test('every school preset emits finite SVG and compact native function expressions',()=>{
 assert.equal(GRAPH_FAMILIES.length,16);
 for(const f of GRAPH_FAMILIES){
   const g=one(f.id);
   const svg=graphSVG(g),tex=graphTikz(g);
   assert.match(svg,/<svg /u);
   assert.ok(!/\b(?:NaN|Infinity|undefined)\b/u.test(svg+tex),f.id);
   assert.match(tex,/\\addplot\[[^\]]+domain=[^\]]+\] \{/u,f.id);
   assert.ok((tex.match(/coordinates/g)||[]).length<=3,f.id);
   assert.notEqual(svg.match(/<path /u),null,f.id);
 }
});
test('non-removable rational pole and removable hole are structurally distinct',()=>{
 const rational=qs('rational',{a:2,b:1,c:1,d:-1});
 assert.deepEqual(rational.asymptotes,[{type:'vertical',x:1},{type:'line',slope:0,intercept:2}]);
 assert.equal(rational.segments.length,2);
 assert.ok(rational.segments[0].to<1&&rational.segments[1].from>1);
 for(const a of rational.segments)assert.ok(!a.expr.includes('\n'));
 const rational2=qs('rational2',{a:1,b:1,c:1,d:1,e:-1});
 assert.deepEqual(rational2.asymptotes,[{type:'vertical',x:1},{type:'line',slope:1,intercept:2}]);
 const hole=qs('rational2',{a:1,b:0,c:-1,d:1,e:-1});
 assert.deepEqual(hole.asymptotes,[]);
 assert.deepEqual(hole.marks,[{x:1,y:2,kind:'open'}]);
 assert.ok(hole.segments.every(s=>!s.expr.includes('/')));
 assert.match(graphTikz(one('rational2',{a:1,b:0,c:-1,d:1,e:-1})),/fill=white/u);
 const exactZero=qs('rational',{a:0,b:0,c:1,d:0});
 assert.deepEqual(exactZero.marks,[{x:0,y:0,kind:'open'}]);
});
test('tangents/cotangents use radians and do not bridge poles',()=>{
 const tan=qs('tan',{a:3,b:2,h:.4,k:1});
 const poles=tan.asymptotes.map(o=>o.x);
 assert.ok(poles.some(x=>Math.abs(x-(.4+Math.PI/4))<1e-10));
 for(const x of poles)assert.ok(!tan.segments.some(r=>r.from<=x&&r.to>=x));
 for(const s of tan.segments)assert.ok(s.expr.includes('tan(deg('));
 const sin=qs('sin',{a:2,b:2,h:0,k:1});
 approx(interval(sin,Math.PI/4).f(Math.PI/4),3);
 const cot=qs('cot',{a:2,b:-1,h:0,k:1});
 assert.ok(cot.asymptotes.some(a=>a.x===0));
 assert.ok(!cot.segments.some(s=>s.from<=0&&s.to>=0));
});
test('domains and exact branch convention govern school graph features',()=>{
 const sqrt=qs('sqrt',{a:3,h:1,k:2});
 assert.equal(sqrt.segments[0].from,1);
 approx(sqrt.segments[0].f(2),5);
 const log=qs('log',{a:2,base:2,h:-1,k:3});
 assert.ok(log.segments[0].from>-1);
 approx(log.segments[0].f(1),5);
 const cube=qs('cbrt',{a:2,h:1,k:3});
 approx(cube.segments[0].f(-7),-1);
 const piece=qs('piecewise',{leftA:1,leftB:1,rightA:0,rightB:3,cut:1});
 assert.deepEqual(piece.marks,[{x:1,y:2,kind:'open'},{x:1,y:3,kind:'filled'}]);
 assert.equal(piece.segments[0].to,1);
 assert.equal(piece.segments[1].from,1);
});
test('overlay two curves and toggle visual guides; numeric allowlist blocks TeX injection',()=>{
 const g=graphScene({curves:[{family:'rational'},{family:'linear',params:{a:'1,5'}}],asymptotes:false,marks:false,grid:false});
 assert.equal(g.curves[1].params.a,1.5);
 const source=graphTikz(g);
 assert.match(source,/teal!/u);
 assert.match(source,/magenta!/u);
 assert.match(source,/grid=none/u);
 assert.doesNotMatch(source,/densely dashed|coordinates/u);
 assert.throws(()=>one('cubic',{a:'1}\\input{evil'}),/hữu hạn/u);
 assert.throws(()=>one('rational',{c:0,d:0}),/Mẫu số/u);
 assert.throws(()=>one('log',{base:1}),/Cơ số/u);
 assert.throws(()=>one('cot',{b:0}),/không xác định/u);
 assert.throws(()=>one('tan',{b:10},{viewport:{xmin:-20,xmax:20}}),/24 điểm/u);
 assert.throws(()=>one('linear',{}, {viewport:{xmin:4,xmax:4}}),/tăng dần/u);
});
