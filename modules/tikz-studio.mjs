const lim=(n,a,b)=>Math.max(a,Math.min(b,n));
const val=(n,d,min,max)=>typeof n==='number'&&Number.isFinite(n)?lim(n,min,max):d;
const rad=d=>d*Math.PI/180;
const rounded=(x,n=3)=>String(+x.toFixed(n));
const deg=d=>[Math.cos(rad(d)),Math.sin(rad(d))];
const fmt=x=>rounded(x,6);
const setColor=(v,def)=>/^#[a-f0-9]{6}$/i.test(v??'')?v.toLowerCase():def;
const colors=['#0f927c','#305cca','#b14270','#aa5a0c','#8056bc','#263544','#ca4537','#13739b'];
const field=(name,label,min,max,step,initial)=>Object.freeze({name,label,min,max,step,initial});
const f=field, positive=(n,l,v)=>f(n,l,.2,10,.1,v);
const plotFields=(labelA, labelB,labelC,labelD, values)=>{
 const labels=[labelA,labelB,labelC,labelD], def=values??[1,1,0,0];
 return ['a','b','c','d'].flatMap((k,i)=>labels[i]?[f(k,labels[i],-12,12,.1,def[i])]:[]);
};
const yaw=f('yaw','Xoay ngang (°)',-180,180,1,-28), pitch=f('pitch','Xoay dọc (°)',-85,85,1,24);
export const tools=Object.freeze({
 point:{name:'Điểm',group:'Hình phẳng',fields:[f('size','Cỡ chấm',.04,.35,.01,.085)]},
 segment:{name:'Đoạn thẳng',group:'Hình phẳng',fields:[positive('w','Chiều dài',3.6)]},
 vector:{name:'Vectơ',group:'Hình phẳng',fields:[positive('w','Độ dài',3.6)]},
 angle:{name:'Góc',group:'Hình phẳng',fields:[positive('w','Chiều dài tia',2.5),f('degrees','Số đo góc (°)',5,175,1,55)]},
 triangle:{name:'Tam giác',group:'Hình phẳng',fields:[positive('w','Cạnh đáy',4),positive('h','Chiều cao',2.8),f('peak','Độ lệch đỉnh',-6,6,.1,-.45)]},
 triangleCenters:{name:'Tâm tam giác O, G, H, I',group:'Hình phẳng',fields:[positive('w','Cạnh đáy',4.8),positive('h','Chiều cao',3.4),f('peak','Độ lệch đỉnh',-6,6,.1,-.85)]},
 parallelogram:{name:'Hình bình hành',group:'Hình phẳng',fields:[positive('w','Đáy',4),positive('h','Chiều cao',2.8),f('slant','Độ nghiêng cạnh',-5,5,.1,1.3)]},
 rhombus:{name:'Hình thoi',group:'Hình phẳng',fields:[positive('w','Đường chéo ngang',4.3),positive('h','Đường chéo đứng',3.3)]},
 rectangle:{name:'Hình chữ nhật',group:'Hình phẳng',fields:[positive('w','Chiều rộng',4),positive('h','Chiều cao',2.5)]},
 square:{name:'Hình vuông',group:'Hình phẳng',fields:[positive('w','Cạnh',3)]},
 polygon:{name:'Đa giác đều',group:'Hình phẳng',fields:[positive('r','Bán kính ngoại tiếp',2.2),f('sides','Số cạnh',3,14,1,6)]},
 trapezoid:{name:'Hình thang',group:'Hình phẳng',fields:[positive('w','Đáy lớn',4),positive('top','Đáy trên',2.4),positive('h','Chiều cao',2),f('slant','Độ lệch đáy trên',-5,5,.1,0)]},
 circle:{name:'Đường tròn',group:'Hình phẳng',fields:[positive('r','Bán kính',2.2)]},
 ellipse:{name:'Elip',group:'Hình phẳng',fields:[positive('w','Bán trục x',2.6),positive('h','Bán trục y',1.55)]},
 arc:{name:'Cung tròn',group:'Hình phẳng',fields:[positive('r','Bán kính',2.3),f('start','Góc đầu (°)',-180,180,1,15),f('sweep','Góc quét (°)',5,357,1,155)]},
 line:{name:'Hàm bậc nhất',group:'Đồ thị',fields:plotFields('Hệ số x','Tung độ gốc',null,null,[.8,0,0,0])},
 parabola:{name:'Hàm bậc hai',group:'Đồ thị',fields:plotFields('Hệ số x²','Hệ số x','Hệ số tự do',null,[.55,0,-1,0])},
 cubic:{name:'Hàm bậc ba',group:'Đồ thị',fields:plotFields('Hệ số x³','Hệ số x²','Hệ số x','Hệ số tự do',[.2,0,-1.8,0])},
 reciprocal:{name:'Hàm phân thức',group:'Đồ thị',fields:plotFields('Hệ số tử','Dịch x','Dịch y',null,[3,0,0,0])},
 absolute:{name:'Hàm trị tuyệt đối',group:'Đồ thị',fields:plotFields('Hệ số trước |x|','Dịch x','Dịch y',null,[1,0,-1,0])},
 sine:{name:'Hàm sin',group:'Đồ thị',fields:plotFields('Biên độ','Tần số góc','Pha (rad)','Dịch y',[2,1,0,0])},
 cosine:{name:'Hàm cos',group:'Đồ thị',fields:plotFields('Biên độ','Tần số góc','Pha (rad)','Dịch y',[2,1,0,0])},
 tangent:{name:'Hàm tan',group:'Đồ thị',fields:plotFields('Hệ số trước tan','Tần số góc','Pha (rad)','Dịch y',[1,1,0,0])},
 exponential:{name:'Hàm mũ',group:'Đồ thị',fields:plotFields('Hệ số trước exp','Hệ số mũ','Dịch x','Dịch y',[1,.65,0,0])},
 logarithm:{name:'Hàm logarit',group:'Đồ thị',fields:plotFields('Hệ số trước ln','Dịch x','Dịch y',null,[1.5,-2,0,0])},
 root:{name:'Hàm căn bậc hai',group:'Đồ thị',fields:plotFields('Hệ số trước căn','Dịch x','Dịch y',null,[1.5,-2,0,0])},
 axes3d:{name:'Oxyz và hình chiếu điểm',group:'Hình khối',fields:[
  positive('size','Độ dài trục',4),f('mx','Hoành độ M',-6,6,.1,1.7),f('my','Tung độ M',-6,6,.1,1.5),f('mz','Cao độ M',-6,6,.1,2.4),yaw,pitch]},
 cube:{name:'Hình lập phương',group:'Hình khối',fields:[positive('w','Cạnh',2.8),yaw,pitch]},
 cuboid:{name:'Hộp chữ nhật',group:'Hình khối',fields:[positive('w','Chiều rộng',3.8),positive('h','Chiều cao',2.6),positive('depth','Chiều sâu',2),yaw,pitch]},
 pyramid:{name:'Chóp tứ giác đều',group:'Hình khối',fields:[positive('w','Cạnh đáy',3.8),positive('h','Chiều cao',3.3),yaw,pitch]},
 tetrahedron:{name:'Tứ diện đều',group:'Hình khối',fields:[positive('w','Cạnh',3.5),yaw,pitch]},
 octahedron:{name:'Bát diện đều',group:'Hình khối',fields:[positive('w','Cạnh',3),yaw,pitch]},
 sphere:{name:'Hình cầu',group:'Hình khối',fields:[positive('r','Bán kính',2.2),yaw,pitch]},
 prism:{name:'Lăng trụ tam giác đều',group:'Hình khối',fields:[positive('w','Cạnh đáy',3.6),positive('h','Chiều cao',3.1),yaw,pitch]},
 cylinder:{name:'Hình trụ',group:'Hình khối',fields:[positive('r','Bán kính',1.4),positive('h','Chiều cao',3.5),yaw,pitch]},
 cone:{name:'Hình nón',group:'Hình khối',fields:[positive('r','Bán kính',1.6),positive('h','Chiều cao',3.7),yaw,pitch]},
});
const MAX_LAYERS=40;
const alt=(o,k)=>Object.hasOwn(o,k);
const defaultView=Object.freeze({x:0,y:0,r:7});
const idValue=x=>typeof x==='string'&&/^[A-Za-z][A-Za-z0-9_-]{0,46}$/.test(x)?x:'';
const textValue=x=>typeof x==='string'?x.replace(/[\s\u0000-\u001f]+/gu,' ').trim().slice(0,42):'';
const selectKind=x=>typeof x==='string'&&alt(tools,x)?x:'point';
const drawRange=[f('startX','Đầu miền x',-30,30,.1,-6.5),f('endX','Cuối miền x',-30,30,.1,6.5)];
const layerFields=(type)=>[...tools[type].fields,...(tools[type].group==='Đồ thị'?drawRange:[])];
export function newLayer(kind,ordinal=0){
 kind=selectKind(kind);
 return {id:'L'+(ordinal+1),kind,x:0,y:0,angle:0,stroke:colors[ordinal%colors.length],width:1.2,
 fill:['triangle','triangleCenters','rectangle','square','polygon','trapezoid','parallelogram','rhombus','circle','ellipse','cube','cuboid','pyramid','prism','tetrahedron','octahedron'].includes(kind),
 dashed:false,labels:['triangleCenters','axes3d','cube','cuboid','pyramid','prism','tetrahedron','octahedron'].includes(kind),hiddenEdges:true,visible:true,label:kind==='point'?'A':'',vertexNames:[],
 p:Object.fromEntries(layerFields(kind).map(k=>[k.name,k.initial]))};
}
export function normalizeScene(doc){
 if(!doc||typeof doc!=='object'||!Array.isArray(doc.layers)||(doc.schema!==undefined&&doc.schema!==1))throw Error('Không đúng tệp ChdTex TikZ Studio.');
 if(doc.layers.length>MAX_LAYERS)throw Error('Mỗi hình tối đa '+MAX_LAYERS+' lớp.');
 const used=new Set();
 const layers=doc.layers.map((a,j)=>{
  if(!a||typeof a!=='object'||typeof a.kind!=='string'||!alt(tools,a.kind))throw Error('Lớp '+(j+1)+' không đúng loại hình.');
  const l=newLayer(a.kind,j);
  if(idValue(a.id))l.id=a.id;
  if(used.has(l.id)){let i=j;do{l.id='Layer'+(++i)}while(used.has(l.id));}
  used.add(l.id);
  for(const [k,m] of [['x',100],['y',100],['angle',180]])l[k]=val(a[k],l[k],-m,m);
  l.width=val(a.width,l.width,.4,5);l.stroke=setColor(a.stroke,l.stroke);
  for(const k of ['fill','dashed','labels','hiddenEdges','visible'])if(typeof a[k]==='boolean')l[k]=a[k];
  l.label=textValue(a.label??l.label);
  l.vertexNames=Array.isArray(a.vertexNames)?a.vertexNames.slice(0,20).map(v=>textValue(v).slice(0,16)):[];
  for(const p of layerFields(l.kind)){
   let n=val(a.p?.[p.name],p.initial,p.min,p.max);
   if(p.name==='sides')n=Math.round(n);
   l.p[p.name]=n;
  }
  if(l.p.startX!==undefined&&l.p.startX>l.p.endX)[l.p.startX,l.p.endX]=[l.p.endX,l.p.startX];
  return l;
 });
 return {schema:1,grid:doc.grid!==false,axes:doc.axes!==false,view:{
  x:val(doc.view?.x,0,-120,120),y:val(doc.view?.y,0,-120,120),r:val(doc.view?.r,7,2,120),
 },layers};
}

const samples=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n));
const dot=(x,y,r=.085)=>({tag:'disk',x,y,r});
const label=(t,x,y)=>({tag:'label',t,x,y});
const path=(pts,opts={})=>({tag:'path',pts,...opts});
const oval=(x,y,rx,ry)=>({tag:'ellipse',x,y,rx,ry});
const vname=(l,i,fallback)=>l.vertexNames?.[i]||fallback;
const alphabet=i=>String.fromCharCode(65+i);
const anchorNames=(l,pts,names=[])=>pts.map((_,i)=>vname(l,i,names[i]??alphabet(i)));
const primitiveLabels=(pts,names,indices=pts.map((_,i)=>i))=>indices.map(i=>{
 const [x,y]=pts[i];const dx=x<-.05?-.29:.25;
 return {...label(names[i],x+dx,y+(y<-.05?-.29:.25)),ref:i,dx,dy:y<-.05?-.29:.25};
});
const arc=(r,start,sweep)=>samples(Math.ceil(Math.abs(sweep)/4),t=>{const [x,y]=deg(start+sweep*t);return [r*x,r*y]});

function mathPlot(k,{a,b,c,d},x){
 if(k==='line')return a*x+b;
 if(k==='parabola')return (a*x+b)*x+c;
 if(k==='cubic')return ((a*x+b)*x+c)*x+d;
 if(k==='reciprocal')return Math.abs(x-b)<1e-8?NaN:a/(x-b)+c;
 if(k==='absolute')return a*Math.abs(x-b)+c;
 if(k==='sine')return a*Math.sin(b*x+c)+d;
 if(k==='cosine')return a*Math.cos(b*x+c)+d;
 if(k==='tangent')return Math.abs(Math.cos(b*x+c))<1e-8?NaN:a*Math.tan(b*x+c)+d;
 if(k==='exponential')return a*Math.exp(b*(x-c))+d;
 if(k==='logarithm')return x>b?a*Math.log(x-b)+c:NaN;
 if(k==='root')return x>=b?a*Math.sqrt(x-b)+c:NaN;
 return NaN;
}
export function graphSegments(kind,p){
 const {startX,endX,b,c}=p;
 if(!(endX>startX))return [];
 const stops=[startX,endX];
 if(kind==='reciprocal'&&b>startX&&b<endX)stops.push(b);
 if(['root','logarithm','absolute'].includes(kind)&&b>startX&&b<endX)stops.push(b);
 if(kind==='tangent'&&Math.abs(b)>1e-8){
  const x1=b*startX+c,x2=b*endX+c, min=Math.min(x1,x2),max=Math.max(x1,x2);
  for(let i=Math.ceil((min-Math.PI/2)/Math.PI);Math.PI/2+i*Math.PI<max;i++){
   const x=(Math.PI/2+i*Math.PI-c)/b;
   if(x>startX&&x<endX)stops.push(x);
  }
 }
 stops.sort((x,y)=>x-y);
 const results=[], emit=buf=>{if(buf.length>1)results.push(buf)};
 for(let j=1;j<stops.length;j++){
  const u=stops[j-1],v=stops[j], g=kind==='line'?1:Math.min(750,Math.max(28,Math.ceil((v-u)*28)));
  let buf=[];
  for(let i=0;i<=g;i++){
   const x=u+(v-u)*i/g, y=mathPlot(kind,p,x);
   if(!Number.isFinite(y)||Math.abs(y)>180){emit(buf);buf=[];}
   else buf.push([x,y]);
  }
  emit(buf);
 }
 return results;
}
const formatTerm=(a,l='')=>a===0?'':(a<0?' − ':' + ')+(Math.abs(a)===1&&l?'':rounded(Math.abs(a)))+l;
export function curveLabel(layer){
 const {a,b,c,d}=layer.p, k=layer.kind;
 const expr=q=>q.trim().replace(/^\+\s*/, '').replace(/^−\s*/, '−')||'0';
 const near=(b)=>b===0?'x':'x '+(b<0?'+ ':'− ')+rounded(Math.abs(b));
 if(k==='line')return 'y = '+expr(formatTerm(a,'x')+formatTerm(b));
 if(k==='parabola')return 'y = '+expr(formatTerm(a,'x²')+formatTerm(b,'x')+formatTerm(c));
 if(k==='cubic')return 'y = '+expr(formatTerm(a,'x³')+formatTerm(b,'x²')+formatTerm(c,'x')+formatTerm(d));
 if(k==='reciprocal')return 'y = '+fmt(a)+' / ('+near(b)+')'+formatTerm(c);
 if(k==='absolute')return 'y = '+expr(formatTerm(a,'|'+near(b)+'|')+formatTerm(c));
 if(k==='sine'||k==='cosine'||k==='tangent')return 'y = '+expr(formatTerm(a,({sine:'sin',cosine:'cos',tangent:'tan'})[k]+'('+expr(formatTerm(b,'x')+formatTerm(c))+')')+formatTerm(d));
 if(k==='logarithm')return 'y = '+expr(formatTerm(a,'ln('+near(b)+')')+formatTerm(c));
 if(k==='root')return 'y = '+expr(formatTerm(a,'√('+near(b)+')')+formatTerm(c));
 if(k==='exponential')return 'y = '+expr(formatTerm(a,'exp('+fmt(b)+'('+near(c)+'))')+formatTerm(d));
 return tools[k].name;
}
function planar(l){
 const p=l.p, shape=(primitives,vertices=[],names=[],labelIndices)=>{
  const ids=anchorNames(l,vertices,names), marks=l.labels?primitiveLabels(vertices,ids,labelIndices):[];
  return {primitives:[...primitives,...marks],vertices,ids};
 };
 let pts=null;
 if(l.kind==='point')return shape([{...dot(0,0,p.size),ref:0}],[[0,0]],[l.label||'A'],[]);
 if(l.kind==='segment'||l.kind==='vector'){
  const v=l.kind==='vector';pts=[[v?0:-p.w/2,0],[v?p.w:p.w/2,0]];
  return shape([path(pts,{arrow:v,refs:[0,1]})],pts);
 }
 if(l.kind==='circle'||l.kind==='ellipse')return shape([{...oval(0,0,p.r??p.w,p.r??p.h),ref:0},...(l.labels?[{...dot(0,0,.07),ref:0}]:[])],[[0,0]],['O']);
 if(l.kind==='arc'){
  const points=arc(p.r,p.start,p.sweep);
  return shape([path(points)],[[0,0],points[0],points.at(-1)],['O','A','B']);
 }
 if(l.kind==='angle'){
  const [x,y]=deg(p.degrees),vs=[[p.w,0],[0,0],[p.w*x,p.w*y]];
  const [tx,ty]=deg(p.degrees/2), dist=Math.min(1.2,p.w*.68);
  return shape([path(vs,{refs:[0,1,2]}),path(arc(Math.min(.75,p.w*.38),0,p.degrees)),label(rounded(p.degrees,1)+'°',tx*dist,ty*dist)],vs,['A','O','B']);
 }
 if(l.kind==='rectangle'||l.kind==='square'){
  const h=p.h??p.w;pts=[[-p.w/2,-h/2],[p.w/2,-h/2],[p.w/2,h/2],[-p.w/2,h/2]];
 }else if(l.kind==='triangle'||l.kind==='triangleCenters')pts=[[-p.w/2,-p.h/2],[p.w/2,-p.h/2],[p.peak,p.h/2]];
 else if(l.kind==='trapezoid')pts=[[-p.w/2,-p.h/2],[p.w/2,-p.h/2],[p.top/2+p.slant,p.h/2],[-p.top/2+p.slant,p.h/2]];
 else if(l.kind==='parallelogram')pts=[[-p.w/2-p.slant/2,-p.h/2],[p.w/2-p.slant/2,-p.h/2],[p.w/2+p.slant/2,p.h/2],[-p.w/2+p.slant/2,p.h/2]];
 else if(l.kind==='rhombus')pts=[[-p.w/2,0],[0,-p.h/2],[p.w/2,0],[0,p.h/2]];
 else if(l.kind==='polygon')pts=samples(p.sides-1,t=>{const a=90+t*(p.sides-1)*360/p.sides;return deg(a).map(x=>x*p.r);});
 if(!pts)return shape([]);
 const poly=path(pts,{closed:true,refs:pts.map((_,i)=>i)});
 if(l.kind!=='triangleCenters')return shape([poly],pts);
 const [[ax,ay],[bx,by],[cx,cy]]=pts;
 const a=ax*ax+ay*ay,b=bx*bx+by*by,c=cx*cx+cy*cy,d=2*(ax*(by-cy)+bx*(cy-ay)+cx*(ay-by));
 const O=[(a*(by-cy)+b*(cy-ay)+c*(ay-by))/d,(a*(cx-bx)+b*(ax-cx)+c*(bx-ax))/d];
 const sum=[ax+bx+cx,ay+by+cy], G=sum.map(x=>x/3),H=sum.map((x,i)=>x-2*O[i]);
 const da=Math.hypot(bx-cx,by-cy),db=Math.hypot(ax-cx,ay-cy),dc=Math.hypot(ax-bx,ay-by),len=da+db+dc;
 const I=[(da*ax+db*bx+dc*cx)/len,(da*ay+db*by+dc*cy)/len];
 const centers=[O,G,H,I], all=[...pts,...centers];
 return shape([poly,path([O,H],{hidden:true,refs:[3,5]}),...centers.map(([x,y],i)=>({...dot(x,y,.068),ref:3+i}))],all,['A','B','C','O','G','H','I']);
}
function solidGeometry(kind,{w,h,depth}){
 if(kind==='cube'||kind==='cuboid'||kind==='pyramid'){
  h=h??w;depth=depth??w;
  const base=[[-w/2,-h/2,depth/2],[w/2,-h/2,depth/2],[w/2,-h/2,-depth/2],[-w/2,-h/2,-depth/2]];
  if(kind==='pyramid')return {vertices:[...base,[0,h/2,0]],faces:[[0,3,2,1],[0,1,4],[1,2,4],[2,3,4],[3,0,4]],labels:['A','B','C','D','S']};
  return {vertices:[...base,...base.map(([x,_,z])=>[x,h/2,z])],faces:[[0,3,2,1],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],labels:['A','B','C','D',"A′","B′","C′","D′"]};
 }
 if(kind==='prism'||kind==='tetrahedron'){
  const ht=h??w*Math.sqrt(2/3), R=w/Math.sqrt(3),base=[150,30,-90].map(d=>{const a=deg(d);return [a[0]*R,-ht/2,a[1]*R]});
  if(kind==='tetrahedron')return {vertices:[...base,[0,ht/2,0]],faces:[[0,2,1],[0,1,3],[1,2,3],[2,0,3]],labels:['A','B','C','S']};
  return {vertices:[...base,...base.map(([x,_,z])=>[x,ht/2,z])],faces:[[0,2,1],[3,4,5],[0,1,4,3],[1,2,5,4],[2,0,3,5]],labels:['A','B','C',"A′","B′","C′"]};
 }
 if(kind==='octahedron'){
  const r=w/Math.sqrt(2), base=[[r,0,0],[0,0,r],[-r,0,0],[0,0,-r]], faces=[];
  for(let i=0;i<4;i++)faces.push([i,(i+1)%4,4],[i,(i+1)%4,5]);
  return {vertices:[...base,[0,r,0],[0,-r,0]],faces,labels:['A','B','C','D','S','T']};
 }
 throw Error('Không hỗ trợ loại khối này.');
}
const project=(yaw,pitch)=>[Math.cos(rad(yaw)),Math.sin(rad(yaw)),Math.cos(rad(pitch)),Math.sin(rad(pitch))];
const point3=([x,y,z],[cy,sy,cp,sp])=>{const u=cy*x+sy*z,v=-sy*x+cy*z;return [u,cp*y-sp*v,sp*y+cp*v];};
const sub3=(a,b)=>a.map((x,i)=>x-b[i]);
const cross3=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u];
const dot3=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0);
function outward(f,points,center){
 const [a,b,c]=f.map(i=>points[i]), n=cross3(sub3(b,a),sub3(c,a));
 const direction=dot3(n,sub3(a,center));return direction<0?[...f].reverse():f;
}
function ringPaths(points,cam,hiddenEdges,isHidden){
 const projected=points.map(p=>point3(p,cam)), chunks=[];
 for(let i=0;i<points.length;i++){
  const j=(i+1)%points.length, a=projected[i],b=projected[j], hidden=isHidden(a,b),last=chunks.at(-1);
  if(last&&last.hidden===hidden){last.pts.push(b.slice(0,2));last.points3.push(points[j]);}
  else chunks.push({hidden,pts:[a.slice(0,2),b.slice(0,2)],points3:[points[i],points[j]]});
 }
 return chunks.sort((a,b)=>Number(b.hidden)-Number(a.hidden)).filter(c=>hiddenEdges||!c.hidden).map(c=>path(c.pts,{hidden:c.hidden,points3:c.points3}));
}
function rotary(l,cam){
 const cylinder=l.kind==='cylinder', sphere=l.kind==='sphere', {r,h}=l.p,n=72, opt=l.hiddenEdges;
 if(sphere){
  const vertices3=[[0,0,0],[r,0,0],[-r,0,0],[0,r,0],[0,-r,0],[0,0,r],[0,0,-r]];
  const ids=anchorNames(l,vertices3,['O','A','B','C','D','E','F']),vertices=vertices3.map(p=>point3(p,cam).slice(0,2));
  const ring=fn=>ringPaths(Array.from({length:n},(_,i)=>fn(...deg(360*i/n))),cam,opt,(a,b)=>(a[2]+b[2])/2<0);
  return {vertices,vertices3,ids,cam,primitives:[
   ...ring((x,y)=>[r*x,0,r*y]),...ring((x,y)=>[0,r*x,r*y]),{...oval(0,0,r,r),ref:0},
   ...(l.labels?[{...dot(0,0,.07),ref:0},...primitiveLabels(vertices,ids)]:[])
  ]};
 }
 const yy=h/2,[cy,sy,cp,sp]=cam;
 const quotient=-sp*r/(h*cp),drawSides=cylinder||Math.abs(quotient)<1-1e-9;
 // Locate the contour generators analytically. The cone's visual outline
 // is not generally the leftmost and rightmost point of the projected base.
 const bearing=Math.atan2(cy,-sy),theta0=Math.atan2(sy,cy);
 let tangentAngles=cylinder||!drawSides?[theta0+Math.PI,theta0]:
  [bearing-Math.acos(quotient),bearing+Math.acos(quotient)];
 const turn=2*Math.PI, normalize=t=>((t%turn)+turn)%turn;
 const around=(level,d)=>[r*Math.cos(d),level,r*Math.sin(d)];
 tangentAngles=tangentAngles.sort((a,b)=>point3(around(-yy,a),cam)[0]-point3(around(-yy,b),cam)[0]);
 const angles=[...Array.from({length:n},(_,i)=>turn*i/n),...tangentAngles.map(normalize)].sort((a,b)=>a-b).filter((x,i,nums)=>!i||x-nums[i-1]>1e-8);
 const bases=[-yy,...(cylinder?[yy]:[])].map(level=>angles.map(d=>around(level,d)));
 const onBase=tangentAngles.map(d=>around(-yy,d)),onTop=tangentAngles.map(d=>around(yy,d));
 const vertices3=[[0,-yy,0],[0,yy,0],...onBase,...(cylinder?onTop:[])];
 const vertices=vertices3.map(p=>point3(p,cam).slice(0,2)), ids=anchorNames(l,vertices3,cylinder?['O','O′','A','B','A′','B′']:['O','S','A','B']);
 const output=[];
 for(let j=0;j<bases.length;j++){
  const near=point3([0,j===0?-yy:yy,0],cam)[2],capFacing=j===0?sp<=0:sp>=0;
  const limit=near+(cylinder?0:-sp*r*r/h);
  output.push(...ringPaths(bases[j],cam,opt,(a,b)=>!capFacing&&(a[2]+b[2])/2<limit-1e-8));
 }
 const refs=cylinder?[[2,4],[3,5]]:[[2,1],[3,1]];
 if(drawSides)output.push(...refs.map(refs=>path(refs.map(i=>vertices[i]),{refs})));
 return {vertices,vertices3,ids,cam,primitives:[...output,...(l.labels?primitiveLabels(vertices,ids):[])]};
}
function axesGeometry(l,cam){
 const {size,mx,my,mz}=l.p;
 // The mathematical input uses z vertical. The shared camera uses its second axis as vertical.
 const camera=([x,y,z])=>point3([x,z,y],cam).slice(0,2);
 const vertices3=[[0,0,0],[size,0,0],[0,size,0],[0,0,size],[mx,my,mz],[mx,my,0],[mx,0,0],[0,my,0]];
 const basis=[[1,0,0],[0,1,0],[0,0,1]].map(camera);
 const vertices=vertices3.map(camera),ids=anchorNames(l,vertices3,['O','x','y','z','M','P','X','Y']);
 const edge=(i,j,opts={})=>path([vertices[i],vertices[j]],{refs:[i,j],...opts});
 const points=[4,...(l.hiddenEdges?[5]:[])];
 return {vertices,vertices3,cam,basis,ids,primitives:[
  edge(0,1,{arrow:true}),edge(0,2,{arrow:true}),edge(0,3,{arrow:true}),
  ...(l.hiddenEdges?[edge(4,5,{hidden:true}),edge(5,6,{hidden:true}),edge(5,7,{hidden:true})]:[]),
  ...points.map(i=>({...dot(...vertices[i],.075),ref:i})),
  ...(l.labels?primitiveLabels(vertices,ids,l.hiddenEdges?[0,1,2,3,4,5]:[0,1,2,3,4]):[])
 ]};
}
function solid(l){
 const cam=project(l.p.yaw,l.p.pitch);
 if(l.kind==='axes3d')return axesGeometry(l,cam);
 if(['cone','cylinder','sphere'].includes(l.kind))return rotary(l,cam);
 const object=solidGeometry(l.kind,l.p), vertices3=object.vertices;
 const ps=vertices3.map(p=>point3(p,cam)), vertices=ps.map(p=>p.slice(0,2));
 const ids=anchorNames(l,vertices3,object.labels), faces=[],edges=new Map();
 const center=[0,1,2].map(i=>vertices3.reduce((s,p)=>s+p[i],0)/vertices3.length);
 for(const face of object.faces){
  const f=outward(face,vertices3,center),[a,b,c]=f.map(i=>ps[i]);
  const front=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])>1e-7;
  if(front&&l.fill)faces.push(path(f.map(i=>vertices[i]),{closed:true,face:true,refs:f,depth:f.reduce((s,i)=>s+ps[i][2],0)/f.length}));
  f.forEach((i,j)=>{
   const pair=[i,f[(j+1)%f.length]].sort((u,v)=>u-v), id=pair.join(',');
   edges.set(id,{pair,front:front||edges.get(id)?.front||false});
  });
 }
 const ordered=[...edges.values()].sort((a,b)=>Number(a.front)-Number(b.front)).filter(e=>l.hiddenEdges||e.front);
 return {vertices,vertices3,ids,cam,primitives:[...faces.sort((a,b)=>a.depth-b.depth),...ordered.map(e=>path(e.pair.map(i=>vertices[i]),{hidden:!e.front,refs:e.pair})),
  ...(l.labels?primitiveLabels(vertices,ids):[])]};
}
export function layerGeometry(l){
 const group=tools[l.kind].group,[cos,sin]=deg(l.angle),point=([x,y])=>[x*cos-y*sin+l.x,x*sin+y*cos+l.y];
 const model=group==='Đồ thị'?{primitives:graphSegments(l.kind,l.p).map(ps=>path(ps,{graph:true})),vertices:[],ids:[]}:
  group==='Hình khối'?solid(l):planar(l);
 if(l.kind==='point'&&(l.label||l.vertexNames?.[0]))model.primitives.push({...label(vname(l,0,l.label),.25,.23),ref:0});
 else if(l.label)model.primitives.push(label(l.label,.24,.32));
 return {...model,vertices:model.vertices.map(point),primitives:model.primitives.map(p=>{
  if(p.tag==='path')return {...p,pts:p.pts.map(point)};
  const [x,y]=point([p.x,p.y]);return {...p,x,y,rot:p.tag==='ellipse'?l.angle:0};
 })};
}
export function layerPrimitives(l){return layerGeometry(l).primitives;}
const viewBox=scene=>{
 const q=scene.view, h=q.r*0.625;
 return {l:q.x-q.r,r:q.x+q.r,b:q.y-h,t:q.y+h,w:q.r*2,h:h*2};
};
const screenW=920,screenH=575;
const ink='#344d65',gridColor='#d0dce5';
const xml=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&apos;','"':'&quot;'}[c]));
const tex=v=>String(v).replace(/[\\{}$&%#_^~′°]/gu,c=>({'\\':'\\textbackslash{}','{':'\\{','}':'\\}','$':'\\$','&':'\\&','%':'\\%','#':'\\#','_':'\\_','^':'\\textasciicircum{}','~':'\\textasciitilde{}','′':"\\ensuremath{\\prime}",'°':"\\ensuremath{{}^{\\circ}}"}[c]));
const dataLayer=id=>' data-ts-layer="'+xml(id)+'"';
function boundaryGrid(s,b){
 const step=b.w>100?10:b.w>42?5:b.w>23?2:b.w>8?1:.5;
 const snap=(v)=>rounded(v,2);
 const vg=[],hg=[];
 for(let x=Math.ceil(b.l/step)*step;x<=b.r+1e-8;x+=step)if(Math.abs(x)>1e-8)vg.push(+snap(x));
 for(let y=Math.ceil(b.b/step)*step;y<=b.t+1e-8;y+=step)if(Math.abs(y)>1e-8)hg.push(+snap(y));
 return {vg,hg,showX:s.axes&&0>=b.b&&0<=b.t,showY:s.axes&&0>=b.l&&0<=b.r,step};
}
const projector=b=>[([x,y])=>[fmt((x-b.l)*screenW/b.w),fmt((b.t-y)*screenH/b.h)],screenW/b.w];
const marker=(id,color)=>'<marker id="ts-'+id+'" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto" viewBox="0 0 7 7"><path d="M 0,0 L 7,3.5 L 0,7 z" fill="'+color+'"/></marker>';
export function sceneSVG(input,{interactive=false,selection=''}={}){
 const s=normalizeScene(input), b=viewBox(s),[project,scale]=projector(b), g=boundaryGrid(s,b);
 const S=([x,y])=>project([x,y]).join(',');
 const lin=(u,v,stroke,w=1,extras='')=>'<path d="M '+S(u)+' L '+S(v)+'" fill="none" stroke="'+stroke+'" stroke-width="'+w+'" '+extras+'/>';
 const tx=(t,x,y,cls='')=>'<text x="'+project([x,y])[0]+'" y="'+project([x,y])[1]+'" class="'+cls+'" fill="'+ink+'" font-size="12.5" font-family="system-ui,sans-serif">'+xml(t)+'</text>';
 let out='<svg xmlns="http://www.w3.org/2000/svg" class="ts-svg" viewBox="0 0 920 575" role="img" aria-label="Bản vẽ hình học ChdTex"><title>Bản vẽ hình học ChdTex</title><defs><clipPath id="ts-crop"><rect width="920" height="575"/></clipPath>'+marker('axes',ink)+s.layers.map(l=>marker('l-'+l.id,l.stroke)).join('')+'</defs><rect width="920" height="575" fill="#fff"/><g clip-path="url(#ts-crop)">';
 if(s.grid)out+=g.vg.map(x=>lin([x,b.b],[x,b.t],gridColor,.72)).join('')+g.hg.map(y=>lin([b.l,y],[b.r,y],gridColor,.72)).join('');
 if(g.showX){
  out+=lin([b.l,0],[b.r-.2/scale*8,0],ink,1.4,'marker-end="url(#ts-axes)"');
  for(const x of g.vg)out+=lin([x,-3/scale],[x,3/scale],ink,.8)+tx(x,x+3/scale,-15/scale,'ts-axis-label');
  out+=tx('x',b.r-16/scale,10/scale);
 }
 if(g.showY){
  out+=lin([0,b.b],[0,b.t-.2/scale*8],ink,1.4,'marker-end="url(#ts-axes)"');
  for(const y of g.hg)out+=lin([-3/scale,y],[3/scale,y],ink,.8)+tx(y,-25/scale,y+4/scale,'ts-axis-label');
  out+=tx('y',9/scale,b.t-17/scale);
 }
 if(g.showX&&g.showY)out+=tx('O',-15/scale,-15/scale);
 for(const l of s.layers){
  if(!l.visible)continue;
  out+='<g'+(interactive?dataLayer(l.id):'')+' class="'+(l.id===selection?'ts-selected':'')+'" stroke-linecap="round" stroke-linejoin="round">';
  const model=layerGeometry(l);
  if(interactive&&model.vertices3){
   const ps=model.primitives.filter(p=>p.tag==='path').flatMap(p=>p.pts);
   for(const p of model.primitives.filter(p=>p.tag==='ellipse'))ps.push([p.x-p.rx,p.y-p.ry],[p.x+p.rx,p.y+p.ry]);
   if(ps.length){
    const pixels=ps.map(project),xs=pixels.map(p=>+p[0]),ys=pixels.map(p=>+p[1]),x=Math.min(...xs)-3,y=Math.min(...ys)-3;
    out+='<rect x="'+fmt(x)+'" y="'+fmt(y)+'" width="'+fmt(Math.max(...xs)-x+3)+'" height="'+fmt(Math.max(...ys)-y+3)+'" fill="transparent" pointer-events="all"/>';
   }
  }
  for(const p of model.primitives){
   const width=fmt(l.width*1.8), color=l.stroke;
   const dash=p.hidden||l.dashed?' stroke-dasharray="6 5"':'';
   const opts=' stroke="'+color+'" stroke-width="'+width+'"'+dash;
   if(p.tag==='path'){
    const d='M '+p.pts.map(S).join(' L ')+(p.closed?' Z':'');
    if(interactive)out+='<path d="'+d+'" stroke="transparent" stroke-width="19" fill="'+(p.closed?'transparent':'none')+'" pointer-events="stroke"/>';
    out+='<path d="'+d+'" fill="'+(p.closed&&(l.fill||p.face)?color:'none')+'"'+(p.closed&&(l.fill||p.face)?' fill-opacity=".16"':'')+(p.face?'':opts)+(p.arrow?' marker-end="url(#ts-l-'+l.id+')"':'')+'/>';
   }else if(p.tag==='ellipse'){
    const [x,y]=project([p.x,p.y]);
    const base=' cx="'+x+'" cy="'+y+'" rx="'+fmt(p.rx*scale)+'" ry="'+fmt(p.ry*scale)+'" transform="rotate('+fmt(-p.rot)+' '+x+' '+y+')"';
    out+='<ellipse'+base+' fill="'+(l.fill?color:'none')+'" fill-opacity=".16"'+opts+'/>';
    if(interactive)out+='<ellipse'+base+' fill="transparent" stroke="transparent" stroke-width="18" pointer-events="all"/>';
   }else if(p.tag==='disk'){
    const [x,y]=project([p.x,p.y]);
    out+='<circle cx="'+x+'" cy="'+y+'" r="'+fmt(p.r*scale)+'" fill="'+color+'"/>';
    if(interactive)out+='<circle cx="'+x+'" cy="'+y+'" r="'+fmt(Math.max(p.r*scale,10))+'" fill="transparent" pointer-events="all"/>';
   }else{
    const [x,y]=project([p.x,p.y]);out+='<text x="'+x+'" y="'+y+'" text-anchor="middle" dominant-baseline="central" fill="'+color+'" stroke="white" stroke-width="3" paint-order="stroke" font-size="16" font-weight="600" font-family="system-ui, sans-serif">'+xml(p.t)+'</text>';
   }
  }
  out+='</g>';
 }
 return out+'</g></svg>';
}
function dp(pts, eps=.018){
 if(pts.length<3)return pts;
 const [ax,ay]=pts[0], [bx,by]=pts.at(-1), dx=bx-ax,dy=by-ay, length=dx*dx+dy*dy;
 let max=eps*eps, split=0;
 for(let i=1;i<pts.length-1;i++){
  const [x,y]=pts[i], f=length?lim(((x-ax)*dx+(y-ay)*dy)/length,0,1):0;
  const dif=(x-ax-f*dx)**2+(y-ay-f*dy)**2;
  if(dif>max){max=dif;split=i;}
 }
 return !split?[pts[0],pts.at(-1)]:[...dp(pts.slice(0,split+1),eps).slice(0,-1),...dp(pts.slice(split),eps)];
}
const coord=p=>'('+p.map(x=>rounded(x)).join(',')+')';
function tikzAlias(name,i,prefix){
 let id=name.normalize('NFD').replace(/[\u0300-\u036f]/gu,'').replace(/[Đđ]/gu,t=>t==='Đ'?'D':'d').replace(/[′']/gu,'p').replace(/[^A-Za-z0-9]+/gu,'-').replace(/^-+|-+$/gu,'');
 if(!id)id='P';
 return prefix+'-'+id+'-'+(i+1);
}
function vertexTex(name){
 const match=/^([A-Za-z])(?:_\{?(\d{1,3})\}?)?([′']{0,3})$/u.exec(name);
 return match?'\\ensuremath{'+match[1]+(match[2]?'_{'+match[2]+'}':'')+"'".repeat(match[3].length)+'}':tex(name);
}
function explicitBasis(l,model,scale){
 const [c,s]=deg(l.angle);
 const to2=([x,y])=>'('+[x*c-y*s,x*s+y*c].map(v=>rounded(v*Number(scale),6)+'cm').join(',')+')';
 const [x,y,z]=(model.basis??[[1,0,0],[0,1,0],[0,0,1]].map(p=>point3(p,model.cam))).map(to2);
 return ['  % Hệ tọa độ thật của khối: chiếu vuông góc các vectơ đơn vị x, y, z.',
  '  \\begin{scope}[shift={'+coord([l.x,l.y])+'}]',
  '    \\begin{scope}[x={'+x+'},y={'+y+'},z={'+z+'}]'];
}
export function sceneTikz(input){
 const s=normalizeScene(input), b=viewBox(s),g=boundaryGrid(s,b);
 const scale=fmt(Math.min(.66,14/b.w));
 const out=['% ChdTex TikZ Studio — Cần \\usepackage{tikz} trong phần đầu tài liệu.',
  '\\begin{tikzpicture}[x='+scale+'cm,y='+scale+'cm,line cap=round,line join=round,>=stealth]',
  '  \\clip '+coord([b.l,b.b])+' rectangle '+coord([b.r,b.t])+';'];
 if(s.grid)out.push('  \\draw[gray!28,very thin,step='+g.step+'] '+coord([b.l,b.b])+' grid '+coord([b.r,b.t])+';');
 const pad=b.w/120;
 if(g.showX){
  out.push('  \\draw[->,gray!75!black] '+coord([b.l,0])+' -- '+coord([b.r-pad,0])+';',
   '  \\node[above left,font=\\scriptsize] at '+coord([b.r-pad,0])+' {$x$};');
  for(const x of g.vg)if(x>b.l+pad*1.4&&x<b.r-pad*1.4)out.push('  \\draw[gray!75!black] '+coord([x,-pad*.6])+' -- '+coord([x,pad*.6])+' node[below=3pt,font=\\tiny] {$'+x+'$};');
 }
 if(g.showY){
  out.push('  \\draw[->,gray!75!black] '+coord([0,b.b])+' -- '+coord([0,b.t-pad])+';',
   '  \\node[below right,font=\\scriptsize] at '+coord([0,b.t-pad])+' {$y$};');
  for(const y of g.hg)if(y>b.b+pad&&y<b.t-pad)out.push('  \\draw[gray!75!black] '+coord([-pad*.6,y])+' -- '+coord([pad*.6,y])+' node[left=4pt,font=\\tiny] {$'+y+'$};');
 }
 if(g.showX&&g.showY)out.push('  \\node[below left,font=\\scriptsize] at (0,0) {$O$};');
 for(const [i,l] of s.layers.entries()){
  if(!l.visible)continue;
  const c='chdfigcolor'+i, m=layerGeometry(l);
  const names=m.ids.map((name,j)=>tikzAlias(name,j,'chd'+(i+1)));
  const ref=j=>'('+names[j]+')';
  const outline=p=>[c,'line width='+fmt(l.width*.59)+'pt',...(l.dashed||p.hidden?['densely dashed']:[]),...(p.arrow?['->']:[])];
  const plot=(line,coords,pad='  ')=>{
   const lines=[];for(let j=0;j<coords.length;j+=7)lines.push(pad+'  '+coords.slice(j,j+7).join(' '));
   out.push(pad+'\\draw['+line.join(',')+'] plot coordinates {',...lines,pad+'};');
  };
  out.push('  % '+tools[l.kind].name,'  \\definecolor{'+c+'}{HTML}{'+l.stroke.slice(1).toUpperCase()+'}');
  if(m.vertices3){
   out.push(...explicitBasis(l,m,scale));
   // Keep the source editable as a construction, not four unrelated points.
   const derived=l.kind==='axes3d' ? [
    '(\\ChdMx,\\ChdMy,\\ChdMz)','(\\ChdMx,\\ChdMy,0)','(\\ChdMx,0,0)','(0,\\ChdMy,0)'
   ] : [];
   if(derived.length){
    out.push('      % Sửa ba thành phần của điểm M; P, X và Y tự cập nhật.');
    for(const [axis,value] of ['x','y','z'].map((axis,j)=>[axis,m.vertices3[4][j]]))
     out.push('      \\def\\ChdM'+axis+'{'+rounded(value)+'}');
   }
   for(const [j,p] of m.vertices3.entries())out.push('      \\coordinate '+ref(j)+' at '+(derived[j-4]??coord(p))+';');
   for(const p of m.primitives)if(p.points3)plot(outline(p),p.points3.map(coord),'      ');
   out.push('    \\end{scope}','  \\end{scope}');
  }else for(const [j,p] of m.vertices.entries())out.push('  \\coordinate '+ref(j)+' at '+coord(p)+';');
  for(const p of m.primitives){
   if(p.points3)continue;
   const st=outline(p), at=p.tag==='path'?'':p.ref===undefined?coord([p.x,p.y]):ref(p.ref);
   if(p.tag==='path'){
    if(p.closed&&(l.fill||p.face))st.push('fill='+c+'!16');
    const points=p.refs?p.refs.map(ref):(p.graph?dp(p.pts,Math.max(.004,b.w*.0005)):p.pts).map(coord);
    if(p.face)out.push('  \\fill['+c+'!16] '+points.join(' -- ')+' -- cycle;');
    else if(p.graph&&points.length>8)plot(st,points);
    else out.push('  \\draw['+st.join(',')+'] '+points.join(' -- ')+(p.closed?' -- cycle':'')+';');
   }else if(p.tag==='ellipse'){
    if(l.fill)st.push('fill='+c+'!16');
    if(Math.abs(p.rot)>1e-8)st.push('rotate around={'+fmt(p.rot)+':'+coord([p.x,p.y])+'}');
    out.push('  \\draw['+st.join(',')+'] '+at+' ellipse[x radius='+fmt(p.rx)+',y radius='+fmt(p.ry)+'];');
   }else if(p.tag==='disk')out.push('  \\fill['+c+'] '+at+' circle[radius='+fmt(p.r)+'];');
   else if(p.ref!==undefined){
    const anchor=m.vertices[p.ref], position=[p.y<anchor[1]?'below':'above',p.x<anchor[0]?'left':'right'].join(' ');
    out.push('  \\node['+c+','+position+',font=\\small,inner sep=1pt,fill=white] at '+at+' {'+vertexTex(p.t)+'};');
   }else out.push('  \\node['+c+',font=\\small,inner sep=1pt,fill=white] at '+at+' {'+tex(p.t)+'};');
  }
 }
 return [...out,'\\end{tikzpicture}',''].join('\n');
}
const sceneBase=(layers=[],axes=true,grid=true)=>normalizeScene({view:defaultView,axes,grid,layers});
const withLayer=(k,n,changes={})=>{const base=newLayer(k,n);return {...base,...changes,p:{...base.p,...changes.p}}};
const defaultScene=()=>sceneBase([withLayer('parabola',0),withLayer('point',1,{x:0,y:-1,label:'I'})]);
const scenes={
 graph:defaultScene,
 construct:()=>sceneBase([withLayer('triangle',0,{labels:true,fill:true}),withLayer('segment',1,{angle:90,x:-.45, p:{w:2.8},dashed:true}),withLayer('point',2,{x:-.45,y:-1.4,label:'H'})],false,false),
 comparison:()=>sceneBase([withLayer('sine',0),withLayer('cosine',1),withLayer('line',2,{dashed:true,p:{a:0,b:1}})]),
 solid:()=>sceneBase([withLayer('pyramid',0,{labels:true,x:-2.25}),withLayer('cuboid',1,{labels:true,x:2.5})],false,false),
 oxyz:()=>sceneBase([newLayer('axes3d')],false,false),
 empty:()=>sceneBase([]),
};
const rangeControl=(spec,v,key='p')=>'<label class="ts-slider"><span>'+xml(spec.label)+'<output>'+rounded(v)+'</output></span><input type="range" data-field="'+xml(spec.name)+'" data-role="'+key+'" min="'+spec.min+'" max="'+spec.max+'" step="'+spec.step+'" value="'+v+'"></label>';
const numberControl=(name,label,v,min,max,step='.1')=>'<label>'+label+'<input data-field="'+name+'" data-role="layer" type="number" min="'+min+'" max="'+max+'" step="'+step+'" value="'+fmt(v)+'"></label>';
const switchControl=(name,label,c,role='layer')=>'<label class="ts-toggle"><input type="checkbox" data-field="'+name+'" data-role="'+role+'"'+(c?' checked':'')+'>'+label+'</label>';
const qGroups=['Hình phẳng','Đồ thị','Hình khối'];
const makeTools=()=>qGroups.map(group=>'<optgroup label="'+group+'">'+Object.keys(tools).filter(k=>tools[k].group===group).map(k=>'<option value="'+k+'">'+tools[k].name+'</option>').join('')+'</optgroup>').join('');
const download=(win,doc,data,name,type)=>{
 const url=win.URL.createObjectURL(new win.Blob([data],{type})),a=doc.createElement('a');
 a.href=url;a.download=name;doc.body.appendChild(a);a.click();a.remove();
 win.setTimeout(()=>win.URL.revokeObjectURL(url),3000);
};
export function mountTikzStudio(container,{onInsert,onDownload}={}){
 const doc=container.ownerDocument,win=doc.defaultView;
 let scene=defaultScene(),selected=scene.layers[0].id,drag=null,sequence=scene.layers.length;
 const q=sel=>container.querySelector(sel), ref=()=>scene.layers.find(x=>x.id===selected);
 container.classList.add('ts-studio');
 container.innerHTML='<section class="ts-work"><header class="ts-head"><div><p>XƯỞNG HÌNH TOÁN HỌC</p><h2>ChdTex TikZ Studio</h2><span>Ghép đồ thị, hình phẳng và hình khối trên cùng bản vẽ.</span></div><label>Mẫu mở nhanh<select data-preset><option value="">Chọn một mẫu</option><option value="graph">Parabol và điểm</option><option value="construct">Tam giác và đường cao</option><option value="comparison">So sánh sin và cos</option><option value="solid">Hai hình khối</option><option value="oxyz">Hình chiếu điểm trong Oxyz</option><option value="empty">Bản vẽ trắng</option></select></label></header><div class="ts-toolbar"><label class="ts-kind">Loại hình<select data-add-kind>'+makeTools()+'</select></label><button type="button" class="primary" data-act="add">+ Thêm lớp</button><div class="ts-view"><button type="button" data-act="zoomIn" aria-label="Phóng to">+</button><button type="button" data-act="zoomOut" aria-label="Thu nhỏ">−</button><button type="button" data-act="resetView">Đặt lại góc nhìn</button></div><label class="ts-kind">Kéo hình khối<select data-solid-drag><option value="spin">Xoay khối</option><option value="move">Dịch chuyển khối</option></select></label>'+switchControl('grid','Lưới',scene.grid,'scene')+switchControl('axes','Trục tọa độ',scene.axes,'scene')+'</div><div class="ts-columns"><div class="ts-stage"><div data-visual tabindex="0" aria-label="Bản vẽ có thể kéo thả. Chọn lớp và dùng phím mũi tên để dịch chuyển."></div><p class="ts-hint">Kéo hình phẳng để dịch chuyển; kéo khối để xoay ngay. Dùng nút chế độ để di chuyển khối, hoặc giữ Shift khi kéo. Kéo vùng trống để dời khung nhìn.</p></div><aside class="ts-aside"><div class="ts-layers"><div class="ts-title"><strong>Danh sách lớp</strong><span data-count></span></div><div data-layer-list></div></div><div class="ts-inspector" data-inspector></div></aside></div><footer class="ts-export"><div class="ts-actions"><button type="button" class="primary" data-act="insert">Chèn TikZ vào LaTeX</button><button type="button" data-act="copy">Sao chép TikZ</button><button type="button" data-act="tex">'+(onDownload?'Tải .tex hoàn chỉnh':'Tải .tex')+'</button><button type="button" data-act="svg">Tải SVG</button><button type="button" data-act="save">Lưu bản vẽ</button><button type="button" data-act="open">Mở bản vẽ</button><input type="file" accept=".json,application/json" data-file hidden aria-label="Mở tệp ChdTex TikZ Studio"></div><p data-status class="ts-status" role="status" aria-live="polite"></p><label class="ts-code">MÃ TIKZ <textarea rows="8" readonly spellcheck="false" aria-label="Mã TikZ" data-code></textarea></label></footer></section>';
 const visual=q('[data-visual]'), list=q('[data-layer-list]'), inspector=q('[data-inspector]'), code=q('[data-code]'), status=q('[data-status]');
 const notify=t=>status.textContent=t;
 if(typeof onInsert!=='function')q('[data-act=insert]').hidden=true;
 const draw=()=>{visual.innerHTML=sceneSVG(scene,{interactive:true,selection:selected});code.value=sceneTikz(scene);};
 function paintTools(){
  q('[data-count]').textContent=scene.layers.length+' lớp';
  list.innerHTML=scene.layers.length?[...scene.layers].reverse().map(l=>'<div class="ts-layer'+(l.id===selected?' active':'')+'"><button type="button" data-select="'+l.id+'" aria-pressed="'+(l.id===selected?'true':'false')+'"><span style="background:'+l.stroke+'"></span>'+xml(l.label?tools[l.kind].name+' · '+l.label:tools[l.kind].name)+'</button><button type="button" class="ts-eye" title="'+(l.visible?'Ẩn lớp':'Hiện lớp')+'" aria-label="'+(l.visible?'Ẩn ':'Hiện ')+xml(tools[l.kind].name)+'" aria-pressed="'+(l.visible?'true':'false')+'" data-visibility="'+l.id+'">'+(l.visible?'◉':'○')+'</button></div>').join(''):'<p class="ts-muted">Chưa có lớp. Hãy chọn loại hình và bấm Thêm lớp.</p>';
 }
 function paintInspector(){
  const l=ref();if(!l){inspector.innerHTML='<p class="ts-muted">Chọn một lớp để chỉnh thông số.</p>';return;}
  const group=tools[l.kind].group, geometry=layerGeometry(l);
  inspector.innerHTML='<div class="ts-title"><strong>'+tools[l.kind].name+'</strong><div class="ts-layer-actions"><button type="button" data-act="raise" title="Đưa lên trên" aria-label="Đưa lên trên">↑</button><button type="button" data-act="lower" title="Đưa xuống dưới" aria-label="Đưa xuống dưới">↓</button><button type="button" data-act="clone" title="Nhân lớp" aria-label="Nhân lớp">⧉</button><button type="button" data-act="remove" title="Gỡ lớp" aria-label="Gỡ lớp">×</button></div></div>'+
  (group==='Đồ thị'?'<p class="ts-formula" data-formula>'+xml(curveLabel(l))+'</p>':'')+
  '<div class="ts-props">'+numberControl('x','Tâm x',l.x,-100,100)+numberControl('y','Tâm y',l.y,-100,100)+numberControl('angle','Xoay (°)',l.angle,-180,180,1)+'</div>'+
  '<div class="ts-style"><label>Màu <input type="color" data-role="layer" data-field="stroke" value="'+l.stroke+'"></label>'+numberControl('width','Độ dày',l.width,.4,5)+
  '<label class="ts-label">Nhãn trên hình<input type="text" data-role="layer" data-field="label" maxlength="42" value="'+xml(l.label)+'" placeholder="Ví dụ: A, (P), trục cân"></label></div>'+
  '<div class="ts-toggles">'+(group==='Đồ thị'||['point','segment','vector','angle','arc','cone','cylinder','axes3d','sphere'].includes(l.kind)?'':switchControl('fill','Tô màu',l.fill))+switchControl('dashed','Nét đứt',l.dashed)+
  (!geometry.ids.length||l.kind==='point'?'':switchControl('labels','Nhãn điểm',l.labels))+
  (group==='Hình khối'?switchControl('hiddenEdges',l.kind==='axes3d'?'Đường chiếu':'Nét khuất',l.hiddenEdges):'')+'</div>'+
  '<div class="ts-sliders">'+layerFields(l.kind).map(p=>rangeControl(p,l.p[p.name])).join('')+'</div>'+
  (geometry.ids.length&&l.kind!=='point'?'<details class="ts-vertices"'+(l.labels?' open':'')+'><summary>Đổi tên từng đỉnh / điểm ('+geometry.ids.length+')</summary><div>'+geometry.ids.map((name,i)=>'<label>Điểm '+(i+1)+'<input type="text" maxlength="16" data-role="vertex" data-field="'+i+'" value="'+xml(name)+'" aria-label="Tên điểm '+(i+1)+'"></label>').join('')+'</div><p>Ví dụ S, A′ hoặc A_1. Bật Nhãn điểm để hiện trên hình.</p></details>':'')+
  (group==='Đồ thị'?'<p class="ts-muted">Công thức theo tọa độ cục bộ. Đặt tâm và góc xoay bằng 0 để trùng hệ trục toàn cảnh.</p>':'');
 }
 function refresh(){paintTools();paintInspector();draw();}
 function labelLive(){
  const s=q('[data-formula]');if(s&&ref())s.textContent=curveLabel(ref());
 }
 function updateCoordinates(){
  const l=ref();if(!l)return;
  for(const k of ['x','y']){const f=inspector.querySelector('[data-field="'+k+'"]');if(f)f.value=rounded(l[k],2);}
 }
 const select=id=>{if(id!==selected){selected=id;paintTools();paintInspector();}};
 function fresh(){let id;do{id='L'+(++sequence);}while(scene.layers.some(l=>l.id===id));return id;}
 function append(l){
  if(scene.layers.length>=MAX_LAYERS)throw Error('Chỉ hỗ trợ tối đa '+MAX_LAYERS+' lớp.');
  l.id=fresh();scene.layers.push(l);selected=l.id;refresh();
 }
 function setScene(next){
  scene=normalizeScene(next);selected=scene.layers.at(-1)?.id??'';
  q('[data-field=grid]').checked=scene.grid;q('[data-field=axes]').checked=scene.axes;
  refresh();
 }
 q('[data-preset]').addEventListener('change',e=>{
  const k=e.target.value;e.target.value='';
  if(k&&alt(scenes,k)){
   if(scene.layers.length&&!win.confirm('Thay bản vẽ đang mở bằng mẫu đã chọn?'))return;
   setScene(scenes[k]());notify('Đã mở mẫu.');
  }
 });
 container.addEventListener('click',async e=>{
  const selector=e.target.closest('[data-select]');if(selector){select(selector.dataset.select);draw();return;}
  const visibility=e.target.closest('[data-visibility]');
  if(visibility){const l=scene.layers.find(x=>x.id===visibility.dataset.visibility);if(l)l.visible=!l.visible;paintTools();draw();return;}
  const action=e.target.closest('[data-act]')?.dataset.act;if(!action)return;
  try{
   const l=ref();
   if(action==='add'){
    const kind=q('[data-add-kind]').value, o=newLayer(kind,scene.layers.length);
    if(scene.layers.some(k=>k.kind===kind)){o.x=scene.view.x+.35;o.y=scene.view.y+.35;}
    else if(tools[kind].group!=='Đồ thị'){o.x=scene.view.x;o.y=scene.view.y;}
    append(o);
    notify('Đã thêm lớp '+tools[kind].name+'.');
   }else if(action==='clone'&&l){
    append({...l,x:lim(l.x+.4,-100,100),y:lim(l.y+.4,-100,100),p:{...l.p},vertexNames:[...l.vertexNames]});
   }else if(action==='remove'&&l){
    const i=scene.layers.indexOf(l);scene.layers.splice(i,1);selected=scene.layers[Math.min(i,scene.layers.length-1)]?.id??'';refresh();
   }else if((action==='raise'||action==='lower')&&l){
    const i=scene.layers.indexOf(l), j=lim(i+(action==='raise'?1:-1),0,scene.layers.length-1);
    if(i!==j){[scene.layers[i],scene.layers[j]]=[scene.layers[j],scene.layers[i]];refresh();}
   }else if(action==='zoomIn'||action==='zoomOut'){
    scene.view.r=lim(scene.view.r*(action==='zoomIn'?.82:1.22),2,120);draw();
   }else if(action==='resetView'){
    scene.view={...defaultView};draw();
   }else if(action==='tex'){
    if(onDownload)await onDownload(code.value,{name:'chdtex-ban-ve.tex',packages:['tikz']});
    else download(win,doc,code.value,'chdtex-ban-ve.tex','application/x-tex;charset=utf-8');
   }else if(action==='svg'){
    download(win,doc,sceneSVG(scene),'chdtex-ban-ve.svg','image/svg+xml;charset=utf-8');
   }else if(action==='save'){
    download(win,doc,JSON.stringify(scene,null,2),'chdtex-ban-ve.json','application/json');
   }else if(action==='open'){q('[data-file]').click();}
   else if(action==='copy'){
    try{await win.navigator.clipboard.writeText(code.value);notify('Đã sao chép TikZ.');}
    catch{code.focus();code.select();notify('Mã đã được chọn. Nhấn Ctrl+C hoặc ⌘C để sao chép.');}
   }else if(action==='insert'){
    await onInsert(code.value,{packages:['tikz'],libraries:[]});notify('Đã chèn hình. Kiểm tra tài liệu có gói tikz trước khi biên dịch.');
   }
  }catch(error){notify(error?.message??'Không thực hiện được thao tác.');}
 });
 container.addEventListener('input',e=>{
  const f=e.target, name=f.dataset.field, role=f.dataset.role;if(!name)return;
  if(role==='scene'){scene[name]=f.checked;draw();return;}
  const l=ref();if(!l)return;
  if(role==='vertex'){l.vertexNames[Number(name)]=textValue(f.value).slice(0,16);}
  else if(role==='p'){
   l.p[name]=+f.value;f.closest('label').querySelector('output').value=rounded(+f.value);labelLive();
  }else if(f.type==='checkbox')l[name]=f.checked;
  else if(f.type==='number'){if(f.value!==''&&Number.isFinite(+f.value))l[name]=lim(+f.value,+f.min,+f.max);}
  else if(name==='stroke')l.stroke=setColor(f.value,l.stroke);
  else if(name==='label')l.label=textValue(f.value);
  if(name==='stroke'||name==='label')paintTools();
  draw();
 });
 q('[data-file]').addEventListener('change',async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  try{
   if(f.size>300000)throw Error('Tệp bản vẽ lớn hơn 300 KB.');
   const next=normalizeScene(JSON.parse(await f.text()));
   if(scene.layers.length&&!win.confirm('Thay bản vẽ đang mở bằng tệp đã chọn?'))return;
   setScene(next);notify('Đã mở '+f.name+'.');
  }catch(error){notify('Không mở được bản vẽ: '+error.message);}
 });
 visual.addEventListener('pointerdown',e=>{
  if(e.button!==0||drag)return;
  const r=visual.getBoundingClientRect(),b=viewBox(scene), hit=e.target.closest('[data-ts-layer]')?.dataset.tsLayer, l=hit?scene.layers.find(k=>k.id===hit):null;
  if(l)select(l.id);
  const source=l??scene.view;
  const spin=Boolean(l&&tools[l.kind].group==='Hình khối'&&((q('[data-solid-drag]').value==='spin')!==e.shiftKey));
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,px:source.x,py:source.y,source,sx:b.w/r.width,sy:b.h/r.height,pan:!l,spin,startYaw:l?.p.yaw,startPitch:l?.p.pitch};
  visual.classList.add('dragging');visual.setPointerCapture(e.pointerId);
 });
 visual.addEventListener('pointermove',e=>{
  if(drag?.id!==e.pointerId)return;
  const {source,px,py,sx,sy,pan,spin,x,y}=drag, sign=pan?-1:1, m=pan?120:100;
  if(spin){
   source.p.yaw=((drag.startYaw+(e.clientX-x)*.5+180)%360+360)%360-180;
   source.p.pitch=lim(drag.startPitch+(e.clientY-y)*.45,-85,85);
   for(const k of ['yaw','pitch']){
    const el=inspector.querySelector('[data-field="'+k+'"]');
    if(el){el.value=Math.round(source.p[k]);el.closest('label').querySelector('output').value=rounded(source.p[k],1);}
   }
  }else{
   source.x=lim(px+sign*sx*(e.clientX-x),-m,m);source.y=lim(py-sign*sy*(e.clientY-y),-m,m);
   if(!pan)updateCoordinates();
  }
  draw();
 });
 for(const kind of ['pointerup','pointercancel','lostpointercapture'])visual.addEventListener(kind,e=>{
  if(drag?.id===e.pointerId){drag=null;visual.classList.remove('dragging');draw();}
 });
 visual.addEventListener('keydown',e=>{
  const l=ref(),step=e.shiftKey?.5:.1;
  const key={ArrowUp:[0,step],ArrowDown:[0,-step],ArrowLeft:[-step,0],ArrowRight:[step,0]}[e.key];
  if(!l||!key)return;e.preventDefault();
  l.x=lim(l.x+key[0],-100,100);l.y=lim(l.y+key[1],-100,100);updateCoordinates();draw();
 });
 refresh();
}

