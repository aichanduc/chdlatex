const B=String.fromCharCode(92), n='\n';
const tex=s=>String(s).replace(/[\\%$&#_{}^~]/g,c=>({
 '\\':'textbackslash{}','^':'textasciicircum{}','~':'textasciitilde{}'
}[c]?B+({'\\':'textbackslash{}','^':'textasciicircum{}','~':'textasciitilde{}'}[c]):B+c));
const xml=s=>String(s).replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]));
const line=(x1,y1,x2,y2,more='')=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${more}/>`;
const label=(x,y,s,more='')=>`<text x="${x}" y="${y}" text-anchor="middle" ${more}>${xml(s)}</text>`;
const svg=(h,body)=>`<svg viewBox="0 0 600 ${h}" role="img" aria-label="Xem trước sơ đồ" class="mv-svg">${body}</svg>`;
const pic=(lines,opts='')=>B+'begin{tikzpicture}'+(opts?'['+opts+']':'')+n+lines.join(n)+n+B+'end{tikzpicture}';
const draw=s=>B+'draw'+s+';', node=s=>B+'node'+s+';';
const parts=s=>s.split(';').map(s=>s.trim());
const short=(v,max=60)=>{if(!v||v.length>max)throw Error('Mỗi nhãn cần từ 1 đến '+max+' ký tự.');return v};
function numeric(v){if(!/^[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)$/u.test(v))throw Error('Dùng số thập phân hoặc số nguyên.');const x=Number(v.replace(',','.'));if(!Number.isFinite(x)||Math.abs(x)>1e6)throw Error('Số nằm ngoài phạm vi hỗ trợ.');return x}
const rows=s=>s.replaceAll('\r','').split('\n').map(s=>s.trim()).filter(Boolean);
const format=x=>String(Math.round(x*1e6)/1e6);
export const VISUALS={
 flow:{title:'Sơ đồ quy trình',hint:'Mỗi dòng là một bước. Dùng 2–7 bước, theo thứ tự từ trên xuống.',sample:'Đọc đề\nĐặt ẩn và điều kiện\nLập phương trình\nKiểm tra nghiệm'},
 tree:{title:'Cây xác suất hai bước',hint:'Sáu dòng dạng Nhãn; xác suất. Nhập hai nhánh đầu, hai nhánh con thứ nhất rồi hai nhánh con thứ hai. Dùng số thập phân hoặc phân số; từng cặp phải có tổng bằng 1.',sample:'Chẵn; 1/2\nLẻ; 1/2\nĐỏ; 2/3\nXanh; 1/3\nĐỏ; 1/4\nXanh; 3/4'},
 venn:{title:'Sơ đồ Venn hai tập',hint:'Bốn dòng: tên tập trái, tập phải, phần giao và tập vũ trụ.',sample:'Tập A\nTập B\nA và B\nKhông gian mẫu'},
 intervals:{title:'Khoảng trên trục số',hint:'Mỗi dòng một khoảng. Dùng [ ] cho đầu mút đóng, ( ) cho đầu mút mở; dùng -inf hoặc inf khi vô hạn.',sample:'[-3,-1)\n(0,2]\n(3,inf)'},
 table:{title:'Bảng số liệu',hint:'Mỗi dòng một hàng, ngăn cột bằng dấu chấm phẩy. Dòng đầu là tiêu đề.',sample:'Khoảng điểm; Tần số; Tần suất\n[0;5); 4; 20%\n[5;8); 10; 50%\n[8;10]; 6; 30%'},
 bar:{title:'Biểu đồ cột',hint:'Mỗi dòng dạng Nhãn; giá trị, dùng số không âm. Các cột cách nhau để biểu diễn nhóm rời rạc.',sample:'Nhóm A; 4\nNhóm B; 10\nNhóm C; 6'},
 histogram:{title:'Histogram theo lớp',hint:'Mỗi dòng: cận dưới; cận trên; tần số. Các lớp phải kề nhau. Chiều cao = tần số / độ rộng, nên diện tích biểu diễn tần số.',sample:'0; 2; 6\n2; 5; 15\n5; 7; 8'},
 pie:{title:'Biểu đồ tròn',hint:'Mỗi dòng dạng Nhãn; giá trị dương. Góc quạt và phần trăm tính theo tổng số liệu.',sample:'Xe đạp; 12\nXe buýt; 8\nĐi bộ; 5'},
 scatter:{title:'Biểu đồ phân tán',hint:'Mỗi dòng là một cặp x; y. Chỉ vẽ các điểm đã nhập, không tự nối hoặc dự đoán.',sample:'1; 2.1\n2; 3.8\n3; 5.7\n4; 7.8\n5; 9.2'},
 signs:{title:'Bảng xét dấu',hint:'Dòng 1: các mốc cách nhau bằng dấu chấm phẩy. Dòng 2: các dấu trên từng khoảng, dùng + hoặc -. Các mốc hữu hạn bên trong là nghiệm.',sample:'-inf; -1; 1; inf\n+; -; +'},
 variation:{title:'Bảng biến thiên',hint:'Ba dòng: ba mốc x; hai dấu đạo hàm (+; - hoặc -; +); ba giá trị của f. Dùng -inf/inf cho vô cực.',sample:'-inf; 0; inf\n-; +\ninf; 0; inf'}
};
VISUALS.table.sample='Khoảng điểm; Tần số; Tần suất\n0 đến dưới 5; 4; 20%\n5 đến dưới 8; 10; 50%\n8 đến 10; 6; 30%';
const must=(v,msg)=>{if(!v)throw Error(msg)};
const fmt3=x=>String(Number(x.toFixed(5)));
const coord=(id,x,y)=>B+'coordinate ('+id+') at ('+fmt3(x)+','+fmt3(y)+');';
function probability(s){
 if(/^\d{1,6}\s*\/\s*[1-9]\d{0,5}$/.test(s)){
  const [a,b]=s.split('/').map(Number);
  if(a>b)throw Error('Xác suất phải từ 0 đến 1.');
  return {num:a/b,display:a+'/'+b,math:B+'frac{'+a+'}{'+b+'}'};
 }
 const x=numeric(s);must(0<=x&&x<=1,'Xác suất phải từ 0 đến 1.');return {num:x,display:format(x),math:format(x)};
}
function endpoint(v){
 if(/^(?:inf|\+inf|∞|\+∞)$/iu.test(v))return Infinity;
 if(/^(?:-inf|-∞|−∞)$/iu.test(v))return -Infinity;
 return numeric(v);
}
const ep=x=>x===Infinity?'+∞':x===-Infinity?'−∞':format(x);
const epTex=x=>x===Infinity?'+'+B+'infty':x===-Infinity?'-'+B+'infty':format(x);
export function makeVisual(kind,raw){
 must(typeof raw==='string'&&raw.length<10000,'Dữ liệu vượt giới hạn.');
 const xs=rows(raw);
 let code,preview,packages=[];
 if(kind==='flow'){
  must(xs.length>=2&&xs.length<=7,'Dùng 2–7 bước.');
  xs.forEach(x=>short(x,48));let out=[];
  xs.forEach((x,i)=>{out.push(node('[draw=teal!75,rounded corners=4pt,fill=teal!7,minimum width=8cm,minimum height=10mm,align=center] (buoc'+(i+1)+') at (0,'+fmt3(-i*1.52)+') {'+tex(x)+'}'));if(i)out.push(draw('[->,thick,teal] (buoc'+i+'.south)--(buoc'+(i+1)+'.north)'))});
  code=pic(out);preview=svg(xs.length*65+20,xs.map((x,i)=>`<rect x="78" y="${17+i*65}" width="444" height="40" rx="9" class="mv-box"/>`+label(300,43+i*65,x)+(i?line(300,57+(i-1)*65,300,12+i*65)+label(300,16+i*65,'▼','class="mv-small"'):'')).join(''));
 }else if(kind==='tree'){
  must(xs.length===6,'Cần đúng 6 nhánh.');
  const edges=xs.map(x=>{const r=parts(x);must(r.length===2,'Dùng Nhãn; xác suất.');return {name:short(r[0],26),p:probability(r[1])}});
  for(let i=0;i<edges.length;i+=2)must(Math.abs(edges[i].p.num+edges[i+1].p.num-1)<1e-8,'Hai nhánh cùng nút phải có tổng xác suất bằng 1.');
  const points=[[0,0],[3,1.55],[3,-1.55],[6.1,2.25],[6.1,.9],[6.1,-.9],[6.1,-2.25]], from=[0,0,1,1,2,2];
  const names=['goc',...edges.map((_,i)=>'nhanh'+(i+1))];
  code=pic([...points.map(([x,y],i)=>coord(names[i],x,y)),node('[left=4pt] at (goc) {Bắt đầu}'),...edges.flatMap((e,i)=>[
   draw('[->,teal,thick] ('+names[from[i]]+') -- node[pos=.45,above,fill=white,inner sep=1pt] {$'+e.p.math+'$} ('+names[i+1]+')'),
   node('['+(i<2?'above=8pt':'right=4pt')+',font='+B+'scriptsize] at ('+names[i+1]+') {'+tex(e.name)+'}')
  ])]);
  const xy=points.map(([x,y])=>[84+70*x,145-49*y]);
  preview=svg(290,label(43,150,'Bắt đầu')+edges.map((e,i)=>{
   const [x,y]=xy[from[i]],[a,b]=xy[i+1];
   return line(x,y,a,b)+label((x+a)/2,(y+b)/2-9,e.p.display,'class="mv-small"')+label(i<2?a:a+26,i<2?b-15:b-4,e.name);
  }).join(''));
 }else if(kind==='venn'){
  must(xs.length===4,'Cần đúng 4 dòng.');xs.forEach(x=>short(x,24));const [a,b,c,u]=xs.map(tex);
  code=pic([
   coord('tamA',-1,0),coord('tamB',1,0),
   draw('[rounded corners,gray] (-3.4,-2.2) rectangle (3.4,2.4)'),
   B+'fill[teal!10] (tamA) circle (1.65);',B+'fill[blue!9] (tamB) circle (1.65);',
   B+'begin{scope}',B+'clip (tamA) circle (1.65);',B+'fill[cyan!26] (tamB) circle (1.65);',B+'end{scope}',
   draw('[teal!75,thick] (tamA) circle (1.65)'),draw('[blue!65,thick] (tamB) circle (1.65)'),
   node(' at (-1.77,0) {'+a+'}'),node(' at (1.77,0) {'+b+'}'),node('[align=center,text width=1.15cm,font='+B+'scriptsize] at (0,0) {'+c+'}'),node('[anchor=north east] at (3.35,2.35) {'+u+'}')
  ]);
  preview=svg(310,'<defs><clipPath id="mvVennA"><circle cx="230" cy="159" r="105"/></clipPath></defs><rect x="56" y="22" width="488" height="267" rx="12" class="mv-outer"/><circle cx="230" cy="159" r="105" fill="#e0f7ed"/><circle cx="370" cy="159" r="105" fill="#e6eeff"/><circle cx="370" cy="159" r="105" fill="#9ddfeb" clip-path="url(#mvVennA)"/><circle cx="230" cy="159" r="105" fill="none" stroke="#178c75" stroke-width="2"/><circle cx="370" cy="159" r="105" fill="none" stroke="#316bb8" stroke-width="2"/>'+label(178,165,xs[0])+label(421,165,xs[1])+label(300,165,xs[2],'class="mv-small"')+label(517,45,xs[3],'style="text-anchor:end"'));
 }else if(kind==='intervals'){
  must(xs.length>=1&&xs.length<=6,'Dùng 1–6 khoảng.');
  const parsed=xs.map(row=>{
   const m=/^([[(])\s*([^,]+),\s*(.*?)\s*([)\]])$/.exec(row);
   must(m,'Khoảng phải có dạng [-3,-1) hoặc (3,inf).');
   const a=endpoint(m[2].trim()), b=endpoint(m[3].trim()), ca=m[1]==='[', cb=m[4]===']';
   must(a<b&&(!ca||Number.isFinite(a))&&(!cb||Number.isFinite(b)),'Đầu trái phải nhỏ hơn đầu phải; vô cực luôn mở.');
   return {a,b,ca,cb};
  }).sort((a,b)=>a.a-b.a);
  const seg=[];
  for(const curr of parsed){
   const last=seg.at(-1);
   must(!last||last.b<=curr.a,'Các khoảng nhập không được chồng lấn.');
   if(last&&last.b===curr.a&&(last.cb||curr.ca)){last.b=curr.b;last.cb=curr.cb}
   else seg.push({...curr});
  }
  const bound=[...new Set(seg.flatMap(s=>[s.a,s.b]).filter(Number.isFinite))].sort((a,b)=>a-b);
  const lo=bound[0]??0,hi=bound.at(-1)??0,pad=hi>lo?.14*(hi-lo):Math.max(1,Math.abs(lo)*.15);
  const pos=x=>Number.isFinite(x)?-4.4+8.8*(x-lo+pad)/(hi-lo+2*pad):x<0?-4.4:4.4;
  const px=x=>300+55*pos(x);
  let out=[draw('[->,gray] (-4.7,0)--(4.7,0) node[right] {$x$}')], picture=line(42,76,558,76)+label(566,81,'x');
  seg.forEach(({a,b,ca,cb})=>{
   const aa=Number.isFinite(a),bb=Number.isFinite(b),arrow=(aa?'':'<')+'-'+(bb?'':'>');
   out.push(draw('[teal,very thick'+(arrow==='-'?'':','+arrow)+'] ('+fmt3(pos(a))+',0)--('+fmt3(pos(b))+',0)'));
   picture+=line(px(a),76,px(b),76,'class="mv-emphasis"');
   if(!aa)picture+=label(px(a),81,'◀','class="mv-small"');
   if(!bb)picture+=label(px(b),81,'▶','class="mv-small"');
   for(const [v,solid,finite] of [[a,ca,aa],[b,cb,bb]])if(finite){
    out.push(draw('[teal,fill='+(solid?'teal':'white')+',thick] ('+fmt3(pos(v))+',0) circle (2pt)'));
    picture+=`<circle cx="${px(v)}" cy="76" r="5" fill="${solid?'#16775c':'white'}" stroke="#16775c" stroke-width="2"/>`;
   }
  });
  bound.forEach(v=>{out.push(node('[below=4pt] at ('+fmt3(pos(v))+',0) {$'+epTex(v)+'$}'));picture+=label(px(v),105,ep(v))});
  code=pic(out);
  preview=svg(128,picture);
 }else if(kind==='table'){
  must(xs.length>=2&&xs.length<=20,'Bảng cần 2–20 hàng.');
  const cells=xs.map(row=>parts(row).map(x=>x||' ')),cols=cells[0].length;
  must(cols>=2&&cols<=8&&cells.every(row=>row.length===cols&&row.every(x=>x.length<=70)),'Dùng 2–8 cột đều nhau và tối đa 70 ký tự mỗi ô.');
  const body=cells.map((row,i)=>row.map(v=>i===0?B+'textbf{'+tex(v)+'}':tex(v)).join(' & ')+' '+B+B+(i===0?n+B+'midrule':'')).join(n);
  code=[B+'begin{center}',B+'begin{tabular}{l'+'c'.repeat(cols-1)+'}',B+'toprule',body,B+'bottomrule',B+'end{tabular}',B+'end{center}'].join(n);
  packages=['booktabs'];preview='<div class="table-scroll"><table>'+cells.map((row,i)=>'<tr>'+row.map(v=>i===0?'<th scope="col">'+xml(v)+'</th>':'<td>'+xml(v)+'</td>').join('')+'</tr>').join('')+'</table></div>';
 }else if(kind==='bar'||kind==='histogram'){
  must(xs.length>=2&&xs.length<=12,'Dùng 2–12 dòng số liệu.');
  const hist=kind==='histogram';
  const vals=xs.map(row=>{
   const s=parts(row);
   if(hist){
    must(s.length===3,'Dùng cận dưới; cận trên; tần số.');
    const a=numeric(s[0]),b=numeric(s[1]),f=numeric(s[2]);must(a<b&&f>=0,'Cận dưới phải nhỏ hơn cận trên, tần số không âm.');
    return {a,b,name:s[0]+'–'+s[1],f,y:f/(b-a)};
   }
   must(s.length===2,'Dùng Nhãn; giá trị.');const y=numeric(s[1]);must(y>=0,'Giá trị phải không âm.');return {name:short(s[0],24),y};
  });
  if(hist)for(let i=1;i<vals.length;i++)must(Math.abs(vals[i-1].b-vals[i].a)<1e-8,'Các khoảng phải kề nhau theo thứ tự tăng.');
  const ymax=Math.max(...vals.map(p=>p.y),1), h=208;
  if(hist){
   must(vals.at(-1).b-vals[0].a>=.0001&&ymax<=1e8,'Các khoảng quá nhỏ hoặc mật độ quá lớn.');
   const vmin=vals[0].a,vmax=vals.at(-1).b;
   code=pic([B+'begin{axis}[width=11cm,height=6cm,axis lines=left,ymin=0,ymax='+fmt3(ymax*1.18)+',xmin='+fmt3(vmin)+',xmax='+fmt3(vmax)+',ylabel={Mật độ tần số},tick label style={font='+B+'scriptsize}]',
    ...vals.map(v=>B+'path[fill=teal!24,draw=teal!75] (axis cs:'+fmt3(v.a)+',0) rectangle (axis cs:'+fmt3(v.b)+','+fmt3(v.y)+');'),
    B+'end{axis}']);
   preview=svg(264,line(53,h,561,h)+line(53,24,53,h)+vals.map(v=>{const x=53+500*(v.a-vmin)/(vmax-vmin),w=500*(v.b-v.a)/(vmax-vmin),height=163*v.y/ymax;return `<rect x="${x}" y="${h-height}" width="${w}" height="${height}" class="mv-bar"/>`+label(x+w/2,h+18,v.name,'class="mv-small"')+label(x+w/2,h-height-7,fmt3(v.y),'class="mv-small"')}).join('')+label(124,16,'Mật độ tần số','class="mv-small"'));
  }else{
   const dx=500/vals.length;
   code=pic([B+'begin{axis}[ybar,bar width=.32cm,width=11cm,height=6cm,ymin=0,ymax='+fmt3(ymax*1.21)+',axis lines=left,xtick={'+vals.map((_,i)=>i+1).join(',')+'},xticklabels={'+vals.map(v=>'{'+tex(v.name)+'}').join(',')+'},tick label style={font='+B+'scriptsize},enlarge x limits=0.15]',
    B+'addplot[draw=teal!75,fill=teal!30] coordinates {'+vals.map((v,i)=>'('+(i+1)+','+fmt3(v.y)+')').join(' ')+'};',B+'end{axis}']);
   preview=svg(264,line(53,h,561,h)+line(53,24,53,h)+vals.map((v,i)=>{const x=53+i*dx,height=163*v.y/ymax;return `<rect x="${x+dx*.23}" y="${h-height}" width="${dx*.54}" height="${height}" class="mv-bar"/>`+label(x+dx*.5,h+18,v.name,'class="mv-small"')+label(x+dx*.5,h-height-7,fmt3(v.y),'class="mv-small"')}).join(''));
  }
  packages=['pgfplots'];
 }else if(kind==='pie'){
  must(xs.length>=2&&xs.length<=8,'Dùng 2–8 nhóm.');
  const entries=xs.map(row=>{const s=parts(row);must(s.length===2,'Dùng Nhãn; giá trị.');const v=numeric(s[1]);must(v>0,'Giá trị phải lớn hơn 0.');return {name:short(s[0],32),v}});
  const total=entries.reduce((x,p)=>x+p.v,0);
  const colors=['teal','blue','violet','orange','brown','cyan','magenta','lime'];
  const web=['#7cd7ba','#a9c7ff','#c9b2ff','#ffc58d','#d7a78f','#9cdae8','#f3a8d5','#d6eb91'];
  const rad=x=>x*Math.PI/180;
  let angle=90, chart='',legend='',commands=[coord('tam',0,0)];
  for(const [i,{name,v}] of entries.entries()){
   const finish=angle+360*v/total, pct=Number((100*v/total).toFixed(1));
   must(finish-angle>=.001,'Một nhóm quá nhỏ để biểu diễn thành góc quạt.');
   commands.push(B+'path[fill='+colors[i]+'!45,draw=white,thick] (tam)--('+fmt3(angle)+':2cm) arc[start angle='+fmt3(angle)+',end angle='+fmt3(finish)+',radius=2cm]--cycle;');
   commands.push(B+'fill['+colors[i]+'!45] (2.4,'+fmt3(1.78-i*.48)+') rectangle +(0.28,.28);');
   commands.push(node('[anchor=west,font='+B+'small] at (2.76,'+fmt3(1.92-i*.48)+') {'+tex(name)+' ('+pct+B+'%)}'));
   const pos=x=>[173+112*Math.cos(rad(x)),136-112*Math.sin(rad(x))];
   const [x,y]=pos(angle),[u,w]=pos(finish);
   chart+=`<path d="M173 136 L${x} ${y} A112 112 0 ${finish-angle>180?1:0} 0 ${u} ${w} Z" fill="${web[i]}" stroke="white" stroke-width="2"/>`;
   legend+=`<rect x="317" y="${28+i*27}" width="16" height="16" rx="3" fill="${web[i]}"/>`+label(347,41+i*27,name+' ('+pct+'%)','style="text-anchor:start"');
   angle=finish;
  }
  code=pic(commands);preview=svg(Math.max(272,49+entries.length*27),chart+legend);
 }else if(kind==='scatter'){
  must(xs.length>=2&&xs.length<=50,'Dùng 2–50 cặp số.');
  const dots=xs.map(row=>{const p=parts(row);must(p.length===2,'Dùng x; y.');return p.map(numeric)});
  let [ax,bx,ay,by]=[Math.min(...dots.map(p=>p[0])),Math.max(...dots.map(p=>p[0])),Math.min(...dots.map(p=>p[1])),Math.max(...dots.map(p=>p[1]))];
  const padx=Math.max((bx-ax)*.09,Math.abs(bx)*1e-4,.005),pady=Math.max((by-ay)*.09,Math.abs(by)*1e-4,.005);ax-=padx;bx+=padx;ay-=pady;by+=pady;
  code=pic([B+'begin{axis}[width=11cm,height=6.5cm,grid=major,xlabel={$x$},ylabel={$y$},xmin='+fmt3(ax)+',xmax='+fmt3(bx)+',ymin='+fmt3(ay)+',ymax='+fmt3(by)+']',
   B+'addplot+[only marks,teal,mark=*] coordinates {'+dots.map(([x,y])=>'('+fmt3(x)+','+fmt3(y)+')').join(' ')+'};',B+'end{axis}']);
  preview=svg(270,'<rect x="57" y="22" width="492" height="202" class="mv-outer"/>'+label(55,247,format(ax),'class="mv-small"')+label(551,247,format(bx),'class="mv-small"')+label(27,218,format(ay),'class="mv-small"')+label(27,28,format(by),'class="mv-small"')+label(300,254,'x')+label(38,127,'y')+dots.map(([x,y])=>`<circle cx="${57+492*(x-ax)/(bx-ax)}" cy="${224-202*(y-ay)/(by-ay)}" r="4" fill="#16775c"/>`).join(''));
  packages=['pgfplots'];
 }else if(kind==='signs'){
  must(xs.length===2,'Dùng đúng hai dòng: mốc và các dấu.');
  const x=parts(xs[0]).map(endpoint), sign=parts(xs[1]);
  must(x.length>=3&&x.length<=8&&x.every((v,i)=>i===0||v>x[i-1]),'Cần 3–8 mốc x theo thứ tự tăng.');
  must(sign.length===x.length-1&&sign.every(s=>s==='+'||s==='-'),'Số dấu phải bằng số khoảng giữa hai mốc.');
  const doubled=sign.map((s,i)=>i===0?s:'0,'+s).join(',');
  code=pic([B+'tkzTabInit[lgt=1.25,espcl='+fmt3(Math.min(2.15,12/(x.length-1)))+']{$x$/1,$g(x)$/1}{'+x.map(v=>'$'+epTex(v)+'$').join(',')+'}',B+'tkzTabLine{,'+doubled+',}']);
  const at=x.map((_,i)=>131+i*401/(x.length-1));
  preview=svg(100,'<rect x="15" y="10" width="566" height="77" rx="6" class="mv-outer"/>'+line(83,10,83,87)+line(15,48,581,48)+label(48,35,'x')+label(48,73,'g(x)')+x.map((v,i)=>label(at[i],35,ep(v))+((i>0&&i<x.length-1)?label(at[i],73,'0'):'')).join('')+sign.map((v,i)=>label((at[i]+at[i+1])/2,73,v)).join(''));
  packages=['tkz-tab'];
 }else if(kind==='variation'){
  must(xs.length===3,'Nhập đúng 3 dòng.');
  const xx=parts(xs[0]).map(endpoint), sig=parts(xs[1]), yy=parts(xs[2]).map(endpoint);
  must(xx.length===3&&xx[0]<xx[1]&&xx[1]<xx[2]&&Number.isFinite(xx[1]),'Cần ba mốc x tăng dần, mốc giữa hữu hạn.');
  must(sig.length===2&&sig.every(d=>d==='+'||d==='-')&&sig[0]!==sig[1],'Dùng cặp dấu trái dấu: +; - hoặc -; +.');
  must(yy.length===3&&Number.isFinite(yy[1])&&(sig[0]==='+'?yy[0]<yy[1]&&yy[2]<yy[1]:yy[0]>yy[1]&&yy[2]>yy[1]),'Ba giá trị f phải khớp với chiều biến thiên.');
  const states=sig[0]==='+'?['-','+','-']:['+','-','+'];
  code=pic([
   B+"tkzTabInit[lgt=1.3,espcl=2.15]{\$x\$/1,\$f'(x)\$/1,\$f(x)\$/2}{"+xx.map(v=>'$'+epTex(v)+'$').join(',')+'}',
   B+'tkzTabLine{,'+sig[0]+',0,'+sig[1]+',}',
   B+'tkzTabVar{'+yy.map((v,i)=>states[i]+'/$'+epTex(v)+'$').join(',')+'}'
  ]);
  const at=[161,317,473], xy=states.map(x=>x==='+'?91:151);
  preview=svg(182,'<rect x="15" y="10" width="566" height="154" rx="6" class="mv-outer"/>'+line(86,10,86,164)+line(15,44,581,44)+line(15,77,581,77)
   +label(51,32,'x')+label(51,66,"f′(x)")+label(51,122,'f(x)')+xx.map((v,i)=>label(at[i],32,ep(v))).join('')+label(232,66,sig[0])+label(317,66,'0')+label(402,66,sig[1])
   +yy.map((v,i)=>label(at[i],xy[i],ep(v))).join('')+line(184,xy[0]+1,294,xy[1]+3,'class="mv-emphasis"')+line(343,xy[1]+1,450,xy[2]+3,'class="mv-emphasis"'));
  packages=['tkz-tab'];
 }else throw Error('Loại hình minh họa không hợp lệ.');
 return {code,preview,packages:code.includes('begin{tikzpicture}')?[...new Set(['tikz',...packages])]:packages};
}

export function mountMathVisuals(container,{onInsert,onDownload}={}){
 container.innerHTML='<article class="panel pad mv-panel"><div class="mv-head"><div><span>TOÁN PHỔ THÔNG</span><h2>Sơ đồ, bảng và thống kê</h2></div><label>Kiểu minh họa <select data-mv-kind></select></label></div><div class="mv-grid"><div><p class="note" data-mv-hint></p><label>Dữ liệu<textarea data-mv-input aria-label="Dữ liệu sơ đồ" spellcheck="false" maxlength="3500"></textarea></label><button data-mv-reset type="button">Đặt lại ví dụ</button></div><div class="mv-stage" data-mv-view aria-label="Bản xem trước"></div></div><p role="status" data-mv-status></p><div class="row"><button data-mv-insert class="primary" type="button">Chèn vào LaTeX</button><button data-mv-copy type="button">Sao chép mã</button><button data-mv-dl type="button">Tải .tex</button></div><label class="mv-code">Mã LaTeX / TikZ<textarea data-mv-code readonly spellcheck="false" aria-label="Mã sơ đồ LaTeX"></textarea></label></article>';
 const q=s=>container.querySelector('[data-mv-'+s+']'),kind=q('kind'),input=q('input'),out=q('code'),status=q('status');
 const cache=new Map();let value=null;
 for(const [id,v] of Object.entries(VISUALS))kind.add(new Option(v.title,id));
 let previous=kind.value;
 function render(){
  try{value=makeVisual(kind.value,input.value);q('view').innerHTML=value.preview;out.value=value.code;status.textContent='Xem trước cập nhật theo dữ liệu. Mã xuất dùng tọa độ, nút hoặc bảng LaTeX có thể chỉnh sửa.';status.dataset.kind='ok'}
  catch(e){value=null;q('view').replaceChildren();out.value='';status.textContent=e.message;status.dataset.kind='error'}
  for(const a of ['insert','copy','dl'])q(a).disabled=!value;
 }
 function choose(){
  const v=VISUALS[kind.value];q('hint').textContent=v.hint;input.value=cache.get(kind.value)??v.sample;render();
 }
 kind.onchange=()=>{cache.set(previous,input.value);previous=kind.value;choose()};
 input.oninput=render;q('reset').onclick=()=>{cache.delete(kind.value);choose()};
 q('insert').onclick=()=>{if(value)onInsert?.(value.code,{packages:value.packages})};
 q('copy').onclick=async()=>{if(!value)return;try{await navigator.clipboard.writeText(value.code);status.textContent='Đã sao chép mã.'}catch{out.focus();out.select();status.textContent='Đã bôi đen mã để sao chép.'}};
 q('dl').onclick=()=>{if(value)onDownload?.(value.code,'chdtex-'+kind.value+'.tex',value.packages)};
 choose();
}
