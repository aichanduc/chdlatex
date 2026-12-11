// Explicit, manual export. No HTTP calls, localhost bridge, shell launcher,
// nor an executable in the ZIP. The user decides where to run their own TeX.
import {fileEntries, mergePackageFiles, packageDependencies} from './packs.mjs?v=0.8.4';
import {LIMIT, pathOK, zip} from './project.mjs';

export const DESKTOP_ENGINES = Object.freeze(['pdflatex', 'xelatex', 'lualatex']);
const enc = new TextEncoder();
const title = 'CHDTEX-HUONG-DAN-BIEN-DICH.txt';
const validExt = /\.(?:tex|sty|cls|cfg|def|fd|bib|pdf|png|jpe?g|eps|otf|ttf|enc|map|tfm|vf|pfb|txt|tikz|bst|bbx|cbx|lbx|svg|dat|csv)$/i;
const quote = s => "'" + s.replaceAll("'", "'\"'\"'") + "'";
const pathAllowed = p => pathOK(p) && p.split('/').every(s => !s.startsWith('.') &&
  !(/[<>|?*"]/.test(s) || /[. ]$/.test(s) || /^(?:CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(?:\.|$)/i.test(s)));

// Advisory for straightforward declarations only. The recipient's TeX
// installation and macro-generated dependencies cannot be inspected here.
export function inspectDesktopExamStyle(files,main){
 const base=main.slice(0,main.lastIndexOf('/')+1),names=new Set();
 for(const [path,value] of fileEntries(files)){
  if(typeof value!=='string'||!/\.(?:tex|sty|cls)$/i.test(path))continue;
  for(const dep of packageDependencies(value)){
   const name=dep.replace(/^\.\//,'');
   if(/(?:^|\/)ex_test$/.test(name))names.add(name+'.sty');
  }
 }
 const included=[],external=[];
 for(const dep of names)(Object.hasOwn(files,base+dep)?included:external).push(dep);
 return {included:included.sort(),external:external.sort()};
}

export function desktopInstructions(main, {engine='pdflatex', packIncluded=false,exam={included:[],external:[]}}={}) {
  if (!pathAllowed(main) || !/\.tex$/i.test(main)) throw new Error('Tệp chính không hợp lệ.');
  if (!DESKTOP_ENGINES.includes(engine)) throw new Error('Chọn pdfLaTeX, XeLaTeX hoặc LuaLaTeX.');
  const slash = main.lastIndexOf('/');
  const working = slash < 0 ? '' : main.slice(0,slash);
  const entry = main.slice(slash+1);
  const command = engine + ' -no-shell-escape -halt-on-error -file-line-error -interaction=nonstopmode ' + quote('./'+entry);
  return [
    'CHDTEX / BIÊN DỊCH BẰNG BỘ TEX TRÊN MÁY',
    '',
    'Tệp chính: ' + main,
    'Bộ biên dịch theo lựa chọn: ' + engine,
    packIncluded ? 'Bản ZIP có kèm các tệp từ kho gói riêng khi cần; không chia sẻ lại nếu chưa có quyền.' :
      'Bản ZIP không tự đính kèm kho gói riêng.',
    ...(exam.included.length?['Kèm trong ZIP (gói đề): '+exam.included.join(', ')]:[]),
    ...(exam.external.length?['Cần có trên máy, ZIP không chứa: '+exam.external.join(', ')]:[]),
    '',
    '1. Giải nén vào một thư mục mới. Giữ nguyên cấu trúc thư mục.',
    '2. Cài và kiểm tra bộ TeX và các gói cần thiết (MacTeX trên macOS, TeX Live hoặc MiKTeX tùy hệ điều hành).',
    '3. Chỉ biên dịch tệp do anh/chị tạo hoặc đã kiểm tra và tin cậy. TeX có thể đọc tệp mà tài khoản có quyền đọc, ngay cả khi đã tắt shell escape. Với tài liệu không tin cậy, đừng chạy trực tiếp trên máy.',
    '4. Mở đúng tệp chính trong trình soạn LaTeX, chọn đúng bộ biên dịch và không bật shell escape.',
    '',
    'HOẶC, với Terminal macOS / Linux:',
    'Chuyển đến thư mục vừa giải nén trước, rồi nhập từng dòng dưới đây:',
    '',
    working ? 'cd '+quote('./'+working)+' && '+command : command,
    '',
    'Nếu tài liệu dùng tham chiếu chéo, có thể chạy lại cùng lệnh khi được yêu cầu. PDF và nhật ký nằm cạnh tệp .tex.',
    'Nếu thiếu .sty hoặc font, cài từ bộ quản lý gói TeX đáng tin cậy hoặc thêm tệp đúng vào dự án rồi xuất lại ZIP. ChdTex không tự cài hay tự thực thi bất kỳ chương trình nào.',
    ''
  ].join('\n');
}

export function exportDesktopProject(project, main, {packageFiles, engine='pdflatex', personalIncluded=false}={}) {
  const projectEntries = fileEntries(project);
  if (!projectEntries.some(([path])=>path===main)) throw new Error('Không tìm thấy tệp chính trong dự án.');
  const files = mergePackageFiles(project, packageFiles, main);
  const seen = new Set(), dirs = new Set();
  let total = 0, count = 0;
  for (const [path, value] of Object.entries(files)) {
    if (!pathAllowed(path) || !validExt.test(path)) throw new Error('Loại hoặc tên tệp không được hỗ trợ khi xuất: '+path);
    if (typeof value !== 'string' && !(value instanceof Uint8Array) && !(value instanceof ArrayBuffer)) {
      throw new Error('Kiểu dữ liệu tệp không được hỗ trợ khi xuất.');
    }
    const portable = path.normalize('NFC').toLocaleLowerCase('en-US');
    if (seen.has(portable) || dirs.has(portable)) throw new Error('Hai đường dẫn bị trùng trên hệ điều hành: '+path);
    seen.add(portable);
    const parts = portable.split('/'); parts.pop();
    for (let i=1;i<=parts.length;i++) {
      const dir = parts.slice(0,i).join('/');
      if (seen.has(dir)) throw new Error('Một tên vừa là tệp vừa là thư mục: '+path);
      dirs.add(dir);
    }
    total += typeof value==='string' ? enc.encode(value).byteLength : value.byteLength;
    if (++count>120 || total>LIMIT) throw new Error('Dự án kèm kho gói vượt 120 tệp hoặc 30 MiB.');
  }

  let guidePath=title;
  for (let suffix=2;seen.has(guidePath.toLowerCase())||dirs.has(guidePath.toLowerCase());suffix++) {
    guidePath=title.replace('.txt','-'+suffix+'.txt');
  }
  const instructions=desktopInstructions(main,{engine,packIncluded:personalIncluded,exam:inspectDesktopExamStyle(files,main)});
  files[guidePath]=instructions;
  return {bytes:zip(files), filename:'ChdTex-du-an-TeX-tren-may.zip', instructions};
}
