import {parseExam} from './exam.mjs';
const texFile=(files,path)=>typeof files[path]==='string'&&Object.hasOwn(files,path)&&/\.tex$/i.test(path);
const visibleTex=source=>source.replace(/(^|[^\\])((?:\\\\)*)%[^\r\n]*/gu,'$1$2');
export function directBodies(files,main){
 if(!texFile(files,main))return [];
 const visible=visibleTex(files[main]);
 if(/\b(?:verbatim|lstlisting|minted)\b/.test(visible))return [];
 const prefix=main.slice(0,main.lastIndexOf('/')+1), matches=[];
 for(const m of visible.matchAll(/(?<!\\)\\(?:input|include)\s*\{([\w.\p{L}\p{N}/ -]{1,155})\}/gu)){
  const cleaned=m[1].trim().replace(/^\.\//,''), parts=cleaned.split('/');
  if(parts.some(p=>!p||p==='.'||p==='..'))continue;
  const target=prefix+cleaned+(/\.tex$/i.test(cleaned)?'':'.tex');
  if(target!==main&&texFile(files,target)&&parseExam(files[target]).questions.length)matches.push(target);
 }
 return matches;
}
export function questionSource(files,main,selected=''){
 if(selected&&texFile(files,selected))return selected;
 const source=texFile(files,main)?files[main]:'';
 if(!parseExam(source).questions.length){
  const matches=directBodies(files,main);
  if(matches.length===1)return matches[0];
 }
 return main;
}
export function variantProjectSupported(files,main,body){
 if(!texFile(files,main)||!texFile(files,body))return false;
 const refs=directBodies(files,main);
 if(body===main)return refs.length===0;
 return refs.length===1&&refs[0]===body&&!parseExam(files[main]).questions.length;
}
