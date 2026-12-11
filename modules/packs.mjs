// Reusable files are mounted inside the browser's virtual TeX project, not
// installed into the compiler/runtime or uploaded to a server.
export function fileEntries(files) {
  return files instanceof Map ? [...files] : Object.entries(files || {});
}

export function isPackPath(path) {
  return typeof path === 'string' && path.length <= 160 &&
    !/[\u0000-\u001f\u007f\\:%]/u.test(path) &&
    path.split('/').every(part => part && part !== '.' && part !== '..');
}

// Pack paths live alongside the chosen .tex entry point, matching TeX's
// working directory. Identical project-local paths always take precedence.
export function mergePackageFiles(projectFiles, packageFiles, main = 'main.tex') {
  if (!isPackPath(main)) throw new Error('Đường dẫn tệp chính không hợp lệ.');
  const result = Object.create(null);
  const prefix = main.slice(0, main.lastIndexOf('/') + 1);
  for (const [path, value] of fileEntries(packageFiles)) {
    if (!isPackPath(path) || !isPackPath(prefix + path)) throw new Error('Đường dẫn tệp trong kho gói không hợp lệ.');
    result[prefix + path] = value;
  }
  for (const [path, value] of fileEntries(projectFiles)) {
    if (!isPackPath(path)) throw new Error('Đường dẫn tệp dự án không hợp lệ.');
    result[path] = value;
  }
  return result;
}

function visibleLatex(source) {
  // For advisories and preloading only: this is not a TeX interpreter.
  return source.split(/\r?\n/).map(line => {
    let slashes = 0;
    for (let i = 0; i < line.length; i++) {
      if (line[i] === '%' && slashes % 2 === 0) return line.slice(0, i);
      slashes = line[i] === '\\' ? slashes + 1 : 0;
    }
    return line;
  }).join('\n');
}

export function packageDependencies(source) {
  const dependencies = new Set();
  for (const match of visibleLatex(source).matchAll(/\\(?:usepackage|RequirePackage)\s*(?:\[[^\]]*\]\s*)?\{([^{}]+)\}/g)) {
    for (const name of match[1].split(',').map(x => x.trim())) {
      if (/^(?:\.\/)?[A-Za-z0-9][A-Za-z0-9._/-]*$/.test(name)) dependencies.add(name);
    }
  }
  return [...dependencies];
}

export function usesVntex(source) {
  const visible = visibleLatex(source);
  return /\\(?:usepackage|RequirePackage)\s*\[[^\]]*\bT5\b[^\]]*\]\s*\{fontenc\}/.test(visible) ||
    packageDependencies(visible).includes('vietnam') ||
    packageDependencies(visible).includes('vntex');
}

// Older mains use sty/<name> while the library often stores a bare filename.
// Materialize both names for known styles, preserving exact project paths.
export function withCommonStylePaths(project, bundled, personal, main){
  const prefix=main.slice(0,main.lastIndexOf('/')+1);
  const packs={...bundled,...personal};
  for(const name of ['ex_test','tkz-linknodes','tkz-tab-vn','slashbox']){
    const bare=name+'.sty', nested='sty/'+bare;
    const options=[project[prefix+bare],project[prefix+nested],personal[bare],personal[nested],bundled[bare]];
    const value=options.find(x=>x!==undefined);
    if(value===undefined)continue;
    packs[bare]=personal[bare]??personal[nested]??value;
    packs[nested]=personal[nested]??personal[bare]??value;
    if(project[prefix+nested]!==undefined)packs[bare]=project[prefix+nested];
    if(project[prefix+bare]!==undefined)packs[nested]=project[prefix+bare];
  }
  return packs;
}
