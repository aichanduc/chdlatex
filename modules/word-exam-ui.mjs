import {readWordExam} from './word-exam.mjs?v=0.8.0';
const names={MC:'4 lựa chọn',TF:'Đúng/sai',SA:'Đáp số',TL:'Tự luận',GROUP:'Câu chùm',MATCH:'Ghép nối'};
export function mountWordExam(root,{onOpen,onTex,onZip,onTemplate}){
 const $=q=>root.querySelector(q), file=$('#wordExamPick'), area=$('#wordExamCode'), result=$('#wordExamResult'), status=$('#wordExamStatus'), warnings=$('#wordExamWarnings'), open=$('#wordExamOpen');
 let job=0,current=null;
 $('#wordExamTemplate').onclick=()=>onTemplate(starterWordParts());
 file.onchange=async()=>{
  const doc=file.files[0];if(!doc)return;
  file.value='';const id=++job;
  result.hidden=true;current=null;area.value='';warnings.replaceChildren();status.textContent='Đang đọc đề Word trên thiết bị…';
  try{
   const exam=await readWordExam(doc);if(id!==job)return;
   current=exam;area.value=exam.tex;result.hidden=false;
   const notes=Object.entries(exam.counts).filter(([,n])=>n).map(([k,n])=>n+' '+names[k]);
   status.textContent=notes.join(' · ')+' | '+exam.math+' công thức Word Equation · '+Object.keys(exam.assets).length+' ảnh';
   for(const w of exam.warnings){
    const el=document.createElement('li');el.textContent=w;warnings.append(el);
   }
   $('#wordExamReview').hidden=!exam.warnings.length;
   $('#wordExamZip').hidden=!Object.keys(exam.assets).length;
  }catch(e){if(id===job)status.textContent=e.message}
 };
 open.onclick=async()=>{
  if(!current||!area.value.trim())return;
  open.disabled=true;
  try{await onOpen(area.value,current.assets)}catch(e){status.textContent=e.message}finally{open.disabled=false}
 };
 $('#wordExamTex').onclick=()=>{if(current&&area.value.trim())onTex(area.value)};
 $('#wordExamZip').onclick=()=>{if(current&&area.value.trim())onZip(area.value,current.assets)};
}

// Public starter built from original short examples; never includes the user's upload.
export const starterWordParts=()=>{
 const lines=['[HƯỚNG DẪN]','Giữ các nhãn Câu, Đáp án, Lời giải. Nhập công thức bằng Insert → Equation.','[HẾT HƯỚNG DẪN]',
  'PHẦN I. Trắc nghiệm','Câu 1. [MC] Một hình vuông có 4 cạnh bằng nhau. Hình đó có bao nhiêu đỉnh?','A. 2','B. 3','C. 4','D. 5','Đáp án: C','Lời giải: Hình vuông có 4 đỉnh.',
  'PHẦN II. Đúng/sai','Câu 2. [TF] Xét các phát biểu.','a) Số 8 là số chẵn.','b) Số 8 là số lẻ.','c) Số 8 chia hết cho 4.','d) Số 8 chia hết cho 3.','Đáp án: ĐSĐS',
  'PHẦN III. Trả lời ngắn','Câu 3. [SA] Tính tổng 6 + 5.','Đáp án: 11',
  'PHẦN IV. Tự luận, câu chùm, ghép nối','Câu 4. Cho một hình chữ nhật có chiều dài 5 cm và rộng 2 cm.',
  'Câu 4.1. [SA] Tính chu vi theo cm.','Đáp án: 14','Câu 4.2. [TL] Giải thích cách tính diện tích.','Lời giải: Nhân chiều dài với chiều rộng.',
  'Câu 5. [MATCH] Ghép hình với số cạnh.','Cột A:','1. Tam giác','2. Hình vuông','Cột B:','A. 4 cạnh','B. 3 cạnh','C. 6 cạnh','Đáp án: 1-B, 2-A'];
 const safe=s=>s.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
 return {
  '[Content_Types].xml':'<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
  '_rels/.rels':'<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
  'word/document.xml':'<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'+lines.map(line=>'<w:p><w:r><w:t>'+safe(line)+'</w:t></w:r></w:p>').join('')+'<w:sectPr/></w:body></w:document>'
 };
};
