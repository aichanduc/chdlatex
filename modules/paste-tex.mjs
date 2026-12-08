// A deliberately small, local prose-to-LaTeX converter, not an HTML or
// full Markdown parser. Each source line yields exactly one TeX line.
const t=String.raw;
const symbols={
 '\\':t`\textbackslash{}`, '{':t`\{`, '}':t`\}`, '$':t`\$`, '&':t`\&`,
 '%':t`\%`, '#':t`\#`, '_':t`\_`, '^':t`\textasciicircum{}`, '~':t`\textasciitilde{}`,
 '<':t`\textless{}`, '>':t`\textgreater{}`, '|':t`\textbar{}`
};
const escapeText=s=>s.replace(/[\\{}$&%#_^~<>|]/g,c=>symbols[c]);
const listRE=/^ {0,3}(?:(\d{1,4})[.)]|([-+*]))[ \t]+(\S.*)$/;
const headingRE=/^ {0,3}(#{1,6})[ \t]+(.+)$/;
const spaces=s=>s.replace(/&(?:nbsp|#0*160|#0*32|#x0*(?:a0|20));/gi,' ').replace(/\u00a0/g,' ');
// Remove an extra Markdown escape only at these two common copy/paste
// artifacts. Do not touch TeX line breaks, identifiers or other escapes.
const math=s=>s.replace(/(?<!\\)\\_(?=\{)/g,'_').replace(/(?<!\\)\\\\%(?=\s*$)/g,()=>t`\%`);
const inlineTokens=/(?<!`)(`{1,3})(?!`)([^\n]+?)\1(?!`)|(?<!\\)\$\$((?:\\.|[^$\\])+)\$\$|(?<![\\$])\$(?!\s)((?:\\.|[^$\\])+?)(?<!\s)\$(?!\$)|\\\(((?:\\(?!\)).|[^\\])+?)\\\)|\\\[((?:\\(?!\]).|[^\\])+?)\\\]|(?<!\\)\*\*/g;
function inline(s,{strong=true}={}){
 const tokens=[...s.matchAll(inlineTokens)];
 const boldCount=strong?tokens.filter(m=>m[0]==='**').length:0;
 let out='',last=0,bold=0;
 for(const m of tokens){
  out+=escapeText(s.slice(last,m.index));
  if(m[0]==='**'){
   if(bold+1===boldCount&&boldCount%2===1)out+='**';
   else if(strong)out+=(bold%2)?'}':t`\textbf{`;
   else out+='**';
   bold++;
  }else if(m[1])out+=t`\texttt{`+escapeText(m[2])+'}';
  else if(m[3]!==undefined||m[6]!==undefined)out+=t`\[`+math(m[3]??m[6])+t`\]`;
  else out+='$'+math(m[4]??m[5])+'$';
  last=m.index+m[0].length;
 }
 return out+escapeText(s.slice(last));
}

export function looksLikeMarkdown(source){
 let signal=false, extra=false;
 for(const line of source.split('\n')){
  const clean=spaces(line);
  // Recognize visible formatting only outside a math/code span. Do not
  // reinterpret TeX content just because it contains an asterisk or number.
  const raw=clean.replace(inlineTokens,(m)=>m==='**'?m:' ');
  if(/\\[a-zA-Z@]+|^\s*%/.test(raw))return false;
  if(headingRE.test(raw)||/^ {0,3}(?:\d{1,4}[.)]|[-+*])[ \t]+\S/.test(raw))signal=true;
  if(/\*\*[^*]+\*\*/.test(raw)||/^`[^\n]+`$/.test(clean.trim()))extra=true;
 }
 return extra || (signal&&/^(?: {0,3}#{1,6}[ \t]+| {0,3}(?:\d{1,4}[.)]|[-+*])[ \t]+).+/m.test(source));
}

export function proseToTex(source){
 const lines=source.split('\n').map(spaces);
 const out=[];
 let list=null;
 const close=()=>{
  if(list){out[out.length-1]+=t` \end{`+list+'}';list=null}
 };
 for(const line of lines){
  const item=listRE.exec(line);
  if(item){
   const env=item[1]?'enumerate':'itemize';
   let prefix='';
   if(list!==env){
    close();list=env;prefix=t`\begin{`+env+'} ';
    const start=Number(item[1]);
    if(start>1)prefix+=t`\setcounter{enumi}{`+(start-1)+'} ';
   }
   out.push(prefix+t`\item `+inline(item[3]));
  }else{
   close();
   const h=headingRE.exec(line);
   const command=h?.[1].length===1?'section':h?.[1].length===2?'subsection':'subsubsection';
   out.push(h?'\\'+command+'*{'+inline(h[2])+'}':inline(line));
  }
 }
 close();
 return out.join('\n');
}
