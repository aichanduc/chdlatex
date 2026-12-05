import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import test from 'node:test';
import { examDocx, latexToOmml } from '../modules/docx.mjs';
import { parseExam } from '../modules/exam.mjs';

const questions=[
 {id:'2D1N1-1', stem:String.raw`Tính $x_1^2+\dfrac{1}{\sqrt[3]{x}}$ biết $a'<b$ & "kiểm thử" 😀.
\[\vec{AB}=\frac{\alpha}{2}\]
\begin{tikzpicture} \draw (0,0) -- (2,2); \end{tikzpicture}
Số tiền là \$20 và công thức $\binom{5}{2}$, $\text{phút}$.`, type:'TN',options:[{tex:String.raw`\True $10$`,correct:true},{tex:'9',correct:false}],answer:'A',solution:String.raw`Ta có $f'(x)>0$.`},
 {stem:'Kiểm tra các mệnh đề.',type:'DS',options:[{tex:'Đúng',correct:true},{tex:'Sai',correct:false}],answer:'ĐS'},
 {stem:'Giá trị cực tiểu.',type:'TLN',answer:'-1'},
];
const py=String.raw`
import sys, zipfile, xml.etree.ElementTree as ET
ns={'w':'http://schemas.openxmlformats.org/wordprocessingml/2006/main','m':'http://schemas.openxmlformats.org/officeDocument/2006/math'}
for idx, fn in enumerate(sys.argv[1:]):
    with zipfile.ZipFile(fn) as z:
        assert z.testzip() is None
        assert set(z.namelist()) == {'[Content_Types].xml','_rels/.rels','word/document.xml','word/_rels/document.xml.rels','word/styles.xml'}
        for name in z.namelist(): ET.fromstring(z.read(name))
        doc=ET.fromstring(z.read('word/document.xml'))
        contents=' '.join(t.text or '' for t in doc.findall('.//w:t', ns))
        assert 'Đề & học sinh <3' in contents and '😀' in contents
        assert len(doc.findall('.//m:oMath',ns))==(7 if idx else 6), len(doc.findall('.//m:oMath',ns))
        assert doc.find('.//m:sSubSup/m:sub',ns) is not None
        assert doc.find('.//m:f/m:den/m:rad/m:deg',ns) is not None
        assert doc.find('.//m:acc/m:e',ns) is not None
        assert doc.find('.//m:d/m:e/m:f',ns) is not None
        assert '\\True' not in contents and '\\draw' not in contents
        assert 'tikzpicture xem trong bản LaTeX hoặc PDF.' in contents
        assert 'Số tiền là $20' in contents and 'a)   Đúng' in contents
        assert ('Đáp án: ' in contents)==bool(idx)
        assert ('Lời giải: ' in contents)==bool(idx)
        assert ('2D1N1-1' in contents)==bool(idx)
`;
test('creates clean zipped XML with native editable Word equations and no student answer leak',()=>{
 const tmp=mkdtempSync(path.join(tmpdir(),'chdtex-docx-'));
 try{
  const files=[false,true].map((solutions,index)=>{const p=path.join(tmp,index+'.docx');writeFileSync(p,examDocx({questions},{title:'Đề & học sinh <3',solutions}));return p;});
  const result=spawnSync('python3',['-c',py,...files],{encoding:'utf8'});
  assert.equal(result.status,0,result.error?.message??result.stderr);
 }finally{rmSync(tmp,{recursive:true,force:true});}
});
test('rejects empty documents',()=>assert.throws(()=>examDocx({questions:[]}),/Không tìm thấy/));
test('falls back for deeply nested math and sanitizes forbidden XML characters',()=>{
 const x='\\frac{'.repeat(105)+'1\u0000'+'}{2}'.repeat(105);
 assert.match(latexToOmml(x),/^<m:oMath><m:r>/);
 assert.ok(!latexToOmml(x).includes('\0'));
});
test('parses an actual ex_test document, retaining the immini stem and redacting comments',()=>{
 const parsed=parseExam(String.raw`
\begin{ex}%[2D1N1-1]
% ghi-chú-nội-bộ
\immini[thm]{Giá trị $f(x)=\frac{x_0^2}{\sqrt{x}}$ mất 5\%.}{
\begin{tikzpicture} \draw (0,0) circle (1); \end{tikzpicture}
}
\choice{% Đừng xuất dòng này
\True $1$}{$2$}{$3$}{$4$}
\loigiai{Giải $x=1$.}
\end{ex}
`);
 assert.equal(parsed.questions.length,1);
 const dir=mkdtempSync(path.join(tmpdir(),'chdtex-docx-'));
 const p=path.join(dir,'exam.docx');
 try{
  writeFileSync(p,examDocx(parsed));
  const script=`from zipfile import ZipFile
import sys
with ZipFile(sys.argv[1]) as z:
 s=z.read('word/document.xml').decode()
 assert 'Giá trị ' in s and '5%.' in s
 assert 'Hình đi kèm' in s and 'm:sSubSup' in s and 'm:f' in s
 assert all(x not in s for x in ['immini','tikzpicture','2D1N1-1','nội-bộ','Đừng xuất','True','Giải '])
`;
  const result=spawnSync('python3',['-c',script,p],{encoding:'utf8'});
  assert.equal(result.status,0,result.error?.message??result.stderr);
  const pandoc=spawnSync('pandoc',['-f','docx','-t','markdown',p],{encoding:'utf8'});
  if(pandoc.error?.code!=='ENOENT'){
   assert.equal(pandoc.status,0,pandoc.error?.message??pandoc.stderr);
   assert.match(pandoc.stdout,/\\frac/);
  }
 }finally{rmSync(dir,{recursive:true,force:true});}
});
