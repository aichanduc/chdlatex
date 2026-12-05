import {samples, chdExam, snippet} from './samples.mjs';
import {backup,restore,LIMIT} from './project.mjs';
export const starters=[
 {id:'std-exam',kind:'project',name:'Đề ôn tập Toán 12',description:'Trắc nghiệm, đúng/sai, trả lời ngắn và đồ thị TikZ.',value:backup({'main.tex':samples.exam,'chdexam.sty':chdExam},'main.tex')},
 {id:'std-lesson',kind:'project',name:'Bài giảng ngắn',description:'Diễn giải đồ thị và đạo hàm.',value:backup({'main.tex':samples.basic,'chdexam.sty':chdExam},'main.tex')},
 {id:'std-blank',kind:'project',name:'Trang LaTeX trắng',description:'Khổ A4, lề thoáng, hỗ trợ tiếng Việt T5.',value:backup({'main.tex':samples.blank,'chdexam.sty':chdExam},'main.tex')},
 ...Object.entries(snippet).map(([id,value])=>({id:'std-'+id,kind:'snippet',name:{mc:'Câu trắc nghiệm',tf:'Câu đúng / sai',short:'Câu trả lời ngắn',tikz:'Đồ thị parabol TikZ'}[id],description:'Chèn vào tệp chính.',value}))
];
export function readShelf(raw) {
 if(typeof raw!=='string'||raw.length>LIMIT*2)throw Error('Thư viện quá lớn.');
 const parsed=JSON.parse(raw);
 if(parsed?.schema!==1||!Array.isArray(parsed.items)||parsed.items.length>80)throw Error('Sai định dạng thư viện.');
 return parsed.items.map(e=>{
  if(!e||typeof e.name!=='string'||!e.name.trim()||e.name.length>100||typeof e.value!=='string'||!['project','snippet'].includes(e.kind))throw Error('Một mục trong thư viện không đúng định dạng.');
  if(e.kind==='project')restore(e.value);else if(e.value.length>120000)throw Error('Đoạn mã quá lớn.');
  return {id:crypto.randomUUID(),name:e.name,kind:e.kind,description:'Mục cá nhân',value:e.value};
 });
}
