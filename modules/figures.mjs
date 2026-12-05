const palette={ink:'#dceafa',grid:'#263952',axis:'#8ca8c7',curve:'#56e8bc',hidden:'#658098',face:'#3e9dd2',edge:'#b8d8ff',key:'#ffce80'};
const RAD=Math.PI/180;
const fmt=(n,d=3)=>String(Number(n.toFixed(d)));
const bounded=(x,a,b,fallback)=>Number.isFinite(+x)?Math.max(a,Math.min(b,+x)):fallback;
const point=([x,y])=>'('+fmt(x)+','+fmt(y)+')';

export const defaultFigure=Object.freeze({kind:'parabola',a:0.55,b:0,c:-1,yaw:-27,pitch:20,labels:true,hidden:true});
export const figureKinds=Object.freeze({parabola:'Parabol',line:'Đường thẳng',ellipse:'Elip',cube:'Hình lập phương',pyramid:'Hình chóp vuông'});
export function projectVertices(vertices,yaw,pitch){
  const y=yaw*RAD, p=pitch*RAD;
  return vertices.map(([x,h,z])=>{
    const u=x*Math.cos(y)+z*Math.sin(y), w=-x*Math.sin(y)+z*Math.cos(y);
    return [u,h*Math.cos(p)-w*Math.sin(p),h*Math.sin(p)+w*Math.cos(p)];
  });
}
function solid(kind){
  const base=[[-1,-1,1],[1,-1,1],[1,-1,-1],[-1,-1,-1]];
  return kind==='cube'?{
    vertices:[...base,...base.map(([x,_,z])=>[x,1,z])],
    faces:[[0,3,2,1],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],labels:['A','B','C','D',"A′","B′","C′","D′"]
  }:{
    vertices:[...base,[0,1.55,0]],
    faces:[[0,3,2,1],[0,1,4],[1,2,4],[2,3,4],[3,0,4]],labels:['A','B','C','D','S']
  };
}
function model(options={}){
  let s={...defaultFigure,...options};
  if(!Object.hasOwn(figureKinds,s.kind))s.kind='parabola';
  s.a=bounded(s.a,-2,2,0.55);s.b=bounded(s.b,-2,2,0);s.c=bounded(s.c,-3,3,-1);
  s.yaw=bounded(s.yaw,-180,180,-27);s.pitch=bounded(s.pitch,-80,80,20);
  return s;
}
function drawing3d(s){
  const obj=solid(s.kind), points=projectVertices(obj.vertices,s.yaw,s.pitch);
  const edges=new Map(), front=[];
  for(const f of obj.faces){
    const [a,b,c]=f.map(i=>points[i]);
    const visible=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])>1e-8;
    if(visible)front.push([...f]);
    f.forEach((x,i)=>{
      const e=[x,f[(i+1)%f.length]].sort((a,b)=>a-b), k=e.join(',');
      edges.set(k,{e,visible:visible||edges.get(k)?.visible||false});
    });
  }
  const ordered=[...edges.values()].sort((a,b)=>Number(a.visible)-Number(b.visible)).filter(e=>s.hidden||e.visible);
  return {points,faces:front,edges:ordered,labels:obj.labels};
}
const equation=s=>s.kind==='ellipse'?'x² / '+fmt((1.4+Math.abs(s.a))**2,2)+' + y² / '+fmt((0.8+Math.abs(s.b))**2,2)+' = 1':
  s.kind==='line'?'y = '+fmt(s.b)+'x '+(s.c<0?'− ':'+ ')+fmt(Math.abs(s.c)):
  'y = '+fmt(s.a)+'x² '+(s.b<0?'− ':'+ ')+fmt(Math.abs(s.b))+'x '+(s.c<0?'− ':'+ ')+fmt(Math.abs(s.c));
function svg(s){
  const box=(inner)=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 620 390" role="img" aria-label="'+figureKinds[s.kind]+'" class="chd-figure-svg"><title>'+figureKinds[s.kind]+'</title><rect width="620" height="390" rx="18" fill="#0d1828"/>'+inner+'</svg>';
  const is3d=s.kind==='cube'||s.kind==='pyramid';
  if(is3d){
    const d=drawing3d(s), px=x=>310+x*103, py=y=>201-y*103;
    const path=ids=>ids.map(i=>d.points[i]).map(([x,y])=>fmt(px(x))+','+fmt(py(y))).join(' ');
    let inner='<ellipse cx="310" cy="338" rx="142" ry="25" fill="#14273a"/>';
    inner+=d.faces.map(f=>'<polygon points="'+path(f)+'" fill="'+palette.face+'" fill-opacity=".25"/>').join('');
    inner+=d.edges.map(({e,visible})=>'<polyline points="'+path(e)+'" fill="none" stroke="'+(visible?palette.edge:palette.hidden)+'" stroke-width="'+(visible?'2.5':'1.8')+'"'+(visible?'':' stroke-dasharray="6 6"')+'/>').join('');
    if(s.labels)inner+=d.points.map(([x,y],i)=>'<circle cx="'+fmt(px(x))+'" cy="'+fmt(py(y))+'" r="3" fill="'+palette.key+'"/><text x="'+fmt(px(x)+Math.sign(x||1)*9)+'" y="'+fmt(py(y)-8)+'" text-anchor="'+(x<0?'end':'start')+'" fill="'+palette.ink+'" stroke="#0d1828" stroke-width="3" paint-order="stroke" font-size="16" font-family="system-ui,sans-serif">'+d.labels[i]+'</text>').join('');
    return box(inner);
  }
  const sx=x=>310+x*51,sy=y=>195-y*42;
  const line=(x1,y1,x2,y2,color,w=1)=>'<line x1="'+sx(x1)+'" y1="'+sy(y1)+'" x2="'+sx(x2)+'" y2="'+sy(y2)+'" stroke="'+color+'" stroke-width="'+w+'"/>';
  let inner='<defs><clipPath id="fig-clip"><rect x="55" y="27" width="510" height="336"/></clipPath></defs>';
  for(let i=-5;i<=5;i++)if(i)inner+=line(i,-4,i,4,palette.grid);
  for(let i=-4;i<=4;i++)if(i)inner+=line(-5,i,5,i,palette.grid);
  inner+=line(-5.25,0,5.25,0,palette.axis,1.5)+line(0,-4.15,0,4.15,palette.axis,1.5);
  inner+='<path d="M 572,191 l 7,4 -7,4 M 306,28 l 4,-7 4,7" stroke="'+palette.axis+'" fill="none"/>';
  const text=(x,y,t)=>'<text x="'+x+'" y="'+y+'" fill="'+palette.axis+'" font-size="12" font-family="system-ui,sans-serif">'+t+'</text>';
  if(s.labels){
    for(let i=-5;i<=5;i++)if(i)inner+=text(sx(i)-5,212,i);
    for(let i=-4;i<=4;i++)if(i)inner+=text(289,sy(i)+4,i);
    inner+=text(585,199,'x')+text(319,24,'y')+text(295,211,'O');
  }
  const points=Array.from({length:161},(_,i)=>{
    const t=i/160, x=-5+10*t;
    if(s.kind==='ellipse'){const k=t*Math.PI*2;return [Math.cos(k)*(1.4+Math.abs(s.a)),Math.sin(k)*(0.8+Math.abs(s.b))];}
    return [x,(s.kind==='line'?0:s.a*x*x)+s.b*x+s.c];
  });
  inner+='<polyline clip-path="url(#fig-clip)" points="'+points.map(([x,y])=>fmt(sx(x))+','+fmt(sy(y))).join(' ')+'" fill="none" stroke="'+palette.curve+'" stroke-width="3.7" stroke-linecap="round" stroke-linejoin="round"/>';
  return box(inner);
}
export function figureSVG(options){return svg(model(options));}
export function figureTikz(options){
  const s=model(options);
  if(s.kind==='cube'||s.kind==='pyramid'){
    const d=drawing3d(s);
    let lines=['% Cần \\usepackage{tikz}','\\begin{tikzpicture}[line cap=round,line join=round,scale=1.4]'];
    d.faces.forEach(f=>lines.push('  \\fill[blue!12] '+f.map(i=>point(d.points[i])).join(' -- ')+' -- cycle;'));
    d.edges.forEach(({e,visible})=>lines.push('  \\draw['+(visible?'semithick':'densely dashed,black!55')+'] '+e.map(i=>point(d.points[i])).join(' -- ')+';'));
    if(s.labels)d.points.forEach(([x,y],i)=>{
      const L=d.labels[i].replace('′',"'");
      lines.push('  \\fill '+point([x,y])+' circle (1pt) node[above '+(x<0?'left':'right')+'] {$'+L+'$};');
    });
    return [...lines,'\\end{tikzpicture}'].join('\n');
  }
  const curve=s.kind==='ellipse'?
    '\\draw[very thick,teal!70!black] (0,0) ellipse ('+fmt(1.4+Math.abs(s.a))+' and '+fmt(0.8+Math.abs(s.b))+');':
    '\\draw[very thick,teal!70!black] plot[domain=-5:5,samples=121,smooth] (\\x,{'+(s.kind==='line'?'0':fmt(s.a))+'*(\\x)*(\\x)+('+fmt(s.b)+')*(\\x)+('+fmt(s.c)+')});';
  let lines=['% Cần \\usepackage{tikz}','\\begin{tikzpicture}[x=0.8cm,y=0.65cm,>=stealth]', '  \\draw[step=1,gray!18] (-5,-4) grid (5,4);','  \\draw[->] (-5.2,0) -- (5.35,0)'+(s.labels?' node[right] {$x$}':'')+';','  \\draw[->] (0,-4.15) -- (0,4.2)'+(s.labels?' node[above] {$y$}':'')+';'];
  if(s.labels)lines.push('  \\node[below left] at (0,0) {$O$};','  \\foreach \\i in {-5,-4,-3,-2,-1,1,2,3,4,5} \\node[below,font=\\scriptsize] at (\\i,0) {$\\i$};','  \\foreach \\i in {-4,-3,-2,-1,1,2,3,4} \\node[left,font=\\scriptsize] at (0,\\i) {$\\i$};');
  return [...lines,'  \\begin{scope}','    \\clip (-5,-4) rectangle (5,4);','    '+curve,'  \\end{scope}','\\end{tikzpicture}'].join('\n');
}

export function mountFigures(element,{insert}={}){
  if(!element)throw new TypeError('Thiếu vùng hiển thị hình vẽ.');
  const doc=element.ownerDocument;
  let state={...defaultFigure};
  element.innerHTML='<section class="chd-fig"><div class="chd-fig-header"><div><p>XƯỞNG HÌNH VẼ</p><h2>Hình học trực quan</h2><span>Tinh chỉnh hình, rồi chèn mã TikZ vào đề.</span></div><label>Loại hình<select data-f="kind">'+Object.entries(figureKinds).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')+'</select></label></div><div class="chd-fig-grid"><div class="chd-fig-stage"><div data-svg></div><div class="chd-fig-info"><span data-equation></span><span data-hint></span></div></div><div class="chd-fig-controls"><div data-params>'+[['a','Hệ số a',-2,2,.05],['b','Hệ số b',-2,2,.05],['c','Hệ số c',-3,3,.05],['yaw','Xoay ngang',-180,180,1],['pitch','Xoay dọc',-80,80,1]].map(([k,label,min,max,step])=>'<label class="chd-fig-range" data-range="'+k+'"><span><span data-label>'+label+'</span><output>'+state[k]+'</output></span><input type="range" data-f="'+k+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+state[k]+'"></label>').join('')+'</div><label class="chd-fig-check"><input type="checkbox" data-f="labels" checked> Hiện nhãn</label><label class="chd-fig-check" data-hidden><input type="checkbox" data-f="hidden" checked> Hiện nét khuất</label><button type="button" data-action="reset">Đặt lại thông số</button></div></div><label class="chd-fig-code">MÃ TIKZ<textarea data-code readonly spellcheck="false" rows="6" aria-label="Mã TikZ"></textarea></label><div class="chd-fig-actions">'+(typeof insert==='function'?'<button type="button" data-action="insert">Chèn vào LaTeX</button>':'')+'<button type="button" data-action="copy">Sao chép TikZ</button><button type="button" data-action="download">Tải SVG</button><span role="status" data-status></span></div></section>';
  const q=sel=>element.querySelector(sel);
  const svgSlot=q('[data-svg]'), eq=q('[data-equation]'), hint=q('[data-hint]'), code=q('[data-code]'), status=q('[data-status]');
  function paint(){
    const s=model(state), is3=s.kind==='cube'||s.kind==='pyramid';
    svgSlot.innerHTML=svg(s);
    eq.textContent=is3?figureKinds[s.kind]:equation(s);
    hint.textContent=is3?'Kéo hình hoặc dùng hai thanh xoay.':'Mỗi vạch chia biểu diễn 1 đơn vị.';
    for(const k of ['a','b','c','yaw','pitch']){
      const row=q('[data-range="'+k+'"]');
      row.hidden=is3?!['yaw','pitch'].includes(k):['yaw','pitch'].includes(k)||(s.kind==='ellipse'&&k==='c')||(s.kind==='line'&&k==='a');
      row.querySelector('output').value=fmt(s[k])+(['yaw','pitch'].includes(k)?'°':'');
      row.querySelector('[data-label]').textContent=s.kind==='ellipse'?(k==='a'?'Bán trục x (1,4 + |a|)':k==='b'?'Bán trục y (0,8 + |b|)':row.querySelector('[data-label]').textContent):({a:'Hệ số a',b:'Hệ số b',c:'Hệ số c',yaw:'Xoay ngang',pitch:'Xoay dọc'})[k];
    }
    q('[data-hidden]').hidden=!is3;
    svgSlot.classList.toggle('is-rotatable',is3);
    code.value=figureTikz(s);
  }
  function sync(){
    for(const input of element.querySelectorAll('[data-f]')){
      const value=state[input.dataset.f];
      if(input.type==='checkbox')input.checked=value;
      else input.value=value;
    }
  }
  function setField(e){
    const input=e.target;
    if(!input.dataset.f)return;
    if(input.tagName==='SELECT')state.kind=input.value;
    else if(input.type==='checkbox')state[input.dataset.f]=input.checked;
    else state[input.dataset.f]=Number(input.value);
    status.textContent='';
    paint();
  }
  element.addEventListener('input',setField);
  element.addEventListener('click',async e=>{
    const button=e.target.closest('[data-action]');
    if(!button||!element.contains(button))return;
    const action=button.dataset.action;
    if(action==='reset'){
      state={...defaultFigure,kind:state.kind};
      sync();paint();status.textContent='Đã đặt lại.';
    }else if(action==='insert'){
      try{await insert(code.value);status.textContent='Đã chèn mã TikZ.';}catch{status.textContent='Không chèn được. Anh có thể sao chép mã TikZ.';}
    }else if(action==='copy'){
      try{await doc.defaultView.navigator.clipboard.writeText(code.value);status.textContent='Đã sao chép TikZ.';}
      catch{code.focus();code.select();status.textContent='Đã chọn mã. Nhấn Ctrl+C hoặc ⌘C để sao chép.';}
    }else if(action==='download'){
      const browser=doc.defaultView, url=browser.URL.createObjectURL(new browser.Blob([svg(model(state))],{type:'image/svg+xml;charset=utf-8'})), a=doc.createElement('a');
      a.href=url;a.download='chdtex-'+state.kind+'.svg';a.click();
      browser.setTimeout(()=>browser.URL.revokeObjectURL(url),5000);
      status.textContent='Đã tạo tệp SVG.';
    }
  });
  let drag;
  svgSlot.addEventListener('pointerdown',e=>{
    if(!svgSlot.classList.contains('is-rotatable')||e.button!==0)return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw:state.yaw,pitch:state.pitch};
    svgSlot.setPointerCapture(e.pointerId);
  });
  svgSlot.addEventListener('pointermove',e=>{
    if(drag?.id!==e.pointerId)return;
    state.yaw=((drag.yaw+(e.clientX-drag.x)*.65+180)%360+360)%360-180;
    state.pitch=bounded(drag.pitch+(e.clientY-drag.y)*.55,-80,80,20);
    sync();paint();
  });
  for(const event of ['pointerup','pointercancel','lostpointercapture'])svgSlot.addEventListener(event,e=>{if(drag?.id===e.pointerId)drag=null;});
  paint();
}

