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

// Recognize code fences before looking for TeX document markers.
function codeFences(lines){
 const spans=new Map();let open=null;
 for(let i=0;i<lines.length;i++){
  const m=/^[ \t]*(`{3,}|~{3,})[ \t]*([^\r\n]*?)\s*$/.exec(lines[i]);
  if(!m)continue;
  if(!open)open={start:i,char:m[1][0],size:m[1].length,lang:m[2].toLowerCase()};
  else if(m[1][0]===open.char&&m[1].length>=open.size&&!m[2]){
   spans.set(open.start,{end:i,lang:open.lang,closed:true});open=null;
  }
 }
 if(open)spans.set(open.start,{end:lines.length-1,lang:open.lang,closed:false});
 return spans;
}
export function maskFencedCode(source){
 const lines=source.split('\n');
 for(const [start,{end}] of codeFences(lines))
  for(let i=start;i<=end;i++)lines[i]=lines[i].replace(/[^\r]/g,' ');
 return lines.join('\n');
}
const topMath=/^\\begin\{((?:equation|align|gather|multline|flalign)\*?)\}/;
const mathOnly=/^\\begin\{(aligned|gathered|cases|[pbBvV]?matrix|split)\}/;
const nonMath=/\\(?:documentclass|documentstyle|usepackage|RequirePackage|input|include|includegraphics|def|newcommand|renewcommand|catcode|write|openout|csname)\b|\\(?:begin|end)\{(?!(?:(?:equation|align|gather|multline|flalign)\*?|aligned|gathered|cases|[pbBvV]?matrix|split|array)\})/;
function fencedMath(lines,lang){
 if(!['math','latex','tex'].includes(lang))return null;
 let lo=0,hi=lines.length-1;
 while(lo<=hi&&!lines[lo].trim())lo++;
 while(hi>=lo&&!lines[hi].trim())hi--;
 if(lo>hi)return null;
 const body=lines.slice(lo,hi+1), joined=body.join('\n').trim();
 if(nonMath.test(joined))return null;
 const outer=topMath.exec(joined);
 if(outer)return joined.endsWith(t`\end{`+outer[1]+'}')?{lines,prefix:'',suffix:''}:null;
 const left=joined.startsWith(t`\[`)?t`\[`:joined.startsWith('$$')?'$$':joined.startsWith(t`\(`)?t`\(`:joined.startsWith('$')?'$':'';
 const right=left===t`\[`?t`\]`:left===t`\(`?t`\)`:left;
 if(left){
  if(joined.length<=left.length+right.length||!joined.endsWith(right))return null;
  const interior=joined.slice(left.length,-right.length);
  if(/(?<!\\)\$|\\[\[\]()]/.test(interior))return null;
  body[0]=body[0].trimStart().slice(left.length);
  body[body.length-1]=body.at(-1).trimEnd().slice(0,-right.length);
 }else{
  if(/(?<!\\)\$/.test(joined))return null;
  if(lang!=='math'&&!mathOnly.test(joined)&&!/[=^_]|\\(?:d?frac|tfrac|sqrt|sum|int|lim|sin|cos|tan|log|alpha|beta|pi|infty|vec|hat|cdot|leq|geq)\b/.test(joined))return null;
 }
 // TeX forbids blank paragraphs inside math. A comment preserves the line map.
 return {lines:[...lines.slice(0,lo),...body,...lines.slice(hi+1)].map(x=>x.trim()?x:'%'),prefix:t`\[`,suffix:t`\]`};
}
function literalCode(line){
 const indent=/^[ \t]*/.exec(line)[0];
 return t`\noindent\texttt{\strut `+Array.from(indent,c=>t`\ `.repeat(c==='\t'?4:1)).join('')+escapeText(line.slice(indent.length))+t`}\par`;
}
function displayBlocks(lines,fences){
 const spans=new Map();
 let start=-1, close='',native=false;
 for(let i=0;i<lines.length;i++){
  if(fences.has(i)){start=-1;close='';i=fences.get(i).end;continue}
  const token=spaces(lines[i]).trim();
  if(start>=0&&token===close){
   if(i>start+1)spans.set(start,{end:i,native});
   start=-1;close='';
  }else{
   const outer=topMath.exec(token);
   if(token===t`\[`||token==='$$'||(outer&&outer[0]===token)){
    start=i;native=!!outer;close=outer?t`\end{`+outer[1]+'}':token==='$$'?'$$':t`\]`;
   }
  }
 }
 return spans;
}

export function looksLikeMarkdown(source){
 let signal=false, extra=false;
 const lines=source.split('\n'),fences=codeFences(lines),spans=displayBlocks(lines,fences);
 for(let i=0;i<lines.length;i++){
  if(fences.has(i)){const f=fences.get(i);extra||=f.closed;i=f.end;continue}
  if(spans.has(i)){i=spans.get(i).end;continue}
  const clean=spaces(lines[i]);
  const raw=clean.replace(inlineTokens,(m)=>m==='**'?m:' ');
  if(/\\[a-zA-Z@]+|^\s*%/.test(raw))return false;
  if(headingRE.test(raw)||listRE.test(raw))signal=true;
  if(/\*\*[^*]+\*\*/.test(raw)||/^`[^\n]+`$/.test(clean.trim()))extra=true;
 }
 return extra||signal;
}

export function proseToTex(source){
 const lines=source.split('\n'),fences=codeFences(lines),spans=displayBlocks(lines,fences);
 const out=[];
 let list=null;
 const close=()=>{
  if(list){out[out.length-1]+=t` \end{`+list+'}';list=null}
 };
 for(let i=0;i<lines.length;i++){
  if(fences.has(i)||spans.has(i)){
   // An indented formula belongs to its current list item.
   if(!/^(?: {2,}|\t)/.test(lines[i]))close();
   if(fences.has(i)){
    const f=fences.get(i),body=lines.slice(i+1,f.end+(f.closed?0:1));
    const math=f.closed?fencedMath(body,f.lang):null;
    out.push(math?math.prefix:t`\par\smallskip`);
    for(const line of math?.lines??body)out.push(math?line:literalCode(line));
    if(f.closed)out.push(math?(math.suffix||''):t`\smallskip`);
    i=f.end;
   }else{
    const {end,native}=spans.get(i);
    out.push(native?lines[i]:t`\[`);
    for(let j=i+1;j<end;j++)out.push(lines[j].trim()?lines[j]:'%');
    out.push(native?lines[end]:t`\]`);
    i=end;
   }
   continue;
  }
  const line=spaces(lines[i]),item=listRE.exec(line);
  if(item){
   const env=item[1]?'enumerate':'itemize';
   let prefix='';
   if(list!==env){
    close();list=env;prefix=t`\begin{`+env+'} ';
    const start=Number(item[1]);
    if(start>1)prefix+=t`\setcounter{enumi}{`+(start-1)+'} ';
   }
   out.push(prefix+t`\item `+inline(item[3]));
  }else if(list&&/^\s*$/.test(line)){
   // Keep a list open across Markdown blank lines, but retain their line map.
   out.push('');
  }else if(list&&/^(?: {2,}|\t)/.test(line)){
   out.push(inline(line));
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
