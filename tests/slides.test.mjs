import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Script } from 'node:vm';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseExam } from '../modules/exam.mjs';
import { examSlides, slideMath } from '../modules/slides.mjs';

const questions=parseExam(String.raw`
\begin{ex}%[2D1N1-1]
\immini{Cho $f(x)=\dfrac{x_1^2}{\sqrt[3]{x}}<5$ và $\vec{AB}$.}{
\begin{tikzpicture} \draw (0,0) -- (1,1); \end{tikzpicture}}
\choice{1}{\True 2}{3}{4}
\loigiai{MARKER_SECRET_13 và $\sqrt{x}$.}
\end{ex}
\begin{ex}
Ý nào đúng?
\choiceTF{\True Đúng}{Sai}{Sai}{\True Đúng}
\end{ex}
`);
test('student slides omit source-level teacher-only fields',()=>{
 assert.equal(questions.questions.length,2);
 const page=examSlides(questions);
 for(const leak of ['MARKER_SECRET_13','2D1N1-1','loigiai','\\True','Đáp án:','<details','BẢN GIÁO VIÊN'])assert.ok(!page.includes(leak),leak);
 assert.match(page,/BẢN HỌC SINH/);
 assert.match(page,/Cho <math/);
 assert.match(page,/Hình đi kèm xem trong bản PDF/);
 assert.doesNotMatch(page,/tikzpicture|\\immini/);
 assert.match(page,/<mfrac>/);
 assert.match(page,/<msubsup>/);
 assert.match(page,/<mroot>/);
 assert.match(page,/<mover accent="true">/);
 assert.match(page,/<mo>&lt;<\/mo>/);
 assert.match(page,/<span class="option">2<\/span>/);
});

test('teacher explicitly opts into answers and solutions, and output remains standalone',()=>{
 const page=examSlides(questions,{solutions:true,title:'Đề & bài'});
 assert.match(page,/<title>Đề &amp; bài<\/title>/);
 assert.match(page,/BẢN GIÁO VIÊN/);
 assert.match(page,/<details class="solution"><summary>Xem đáp án/);
 assert.match(page,/MARKER_SECRET_13/);
 assert.match(page,/Đáp án: <\/strong>B/);
 assert.match(page,/Đáp án: <\/strong>ĐSSĐ/);
 assert.match(page,/default-src 'none'/);
 assert.doesNotMatch(page,/<(?:link|script|img)[^>]+(?:src|href)=/i);
 const source=page.match(/<script>([\s\S]+)<\/script>/)?.[1];
 assert.ok(source);
 assert.doesNotThrow(()=>new Script(source));
});

test('escapes hostile markup in title, plain LaTeX and math',()=>{
 const arg='<script id="bad">globalThis.injected=1</script><img src="https://invalid" onerror="alert(1)">';
 const page=examSlides([{stem:arg+' $\\text{'+arg+'}$',options:[{tex:arg}],solution:arg,answer:arg}],{title:arg,solutions:true});
 assert.equal((page.match(/<script>/g)||[]).length,1);
 assert.doesNotMatch(page,/<script id=|<img src=|<\/script>globalThis/i);
 assert.match(page,/&lt;script/);
 assert.doesNotMatch(slideMath(String.raw`\text{</m:t><img src=x>}`),/<img|<\/m:t>/);
 assert.throws(()=>examSlides({questions:[]}),/Không tìm thấy/);
});

test('Chrome classroom lifecycle on an offline file',t=>{
 const bin=process.env.CHD_BROWSER||'chromium';
 const env=spawnSync(bin,['--version'],{encoding:'utf8'});
 if(!process.env.CHD_BROWSER&&(env.error?.code==='ENOENT'||env.status!==0))return t.skip('Chromium unavailable; set CHD_BROWSER to its executable');
 assert.equal(env.status,0,env.error?.message??env.stderr);
 const dir=mkdtempSync(path.join(tmpdir(),'chdtex-slides-'));
 const file=path.join(dir,'slides.html');
 const smoke=`
<script>
const g=id=>document.getElementById(id);
const a=document.querySelectorAll('.slide');
if(a.length===2&&!a[0].hidden&&a[1].hidden&&g('prev').disabled&&g('counter').textContent==='Câu 1 / 2'){
 g('next').click();
 if(a[0].hidden&&!a[1].hidden&&g('jump').value==='1'&&g('next').disabled){
  g('duration').value='2';g('duration').dispatchEvent(new Event('change'));
  if(g('clock').textContent==='00:02'){
   g('start').click();
   if(g('start').textContent==='Tạm dừng'){
    g('pen').click();
    if(g('pen').getAttribute('aria-pressed')==='true'&&g('ink').classList.contains('active')){
     g('prev').click();
     if(!a[0].hidden&&a[1].hidden&&g('start').textContent==='Bắt đầu'){
      document.body.dataset.smoke='ok';
     }
    }
   }
  }
 }
}
</script>`;
 try{
  writeFileSync(file,examSlides(questions).replace('</body>',smoke+'</body>'));
  const args=['--headless','--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--no-first-run','--disable-background-networking','--user-data-dir='+path.join(dir,'profile'),'--dump-dom',pathToFileURL(file).href];
  const r=spawnSync(bin,args,{encoding:'utf8',timeout:20000});
  assert.equal(r.status,0,r.error?.message??r.stderr);
  assert.match(r.stdout,/data-smoke="ok"/);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
