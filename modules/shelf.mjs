import {LIMIT,backup,restore} from './project.mjs';
import {libraryProjects,librarySnippets} from './latex-library.mjs?v=0.4.1';
import {prepareLatex,MAIN3_EXAMPLE} from './latex-input.mjs?v=0.5.1';
import {mainTemplates} from './main-templates.mjs';
const main3Code=prepareLatex(MAIN3_EXAMPLE,{profile:'main3',packages:['tkz-linknodes']}).source;
export const starters=[
 ...mainTemplates.map(({id,name,category,description,filename,code})=>({
  id:'std-main-'+id,kind:'project',name,category,description,filename,preview:'template-previews/'+id+'.webp',code,value:backup({'main.tex':code},'main.tex')
 })),
 {id:'std-p-main3-full',kind:'project',name:'MAIN3 · Preamble đầy đủ',description:'Lớp book A4, bảng biến thiên, MathRSFS, FontAwesome, TikZ 3D và các thư viện PGFPlots.',code:main3Code,value:backup({'main.tex':main3Code},'main.tex')},
 ...libraryProjects.map(([id,name,description,code])=>({id:'std-p-'+id,kind:'project',name,description,code,value:backup({'main.tex':code},'main.tex')})),
 ...librarySnippets.map(([id,name,description,value])=>({id:'std-s-'+id,kind:'snippet',name,description,value}))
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
