import {looksLikeMarkdown,proseToTex,maskFencedCode} from './paste-tex.mjs?v=0.7.9';
// Shape standalone snippets into compile-time LaTeX without changing the editor.
// This is a small lexical helper, not macro expansion or a TeX parser.
const htmlNewlines = source => source.split('\n').length;
const hide = m => m.replace(/[^\r\n]/g, ' ');

function lexical(source) {
  return source.replace(/\\\\|\\%|%[^\r\n]*|\\verb\*?([^a-zA-Z \t\r\n]).*?(?:\1|(?=\r?$))/gm, m =>
    m[0] === '%' || m.startsWith('\\verb') ? hide(m) : m
  ).replace(/\\begin\s*\{(verbatim\*?|Verbatim|lstlisting|minted|comment)\}[\s\S]*?(?:\\end\s*\{\1\}|$)/g,hide);
}

const skipWhite = (s, at) => { while (at<s.length && /\s/.test(s[at]))at++; return at; };
function argument(s, at, start) {
  at=skipWhite(s,at);
  if(s[at]!==start) return -1;
  const end = start === '{' ? '}' : ']';
  let depth=1, groups=0;
  for(let i=at+1;i<s.length;i++){
    const ch=s[i];
    if(ch==='\\'){i++;continue}
    if(start==='[') {
      if(ch==='{') groups++;
      if(ch==='}') groups--;
      if(groups!==0) continue;
    }
    if(ch===start)depth++;
    if(ch===end && --depth===0)return i+1;
  }
  return -1;
}
function readPackageDeclarations(mask) {
  const used=new Set();
  for(const m of mask.matchAll(/(?<!\\)\\(?:usepackage|RequirePackage)\b/g)) {
    let at=skipWhite(mask,m.index+m[0].length);
    if(mask[at]==='[') at=skipWhite(mask,argument(mask,at,'['));
    const close=argument(mask,at,'{');
    if(close>=0) for(const name of mask.slice(at+1,close-1).split(',')) if(name.trim()) used.add(name.trim());
  }
  return used;
}

const examModeOptions=new Set(['dethi','loigiai','color','solcolor','book']);
const fallbackModeOptions=new Set(['dethi','loigiai','solutions']);
const isExamMode=mode=>mode==='dethi'||mode==='loigiai';
function optionParts(value){
  const parts=[];let start=0,depth=0;
  for(let i=0;i<value.length;i++){
    if(value[i]==='\\'){i++;continue}
    if(value[i]==='{')depth++;
    if(value[i]==='}')depth--;
    if(value[i]===','&&depth===0){parts.push(value.slice(start,i).trim());start=i+1}
  }
  return [...parts,value.slice(start).trim()].filter(Boolean);
}
function examTargets(list){
  return list.split(',').map(x=>x.trim()).filter(x=>/^(?:[A-Za-z0-9._-]+\/)*(?:ex_test|chdexam)$/.test(x));
}
const examBasename=path=>path.split('/').at(-1);
function selectedOption(pkg,mode){return examBasename(pkg)==='ex_test'?mode:mode==='loigiai'?'solutions':''}
export function rewriteExamMode(source,mode){
  if(!isExamMode(mode)||typeof source!=='string'||!/(?:ex_test|chdexam)/.test(source))return source;
  const mask=lexical(source);
  const boundary=markers(mask).beginAt;
  const preamble=boundary>=0?mask.slice(0,boundary):mask;
  const edits=[];
  for(const m of preamble.matchAll(/(?<!\\)\\(usepackage|RequirePackage|PassOptionsToPackage)\b/g)){
    const isPass=m[1]==='PassOptionsToPackage',from=skipWhite(mask,m.index+m[0].length);
    const endOpt=argument(mask,from,isPass?'{':'[');
    if(isPass&&endOpt<0)continue;
    const beginNames=skipWhite(mask,endOpt<0?from:endOpt),endNames=argument(mask,beginNames,'{');
    if(endNames<0||endNames>preamble.length)continue;
    const list=mask.slice(beginNames+1,endNames-1),targets=examTargets(list);
    if(!targets.length)continue;
    const hasOpts=endOpt>=0,raw=hasOpts?mask.slice(from+1,endOpt-1):'';
    const keep=optionParts(raw).filter(x=>!targets.some(k=>(examBasename(k)==='ex_test'?examModeOptions:fallbackModeOptions).has(x)));
    // A mixed package command retains its shared, non-mode options. Apply
    // the requested mode to just the exam package before the shared load.
    const multiple=list.includes(',');
    if(!multiple){
      const wanted=selectedOption(targets[0],mode);
      if(wanted)keep.push(wanted);
    }else{
      const prefixes=targets.map(k=>[k,selectedOption(k,mode)]).filter(([,wanted])=>wanted)
        .map(([k,wanted])=>'\\PassOptionsToPackage{'+wanted+'}{'+k+'}').join('');
      if(prefixes)edits.push([m.index,m.index,prefixes]);
    }
    const breaks=(raw.match(/\r?\n/g)||[]).join('');
    const open=isPass?'{':'[',close=isPass?'}':']';
    const options=keep.length||isPass?open+keep.join(',')+breaks+close:breaks;
    if(hasOpts||options)edits.push([from,hasOpts?endOpt:from,options]);
  }
  for(const [from,to,value] of edits.sort((a,b)=>b[0]-a[0]))source=source.slice(0,from)+value+source.slice(to);
  return source;
}

// Upgrade the exact standalone declaration we previously generated, never
// rewrite intentional mixed/custom package declarations or commented examples.
export function upgradeDemoExam(source){
 const mask=lexical(source),boundary=markers(mask).beginAt;
 const preamble=boundary>=0?mask.slice(0,boundary):mask;
 const active=readPackageDeclarations(preamble);
 if([...active].some(n=>examBasename(n)==='ex_test'))return null;
 const hits=[...preamble.matchAll(/(?<!\\)\\(usepackage|RequirePackage)[ \t]*(?:\[([^\]\r\n]*)\][ \t]*)?\{[ \t]*chdexam[ \t]*\}/g)];
 if(hits.length!==1||/\\PassOptionsToPackage\s*\{[^{}]*\}\s*\{[^{}]*\bchdexam\b/.test(preamble))return null;
 const [m]=hits,opts=optionParts(m[2]||'');
 if(opts.some(x=>!fallbackModeOptions.has(x)))return null;
 const mode=opts.some(x=>x==='solutions'||x==='loigiai')?'loigiai':'dethi';
 const insert='\\'+m[1]+'['+mode+']{ex_test}';
 return source.slice(0,m.index)+insert+source.slice(m.index+m[0].length);
}

function markers(mask) {
  let level=0, docClass=false, beginAt=-1, endAt=-1;
  for(let i=0;i<mask.length;i++){
    if(mask[i]==='\\'){
      if(level===0){
        const tail=mask.slice(i);
        if(/^\\(?:documentclass|documentstyle)\s*(?:\[|\{)/.test(tail)) docClass=true;
        if(beginAt<0&&/^\\begin\s*\{document\}/.test(tail)) beginAt=i;
        if(endAt<0&&/^\\end\s*\{document\}/.test(tail)) endAt=i;
      }
      i++;
    } else if(mask[i]==='{') level++;
    else if(mask[i]==='}' && level>0) level--;
  }
  return {docClass,beginAt,endAt};
}

const preambleWithOneArg=new Set(['usetikzlibrary','usepgfplotslibrary','pgfplotsset','tikzset','graphicspath','pagestyle','thispagestyle','title','author','date','geometry']);
const preambleWithTwoArgs=new Set(['PassOptionsToClass','PassOptionsToPackage','DeclareMathOperator','setlength','addtolength']);
const macros=new Set(['newcommand','renewcommand','providecommand','DeclareRobustCommand']);
function leadingPreamble(mask) {
  let end=0;
  for(let at=skipWhite(mask,0);at<mask.length;at=skipWhite(mask,end)){
    const command=/^\\([a-zA-Z]+)\*?/.exec(mask.slice(at));
    if(!command)break;
    const name=command[1];
    at+=command[0].length;
    let next=-1;
    if(name==='usepackage'||name==='RequirePackage'){
      const opts=argument(mask,at,'[');
      next=argument(mask,opts<0?at:opts,'{');
      if(next<0)break;
      const version=argument(mask,next,'[');
      if(version>=0)next=version;
    } else if(preambleWithOneArg.has(name)){
      next=argument(mask,at,'{');
    } else if(preambleWithTwoArgs.has(name)) {
      const first=argument(mask,at,'{');
      if(first>=0)next=argument(mask,first,'{');
    } else if(macros.has(name)||name==='def'){
      const token=/^\\(?:[A-Za-z@]+|.)(?:#\d)*/.exec(mask.slice(skipWhite(mask,at)));
      const first=token ? skipWhite(mask,at)+token[0].length : argument(mask,at,'{');
      if(first<0)break;
      const nargs=argument(mask,first,'[');
      const defaultArg=nargs>=0?argument(mask,nargs,'['):-1;
      next=argument(mask,defaultArg>=0?defaultArg:nargs>=0?nargs:first,'{');
    } else break;
    if(next<0)break;
    end=next;
  }
  if(!end)return 0;
  // Keep newline at the end of the declaration segment so the original body
  // starts on its original line; same-line declarations are split when needed.
  const eol=/^[ \t]*(?:%[^\r\n]*)?\r?\n/.exec(mask.slice(end));
  return end+(eol?.[0].length ?? 0);
}

function packageNames(packages) {
  if(packages==null)return new Set();
  const names=packages instanceof Map? [...packages.keys()]
    : Array.isArray(packages)||packages instanceof Set? [...packages] : Object.keys(packages);
  return new Set(names.filter(x=>typeof x==='string').map(path=>path.split('/').at(-1).replace(/\.sty$/i,'')));
}

function availableOrDeclared(name,used,declared,installed,missing){
  if(declared.has(name))return;
  if(installed.has(name))used.add(name);
  else missing.add(name);
}
function choosePackages(mask, declared, available, mode, requireOriginalExam) {
  const used = new Set();
  const missing = new Set();
  const tikz = mode==='tikz-commands'||mode==='tikzpicture'||
    /(?<!\\)\\(?:tikz|tikzset|usetikzlibrary)\b|\\begin\s*\{(?:tikzpicture|scope)\}/.test(mask);
  const graph = /\\(?:pgfplotsset|usepgfplotslibrary)\b|\\begin\s*\{(?:axis|semilogxaxis|semilogyaxis|loglogaxis|polaraxis)\}/.test(mask);
  const tkzTab = /\\tkzTab(?:Init|Var|Line|Val|Ima|Tan|Slope|VLine|Setup)\b/.test(mask);
  const tkzGeo = /\\tkz(?:DefPoint|DefPoints|DrawSegment|DrawSegments|DrawCircle|DrawPolygon|LabelPoints|MarkAngle|MarkRightAngle|DrawPoint|InterLL)\b/.test(mask);
  const exam = /\\begin\s*\{(?:ex|bt|vd)\}|\\(?:choiceTFt?|choice|True|shortans|loigiai|immini)\b/.test(mask);
  const explicitExam=[...declared].map(examBasename).some(p=>p==='ex_test'||p==='chdexam');
  if(exam && !explicitExam) {
    if(available.has('ex_test')||requireOriginalExam){
      used.add('ex_test');
      if(!available.has('ex_test'))missing.add('ex_test');
    }
    else if(available.has('chdexam')) used.add('chdexam');
    else missing.add('ex_test');
  }
  if(graph && !declared.has('pgfplots')) used.add('pgfplots');
  if(tkzGeo && !declared.has('tkz-euclide'))used.add('tkz-euclide');
  if(tkzTab && !declared.has('tkz-tab') && !declared.has('tkz-tab-vn')) {
    used.add(available.has('tkz-tab-vn')?'tkz-tab-vn':'tkz-tab');
  }
  if(/\\(?:slashbox|backslashbox)\b/.test(mask)&&!declared.has('slashbox')&&!declared.has('diagbox'))used.add(available.has('slashbox')?'slashbox':'diagbox');
  if(/\\(?:AddNode|LinkNodes)\b|\\begin\s*\{(?:NodesList|NodesListEnv)\}/.test(mask))availableOrDeclared('tkz-linknodes',used,declared,available,missing);
  if(/\\diagbox\b/.test(mask)&&!declared.has('diagbox'))used.add('diagbox');
  const core = ['amsmath','amssymb'];
  if(/\\mathscr\b/.test(mask))core.push('mathrsfs');
  if(tikz||graph||tkzTab||tkzGeo)core.push('tikz');
  else if(/\\(?:includegraphics|graphicspath)\b/.test(mask))core.push('graphicx');
  if(/\\(?:toprule|midrule|bottomrule)\b/.test(mask))core.push('booktabs');
  if(/\\multirow\b/.test(mask))core.push('multirow');
  // Snippets from exam projects may wrap a tabular inside a TikZ node.
  // Infer from actual commands rather than trusting package hints in comments.
  if(/\\(?:adjustbox|adjustimage)\b|\\begin\s*\{adjustbox\}/.test(mask))core.push('adjustbox');
  if(/\\(?:textcolor|colorbox|definecolor)\b/.test(mask)&&!tikz)core.push('xcolor');
  const fontenc=!['fontenc','vietnam','vntex','fontspec','ex_test'].some(p=>used.has(p)||[...declared].some(name=>examBasename(name)===p));
  return {core:core.filter(p=>!declared.has(p)),used:[...used],missing:[...missing],fontenc};
}
function chooseLibraries(mask) {
  const specs = [
    ['calc',/\(\$\s*\(|\b(?:let\s+\\p\d|\$[^\r\n]*?\$)\s*\)/],
    ['arrows.meta',/\b(?:Stealth|Latex|Triangle|Barb)(?:\[|\b)/],
    ['positioning',/\b(?:above|below|left|right|north|south|east|west)(?: left| right)?\s*=\s*[^,\]\r\n]*\bof\b/],
    ['intersections',/\bname intersections\s*=/],
    ['patterns',/\bpattern\s*=/],
    ['patterns.meta',/\bpattern\s*=\s*(?:Lines|Dots|Hatch)\b/],
    ['angles',/\bpic(?:\s*\[[^\]]*\])?\s*\{(?:right )?angle\s*=/],
    ['quotes',/\bpic\s*\[[^\]\r\n]*"/],
    ['decorations.pathreplacing',/\bdecoration\s*=\s*\{\s*(?:brace|mirror)\b/],
    ['decorations.markings',/\bdecoration\s*=\s*\{\s*markings\b/],
    ['shapes.geometric',/\b(?:regular polygon|trapezium|diamond)\b/],
    ['babel',/\\usepackage\s*\[[^\]]+\]\s*\{babel\}/],
  ];
  const existing= new Set([...mask.matchAll(/\\usetikzlibrary\s*\{([^}]*)\}/g)].flatMap(m=>m[1].split(',').map(x=>x.trim())));
  return specs.filter(([name,re])=>!existing.has(name)&&re.test(mask)).map(([name])=>name);
}

function mapped(source,mode,chunks,loadedPackages=[],missingPackages=[]) {
  const lineMap=[null], inverse=new Map(), lines=[];
  const put=(s,number)=>{
    lines.push(s);
    const at=lines.length;
    lineMap[at]=number;
    if(number!==null)inverse.set(number,at);
  };
  if(mode==='document'){
    source.split('\n').forEach((s,i)=>put(s,i+1));
  }else{
    for(const item of chunks){
      if(typeof item==='string'){put(item,null);continue}
      const {start,end}=item;
      if(end<=start)continue;
      const original=source.slice(start,end);
      const startLine=htmlNewlines(source.slice(0,start));
      const fragment=original.split('\n');
      if(fragment.at(-1)==='' && end<source.length)fragment.pop();
      fragment.forEach((s,i)=>put(s,startLine+i));
    }
  }
  const first=lineMap.findIndex(n=>n!==null);
  let last=lineMap.length-1;
  while(last>0 && lineMap[last]===null)last--;
  return {
    source:mode==='document'?source:lines.join('\n'),
    mode, wrapped:mode!=='document', lineMap,
    prefixLines:first<0?lines.length:first-1,
    suffixLines:lines.length-last,
    loadedPackages, missingPackages,
    toOriginalLine:n=>Number.isInteger(n)?lineMap[n]??null:null,
    toEffectiveLine:n=>Number.isInteger(n)?inverse.get(n)??null:null,
  };
}

// MAIN3 compatibility profile: class, page setup, package groups and TikZ
// libraries independently expressed from the user's ChdRender reference.
const main3Packages=[
 'amsmath','amsfonts','amssymb','mathrsfs','adjustbox','fancyhdr',
 'graphicx','wrapfig','enumerate','tikz','pgfplots','tkz-euclide',
 'tikz-3dplot','fontawesome','diagbox'
];
const main3Tikz=[
 'shadows','arrows.meta','decorations.text','decorations.markings','calc',
 'intersections','angles','quotes','positioning','patterns','3d','math','through','shapes.geometric'
];
export const MAIN3_EXAMPLE=String.raw`\section*{MAIN3: Toán, bảng và hình}
\faLightbulbO\quad Xét $f(x)=x^2$. Tập xác định $\mathscr{D}=\mathbb{R}$.
\begin{enumerate}[a)]
\item Ta có $f'(x)=2x$ nên $f$ nghịch biến khi $x<0$ và đồng biến khi $x>0$.
\item Bảng biến thiên:
\end{enumerate}
\begin{center}
\begin{tikzpicture}
\tkzTabInit[lgt=1.2,espcl=2]{$x$/1,$f'(x)$/1,$f(x)$/2}
 {$-\infty$,$0$,$+\infty$}
\tkzTabLine{,-,0,+,}
\tkzTabVar{+/$+\infty$,-/$0$,+/$+\infty$}
\end{tikzpicture}
\end{center}
\tdplotsetmaincoords{70}{120}
\begin{center}
\begin{tikzpicture}[tdplot_main_coords,>=Stealth,teal,thick]
\draw[->] (0,0,0)--(2,0,0) node[below] {$x$};
\draw[->] (0,0,0)--(0,2,0) node[right] {$y$};
\draw[->] (0,0,0)--(0,0,2) node[above] {$z$};
\end{tikzpicture}
\end{center}
`;
export function prepareLatex(source,{packages,profile="auto",solutions=false,useFourier=false,examMode="source",requireOriginalExam=false}={}) {
  if(typeof source!=='string')throw new TypeError('Mã LaTeX phải là văn bản.');
  const mask=lexical(source);
  const initial=markers(mask);
  const wantsProse=profile==='prose'||(profile==='auto'&&looksLikeMarkdown(source));
  const proseMarkers=wantsProse&&/(?:`{3}|~{3})/.test(source)?markers(lexical(maskFencedCode(source))):initial;
  if(wantsProse&&!proseMarkers.docClass&&proseMarkers.beginAt<0&&proseMarkers.endAt<0&&source.trim()){
    const normalized=proseToTex(source);
    const compiled=prepareLatex(normalized,{packages,profile:'latex',solutions,useFourier,examMode,requireOriginalExam});
    return {...compiled,mode:'prose'};
  }
  const {docClass,beginAt,endAt}=initial;
  const begins=beginAt>=0,ends=endAt>=0;
  if(docClass||!mask.trim())return mapped(rewriteExamMode(source,examMode),'document',[]);
  const end=begins?beginAt:leadingPreamble(mask);
  const bodyAt=begins ? beginAt+mask.slice(beginAt).match(/^\\begin\s*\{document\}/)[0].length : end;
  const substantive=mask.slice(bodyAt).trimStart();
  // Raw drawing commands and scope with no containing picture must be wrapped
  // together. A mixed prose document is never entirely wrapped as a picture.
  const existingPicture=/\\begin\s*\{tikzpicture\}|(?<!\\)\\tikz\b/.test(substantive);
  const isDraw=/^(?:\\(?:draw|path|node|coordinate|fill|filldraw|shade|shadedraw|clip|pattern|matrix|foreach|pic)\b|\\begin\s*\{(?:scope|axis|semilogxaxis|semilogyaxis|loglogaxis|polaraxis)\}|\\tkz(?:Tab|Def|Draw|Label|Mark|Inter)[A-Za-z]*)/.test(substantive);
  const raw=!existingPicture&&isDraw;
  const mode=raw?'tikz-commands':existingPicture?'tikzpicture':'body';
  const declared=readPackageDeclarations(mask);
  const installed=packageNames(packages);
  const {core,used,missing,fontenc}=choosePackages(mask,declared,installed,mode,requireOriginalExam);
  const main3=profile==='main3';
  const chunks=[main3?'\\documentclass[12pt,a4paper,oneside]{book}':'\\documentclass[11pt,a4paper]{article}'];
  if(main3)chunks.push('\\setcounter{secnumdepth}{3}','\\setcounter{tocdepth}{1}');
  if(fontenc)chunks.push('\\usepackage[T5]{fontenc}');
  // Keep the default T5/CM. The reference font is opt-in for checking older copy.
  if(main3&&useFourier&&!declared.has('fouriernc'))chunks.push('\\let\\widering\\relax','\\usepackage{fouriernc}',...(fontenc?['\\renewcommand{\\encodingdefault}{T5}','\\renewcommand{\\rmdefault}{cmr}']:[]));
  const defaults=main3?[...main3Packages,...core]:core;
  if(main3&&!declared.has('geometry'))chunks.push('\\usepackage[top=2cm,bottom=2cm,left=1.5cm,right=1.5cm]{geometry}');
  if(main3&&!declared.has('tkz-tab')&&!declared.has('tkz-tab-vn'))defaults.push(installed.has('tkz-tab-vn')?'tkz-tab-vn':'tkz-tab');
  if(main3&&installed.has('tkz-linknodes'))defaults.push('tkz-linknodes');
  const base=[...new Set(defaults)].filter(p=>!declared.has(p)&&!(p==='diagbox'&&(declared.has('slashbox')||used.includes('slashbox'))));
  const existingPreamble=mask.slice(0,end);
  const baseEarly=main3&&end?base.filter(p=>(p==='tikz'&&/(?:\\usetikzlibrary|\\tikzset)\b/.test(existingPreamble))||(p==='pgfplots'&&/\\(?:pgfplotsset|usepgfplotslibrary)\b/.test(existingPreamble))):base;
  const baseLate=base.filter(p=>!baseEarly.includes(p));
  if(baseEarly.length)chunks.push('\\usepackage{'+baseEarly.join(',')+'}');
  // Explicit declarations in the original snippet retain their options and
  // order. Delay inferred extras so they can depend on these declarations.
  const remaining=used.filter(p=>!base.includes(p)&&!(p==='diagbox'&&declared.has('slashbox')));
  const explicitLibraries=new Set([...mask.matchAll(/\\usetikzlibrary\s*\{([^}]*)\}/g)].flatMap(m=>m[1].split(',').map(x=>x.trim())));
  const libraries=main3?[...new Set([...main3Tikz,...chooseLibraries(mask)])].filter(p=>!explicitLibraries.has(p))
    :mode!=='body'||core.includes('tikz')||declared.has('tikz')?chooseLibraries(mask):[];
  const passCheck=mask.slice(0,end).replace(/\\PassOptionsToPackage\s*\{[^{}]*\}\s*\{\s*(?:ex_test|chdexam)\s*\}/g,'');
  if(/\\PassOptionsTo(?:Class|Package)\b/.test(passCheck)) {
    const result=mapped(source,'document',[]);
    return {...result, requiresExplicitPreamble:true};
  }
  if(end)chunks.push({start:0,end});
  if(baseLate.length)chunks.push('\\usepackage{'+baseLate.join(',')+'}');
  for(const p of remaining){
    const chosen=selectedOption(p,isExamMode(examMode)?examMode:solutions?'loigiai':'dethi');
    const opt=(p==='ex_test'||p==='chdexam')&&chosen?'['+chosen+']':'';
    chunks.push('\\usepackage'+opt+'{'+p+'}');
  }
  if(main3){
    if(!/\\pgfplotsset\b/.test(mask.slice(0,end)))chunks.push('\\pgfplotsset{compat=1.18}');
    if(!/\\usepgfplotslibrary\s*\{[^}]*\bfillbetween\b/.test(mask.slice(0,end)))chunks.push('\\usepgfplotslibrary{fillbetween}');
  }
  if(libraries.length)chunks.push('\\usetikzlibrary{'+libraries.join(',')+'}');
  if(!begins)chunks.push('\\begin{document}');
  else if(raw)chunks.push({start:end,end:bodyAt});
  if(raw)chunks.push('\\begin{tikzpicture}');
  const drawingEnd=raw&&ends?endAt:source.length;
  chunks.push({start:raw?bodyAt:end,end:drawingEnd});
  if(raw)chunks.push('\\end{tikzpicture}');
  if(raw&&ends)chunks.push({start:drawingEnd,end:source.length});
  if(!ends)chunks.push('\\end{document}');
  const result=mapped(source,mode,chunks,[...base,...remaining],missing);
  return {...result,source:rewriteExamMode(result.source,examMode)};
}
