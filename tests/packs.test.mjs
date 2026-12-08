import test from 'node:test';
import assert from 'node:assert/strict';
import {mergePackageFiles, packageDependencies, usesVntex, withCommonStylePaths} from '../modules/packs.mjs';

test('private package files resolve from a nested TeX entry without mutating inputs', () => {
  const project = {'de/main.tex':'SOURCE', 'de/common.sty':'PROJECT'};
  const pack = new Map([['common.sty','PACK'], ['library/graph.tex','SIDECAR']]);
  const resolved = mergePackageFiles(project,pack,'de/main.tex');
  assert.equal(Object.getPrototypeOf(resolved), null);
  assert.deepEqual({...resolved},{'de/common.sty':'PROJECT','de/library/graph.tex':'SIDECAR','de/main.tex':'SOURCE'});
  assert.equal(pack.get('common.sty'),'PACK');
  assert.equal(project['de/library/graph.tex'],undefined);
});

test('mounted files cannot escape the project root', () => {
  assert.throws(()=>mergePackageFiles({}, {'../native':'bad'}));
  assert.throws(()=>mergePackageFiles({}, {'nested//bad':'bad'}));
  assert.throws(()=>mergePackageFiles({}, {}, '../main.tex'));
});

test('advisory dependency parser ignores comments and recognizes nested source T5 requirements', () => {
  const source = String.raw`
%\usepackage{ignored}
\newcommand{\textWithPercent}{\%} \RequirePackage[utf8]{vietnam} % \usepackage{ignored}
\usepackage[answer]{ex_test,slashed}
\RequirePackage {ex_test}
`;
  assert.deepEqual(packageDependencies(source),['vietnam','ex_test','slashed']);
  assert.equal(usesVntex(source),true);
  assert.equal(usesVntex(String.raw`\usepackage[T1]{fontenc} % \usepackage[T5]{fontenc}`), false);
  assert.equal(usesVntex(String.raw`\RequirePackage[T1,T5]{fontenc}`), true);
});

test('common styles work under bare or sty/ paths with project and personal precedence', () => {
  const main='unit/main.tex', bundled={'tkz-linknodes.sty':'CTAN','tkz-tab-vn.sty':'SHIM','slashbox.sty':'COMPAT'};
  const project={'unit/sty/tkz-tab-vn.sty':'PROJECT'};
  const personal={'tkz-tab-vn.sty':'PERSONAL','sty/ex_test.sty':'REAL'};
  const result=mergePackageFiles(project,withCommonStylePaths(project,bundled,personal,main),main);
  for(const p of ['','sty/']){
    assert.equal(result['unit/'+p+'ex_test.sty'],'REAL');
    assert.equal(result['unit/'+p+'tkz-tab-vn.sty'],'PROJECT');
    assert.equal(result['unit/'+p+'tkz-linknodes.sty'],'CTAN');
    assert.equal(result['unit/'+p+'slashbox.sty'],'COMPAT');
  }
  assert.equal(withCommonStylePaths({},bundled,{},main)['ex_test.sty'],undefined);
  assert.equal(withCommonStylePaths({},bundled,personal,main)['tkz-tab-vn.sty'],'PERSONAL');
  assert.equal(withCommonStylePaths({},bundled,personal,main)['sty/tkz-tab-vn.sty'],'PERSONAL');
});
