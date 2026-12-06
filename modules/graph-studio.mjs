/* ChdTex • deterministic preview + native PGFPlots functions, no eval or user-supplied TeX. */
const TAU=2*Math.PI;
const COLORS=[
  {screen:'#087c8a',tex:'teal!75!black',name:'Xanh lam'},
  {screen:'#9d3b63',tex:'magenta!70!black',name:'Tím hồng'}
];
const label={a:'a',b:'b',c:'c',d:'d',e:'e',h:'h (dịch ngang)',k:'k (dịch đứng)',
 m:'m (hệ số góc)',n:'n (tung độ gốc)',base:'Cơ số',cut:'Điểm tách x₀',
 leftA:'a trái',leftB:'b trái',rightA:'a phải',rightB:'b phải'};
const entry=(id,name,formula,defaults)=>Object.freeze({id,name,formula,defaults:Object.freeze(defaults)});
export const GRAPH_FAMILIES=Object.freeze([
 entry('linear','Hàm bậc nhất','ax + b',{a:1,b:0}),
 entry('quadratic','Hàm bậc hai','ax² + bx + c',{a:1,b:0,c:-2}),
 entry('cubic','Hàm bậc ba','ax³ + bx² + cx + d',{a:1,b:0,c:-3,d:0}),
 entry('quartic','Hàm trùng phương','ax⁴ + bx² + c',{a:1,b:-3,c:1}),
 entry('rational','Phân thức bậc 1 / bậc 1','(ax + b) / (cx + d)',{a:2,b:1,c:1,d:-1}),
 entry('rational2','Phân thức bậc 2 / bậc 1','(ax² + bx + c) / (dx + e)',{a:1,b:-1,c:1,d:1,e:-1}),
 entry('sin','Hàm sin','a·sin(b(x − h)) + k',{a:1,b:1,h:0,k:0}),
 entry('cos','Hàm cos','a·cos(b(x − h)) + k',{a:1,b:1,h:0,k:0}),
 entry('tan','Hàm tang','a·tan(b(x − h)) + k',{a:1,b:1,h:0,k:0}),
 entry('cot','Hàm côtang','a·cot(b(x − h)) + k',{a:1,b:1,h:0,k:0}),
 entry('sqrt','Căn bậc hai','a·√(x − h) + k',{a:1,h:0,k:0}),
 entry('cbrt','Căn bậc ba','a·∛(x − h) + k',{a:1,h:0,k:0}),
 entry('exp','Hàm mũ','a·base^(x − h) + k',{a:1,base:2,h:0,k:0}),
 entry('log','Hàm logarit','a·log_base(x − h) + k',{a:1,base:2,h:0,k:0}),
 entry('abs','Hàm trị tuyệt đối','a·|x − h| + k',{a:1,h:0,k:0}),
 entry('piecewise','Hàm từng đoạn · hai nhánh bậc nhất','a₁x+b₁ khi x<x₀; a₂x+b₂ khi x≥x₀',{leftA:1,leftB:1,rightA:-.5,rightB:2,cut:0})
]);
const FAMILIES=new Map(GRAPH_FAMILIES.map(f=>[f.id,f]));
const VIEW=Object.freeze({xmin:-5,xmax:5,ymin:-5,ymax:5});
const numeric=(v,name,lim=1000)=>{
 if(typeof v==='string'&&!/^\s*[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)(?:e[+-]?\d+)?\s*$/iu.test(v))
   throw Error('“'+name+'” phải là số hữu hạn.');
 const n=Number(typeof v==='string'?v.replace(',','.'):v);
 if(!['number','string'].includes(typeof v)||!Number.isFinite(n)||Math.abs(n)>lim)
   throw Error('“'+name+'” phải là số trong ['+(-lim)+'; '+lim+'].');
 return Object.is(n,-0)?0:n;
};
const fmt=(n,digits=8)=>String(Number(n.toFixed(digits)));
const mini=n=>fmt(n,5);
const texNum=n=>fmt(n,12);
const p=n=>'('+texNum(n)+')';
const signed=(n,term)=> n<0?' − '+term:' + '+term;
function polyText(coefs){
 const power={0:'',1:'x',2:'x²',3:'x³',4:'x⁴'};
 return coefs.map(([d,c])=>[d,c]).filter(x=>x[1]!==0).map(([d,c],i)=>{
   const body=(d>0&&Math.abs(c)===1?'':mini(Math.abs(c)))+power[d];
   return i?signed(c,body):(c<0?'−':'')+body;
 }).join('')||'0';
}
function polyPGF(coefs){return coefs.filter(x=>x[1]!==0).map(([d,c])=>p(c)+(d>0?'*x'+(d>1?'^'+d:''):'')).join('+')||'0';}
function polyValue(coefs,x){return coefs.reduce((sum,[d,c])=>sum+c*x**d,0);}
const shift=(x,h)=>h?x+(h<0?' + ':' − ')+mini(Math.abs(h)):x;
const algebraicText=(a,expr,k)=>(a===1?'':a===-1?'−':mini(a)+'·')+expr+(k?signed(k,mini(Math.abs(k))):'');
const positiveZero=n=>Object.is(n,-0)?0:n;
const point=(x,y,kind='filled')=>({x:positiveZero(x),y:positiveZero(y),kind});
const range=(lo,hi,f,expr,openLo=false,openHi=false)=>({lo,hi,f,expr,openLo,openHi});
const bounded=(n,b)=>Number.isFinite(n)&&Math.abs(n)<=b;
const near=(a,b)=>Math.abs(a-b)<=1e-10*Math.max(1,Math.abs(a),Math.abs(b));
const almostZero=(value,...terms)=>Math.abs(value)<=1e-11*Math.max(...terms.map(Math.abs),1e-300);
const stat=(label,value)=>({label,value});
const xy=(x,y)=>'('+mini(x)+'; '+mini(y)+')';
function exactDecimalIntegers(list){
 const parts=list.map(number=>{
   const [value,rawExp='0']=String(number).split(/e/iu);
   const decimal=value.indexOf('.');
   return {v:BigInt(value.replace('.','')), exp:Number(rawExp)-(decimal<0?0:value.length-decimal-1)};
 });
 const minimum=Math.min(...parts.map(p=>p.exp));
 return parts.map(p=>p.v*(10n**BigInt(p.exp-minimum)));
}
function isRemovable(a,b,c,q,r){
 const [A,B,C,Q,R]=exactDecimalIntegers([a,b,c,q,r]);
 return A*R*R-B*R*Q+C*Q*Q===0n;
}
function quadraticZeros(a,b,c){
 if(!a)return b?[-c/b]:[];
 const delta=b*b-4*a*c;
 if(almostZero(delta,b*b,4*a*c))return [-b/(2*a)];
 if(delta<0)return [];
 const q=-.5*(b+(b<0?-1:1)*Math.sqrt(delta));
 return [q/a,c/q].sort((x,y)=>x-y);
}
function viewLine(w,slope,intercept){
 if(slope===0)return intercept>=w.ymin&&intercept<=w.ymax?[w.xmin,w.xmax]:null;
 const lo=(w.ymin-intercept)/slope,hi=(w.ymax-intercept)/slope;
 const from=Math.max(w.xmin,Math.min(lo,hi)),to=Math.min(w.xmax,Math.max(lo,hi));
 return to>from?[from,to]:null;
}
function viewport(raw){
 const out={};for(const key of Object.keys(VIEW))out[key]=numeric(raw?.[key]??VIEW[key],key);
 if(out.xmax-out.xmin<.01||out.ymax-out.ymin<.01)throw Error('Cần khoảng x và y tăng dần, mỗi khoảng rộng ít nhất 0,01.');
 if(out.xmax-out.xmin>1000||out.ymax-out.ymin>1000)throw Error('Mỗi khoảng x và y chỉ được rộng tối đa 1000.');
 return out;
}
function params(f,values){
 const out={};
 for(const [key,value] of Object.entries(f.defaults)){
   const n=numeric(values?.[key]??value,label[key]||key,key==='b'&&['sin','cos','tan','cot'].includes(f.id)?25:1000);
   // Keep domain/break formatting resolvable in native PGF arithmetic and SVG.
   if(n&&Math.abs(n)<1e-6)throw Error('“'+(label[key]||key)+'” quá sát 0 để vẽ ổn định (hãy dùng 0 hoặc |giá trị| ≥ 0,000001).');
   out[key]=n;
 }
 if(['log','exp'].includes(f.id)&&(!(out.base>0)||near(out.base,1)))throw Error('Cơ số phải dương và khác 1.');
 if((f.id==='rational'&&!out.c&&!out.d)||(f.id==='rational2'&&!out.d&&!out.e))
   throw Error('Mẫu số không được đồng nhất bằng 0.');
 if(f.id==='cot'&&!out.b)throw Error('Hàm côtang không xác định khi b = 0.');
 return out;
}
function buildCurve(request,w){
 const f=FAMILIES.get(request?.family);
 if(!f)throw Error('Chưa chọn dạng hàm hợp lệ.');
 const values=params(f,request.params);
 const {a,b,c,d,e,h,k,base,cut,leftA,leftB,rightA,rightB}=values;
 const bounds=[],breaks=[],asymptotes=[],marks=[],facts=[];
 let formula='';
 const statAdd=(label,value)=>facts.push(stat(label,value));
 const domain=value=>statAdd('Tập xác định',value);
 const addRange=(f,expr,lo=-Infinity,hi=Infinity,openLo=false,openHi=false)=>bounds.push(range(lo,hi,f,expr,openLo,openHi));
 const asym=(slope,intercept)=>asymptotes.push({type:'line',slope,intercept});
 const av=x=>asymptotes.push({type:'vertical',x});
 const polyPlot=coefs=>{
   formula=polyText(coefs);domain('ℝ');
   addRange(x=>polyValue(coefs,x),polyPGF(coefs));
 };
 switch(f.id){
 case 'linear':
   polyPlot([[1,a],[0,b]]);
   statAdd('Hệ số góc',mini(a));
   statAdd('Biến thiên',a>0?'Đồng biến trên ℝ':a<0?'Nghịch biến trên ℝ':'Hàm hằng trên ℝ');
   if(a)statAdd('Nghiệm',mini(-b/a));
   break;
 case 'quadratic':{
   polyPlot([[2,a],[1,b],[0,c]]);
   if(a){
     const v=-b/(2*a),y=polyValue([[2,a],[1,b],[0,c]],v);
     marks.push(point(v,y));statAdd('Đỉnh',xy(v,y));statAdd('Trục đối xứng','x = '+mini(v));
     statAdd('Biến thiên',a>0?'Giảm trước đỉnh, tăng sau đỉnh':'Tăng trước đỉnh, giảm sau đỉnh');
     const roots=quadraticZeros(a,b,c);statAdd('Nghiệm',roots.length?roots.map(mini).join('; '):'Không có nghiệm thực');
   }else statAdd('Bậc thực tế',b?'1 (a = 0)':'Hàm hằng');
   break;
 }
 case 'cubic':{
   const coefs=[[3,a],[2,b],[1,c],[0,d]];
   polyPlot(coefs);
   if(a){
     const roots=quadraticZeros(3*a,2*b,c);
     if(roots.length===2){const m=roots.map(x=>point(x,polyValue(coefs,x)));
       marks.push(...m);statAdd('Hai điểm cực trị',m.map(o=>xy(o.x,o.y)).join(' · '));}
     else statAdd('Cực trị','Không có cực trị'+(roots.length?'; đạo hàm bằng 0 tại một điểm':''));
   }else statAdd('Bậc thực tế',b?'2 (a = 0)':c?'1':'Hàm hằng');
   break;
 }
 case 'quartic':{
   const coefs=[[4,a],[2,b],[0,c]];polyPlot(coefs);
   statAdd('Đối xứng','Hàm chẵn; trục Oy');
   if(a||b){marks.push(point(0,c));const t=a?-b/(2*a):-1;if(t>0){
     const x=Math.sqrt(t),y=polyValue(coefs,x);marks.push(point(-x,y),point(x,y));
     statAdd('Cực trị',[['0',mini(c)],[mini(-x),mini(y)],[mini(x),mini(y)]].map(z=>'('+z.join('; ')+')').join(' · '));
   }else statAdd('Cực trị',xy(0,c));}
   break;
 }
 case 'rational':case 'rational2':{
   const square=f.id==='rational2';
   const num=square?[[2,a],[1,b],[0,c]]:[[1,a],[0,b]];
   const q=square?d:c,r=square?e:d;
   const den=[[1,q],[0,r]];
   const expr='('+polyPGF(num)+')/('+polyPGF(den)+')';
   const value=x=>polyValue(num,x)/(q*x+r);
   formula='('+polyText(num)+') / ('+polyText(den)+')';
   if(!q){domain('ℝ');statAdd('Nhận xét','Mẫu số là hằng khác 0');addRange(value,expr);break;}
   const pole=positiveZero(-r/q), line=square?a/q:0, constant=square?(b-line*r)/q:a/q;
   const removable=square?isRemovable(a,b,c,q,r):isRemovable(0,a,b,q,r);
   domain('ℝ ∖ {'+mini(pole)+'}');
   if(removable){
     const valueAt=x=>line*x+constant, simplified=polyPGF([[1,line],[0,constant]]);
     marks.push(point(pole,valueAt(pole),'open'));
     statAdd('Điểm khuyết',xy(pole,valueAt(pole)));
     addRange(valueAt,simplified,-Infinity,pole,false,false);
     addRange(valueAt,simplified,pole,Infinity,false,false);
   }else{
     av(pole);asym(line,constant);
     statAdd('Tiệm cận đứng','x = '+mini(pole));
     statAdd(line?'Tiệm cận xiên':'Tiệm cận ngang','y = '+polyText([[1,line],[0,constant]]));
     addRange(value,expr,-Infinity,pole,false,true);
     addRange(value,expr,pole,Infinity,true,false);
   }
   break;
 }
 case 'sin':case 'cos':case 'tan':case 'cot':{
   const id=f.id, periodic=id==='sin'||id==='cos';
   const X='('+p(b)+'*(x-'+p(h)+'))';
   formula=algebraicText(a,id+'('+(!b?'0':mini(b)+'·('+shift('x',h)+')')+')',k);
   if(periodic||!b){
     domain('ℝ');
     addRange(x=>a*Math[id](b*(x-h))+k,p(a)+'*'+id+'(deg('+X+'))+'+p(k));
     if(b&&a){statAdd('Chu kỳ','2π / |b| ≈ '+mini(TAU/Math.abs(b)));
       statAdd('Tập giá trị','['+mini(k-Math.abs(a))+'; '+mini(k+Math.abs(a))+']');}
     else statAdd('Biến thiên','Hàm hằng');
     if(b&&(w.xmax-w.xmin)*Math.abs(b)/TAU>150)throw Error('Có quá nhiều chu kỳ trong khung. Thu hẹp trục x hoặc giảm |b|.');
   }else{
     const step=Math.PI/Math.abs(b), origin=h+(id==='tan'?step/2:0);
     const n0=Math.ceil((w.xmin-origin)/step-1e-10),n1=Math.floor((w.xmax-origin)/step+1e-10);
     if(n1-n0>=24)throw Error('Hơn 24 điểm loại trừ trong khung. Thu hẹp trục x hoặc giảm |b|.');
     for(let n=n0;n<=n1;n++){const x=origin+n*step, pos=near(x,w.xmin)?w.xmin:near(x,w.xmax)?w.xmax:x;breaks.push(pos);if(a)av(pos)}
     const value=x=>k+(a?(id==='tan'?a*Math.tan(b*(x-h)):a/Math.tan(b*(x-h))):0);
     const expr=a?p(a)+'*'+id+'(deg('+X+'))+'+p(k):p(k);
     const graphBounds=[-Infinity,...breaks,Infinity];
     for(let i=0;i<graphBounds.length-1;i++)addRange(value,expr,graphBounds[i],graphBounds[i+1],i>0,i+2<graphBounds.length);
     domain(id==='tan'?'x ≠ h + (π/2 + nπ)/b, n ∈ ℤ':'x ≠ h + nπ/b, n ∈ ℤ');
     if(a)statAdd('Chu kỳ','π / |b| ≈ '+mini(step));
     else {statAdd('Biến thiên','Hàm hằng trên tập xác định');
       for(const x of breaks)marks.push(point(x,k,'open'));}
     statAdd(a?'Tiệm cận đứng':'Điểm khuyết',breaks.length?breaks.map(mini).join('; '):'Không có trong khung hiện tại');
   }
   break;
 }
 case 'sqrt':case 'cbrt':case 'abs':case 'exp':case 'log':{
   const id=f.id,xh='(x-'+p(h)+')',s=shift('x',h);
   if(id==='sqrt'){
     formula=algebraicText(a,'√('+s+')',k);domain('['+mini(h)+'; +∞)');
     statAdd('Điểm bắt đầu',xy(h,k));
     addRange(x=>a*Math.sqrt(Math.max(0,x-h))+k,p(a)+'*sqrt(max(0,'+xh+'))+'+p(k),h);
     marks.push(point(h,k));
   }else if(id==='cbrt'){
     formula=algebraicText(a,'∛('+s+')',k);domain('ℝ');
     statAdd('Tâm đối xứng',xy(h,k));
     addRange(x=>a*Math.cbrt(x-h)+k,p(a)+'*sign('+xh+')*abs('+xh+')^(1/3)+'+p(k));
     marks.push(point(h,k));
   }else if(id==='abs'){
     formula=algebraicText(a,'|'+s+'|',k);domain('ℝ');
     if(a){statAdd('Đỉnh',xy(h,k));statAdd('Trục đối xứng','x = '+mini(h));marks.push(point(h,k));}
     else statAdd('Biến thiên','Hàm hằng trên ℝ');
     const expr=p(a)+'*abs('+xh+')+'+p(k), value=x=>a*Math.abs(x-h)+k;
     addRange(value,expr,-Infinity,h);addRange(value,expr,h,Infinity);
   }else if(id==='exp'){
     formula=algebraicText(a,mini(base)+'^('+s+')',k);domain('ℝ');
     if(a){asym(0,k);statAdd('Tiệm cận ngang','y = '+mini(k));}
     statAdd('Biến thiên',!a?'Hàm hằng':(a>0)===(base>1)?'Đồng biến':'Nghịch biến');
     addRange(a?x=>a*base**(x-h)+k:()=>k,a?p(a)+'*'+p(base)+'^'+xh+'+'+p(k):p(k));
   }else{
     formula=algebraicText(a,'log_'+mini(base)+'('+s+')',k);domain('('+mini(h)+'; +∞)');
     if(a){av(h);statAdd('Tiệm cận đứng','x = '+mini(h));}
     statAdd('Biến thiên',!a?'Hàm hằng':(a>0)===(base>1)?'Đồng biến':'Nghịch biến');
     addRange(a?x=>a*Math.log(x-h)/Math.log(base)+k:()=>k,a?p(a)+'*ln('+xh+')/ln('+p(base)+')+'+p(k):p(k),h,Infinity,true);
     if(!a)marks.push(point(h,k,'open'));
   }
   break;
 }
 case 'piecewise':{
   const L=[[1,leftA],[0,leftB]],R=[[1,rightA],[0,rightB]],left=x=>polyValue(L,x),right=x=>polyValue(R,x);
   formula=polyText(L)+' khi x < '+mini(cut)+'; '+polyText(R)+' khi x ≥ '+mini(cut);
   domain('ℝ');statAdd('Điểm ghép','x = '+mini(cut));
   if(!near(left(cut),right(cut)))marks.push(point(cut,left(cut),'open'));
   marks.push(point(cut,right(cut)));
   statAdd('Tại điểm ghép',near(left(cut),right(cut))?'Liên tục':'Gián đoạn nhảy');
   addRange(left,polyPGF(L),-Infinity,cut);addRange(right,polyPGF(R),cut,Infinity);break;
 }
 }
 return {family:f.id,params:values,formula,facts,bounds,marks,asymptotes};
}
function concrete(r,w,n=240){
 // Never join separate mathematical components or evaluate a pole/end of an open domain.
 const span=w.xmax-w.xmin;
 let from=Math.max(w.xmin,r.lo),to=Math.min(w.xmax,r.hi);
 if(to<=from)return null;
 const nominalPeriod=to-from;
 const inward=Math.min(nominalPeriod/60,Math.max(0.000003,span*0.000025));
 if(r.openLo&&from===r.lo)from+=inward;
 if(r.openHi&&to===r.hi)to-=inward;
 if(to<=from)return null;
 return {from,to,expr:r.expr,f:r.f,samples:Math.ceil(Math.max(42,Math.min(280,n*nominalPeriod/span)))};
}
export function graphScene(req={}){
 const w=viewport(req.viewport);
 const input=req.curves??[{family:req.family??'quadratic',params:req.params}];
 if(!Array.isArray(input)||input.length<1||input.length>2)throw Error('Có thể chọn một hoặc hai đồ thị.');
 const curves=input.map((q,index)=>{
   const curve=buildCurve(q,w);
   const dense=['sin','cos'].includes(curve.family)?
     Math.ceil(28*(w.xmax-w.xmin)*Math.abs(curve.params.b)/TAU):240;
   // Keep native output fast; dense periodic previews cannot be approximated faithfully by 280 samples.
   if(dense>650)throw Error('Hạ |b| hoặc thu hẹp trục x để giữ đủ điểm trên mỗi chu kỳ.');
   const segments=curve.bounds.map(r=>concrete(r,w)).filter(Boolean).map(r=>({...r,samples:Math.max(r.samples,['sin','cos'].includes(curve.family)?dense:0)}));
   return {...curve,segments,index,color:COLORS[index]};
 });
 return {viewport:w,curves,grid:req.grid!==false,asymptotes:req.asymptotes!==false,marks:req.marks!==false};
}
const withinX=(w,n)=>n>=w.xmin&&n<=w.xmax;
const withinY=(w,n)=>n>=w.ymin&&n<=w.ymax;
export function graphTikz(scene){
 const w=scene.viewport, {curves}=scene;
 const lines=['% ChdTex • cần \\usepackage{pgfplots}',
   '\\begin{tikzpicture}','\\begin{axis}[',
   '  compat=1.18, width=.91\\linewidth, height=.57\\linewidth, axis lines=middle,',
   '  xlabel={$x$}, ylabel={$y$}, scale only axis, clip=true,',
   '  xmin='+texNum(w.xmin)+', xmax='+texNum(w.xmax)+', ymin='+texNum(w.ymin)+', ymax='+texNum(w.ymax)+',',
   '  unbounded coords=jump, restrict y to domain='+texNum(w.ymin-3*(w.ymax-w.ymin))+':'+texNum(w.ymax+3*(w.ymax-w.ymin))+',',
   scene.grid?'  grid=both, minor tick num=1, grid style={gray!22},':'  grid=none,',
   '  tick label style={font=\\small}, axis line style={black!65}',
   ']'];
 // The axis fill defaults to white. Draw dashed guides behind curves, explicitly bounded.
 if(scene.asymptotes)for(const curve of curves)for(const mark of curve.asymptotes){
   const style='color='+curve.color.tex+', densely dashed, opacity=.65, forget plot';
   if(mark.type==='vertical'){
     if(withinX(w,mark.x))lines.push('  \\draw['+style.replace(', forget plot','')+'] (axis cs:'+texNum(mark.x)+','+texNum(w.ymin)+') -- (axis cs:'+texNum(mark.x)+','+texNum(w.ymax)+');');
   } else if(bounded(mark.slope,1e8)&&bounded(mark.intercept,1e9)){
     const span=viewLine(w,mark.slope,mark.intercept);if(!span)continue;
     lines.push('  \\addplot['+style+', samples=2, domain='+texNum(span[0])+':'+texNum(span[1])+'] {'+polyPGF([[1,mark.slope],[0,mark.intercept]])+'};');
   }
 }
 for(const curve of curves){
   const style='color='+curve.color.tex+', very thick, no marks, forget plot';
   for(const seg of curve.segments)lines.push('  \\addplot['+style+', samples='+seg.samples+', domain='+texNum(seg.from)+':'+texNum(seg.to)+'] {'+seg.expr+'};');
   for(const m of curve.marks)if((scene.marks||m.kind==='open'||curve.family==='piecewise')&&withinX(w,m.x)&&withinY(w,m.y)){
     const opts='only marks, mark=*, mark size=1.9pt, forget plot, mark options={solid,draw='+curve.color.tex+',fill='+(m.kind==='open'?'white':curve.color.tex)+'}';
     lines.push('  \\addplot['+opts+'] coordinates {('+texNum(m.x)+','+texNum(m.y)+')};');
   }
 }
 lines.push('\\end{axis}','\\end{tikzpicture}');
 return lines.join('\n')+'\n';
}

const guard=n=>Math.min(1e4,Math.max(-1e4,n));
function stepSize(span){
 const g=span/9, p10=10**Math.floor(Math.log10(g)), scaled=g/p10;
 return (scaled<1.45?1:scaled<2.9?2:scaled<7?5:10)*p10;
}
function ticks(min,max){
 const delta=stepSize(max-min),out=[];
 for(let n=Math.ceil(min/delta-1e-10),last=Math.floor(max/delta+1e-10);n<=last&&out.length<25;n++)out.push(n*delta);
 return out;
}
const svgNum=n=>fmt(guard(n),2);
export function graphSVG(scene){
 const w=scene.viewport,{xmin,xmax,ymin,ymax}=w, qs=scene.curves;
 const cw=660,ch=392,left=44,right=630,top=19,bot=355, sx=x=>left+(right-left)*(x-xmin)/(xmax-xmin),sy=y=>bot-(bot-top)*(y-ymin)/(ymax-ymin);
 const bx=withinX(w,0)?sx(0):sx(xmin), by=withinY(w,0)?sy(0):sy(ymin);
 const xt=ticks(xmin,xmax),yt=ticks(ymin,ymax);
 const out=['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+cw+' '+ch+'" role="img" aria-label="Xem trước đồ thị hàm số">',
 '<defs><clipPath id="chdGraphClip"><rect x="'+left+'" y="'+top+'" width="'+(right-left)+'" height="'+(bot-top)+'"/></clipPath></defs>',
 '<rect x="'+left+'" y="'+top+'" width="'+(right-left)+'" height="'+(bot-top)+'" rx="2" fill="white" stroke="#d9e4e9"/>'];
 const line=(x1,y1,x2,y2,style)=>'<line x1="'+svgNum(x1)+'" y1="'+svgNum(y1)+'" x2="'+svgNum(x2)+'" y2="'+svgNum(y2)+'" '+style+'/>';
 const text=(x,y,label,extra='')=>'<text x="'+svgNum(x)+'" y="'+svgNum(y)+'" '+extra+'>'+label+'</text>';
 if(scene.grid){
   const s='stroke="#e5edf0" stroke-width="1"';
   for(const n of xt)out.push(line(sx(n),top,sx(n),bot,s));
   for(const n of yt)out.push(line(left,sy(n),right,sy(n),s));
 }
 out.push('<g clip-path="url(#chdGraphClip)">');
 if(scene.asymptotes) for(const q of qs) for(const a of q.asymptotes){
   const style='stroke="'+q.color.screen+'" stroke-dasharray="5 5" stroke-width="1.3" opacity=".65"';
   if(a.type==='vertical'&&withinX(w,a.x))out.push(line(sx(a.x),top,sx(a.x),bot,style));
   else if(a.type==='line'){
     const span=viewLine(w,a.slope,a.intercept);
     if(span)out.push(line(sx(span[0]),sy(a.slope*span[0]+a.intercept),sx(span[1]),sy(a.slope*span[1]+a.intercept),style));
   }
 }
 out.push(line(left,by,right,by,'stroke="#435770" stroke-width="1.4"'),line(bx,top,bx,bot,'stroke="#435770" stroke-width="1.4"'));
 for(const q of qs) for(const r of q.segments){
   let d='',pen=false;
   const samples=Math.max(150,Math.min(2000,r.samples*2));
   for(let i=0;i<=samples;i++){
     const x=r.from+(r.to-r.from)*i/samples,y=r.f(x);
     if(!Number.isFinite(y)||y<ymin-30*(ymax-ymin)||y>ymax+30*(ymax-ymin)){pen=false;continue;}
     d+=(pen?'L':'M')+svgNum(sx(x))+','+svgNum(sy(y));
     pen=true;
   }
   if(d)out.push('<path fill="none" stroke="'+q.color.screen+'" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" d="'+d+'"/>');
 }
 for(const q of qs)for(const m of q.marks){
   if((scene.marks||m.kind==='open'||q.family==='piecewise')&&withinX(w,m.x)&&withinY(w,m.y))out.push('<circle cx="'+svgNum(sx(m.x))+'" cy="'+svgNum(sy(m.y))+
   '" r="4.1" stroke="'+q.color.screen+'" stroke-width="2.1" fill="'+(m.kind==='open'?'white':q.color.screen)+'"/>');
 }
 out.push('</g>');
 const base='fill="#53657c" font-family="system-ui,sans-serif" font-size="12"';
 for(const t of xt)out.push(text(sx(t),bot+18,mini(t).replace('-','−'),base+' text-anchor="middle"'));
 for(const t of yt)out.push(text(left-7,sy(t)+4,mini(t).replace('-','−'),base+' text-anchor="end"'));
 out.push(text(right+13,Math.max(top+11,by-5),'x',base+' font-style="italic"'),text(Math.min(right-10,bx+9),top+13,'y',base+' font-style="italic"'));
 out.push('</svg>');return out.join('');
}

function node(doc,tag,txt,props={}){
 const e=doc.createElement(tag);
 if(txt!=null)e.textContent=txt;
 for(const [k,v] of Object.entries(props)){
   if(k==='value')e.value=v;
   else if(k==='className')e.className=v;
   else e.setAttribute(k,v);
 }
 return e;
}
const getTextFilename=()=> 'chdtex-do-thi.tex';
function localDownload(doc,code){
 const url=URL.createObjectURL(new Blob([code],{type:'text/plain;charset=utf-8'}));
 const a=doc.createElement('a');
 a.href=url;a.download=getTextFilename();doc.body.append(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),1200);
}
export function mountGraphStudio(container,{onInsert,onDownload}={}){
 const doc=container.ownerDocument;const E=(tag,t,p)=>node(doc,tag,t,p);
 const makeCfg=(family='quadratic')=>({family,params:{...FAMILIES.get(family).defaults}});
 const model={curves:[makeCfg()],viewport:{...VIEW},grid:true,marks:true,asymptotes:true};
 const shell=E('div',null,{className:'chd-graph'});
 const main=E('div',null,{className:'chd-graph-layout'}), controls=E('div',null,{className:'chd-graph-controls'});
 const target=E('div',null,{className:'chd-graph-preview'});
 const plot=E('div',null,{className:'chd-graph-plot'});
 const status=E('p',null,{className:'chd-graph-status',role:'status','aria-live':'polite'});
 const cards=E('div',null,{className:'chd-graph-facts'});
 const action=E('div',null,{className:'row chd-graph-actions'});
 const button=(t,cls)=>E('button',t,{type:'button',...(cls?{className:cls}:{})});
 const insert=button('Chèn mã PGFPlots','primary'),save=button('Tải mã .tex'),copy=button('Chép mã'),reset=button('Đặt lại');
 if(typeof onInsert==='function')action.append(insert);
 action.append(copy,save,reset);
 const codeWrap=E('details'),codebox=E('textarea',null,{readonly:'','aria-label':'Mã PGFPlots'});
 codeWrap.append(E('summary','Xem mã PGFPlots'),codebox);
 const curves=E('div',null,{className:'chd-graph-config'});
 const view=E('fieldset'),viewGrid=E('div',null,{className:'chd-graph-fields'});
 const flags=E('div',null,{className:'chd-graph-options'});
 view.append(E('legend','Cửa sổ đồ thị'),viewGrid,flags);
 const add=button('＋ So sánh với hàm khác'),remove=button('Bỏ hàm thứ hai');
 controls.append(curves,add,remove,view);
 target.append(plot,status,cards,action,codeWrap);
 main.append(controls,target);
 shell.append(main);
 container.replaceChildren(shell);
 let scene,code='';
 const inputField=(parent,key,text,value,onInput)=>{
   const l=E('label',text),inp=E('input',null,{type:'text',inputmode:'decimal',value:String(value),'aria-label':text});
   inp.addEventListener('input',()=>{onInput(key,inp.value);render();});
   l.append(inp);parent.append(l);
 };
 function configure(){
   curves.replaceChildren();viewGrid.replaceChildren();flags.replaceChildren();
   for(const [i,q] of model.curves.entries()){
     const cls=E('fieldset',null,{className:'chd-graph-family'}),legend=E('legend','Hàm '+(i+1)+' · '+COLORS[i].name);
     const list=E('label','Dạng hàm'), select=E('select',null,{'aria-label':'Dạng hàm '+(i+1)});
     for(const f of GRAPH_FAMILIES)select.append(E('option',f.name,{value:f.id}));
     select.value=q.family;
     select.addEventListener('change',()=>{model.curves[i]=makeCfg(select.value);configure();render();curves.children[i]?.querySelector('select')?.focus();});
     list.append(select);
     const vars=E('div',null,{className:'chd-graph-fields'});
     for(const key of Object.keys(q.params))inputField(vars,key,label[key]||key,q.params[key],(k,v)=>{q.params[k]=v;});
     cls.append(legend,list,E('p',FAMILIES.get(q.family).formula,{className:'chd-graph-hint'}),vars);curves.append(cls);
   }
   for(const [key,text] of [['xmin','x nhỏ nhất'],['xmax','x lớn nhất'],['ymin','y nhỏ nhất'],['ymax','y lớn nhất']])
     inputField(viewGrid,key,text,model.viewport[key],(k,v)=>{model.viewport[k]=v;});
   for(const [key,text] of [['grid','Lưới'],['asymptotes','Tiệm cận'],['marks','Điểm đặc biệt']]){
     const label=E('label'),toggle=E('input',null,{type:'checkbox'});toggle.checked=model[key];
     toggle.addEventListener('change',()=>{model[key]=toggle.checked;render();});
     label.append(toggle,doc.createTextNode(text));flags.append(label);
   }
   add.hidden=model.curves.length>1;remove.hidden=model.curves.length<2;
 }
 function render(){
   try{
     scene=graphScene(model);
     plot.innerHTML=graphSVG(scene);
     const notes=[];
     if(scene.curves.some(c=>!c.segments.length&&!c.marks.some(m=>withinX(scene.viewport,m.x))))
       notes.push('Có hàm không có điểm xác định trong khung x đã chọn.');
     status.textContent=notes.join(' ');
     status.dataset.kind='ok';
     cards.replaceChildren();
     for(const c of scene.curves){
       const item=E('section',null,{className:'chd-graph-card'});
       const head=E('h3','y = '+c.formula);head.style.color=c.color.screen;
       const dl=E('dl');
       for(const fact of c.facts){dl.append(E('dt',fact.label),E('dd',fact.value));}
       item.append(head,dl);cards.append(item);
     }
     code=graphTikz(scene);
   }catch(error){
     plot.replaceChildren(E('p','Chưa thể hiển thị đồ thị.'));
     status.textContent=error?.message||'Tham số không hợp lệ.';status.dataset.kind='error';
     cards.replaceChildren();scene=null;code='';
   }
   insert.disabled=save.disabled=copy.disabled=!code;codebox.value=code;
 }
 add.onclick=()=>{model.curves.push(makeCfg('linear'));configure();render();curves.lastElementChild?.querySelector('select')?.focus();};
 remove.onclick=()=>{model.curves.length=1;configure();render();add.focus();};
 reset.onclick=()=>{model.curves=[makeCfg()];model.viewport={...VIEW};model.grid=model.marks=model.asymptotes=true;configure();render();};
 insert.onclick=()=>{if(code)onInsert?.(code,{packages:['pgfplots']});};
 save.onclick=()=>{if(code){if(onDownload)onDownload(code,{name:getTextFilename(),packages:['pgfplots']});else localDownload(doc,code);}};
 copy.onclick=async()=>{
   try{await globalThis.navigator.clipboard.writeText(code);status.textContent='Đã chép mã PGFPlots.';}
   catch{codeWrap.open=true;codebox.focus();codebox.select();status.textContent='Nhấn Ctrl/Cmd+C để chép mã đã chọn.';}
 };
 configure();render();
 return Object.freeze({getScene:()=>scene,getCode:()=>code});
}
