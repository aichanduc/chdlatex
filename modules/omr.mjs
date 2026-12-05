import {gradeSheetCSV,sheetCSV,sheetHeaders,defaultCounts,describeKeySource,mountKeySourcePicker,sharedKeySource} from './sheet.mjs?v=0.3.2';

export const page=Object.freeze({width:800,height:1131});
export const anchors=Object.freeze([[40,40],[760,40],[760,1091],[40,1091]].map(Object.freeze));
const signature=[65,40];
const R=10;
const LIMIT=2210;
const names=['Trên trái','Trên phải','Dưới phải','Dưới trái'];
const letters=['a','b','c','d'];
const layout=[];
for(let i=0;i<12;i++){
 const x=i<6?76:426,y=281+35*(i%6);
 layout.push({name:'TN'+(i+1),label:'I.'+(i+1),kind:'TN',x,y,bubbles:[...'ABCD'].map((v,j)=>({v,x:x+57+j*54,y}))});
}
for(let i=0;i<4;i++){
 const x=i%2===0?76:426,y=536+139*Math.floor(i/2);
 for(let j=0;j<4;j++){
  const yy=y+46+44*Math.floor(j/2),xx=x+163*(j%2);
  layout.push({name:'DS'+(i+1)+letters[j],label:'II.'+(i+1)+letters[j],kind:'DS',x:xx,y:yy,bubbles:[...'ĐS'].map((v,k)=>({v,x:xx+61+57*k,y:yy}))});
 }
}
export const questions=Object.freeze(layout.map(r=>Object.freeze({...r,bubbles:Object.freeze(r.bubbles.map(Object.freeze))})));

const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const line=(x1,y1,x2,y2,attrs='')=>'<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" '+attrs+'/>';
const txt=(x,y,t,attrs='')=>'<text x="'+x+'" y="'+y+'" '+attrs+'>'+esc(t)+'</text>';
const square=([x,y],w)=>'<rect x="'+(x-w/2)+'" y="'+(y-w/2)+'" width="'+w+'" height="'+w+'"/>';
const section=(y,r,t)=>'<rect x="62" y="'+(y-24)+'" width="676" height="34" rx="6" fill="#e7e7e7"/>'+txt(76,y,r+'  /  '+t,'font-weight="700" font-size="17"');
export function svgOMR({filled={},school='CHDTEX · HỌC LIỆU CHD'}={}){
 const marks=anchors.map(p=>square(p,21)).join('')+'<circle cx="'+signature[0]+'" cy="'+signature[1]+'" r="5.8"/>';
 const info=[['Họ và tên',72,162,376],['Lớp',472,162,257],['Số báo danh',72,200,376],['Mã đề',472,200,257]]
 .map(([label,x,y,w])=>txt(x,y,label,'font-size="14" font-weight="600"')+line(x+91,y+1,x+w,y+1,'stroke="black" stroke-width=".8" stroke-dasharray="2 2"')).join('');
 const bubbles=questions.map(r=>{
  const l=r.kind==='TN'?r.label.split('.')[1].padStart(2,'0'):r.label.at(-1)+')';
  return txt(r.x,r.y+5,l,'font-size="15" font-weight="700"')+r.bubbles.map(({v,x,y})=>{
   const options=Array.isArray(filled[r.name])?filled[r.name]:[filled[r.name]];
   return '<circle cx="'+x+'" cy="'+y+'" r="'+R+'" fill="'+(options.includes(v)?'black':'none')+'" stroke="black" stroke-width="1.4"/>'+
    txt(x+14,y+4,v,'font-size="12"');
  }).join('');
 }).join('');
 const boxes=Array.from({length:4},(_,i)=>{const x=i%2===0?64:414,y=536+139*Math.floor(i/2);
  return '<rect x="'+x+'" y="'+y+'" width="323" height="115" rx="5" fill="none" stroke="#8a8a8a"/>'+txt(x+12,y+22,'Câu '+(i+1),'font-size="13" font-weight="700"');
 }).join('');
 const short=Array.from({length:6},(_,i)=>{
  const x=74+(i%3)*229,y=883+48*Math.floor(i/3);
  return txt(x,y,'Câu '+(i+1),'font-size="15" font-weight="700"')+line(x+53,y+3,x+203,y+3,'stroke="black" stroke-width="1"');
 }).join('');
 return '<svg xmlns="http://www.w3.org/2000/svg" width="210mm" height="297mm" viewBox="0 0 800 1131" role="img" aria-label="Phiếu chấm ảnh ChdTex 12–4–6"><title>Phiếu chấm ảnh ChdTex 12–4–6</title><rect width="800" height="1131" fill="white"/><g fill="black" font-family="Arial, DejaVu Sans, sans-serif">'+marks+txt(400,67,String(school).slice(0,85),'text-anchor="middle" font-size="14" font-weight="700" letter-spacing="1.5"')+txt(400,104,'PHIẾU TRẢ LỜI','text-anchor="middle" font-size="33" font-weight="700"')+txt(400,126,'MẪU CHẤM ẢNH CHDTEX  /  12–4–6  /  MẪU SỐ 1','text-anchor="middle" font-size="12" letter-spacing="1.4"')+info+
  section(248,'I','TRẮC NGHIỆM NHIỀU LỰA CHỌN')+section(518,'II','TRẮC NGHIỆM ĐÚNG / SAI')+boxes+bubbles+section(828,'III','TRẢ LỜI NGẮN · GIÁO VIÊN NHẬP TAY')+short+
  txt(74,998,'Tô kín một ô cho mỗi câu hoặc mỗi ý. Không khoanh chữ bên cạnh vòng tròn.','font-size="13"')+
  txt(74,1021,'Giữ bốn dấu vuông rõ nét. Không để bóng, nếp gấp hoặc chữ viết đè lên dấu.','font-size="13"')+
  txt(74,1048,'In A4, khổ dọc, tỉ lệ 100%; tắt tiêu đề và chân trang của trình duyệt.','font-size="12" fill="#444"')+
  '</g></svg>';
}
const finite=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite);
const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]);
function validateQuad(points){
 if(!Array.isArray(points)||points.length!==4||!points.every(finite))throw Error('Cần đủ bốn tọa độ mốc.');
 const signs=points.map((p,i)=>cross(p,points[(i+1)%4],points[(i+2)%4]));
 if(signs.some(x=>x<=48))throw Error('Bốn mốc cần theo chiều kim đồng hồ, từ góc trên trái và không trùng nhau.');
}
export function homography(from,to){
 validateQuad(from);validateQuad(to);
 const a=[];
 for(let i=0;i<4;i++){
  const [x,y]=from[i], [u,v]=to[i];
  a.push([x,y,1,0,0,0,-u*x,-u*y,u],[0,0,0,x,y,1,-v*x,-v*y,v]);
 }
 for(let j=0;j<8;j++){
  let pivot=j;
  for(let i=j+1;i<8;i++)if(Math.abs(a[i][j])>Math.abs(a[pivot][j]))pivot=i;
  if(Math.abs(a[pivot][j])<1e-10)throw Error('Không thể căn chỉnh bốn mốc này.');
  [a[pivot],a[j]]=[a[j],a[pivot]];
  const v=a[j][j];
  for(let k=j;k<=8;k++)a[j][k]/=v;
  for(let i=0;i<8;i++)if(i!==j){const factor=a[i][j];for(let k=j;k<=8;k++)a[i][k]-=factor*a[j][k];}
 }
 const [a0,b,c,d,e,f,g,h]=a.map(row=>row[8]);
 return (x,y)=>{
  const w=g*x+h*y+1;
  return [(a0*x+b*y+c)/w,(d*x+e*y+f)/w];
 };
}
const clamp=(x,min=0,max=1)=>Math.max(min,Math.min(max,x));
function grayAt({data,width,height},x,y){
 if(!Number.isFinite(x)||!Number.isFinite(y)||x<0||y<0||x>=width-1||y>=height-1)return null;
 const xi=Math.floor(x),yi=Math.floor(y),u=x-xi,v=y-yi;
 const px=(i,j)=>{
  const k=4*(j*width+i),alpha=data[k+3]/255;
  return (data[k]*.2126+data[k+1]*.7152+data[k+2]*.0722)*alpha+255*(1-alpha);
 };
 return px(xi,yi)*(1-u)*(1-v)+px(xi+1,yi)*u*(1-v)+px(xi,yi+1)*(1-u)*v+px(xi+1,yi+1)*u*v;
}
const qtile=(list,q)=>list[Math.min(list.length-1,Math.floor(list.length*q))];
function readings(img,map,x,y,offsets){
 const out=[];
 for(const [dx,dy] of offsets){const value=grayAt(img,...map(x+dx,y+dy));if(value!==null)out.push(value);}
 return out.sort((a,b)=>a-b);
}
function disk(radius,step){
 const out=[];
 for(let i=-Math.floor(radius/step);i<=Math.floor(radius/step);i++)for(let j=-Math.floor(radius/step);j<=Math.floor(radius/step);j++)if(Math.hypot(i,j)*step<=radius)out.push([i*step,j*step]);
 return out;
}
function ring(radius,n=24){return Array.from({length:n},(_,j)=>[radius*Math.cos(2*Math.PI*j/n),radius*Math.sin(2*Math.PI*j/n)]);}
const inside=disk(6.3,1.45),near=ring(12.3),anchorSamples=disk(5.2,2),anchorPaper=ring(16,12),signSamples=disk(2.8,1.4),signPaper=ring(8.5,9);
function testMarker(image,map,point,samples,paper){
 const value=readings(image,map,...point,samples),ref=readings(image,map,...point,paper);
 return value.length>=samples.length*.8&&ref.length>=paper.length*.8&&qtile(ref,.65)-qtile(value,.55)>=48;
}
function strength(image,map,{x,y}){
 const sample=readings(image,map,x,y,inside),paper=readings(image,map,x,y,near);
 if(sample.length<inside.length*.94||paper.length<near.length*.82)return null;
 const ambient=qtile(paper,.74), floor=Math.max(54,ambient-58);
 if(ambient<98)return null;
 const signal=sample.map(s=>clamp((ambient-s-13)/floor));
 const mean=signal.reduce((s,x)=>s+x,0)/signal.length;
 const median=signal[Math.floor(signal.length/2)];
 return Math.round(100*(.76*mean+.24*median))/100;
}
export function interpret(scores,bubbles,sensitivity='balanced'){
 if(scores.some(x=>x===null||!Number.isFinite(x)))return {state:'review',value:'',reason:'Ảnh tối hoặc thiếu vùng đo.'};
 const sorted=scores.map((x,i)=>[x,i]).sort((a,b)=>b[0]-a[0]);
 const [[best,i],[runner]]=sorted;
 const hi=sensitivity==='light'?.38:sensitivity==='strict'?.55:.47;
 const lo=sensitivity==='light'?.16:.19;
 if(best<lo)return {state:'blank',value:'',reason:'Không thấy ô được tô.'};
 if(best>=hi&&runner<lo+.055&&best-runner>=.19)return {state:'marked',value:bubbles[i].v,reason:'Một ô nổi bật.'};
 return {state:'review',value:'',reason:runner>=lo+.055?'Có nhiều dấu, nét tẩy hoặc vùng tô chồng.':'Nét tô mờ hoặc không đủ rõ.'};
}
export function scanOMR(image,points,options={}){
 const {data,width,height}=image||{};
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<350||height<350||!data||data.length!==width*height*4)throw Error('Ảnh quá nhỏ hoặc không có dữ liệu pixel. Cần cạnh ngắn ít nhất 350 px.');
 validateQuad(points);
 if(points.some(([x,y])=>x<0||x>=width||y<0||y>=height))throw Error('Các mốc cần nằm bên trong ảnh.');
 const H=homography(anchors,points);
 const probes=questions.flatMap(r=>r.bubbles);
 if(probes.some(({x,y})=>{
  const c=H(x,y);return [[R,0],[0,R]].some(([dx,dy])=>{const p=H(x+dx,y+dy);return Math.hypot(p[0]-c[0],p[1]-c[1])<3.5;});
 }))throw Error('Vùng phiếu quá nhỏ hoặc méo mạnh; hãy chụp gần hơn.');
 const all=anchors.every(p=>testMarker(image,H,p,anchorSamples,anchorPaper));
 const tag=testMarker(image,H,signature,signSamples,signPaper);
 if(options.verifyAlignment!==false&&(!all||!tag))throw Error('Không khớp dấu căn của mẫu. Chọn chính giữa bốn ô vuông theo thứ tự, bắt đầu ở dấu có chấm nhỏ bên phải.');
 return {transform:H,marksValidated:all&&tag,rows:questions.map(q=>{
  const scores=q.bubbles.map(b=>strength(image,H,b));
  return {...q,scores,...interpret(scores,q.bubbles,options.sensitivity)};
 })};
}
function downloadFallback(doc,data,name,type){
 const browser=doc.defaultView,u=browser.URL.createObjectURL(new browser.Blob([data],{type})),a=doc.createElement('a');
 a.href=u;a.download=name;doc.body.append(a);a.click();a.remove();browser.setTimeout(()=>browser.URL.revokeObjectURL(u),3000);
}
const lessonHeaders=sheetHeaders(defaultCounts);
const displayScore=p=>p===null||p===undefined?'':(p/100).toFixed(2);
export function gradeOMRResponse(csv,keySource=sharedKeySource){
 const results=gradeSheetCSV(csv,keySource.keys(),defaultCounts);
 if(results.length!==1)throw Error('Chỉ chấm một phiếu ảnh mỗi lần.');
 return results[0];
}
export function mountOMR(container,{getKeys=()=>[],download,keySource=sharedKeySource}={}){
 const doc=container.ownerDocument, win=doc.defaultView;
 const save=download??((data,name,type)=>downloadFallback(doc,data,name,type));
 container.classList.add('chomr');
 container.innerHTML='<section class="chomr-head"><div class="chomr-kicker">CHẤM ẢNH · THỬ NGHIỆM</div><h2>Quét phiếu trắc nghiệm 12–4–6</h2><p>Dùng đúng mẫu có bốn dấu vuông của ChdTex. Tải ảnh hoặc chụp từ điện thoại, đặt mốc thủ công rồi rà lại kết quả. Phần trả lời ngắn nhập tay.</p><div class="chomr-actions"><button type="button" data-omr="print" class="primary">In mẫu chấm ảnh A4</button><button type="button" data-omr="svg">Tải mẫu SVG</button><button type="button" data-omr="pick">Mở ảnh phiếu…</button><button type="button" data-omr="capture">Chụp ảnh từ thiết bị…</button><input type="file" accept="image/*" data-image hidden aria-label="Ảnh phiếu"><input type="file" accept="image/*" capture="environment" data-camera hidden aria-label="Chụp ảnh phiếu"></div><p class="chomr-note">Ảnh được xử lý trên thiết bị. Tính năng không tự dò góc, không đọc chữ viết tay, không hỗ trợ mẫu của ứng dụng khác.</p><div class="chomr-key-source"></div></section><div class="chomr-status" role="status" aria-live="polite"></div><section class="chomr-work" hidden><div class="chomr-guides"><div><b>1. Đặt bốn mốc</b><p>Chạm chính giữa ô vuông: trên trái (cạnh chấm nhỏ), trên phải, dưới phải, dưới trái. Bấm tên góc để đặt lại.</p></div><label>Độ nhạy<select data-sense><option value="balanced">Cân bằng</option><option value="strict">Chỉ dấu rõ</option><option value="light">Nhạy hơn với nét mờ</option></select></label></div><div class="chomr-corners">'+names.map((n,i)=>'<div><button type="button" data-corner="'+i+'" aria-pressed="false">'+(i+1)+'. '+n+'</button><span><label>x <input type="number" min="0" step="1" data-x="'+i+'" aria-label="'+n+' x"></label><label>y <input type="number" min="0" step="1" data-y="'+i+'" aria-label="'+n+' y"></label></span></div>').join('')+'</div><div class="chomr-canvas-wrap"><canvas data-photo role="img" aria-label="Ảnh phiếu và các mốc đã đặt"></canvas></div><div class="chomr-actions"><button class="primary" type="button" data-omr="scan">2. Đọc vùng tô</button><button type="button" data-omr="clear">Xóa mốc</button></div></section><div class="chomr-review"></div><div class="chomr-paper">'+svgOMR()+'</div>';
 const q=s=>container.querySelector(s), cm=q('[data-photo]'), aux=q('.chomr-work'), review=q('.chomr-review'), ctx=cm.getContext('2d',{willReadFrequently:true}), status=q('.chomr-status');
 const source=doc.createElement('canvas'), copy=source.getContext('2d',{willReadFrequently:true});
 const image=q('[data-image]'),camera=q('[data-camera]');
 let pixels, corners=Array(4).fill(null), active=0, detected, loadCounter=0, resetPrint;
 function showKeyState(state){
  const keyLabel=q('[data-review-key]');
  if(!keyLabel)return;
  keyLabel.textContent=describeKeySource(state);
  q('[data-confirm-key]').checked=false;
  q('[data-confirm-key]').disabled=!state.codes.length;
  q('.chomr-grade').textContent='';
 }
 mountKeySourcePicker(q('.chomr-key-source'),{getKeys,keySource,onChange:showKeyState});
 function updateCorners(){
  for(let i=0;i<4;i++){
   const mark=q('[data-corner="'+i+'"]');mark.setAttribute('aria-pressed',String(i===active));mark.dataset.set=corners[i]?'true':'false';
   if(corners[i]){
    q('[data-x="'+i+'"]').value=Math.round(corners[i][0]);q('[data-y="'+i+'"]').value=Math.round(corners[i][1]);
   }else{
    q('[data-x="'+i+'"]').value='';q('[data-y="'+i+'"]').value='';
   }
  }
 }
 function paint(){
  if(!pixels)return;
  ctx.clearRect(0,0,cm.width,cm.height);ctx.drawImage(source,0,0);
  const r=Math.max(8,cm.width*.011);
  ctx.font='bold '+(r*1.05)+'px Arial';
  for(let i=0;i<4;i++)if(corners[i]){
   const [x,y]=corners[i];
   ctx.beginPath();ctx.lineWidth=Math.max(2,r*.22);ctx.strokeStyle=i===active?'#ff9a26':'#08bb70';ctx.arc(x,y,r,0,2*Math.PI);ctx.stroke();
   ctx.fillStyle='#003522';ctx.fillRect(x+r*.7,y+r*.7,r*1.6,r*1.6);ctx.fillStyle='white';ctx.fillText(String(i+1),x+r*1.12,y+r*1.92);
  }
  if(detected)for(const row of detected.rows)row.bubbles.forEach((b,i)=>{
   if(row.state==='blank'||(row.state==='marked'&&row.value!==b.v)||row.scores[i]!==null&&row.scores[i]<.16&&row.state==='review')return;
   const [x,y]=detected.transform(b.x,b.y), p=detected.transform(b.x+R,b.y);
   const rad=Math.max(4,Math.hypot(x-p[0],y-p[1])+Math.max(1,r*.12));
   ctx.beginPath();ctx.lineWidth=Math.max(2,r*.15);ctx.strokeStyle=row.state==='review'?'#ef840a':'#02a65d';ctx.arc(x,y,rad,0,2*Math.PI);ctx.stroke();
  });
 }
 function invalidate(){detected=undefined;review.replaceChildren();paint();}
 function next(){
  const unset=corners.findIndex(p=>!p);
  if(unset>=0)active=unset;
  updateCorners();
 }
 async function openPhoto(file){
  const counter=++loadCounter;
  if(file.size>22*1024*1024)throw Error('Ảnh vượt quá 22 MB. Hãy xuất JPEG hoặc PNG nhẹ hơn.');
  let bitmap;
  try{
   if(typeof win.createImageBitmap==='function')bitmap=await win.createImageBitmap(file,{imageOrientation:'from-image'});
   else throw Error('fallback');
  }catch{
   const url=win.URL.createObjectURL(file),img=new win.Image();
   try{img.src=url;await img.decode();bitmap=img}
   catch{throw Error('Không đọc được ảnh. Hãy dùng JPEG, PNG hoặc WebP; HEIC có thể cần chuyển sang JPEG.')}
   finally{win.URL.revokeObjectURL(url);}
  }
  try{
   if(counter!==loadCounter)return;
   const w=bitmap.width,h=bitmap.height, k=Math.min(1,LIMIT/Math.max(w,h));
   if(Math.min(w,h)*k<350)throw Error('Ảnh quá nhỏ. Cần cạnh ngắn ít nhất 350 px sau khi thu gọn.');
   source.width=cm.width=Math.round(w*k);source.height=cm.height=Math.round(h*k);
   copy.drawImage(bitmap,0,0,cm.width,cm.height);pixels=copy.getImageData(0,0,cm.width,cm.height);
   corners=Array(4).fill(null);active=0;updateCorners();aux.hidden=false;invalidate();
   status.textContent='Đã mở '+file.name+' ('+cm.width+' × '+cm.height+' px). Đặt bốn mốc theo thứ tự.';
  }finally{bitmap.close?.();}
 }
 function onFile(e){
  const f=e.target.files[0];e.target.value='';if(!f)return;
  pixels=undefined;aux.hidden=true;invalidate();
  status.textContent='Đang mở ảnh…';
  openPhoto(f).catch(err=>status.textContent=err.message);
 }
 image.addEventListener('change',onFile);camera.addEventListener('change',onFile);
 cm.addEventListener('click',e=>{
  const b=cm.getBoundingClientRect();
  corners[active]=[clamp(Math.round((e.clientX-b.left)*cm.width/b.width),0,cm.width-1),clamp(Math.round((e.clientY-b.top)*cm.height/b.height),0,cm.height-1)];
  next();invalidate();
  status.textContent=corners.every(Boolean)?'Đủ bốn mốc. Bấm Đọc vùng tô khi đã đặt đúng tâm dấu.':'Đang chọn góc '+names[active].toLowerCase()+'.';
 });
 function print(){
  doc.body.classList.add('chomr-printing');
  const stop=()=>{doc.body.classList.remove('chomr-printing');win.removeEventListener('afterprint',stop);resetPrint=undefined;};
  resetPrint=stop;win.addEventListener('afterprint',stop,{once:true});
  try{win.print()}catch(e){stop();throw e;}
 }
 function render(){
  const choice=(value,label,picked)=>'<option value="'+value+'"'+(picked?' selected':'')+'>'+label+'</option>';
  const controls=detected.rows.map(r=>{
   let options=choice('','Bỏ trống',r.state==='blank')+r.bubbles.map(b=>choice(b.v,b.v,r.state==='marked'&&r.value===b.v)).join('');
   if(r.state==='review')options=choice('?','Chọn lại…',true)+options;
   return '<label class="chomr-response" data-state="'+r.state+'"><span>'+r.label+' <small>'+({marked:'Đã nhận',blank:'Trống',review:'Xem lại'})[r.state]+'</small></span><select data-mark="'+r.name+'" aria-label="Câu '+r.label+'">'+options+'</select><small title="'+r.reason+'">'+r.bubbles.map((b,i)=>b.v+': '+(r.scores[i]===null?'—':Math.round(100*r.scores[i]))).join(' · ')+'</small></label>';
  }).join('');
  review.innerHTML='<h3>3. Rà phiếu và nhập phần viết tay</h3><p>Đối chiếu các dấu với ảnh gốc. Điểm tín hiệu 0–100 ở từng ô cho biết độ tối, không phải xác suất đúng. Nét tẩy hoặc hai ô tô cùng lúc phải chọn lại thủ công.</p><div class="chomr-review-grid">'+controls+'</div><div class="chomr-tln">'+Array.from({length:6},(_,i)=>'<label>III.'+(i+1)+'<input data-tln="'+(i+1)+'" maxlength="30" placeholder="Nhập tay"></label>').join('')+'</div><div class="chomr-meta"><label>Họ tên<input data-name maxlength="180"></label><label>Số báo danh<input data-id maxlength="40"></label><label>Lớp<input data-class maxlength="80"></label><label>Mã đề<input data-code maxlength="40" placeholder="VD: 101 hoặc Gốc"></label></div><label class="chomr-confirm"><input type="checkbox" data-confirm> Tôi đã đối chiếu ảnh và kiểm tra các ô trống, vùng tô và câu trả lời ngắn.</label><p data-review-key></p><label class="chomr-confirm"><input type="checkbox" data-confirm-key> Tôi xác nhận nguồn khóa trên đúng đợt với phiếu này.</label><div class="chomr-actions"><button type="button" data-omr="response">Tải một dòng trả lời CSV</button><button type="button" data-omr="grade" class="primary">Chấm bằng khóa đang dùng</button></div><div class="chomr-grade" role="status"></div>';
  showKeyState(keySource.state());
 }
 function response(){
  if(!detected)throw Error('Cần đọc và rà vùng tô trước.');
  const answers={};
  for(const r of review.querySelectorAll('[data-mark]')){if(r.value==='?')throw Error('Chưa đối chiếu hết câu có dấu “Xem lại”.');answers[r.dataset.mark]=r.value;}
  if(!q('[data-confirm]').checked)throw Error('Hãy xác nhận đã đối chiếu toàn bộ phiếu.');
  for(const t of review.querySelectorAll('[data-tln]'))answers['TLN'+t.dataset.tln]=t.value;
  for(const [k,l] of Object.entries({name:'name',student_id:'id',class:'class',code:'code'}))answers[k]=q('[data-'+l+']').value.trim();
  return sheetCSV([lessonHeaders,lessonHeaders.map(h=>answers[h]??'')]);
 }
 container.addEventListener('click',e=>{
  const chosen=e.target.closest('[data-corner]');
  if(chosen){active=Number(chosen.dataset.corner);updateCorners();paint();status.textContent='Chọn tâm dấu '+names[active].toLowerCase()+'.';return;}
  const op=e.target.closest('[data-omr]')?.dataset.omr;if(!op)return;
  try{
   if(op==='pick')image.click();
   else if(op==='capture')camera.click();
   else if(op==='svg')save(svgOMR(),'chdtex-phieu-quet-A4.svg','image/svg+xml;charset=utf-8');
   else if(op==='print'){if(!resetPrint)print();}
   else if(op==='clear'){corners=Array(4).fill(null);active=0;updateCorners();invalidate();status.textContent='Đã xóa mốc.';}
   else if(op==='scan'){
    invalidate();
    detected=scanOMR(pixels,corners,{sensitivity:q('[data-sense]').value});
    paint();render();
    const flagged=detected.rows.filter(r=>r.state==='review').length;
    status.textContent='Đã đọc vùng tô. '+flagged+' ô câu/ý cần rà riêng; kiểm tra tất cả trước khi chấm.';
    review.scrollIntoView({block:'start'});
   }else if(op==='response'){save(response(),'chdtex-tra-loi-tu-anh.csv','text/csv;charset=utf-8');status.textContent='Đã chuẩn bị dòng trả lời CSV.';}
   else if(op==='grade'){
    const panel=q('.chomr-grade');
    keySource.keys();
    if(!q('[data-confirm-key]').checked)throw Error('Cần xác nhận nguồn khóa đúng đợt của phiếu.');
    const r=gradeOMRResponse(response(),keySource);
    panel.textContent=r.total===null?'Chưa chốt điểm: '+r.notes.join(' · '):'Điểm: '+displayScore(r.total)+'/10 · TN '+displayScore(r.points.tn)+' · Đ/S '+displayScore(r.points.ds)+' · TLN '+displayScore(r.points.tln)+' · '+describeKeySource(keySource.state());
   }
  }catch(error){const panel=(op==='grade'||op==='response')?q('.chomr-grade'):null;(panel||status).textContent=error.message;}
 });
 container.addEventListener('input',e=>{
  const x=e.target.dataset.x, y=e.target.dataset.y, i=x??y;
  if(i!==undefined){
   const vx=q('[data-x="'+i+'"]').value,vy=q('[data-y="'+i+'"]').value;
   const valid=vx!==''&&vy!==''&&Number.isFinite(+vx)&&Number.isFinite(+vy);
   corners[+i]=valid?[clamp(+vx,0,cm.width-1),clamp(+vy,0,cm.height-1)]:null;
   invalidate();
  }else if(review.contains(e.target)){
   if(!e.target.matches('[data-confirm],[data-confirm-key]'))q('[data-confirm]').checked=false;
   if(e.target.matches('[data-code]'))q('[data-confirm-key]').checked=false;
   q('.chomr-grade').textContent='';
  }else if(e.target.matches('[data-sense]'))invalidate();
 });
 updateCorners();
}

