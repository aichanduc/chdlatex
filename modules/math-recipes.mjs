import {recipeFields,makeRecipe} from './latex-library.mjs?v=0.7.3';

// The builder typesets the user's expressions. It does not solve or validate mathematics.
const tex=(name,...args)=>'\\'+name+args.map(value=>'{'+value+'}').join('');
const math=body=>'\\[\n  '+body+'\n\\]';
const rowBreak=' '+String.fromCharCode(92,92)+'\n    ';
const rows=s=>s.split(/\r?\n/).map(x=>x.trim()).filter(Boolean).slice(0,20);
const pairs=s=>rows(s).map(line=>{
 const k=line.indexOf(';');
 if(k<0||!line.slice(0,k).trim()||!line.slice(k+1).trim())throw Error('Mỗi dòng cần có biểu thức và điều kiện, ngăn nhau bằng dấu chấm phẩy.');
 return [line.slice(0,k).trim(),line.slice(k+1).trim()];
});
const env=(name,content)=>'\\begin{'+name+'}\n    '+content+'\n  \\end{'+name+'}';
const cases=a=>env('cases',a.join(rowBreak));
const field=(label,value)=>({label,value,multi:value.includes('\n')});
const choose=(label,value,options)=>({label,value,options});
const chooseMap=(label,entries,defaultIndex=0)=>choose(label,entries[defaultIndex][1],entries.map(([label,value])=>[value,label]));
const op=chooseMap('Dấu so sánh',[['≤','\\le'],['<','<'],['≥','\\ge'],['>','>'],['≠','\\ne']]);
const normalizeMap={'≤':'\\le ','≥':'\\ge ','≠':'\\ne ','≈':'\\approx ','±':'\\pm ','×':'\\times ','÷':'\\div ','·':'\\cdot ','−':'-','∞':'\\infty ','π':'\\pi ','α':'\\alpha ','β':'\\beta ','θ':'\\theta ','λ':'\\lambda ','∈':'\\in ','∉':'\\notin ','∪':'\\cup ','∩':'\\cap ','⇒':'\\Rightarrow ','⇔':'\\Leftrightarrow ','²':'^{2}','³':'^{3}','ℝ':'\\mathbb{R}','ℤ':'\\mathbb{Z}','ℕ':'\\mathbb{N}','ℚ':'\\mathbb{Q}','ℂ':'\\mathbb{C}','∅':'\\varnothing ','∠':'\\angle ','⊥':'\\perp ','∥':'\\parallel ','→':'\\to ','γ':'\\gamma ','δ':'\\delta ','ε':'\\varepsilon ','φ':'\\varphi ','ω':'\\omega '};
export const normalizeMath=s=>String(s).replace(/[≤≥≠≈±×÷·−∞παβθλ∈∉∪∩⇒⇔²³ℝℤℕℚℂ∅∠⊥∥→γδεφω]/g,c=>normalizeMap[c]);
const form=(id,label,fields,body,help,keywords='')=>({id,label,fields:fields.map(f=>Array.isArray(f)?field(...f):f),body,help,keywords});
const old=(id,label,help,keywords='',mathInput=true)=>({
 id,label,fields:recipeFields[id].map(([a,b])=>field(a,b)),direct:v=>makeRecipe(id,v),plain:!mathInput,help,keywords
});

export const recipeGroups=[
 {label:'Số học · Biểu thức',items:[
  old('fraction','Phân số','Nhập tử và mẫu, kể cả biểu thức có nhiều hạng tử.','tu so mau so'),
  form('mixed','Hỗn số',[['Phần nguyên','2'],['Tử số','1'],['Mẫu số','3']],([n,a,b])=>n+'\\frac{'+a+'}{'+b+'}','Phần nguyên đứng sát phân số; mẫu không được bằng 0.'),
  form('percent','Tỉ số phần trăm',[['Số phần trăm','25']],([a])=>a+'\\%=\\frac{'+a+'}{100}','Đổi tỉ số phần trăm sang phân số có mẫu 100.','phan tram percent ti so'),
  form('proportion','Tỉ lệ thức',[['Tử vế trái','a'],['Mẫu vế trái','b'],['Tử vế phải','c'],['Mẫu vế phải','d']],([a,b,c,d])=>tex('frac',a,b)+'='+tex('frac',c,d),'Hai mẫu cần khác 0.','ti le ratio'),
  old('radical','Căn bậc hai','Chỉ điền biểu thức dưới căn.','can thuc sqrt'),
  form('nth-root','Căn bậc n',[['Bậc căn','3'],['Biểu thức dưới căn','2x-1']],([n,x])=>'\\sqrt['+n+']{'+x+'}','Đổi bậc 3 thành bất kỳ số nguyên từ 2 trở lên.','can bac ba'),
  form('power-subscript','Lũy thừa · Chỉ số',[['Cơ số hoặc ký hiệu','a'],['Chỉ số dưới (có thể để trống)','n'],['Số mũ (có thể để trống)','2']],([a,i,n])=>a+(i?'_{'+i+'}':'')+(n?'^{'+n+'}':''),'Để trống chỉ số hoặc số mũ nếu không dùng. Dùng ngoặc cho cơ số có nhiều hạng tử.','mu chi so tren duoi'),
  form('abs','Giá trị tuyệt đối',[['Biểu thức','x-2']],([x])=>'\\left|'+x+'\\right|','Cặp dấu gạch tự đổi chiều cao theo biểu thức.','modun khoang cach'),
  form('bounds','Bất đẳng thức hai phía',[['Cận trái','-2'],['Biểu thức','x'],['Cận phải','3'],chooseMap('Dấu trái',[['<','<'],['≤','\\le']]),chooseMap('Dấu phải',[['≤','\\le'],['<','<']])],([a,x,b,l,r])=>a+' '+l+' '+x+' '+r+' '+b,'Chọn riêng hai dấu để biểu diễn cận mở hoặc đóng.','bat phuong trinh kep'),
  form('gcd','ƯCLN · BCNN',[['Hai hoặc nhiều số','12,18'],chooseMap('Phép toán',[['Ước chung lớn nhất','gcd'],['Bội chung nhỏ nhất','lcm']])],([a,k])=>(k==='gcd'?'\\gcd':'\\operatorname{lcm}')+'\\left('+a+'\\right)','Đây là ký hiệu phép toán, không tự tính kết quả.','ucln bcnn gcd lcm'),
  form('divisibility','Chia hết · Đồng dư',[['Vế trái','17'],['Vế phải','2'],['Môđun','5']],([a,b,n])=>a+'\\equiv '+b+'\\pmod{'+n+'}','Mẫu đồng dư viết “17 ≡ 2 (mod 5)”. Có thể gõ a\\mid b cho “a là ước của b”.','chia het mod so du'),
  form('scientific','Dạng khoa học · Đơn vị',[['Hệ số','3{,}2'],['Số mũ của 10','-4'],['Đơn vị (có thể để trống)','m']],([a,n,u])=>a+'\\times 10^{'+n+'}'+(u?'\\,\\mathrm{'+u+'}':''),'Dấu phẩy thập phân gõ {,}; đơn vị như m, cm^2, kg.','so thap phan so mu don vi'),
 ]},
 {label:'Tập hợp · Đại số',items:[
  form('interval','Khoảng · Đoạn · Nửa khoảng',[['Đầu trái','-2'],['Đầu phải','5'],chooseMap('Ngoặc trái',[['Mở (','('],['Đóng [','[']]),chooseMap('Ngoặc phải',[['Đóng ]',']'],['Mở )',')']])],([a,b,l,r])=>(a.includes('\\infty')?'(':l)+a+';\\,'+b+(b.includes('\\infty')?')':r),'Chọn dấu ngoặc độc lập. Đầu vô cực phải dùng ngoặc mở.','khoang doan nua khoang vo cuc mien'),
  form('set','Tập hợp theo điều kiện',[['Phần tử và miền','x\\in\\mathbb{R}'],['Điều kiện','x^2<4']],([x,p])=>'\\left\\{'+x+'\\,\\middle|\\,'+p+'\\right\\}','Ví dụ mọi x thực sao cho x² < 4.','tap xac dinh mien nghiem'),
  form('sets','Hợp · Giao · Hiệu tập hợp',[['Tập hợp trái','A'],['Tập hợp phải','B'],chooseMap('Quan hệ hoặc phép toán',[['Hợp','\\cup'],['Giao','\\cap'],['Hiệu','\\setminus'],['Tập con','\\subseteq'],['Thuộc','\\in']])],([a,b,k])=>a+' '+k+' '+b,'Chọn đúng ký hiệu theo yêu cầu, kể cả quan hệ tập con.','hop giao hieu thuoc'),
  form('equation','Phương trình · Bất phương trình',[['Vế trái','x^2-3x+2'],['Vế phải','0'],choose('Dấu','=',[['=','='],...op.options])],([a,b,k])=>a+' '+k+' '+b,'Đổi dấu để từ phương trình sang bất phương trình.','pt bpt bac nhat qua trinh'),
  old('system','Hệ phương trình · Hệ bất phương trình','Mỗi dòng một điều kiện, không cần tự gõ dấu ngoặc nhọn.','he pt bpt bat phuong trinh'),
  form('or-system','Tuyển điều kiện (ngoặc vuông)',[['Mỗi dòng một khả năng','x=1\nx=2']],([s])=>'\\left['+env('aligned',rows(s).join(rowBreak))+'\\right.','Ngoặc vuông bên trái: chỉ cần một trong các khả năng đúng.','hoac tuyen'),
  form('aligned-steps','Biến đổi nhiều dòng',[['Mỗi dòng một bước; dùng & trước dấu muốn canh','2x+3 &= 7\n2x &= 4\nx &= 2']],([s])=>env('aligned',rows(s).join(rowBreak)),'Dấu & đặt ngay trước =, \\Leftrightarrow hoặc quan hệ muốn canh thẳng hàng.','can chinh loi giai tuong duong'),
  form('piecewise','Hàm số từng đoạn',[['Tên hàm','f(x)'],['Mỗi dòng: biểu thức ; điều kiện','-x ; x<0\nx ; x\\ge 0']],([x,s])=>x+'='+cases(pairs(s).map(([f,c])=>f+', & '+c)),'Dùng dấu chấm phẩy để tách biểu thức khỏi điều kiện của từng nhánh.','ham tung doan cases gia tri tuyet doi'),
  old('matrix','Ma trận','Mỗi dòng một hàng, các cột ngăn bằng dấu chấm phẩy.','ma tran matrix pmatrix'),
  form('determinant','Định thức 2 × 2',[['Ô hàng 1 cột 1','a'],['Ô hàng 1 cột 2','b'],['Ô hàng 2 cột 1','c'],['Ô hàng 2 cột 2','d']],([a,b,c,d])=>env('vmatrix',a+' & '+b+rowBreak+c+' & '+d),'Mẫu trình bày định thức đặt hai gạch đứng quanh ma trận vuông.','dinh thuc det'),
 ]},
 {label:'Hàm số · Lượng giác · Dãy số',items:[
  form('function','Quy tắc xác định hàm số',[['Tên hàm','f'],['Tập nguồn','\\mathbb{R}'],['Tập đích','\\mathbb{R}'],['Biến','x'],['Quy tắc','x^2+1']],([f,a,b,x,y])=>f+'\\colon '+a+'\\to '+b+',\\quad '+x+'\\mapsto '+y,'Tách khai báo hàm và quy tắc gán để đọc rõ.','anh xa ham hop function'),
  form('evaluate','Tính giá trị tại một điểm',[['Biểu thức','x^2+1'],['Biến','x'],['Giá trị thay vào','2']],([f,x,v])=>'\\left.'+f+'\\right|_{'+x+'='+v+'}','Thanh dọc ghi điều kiện thay biến, không tự tính kết quả.','the so thay gia tri evaluate'),
  form('log','Logarit theo cơ số',[['Cơ số','2'],['Biểu thức','8']],([a,x])=>'\\log_{'+a+'}\\!\\left('+x+'\\right)','Cơ số dương, khác 1; biểu thức trong logarit phải dương.','log ln logarithm'),
  form('trig','Hàm lượng giác',[chooseMap('Hàm',[['sin','\\sin'],['cos','\\cos'],['tan','\\tan'],['cot','\\cot']]),['Góc hoặc biểu thức','\\frac{\\pi}{3}']],([f,x])=>f+'\\!\\left('+x+'\\right)','Dùng ^\\circ cho độ hoặc nhập π để dùng radian.','sin cos tan cot goc radian'),
  form('trig-sol','Họ nghiệm lượng giác',[['Phương trình','\\sin x=\\sin\\alpha'],['Họ thứ nhất','x=\\alpha+2k\\pi'],['Họ thứ hai','x=\\pi-\\alpha+2k\\pi'],['Chỉ số','k\\in\\mathbb{Z}']],([a,b,c,k])=>a+'\\iff \\left['+env('aligned',b+rowBreak+c)+'\\right.\\quad ('+k+')','Ví dụ hai họ nghiệm của phương trình sin; sửa công thức khi đổi sang cos hoặc tan.','nghiem luong giac'),
  form('sequence','Dãy số · Truy hồi',[['Điều kiện đầu','u_1=3'],['Công thức truy hồi','u_{n+1}=u_n+2'],['Chỉ số áp dụng','n\\ge 1']],([a,b,n])=>cases([a+',',b+', & '+n]),'Ghi rõ số hạng đầu và miền chỉ số của công thức.','day so truy hoi'),
  form('ap','Cấp số cộng',[['Số hạng đầu','u_1'],['Công sai','d'],['Chỉ số','n']],([a,d,n])=>'u_{'+n+'}='+a+'+('+n+'-1)'+d,'Mẫu số hạng tổng quát, không tính giá trị tự động.','cap so cong csc cong sai'),
  form('gp','Cấp số nhân',[['Số hạng đầu','u_1'],['Công bội','q'],['Chỉ số','n']],([a,q,n])=>'u_{'+n+'}='+a+'\\cdot \\left('+q+'\\right)^{'+n+'-1}','Dùng ngoặc quanh công bội, kể cả khi công bội âm.','cap so nhan csn cong boi'),
 ]},
 {label:'Giới hạn · Đạo hàm · Tích phân',items:[
  form('limit','Giới hạn hàm số',[['Biến','x'],['Điểm tiến đến','0'],chooseMap('Hướng tiếp cận',[['Hai phía',''],['Bên phải','+'],['Bên trái','-']]),['Biểu thức','\\frac{\\sin x}{x}']],([x,a,d,f])=>'\\lim_{'+x+'\\to '+(d&&!a.includes('\\infty')?'{'+a+'}^{'+d+'}':a)+'} '+f,'Có thể nhập ∞ hoặc −∞. Với vô cực, chọn hai phía để không gắn chỉ số một phía.','limit gioi han mot phia tiem can'),
  form('seq-limit','Giới hạn dãy số',[['Chỉ số','n'],['Số hạng tổng quát','\\frac{1}{n}']],([n,f])=>'\\lim_{'+n+'\\to\\infty} '+f,'Mẫu chỉ số tiến đến dương vô cực.','day gioi han lim vo cuc'),
  form('derivative','Đạo hàm · Đạo hàm cấp cao',[['Biểu thức','x^3-2x'],['Biến lấy đạo hàm','x'],['Cấp (1, 2, …)','1']],([f,x,n])=>{
    if(!/^[1-9][0-9]{0,2}$/.test(n))throw Error('Cấp đạo hàm cần là số nguyên dương (1–999).');
    return '\\frac{\\mathrm d'+(n==='1'?'':'^{'+n+'}')+'}{\\mathrm d '+x+(n==='1'?'':'^{'+n+'}')+'}\\left('+f+'\\right)';
  },'Cấp 1 viết d/dx; cấp cao viết số mũ ở tử và mẫu.','dao ham prime vi phan'),
  form('tangent','Phương trình tiếp tuyến',[['Tên hàm','f'],['Hoành độ tiếp điểm','x_0'],['Biến','x']],([f,a,x])=>'y='+f+"'("+a+')('+x+'-'+a+')+'+f+'('+a+')','Dạng hệ số góc: thay x₀ và các giá trị hàm sau khi tính.','tiep tuyen he so goc'),
  form('indefinite','Nguyên hàm',[['Hàm dưới dấu tích phân','2x'],['Biến','x'],['Một nguyên hàm (có thể để trống)','x^2']],([f,x,F])=>'\\int '+f+'\\,\\mathrm d'+x+(F?'='+F+'+C':''),'Nếu điền kết quả, mẫu thêm hằng số +C.','nguyen ham tich phan bat dinh'),
  form('integral','Tích phân xác định',[['Cận dưới','0'],['Cận trên','1'],['Hàm dưới dấu tích phân','x^2'],['Biến','x']],([a,b,f,x])=>'\\int_{'+a+'}^{'+b+'} '+f+'\\,\\mathrm d'+x,'Nhập riêng các cận, biểu thức và biến.','tich phan co can'),
  form('area','Diện tích giữa hai đồ thị',[['Cận dưới','a'],['Cận trên','b'],['Hàm thứ nhất','f(x)'],['Hàm thứ hai','g(x)'],['Biến','x']],([a,b,f,g,x])=>'S=\\int_{'+a+'}^{'+b+'}\\left|'+f+'-\\left('+g+'\\right)\\right|\\,\\mathrm d'+x,'Dùng trị tuyệt đối của hiệu để không cần giả thiết đường nào nằm trên.','dien tich hinh phang'),
  form('sum-product','Tổng · Tích nhiều số hạng',[chooseMap('Toán tử',[['Tổng ∑','\\sum'],['Tích ∏','\\prod']]),['Chỉ số bắt đầu','k=1'],['Cận trên','n'],['Số hạng','k^2']],([op,a,b,f])=>op+'_{'+a+'}^{'+b+'} '+f,'Dùng k=1, n=0… ở ô chỉ số bắt đầu.','sigma pi tong tich'),
 ]},
 {label:'Hình học · Vectơ · Tọa độ',items:[
  form('angle','Góc · Độ · Tam giác',[['Ba điểm theo thứ tự','ABC'],['Số đo (có thể để trống)','60']],([a,d])=>'\\widehat{'+a+'}'+(d?'='+d+'^{\\circ}':''),'Đỉnh góc là chữ ở giữa; bỏ trống số đo để chỉ lấy ký hiệu.','goc do tam giac hinh phang'),
  form('geometric-relation','Song song · Vuông góc',[['Đối tượng thứ nhất','AB'],['Đối tượng thứ hai','(SCD)'],chooseMap('Quan hệ',[['Vuông góc','\\perp'],['Song song','\\parallel'],['Bằng nhau','='],['Đồng dạng','\\sim']])],([a,b,k])=>a+' '+k+' '+b,'Có thể nhập đường, mặt phẳng hoặc hai tam giác.','song song vuong goc dong dang'),
  form('point','Tọa độ điểm Oxy · Oxyz',[['Tên điểm','M'],['Hoành độ','1'],['Tung độ','-2'],['Cao độ (trống nếu Oxy)','3']],([a,x,y,z])=>a+'\\left('+[x,y,...(z?[z]:[])].join(';\\,')+'\\right)','Để trống cao độ nếu viết điểm trong mặt phẳng.','toa do diem oxy oxyz'),
  form('vector','Vectơ và tọa độ vectơ',[['Tên vectơ hoặc hai đầu mút','AB'],['Thành phần thứ nhất (có thể để trống)','2'],['Thành phần thứ hai (có thể để trống)','-1'],['Thành phần thứ ba (có thể để trống)','3']],([a,x,y,z])=>{
   if((x||y||z)&&!(x&&y))throw Error('Điền ít nhất hai thành phần đầu, hoặc bỏ trống tất cả để chỉ lấy ký hiệu.');
   return '\\overrightarrow{'+a+'}'+(x?'=\\left('+[x,y,...(z?[z]:[])].join(';\\,')+'\\right)':'');
  },'Có thể bỏ trống cả ba thành phần để chỉ lấy ký hiệu vectơ.','vector vecto toa do'),
  form('dot','Tích vô hướng · Góc giữa hai vectơ',[['Vectơ thứ nhất','u'],['Vectơ thứ hai','v']],([u,v])=>{
   const a='\\vec{'+u+'}',b='\\vec{'+v+'}';
   return a+'\\cdot '+b+'=\\lVert'+a+'\\rVert\\,\\lVert'+b+'\\rVert\\cos\\!\\left('+a+','+b+'\\right)';
  },'Dùng công thức liên hệ tích vô hướng, độ dài và góc.','tich vo huong do dai goc'),
  form('distance','Khoảng cách hai điểm Oxy/Oxyz',[['Tên đoạn','AB'],['Hiệu hoành độ','x_B-x_A'],['Hiệu tung độ','y_B-y_A'],['Hiệu cao độ (trống nếu Oxy)','z_B-z_A']],([a,x,y,z])=>a+'=\\sqrt{'+[x,y,...(z?[z]:[])].map(t=>'('+t+')^2').join('+')+'}','Nhập các hiệu tọa độ tương ứng.','khoang cach do dai'),
  form('line-param','Đường thẳng tham số',[['Vế phải của x','1+2t'],['Vế phải của y','-2+t'],['Vế phải của z (có thể để trống)','3-t'],['Tham số','t\\in\\mathbb R']],([x,y,z,t])=>cases(['x='+x+',','y='+y+(z?',':''),...(z?['z='+z]:[])])+'\\quad ('+t+')','Dùng hai dòng trong Oxy và ba dòng trong Oxyz.','duong thang tham so pt'),
  form('plane','Phương trình mặt phẳng',[['Tên mặt phẳng','(P)'],['Vế trái','2x-y+3z-4'],['Vế phải','0']],([p,a,b])=>p+'\\colon '+a+'='+b,'Nhập vế trái của dạng tổng quát và tên mặt phẳng.','phuong trinh mat phang oxyz'),
  form('sphere','Mặt cầu · Đường tròn',[['Tâm theo x','1'],['Tâm theo y','-2'],['Tâm theo z (trống nếu đường tròn)','0'],['Bán kính','3']],([a,b,c,r])=>{
   const sq=(name,v)=>v==='0'?name+'^2':'\\left('+name+(v.startsWith('-')?'+'+v.slice(1):'-'+(v.match(/^[a-zA-Z0-9_.]+$/)?v:'('+v+')'))+'\\right)^2';
   return [sq('x',a),sq('y',b),...(c?[sq('z',c)]:[])].join('+')+'='+(/^\d{1,6}$/.test(r)?Number(r)**2:'('+r+')^2');
  },'Nhập tâm và bán kính; để trống tọa độ z nếu viết đường tròn.','mat cau duong tron ban kinh'),
 ]},
 {label:'Tổ hợp · Xác suất · Thống kê',items:[
  form('combinatorics','Hoán vị · Chỉnh hợp · Tổ hợp',[chooseMap('Kiểu ký hiệu',[['Tổ hợp C','C'],['Chỉnh hợp A','A'],['Hoán vị P','P'],['Hệ số nhị thức','binom']]),['n','8'],['k (không dùng với hoán vị)','3']],([s,n,k])=>s==='P'?'P_{'+n+'}':s==='binom'?'\\binom{'+n+'}{'+k+'}':s+'_{'+n+'}^{'+k+'}','Chọn C, A, P theo cách viết thông dụng trong SGK.','to hop chinh hop hoan vi binom'),
  form('binomial','Nhị thức Newton',[['Số hạng thứ nhất','a'],['Số hạng thứ hai','b'],['Số mũ','n']],([a,b,n])=>'\\left('+a+'+'+b+'\\right)^{'+n+'}=\\sum_{k=0}^{'+n+'}\\binom{'+n+'}{k}\\left('+a+'\\right)^{'+n+'-k}\\left('+b+'\\right)^k','Mẫu công thức khai triển, với số mũ nguyên không âm.','nhi thuc newton khai trien'),
  form('events','Biến cố · Phép toán tập hợp',[['Biến cố A','A'],['Biến cố B','B'],chooseMap('Dạng',[['Giao (đồng thời)','\\cap'],['Hợp (ít nhất một)','\\cup'],['Biến cố đối của A','opposite']])],([a,b,k])=>'P\\!\\left('+(k==='opposite'?tex('overline',a):a+' '+k+' '+b)+'\\right)','Ký hiệu xác suất của giao, hợp hoặc biến cố đối; không tính tự động.','bien co doi giao hop xs'),
  form('equiprobability','Xác suất cổ điển (đồng khả năng)',[['Biến cố','A'],['Không gian mẫu','\\Omega']],([a,w])=>'P('+a+')=\\frac{n('+a+')}{n('+w+')}','Công thức áp dụng khi các kết quả sơ cấp hữu hạn và đồng khả năng.','xac suat co dien dem'),
  form('conditional','Xác suất có điều kiện',[['Biến cố cần tính','A'],['Biến cố đã biết','B']],([a,b])=>'P\\!\\left('+a+'\\mid '+b+'\\right)=\\frac{P('+a+'\\cap '+b+')}{P('+b+')}','Công thức dùng khi xác suất của biến cố đã biết lớn hơn 0.','xac suat co dieu kien'),
  form('bayes','Công thức Bayes',[['Biến cố cần tính','A'],['Bằng chứng','B']],([a,b])=>'P\\!\\left('+a+'\\mid '+b+'\\right)=\\frac{P('+b+'\\mid '+a+')P('+a+')}{P('+b+')}','Đổi vai trò A, B cẩn thận; mẫu số phải khác 0.','bayes xac suat toan phan'),
  form('mean','Trung bình có trọng số',[['Ký hiệu giá trị','x'],['Ký hiệu tần số','n'],['Số nhóm','k']],([x,n,k])=>'\\overline{'+x+'}=\\frac{\\sum_{i=1}^{'+k+'}'+n+'_i '+x+'_i}{\\sum_{i=1}^{'+k+'}'+n+'_i}','Với dữ liệu ghép nhóm, dùng giá trị đại diện của nhóm.','trung binh tan so thong ke'),
  form('quartiles','Tứ phân vị · Khoảng tứ phân vị',[['Tứ phân vị thứ nhất','18'],['Trung vị','22'],['Tứ phân vị thứ ba','27']],([a,b,c])=>'Q_1='+a+',\\quad Q_2='+b+',\\quad Q_3='+c+',\\qquad \\Delta_Q=Q_3-Q_1','Điền ba giá trị đã tính; mẫu ghi thêm công thức khoảng tứ phân vị.','tu phan vi trung vi iqr'),
  form('variance','Phương sai · Độ lệch chuẩn',[['Ký hiệu đại lượng','x'],['Ký hiệu tần số','n'],['Số nhóm','k']],([x,n,k])=>'s^2=\\frac{\\sum_{i=1}^{'+k+'}'+n+'_i\\left('+x+'_i-\\overline{'+x+'}\\right)^2}{\\sum_{i=1}^{'+k+'}'+n+'_i},\\qquad s=\\sqrt{s^2}','Mẫu mô tả dữ liệu theo SGK, với mẫu số là tổng tần số.','phuong sai do lech chuan'),
 ]},
 {label:'Bảng · Trình bày lời giải',items:[
  old('table','Bảng chữ và số','Mỗi dòng là một hàng; dùng dấu chấm phẩy để ngăn các ô. Ô trong bảng nhận chữ thường.','bang du lieu tabular',false),
  form('frequency','Bảng giá trị và tần số',[['Giá trị hoặc đại diện nhóm (ngăn bằng ;)','0;1;2;3'],['Tần số tương ứng (ngăn bằng ;)','2;5;8;5']],([a,b])=>{
    const x=a.split(';').map(s=>s.trim()),n=b.split(';').map(s=>s.trim());
    if(x.length!==n.length||x.some(s=>!s)||n.some(s=>!s))throw Error('Số giá trị và số tần số cần bằng nhau; không để trống một ô.');
    if(x.length>12)throw Error('Nên dùng tối đa 12 cột số để bảng dễ đọc.');
    return '\\begin{array}{c|'+('c'.repeat(x.length))+'}\n    x_i & '+x.join(' & ')+rowBreak+'\\hline\n    n_i & '+n.join(' & ')+'\n  \\end{array}';
  },'Hai dòng phải có cùng số cột. Với bảng ghép nhóm, nhập các giá trị đại diện nếu cần.','bang tan so tan suat thong ke'),
  old('list','Các bước đánh số','Mỗi dòng là một bước; ChdTex tự tạo danh sách đánh số.','liet ke enumerate buoc',false),
  form('boxed','Đóng khung kết quả',[['Biểu thức hoặc đáp số','x=2']],([a])=>tex('boxed',a),'Dùng cho một đáp số hoặc một công thức ngắn.','dong khung dap so ket luan'),
 ]}
];

export const recipes=new Map(recipeGroups.flatMap(group=>group.items.map(item=>[item.id,item])));
export function buildMathRecipe(id,input){
 const item=recipes.get(id);
 if(!item)return '';
 const clean=item.fields.map((f,i)=>{
  const raw=String(input?.[i]??f.value).trim();
  if(f.options)return f.options.some(([value])=>value===raw)?raw:f.value;
  return item.plain?raw:normalizeMath(raw);
 });
 if(item.direct)return item.direct(clean);
 // Preserve explicit empty values for fields marked optional. Other blanks make no preview.
 if(clean.some((v,i)=>!v&&!item.fields[i].options&&!/có thể để trống|trống nếu|không dùng/.test(item.fields[i].label)))return '';
 return math(item.body(clean));
}
