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
function choosePackages(mask, declared, available, mode) {
  const used = new Set();
  const missing = new Set();
  const tikz = mode==='tikz-commands'||mode==='tikzpicture'||
    /(?<!\\)\\(?:tikz|tikzset|usetikzlibrary)\b|\\begin\s*\{(?:tikzpicture|scope)\}/.test(mask);
  const graph = /\\(?:pgfplotsset|usepgfplotslibrary)\b|\\begin\s*\{(?:axis|semilogxaxis|semilogyaxis|loglogaxis|polaraxis)\}/.test(mask);
  const tkzTab = /\\tkzTab(?:Init|Var|Line|Val|Ima|Tan|Slope|VLine|Setup)\b/.test(mask);
  const tkzGeo = /\\tkz(?:DefPoint|DefPoints|DrawSegment|DrawSegments|DrawCircle|DrawPolygon|LabelPoints|MarkAngle|MarkRightAngle|DrawPoint|InterLL)\b/.test(mask);
  const exam = /\\begin\s*\{(?:ex|bt)\}|\\(?:choiceTFt?|choice|True|shortans|loigiai)\b/.test(mask);
  if(exam && !declared.has('ex_test') && !declared.has('chdexam')) {
    if(available.has('ex_test')) used.add('ex_test');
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
  if(tikz||graph||tkzTab||tkzGeo)core.push('tikz');
  else if(/\\(?:includegraphics|graphicspath)\b/.test(mask))core.push('graphicx');
  if(/\\(?:toprule|midrule|bottomrule)\b/.test(mask))core.push('booktabs');
  if(/\\multirow\b/.test(mask))core.push('multirow');
  if(/\\(?:textcolor|colorbox|definecolor)\b/.test(mask)&&!tikz)core.push('xcolor');
  const fontenc=!['fontenc','vietnam','vntex','fontspec','ex_test'].some(p=>used.has(p)||declared.has(p));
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

export function prepareLatex(source,{packages}={}) {
  if(typeof source!=='string')throw new TypeError('Mã LaTeX phải là văn bản.');
  const mask=lexical(source);
  const {docClass,beginAt,endAt}=markers(mask);
  const begins=beginAt>=0,ends=endAt>=0;
  if(docClass||!mask.trim())return mapped(source,'document',[]);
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
  const {core,used,missing,fontenc}=choosePackages(mask,declared,packageNames(packages),mode);
  const all=[...core,...used];
  const chunks=['\\documentclass[11pt,a4paper]{article}'];
  if(fontenc)chunks.push('\\usepackage[T5]{fontenc}');
  if(core.length)chunks.push('\\usepackage{'+core.join(',')+'}');
  for(const p of used)chunks.push('\\usepackage{'+p+'}');
  // Do not insert a guessed library before a source-declared TikZ package.
  const libraries=mode!=='body'||core.includes('tikz')||declared.has('tikz')?chooseLibraries(mask):[];
  if(/\\PassOptionsTo(?:Class|Package)\b/.test(mask.slice(0,end))) {
    const result=mapped(source,'document',[]);
    return {...result, requiresExplicitPreamble:true};
  }
  if(end)chunks.push({start:0,end});
  if(libraries.length)chunks.push('\\usetikzlibrary{'+libraries.join(',')+'}');
  if(!begins)chunks.push('\\begin{document}');
  else if(raw)chunks.push({start:end,end:bodyAt});
  if(raw)chunks.push('\\begin{tikzpicture}');
  const drawingEnd=raw&&ends?endAt:source.length;
  chunks.push({start:raw?bodyAt:end,end:drawingEnd});
  if(raw)chunks.push('\\end{tikzpicture}');
  if(raw&&ends)chunks.push({start:drawingEnd,end:source.length});
  if(!ends)chunks.push('\\end{document}');
  return mapped(source,mode,chunks,all,missing);
}
