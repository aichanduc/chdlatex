import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {textToExam,moodleXML} from '../modules/converter.mjs';

test('converts Vietnamese prelude, numeric questions and pasted inline choices',()=>{
 const out=textToExam(String.raw`ĐỀ LUYỆN TẬP
Câu 1. [2D1N1-1] Tính $\frac{1}{2}$ nếu tăng 10% & sửa #.
A. Một
*B. Hai
C. Ba
D. Bốn
Lời giải: Minh hoạ: $a_b<2$.
2) Chọn giá trị. A. Cam B. Quýt C. Ổi D. Lê (đúng)`);
 assert.equal(out.questions.length,2);
 assert.deepEqual(out.questions.map(q=>q.answer),['B','D']);
 assert.equal(out.questions[0].id,'2D1N1-1');
 assert.ok(out.tex.includes(String.raw`10\% \& sửa \#`));
 assert.ok(out.tex.includes(String.raw`$\frac{1}{2}$`));
 assert.ok(out.tex.includes('% ĐỀ LUYỆN TẬP'));
});
test('global answer table and explicit marks agree; conflicts are never silently assigned',()=>{
 const out=textToExam(`Câu 1. Chọn ý đúng.
A. Rõ
B. Đọc
C. [x] Hiểu
D. Viết
Câu 2: Làm thử.
A. Một
B. [x] Hai
C. Ba
D. Bốn
Đáp án: 1.C, 2.D`);
 assert.equal(out.questions[0].answer,'C');
 assert.equal(out.questions[1].answer,null);
 assert.ok(out.warnings.some(x=>x.includes('mâu thuẫn')));
});
test('no guessing on unmarked and incomplete multiple-choice questions',()=>{
 const out=textToExam(`Câu 1. Chưa chấm.
A. Một
B. Hai
C. Ba
D. Bốn
2. Thiếu phương án.
B. Hai
C. Ba
Đáp án: C
3. Tính nhanh.
Đáp án: -12`);
 assert.deepEqual(out.questions.map(q=>q.type),['TN','TL','TLN']);
 assert.deepEqual(out.questions.map(q=>q.answer),[null,null,'-12']);
 assert.ok(out.warnings.some(x=>x.includes('không tự đoán')));
 assert.ok(out.warnings.some(x=>x.includes('không đủ A–D')));
});
test('recognizes Moodle types, emits well-formed XML and preserves hostile-looking text as text',()=>{
 const source=String.raw`\begin{ex}
Tính $x < 5$, a \& b? <script> không phải phần tử.
\choice{Sai}{\True $5$}{Khác}{Còn lại}
\loigiai{Kết quả $5$.}
\end{ex}
\begin{ex}
Xét các mệnh đề.
\choiceTF{\True Một}{Hai}{\True Ba}{Bốn}
\loigiai{Không hiển thị theo từng mệnh đề.}
\end{ex}
\begin{ex}
Giá trị?
\shortans{\frac{2}{3}}
\end{ex}
\begin{bt}
Tự luận.
\end{bt}
\begin{ex}
\begin{tikzpicture}\end{tikzpicture}
\shortans{2}
\end{ex}`;
 const out=moodleXML(source,{title:'An & Bình <Lớp>'});
 assert.equal(out.count,6);
 assert.ok(out.warnings.some(x=>x.includes('không giữ cách tính điểm theo nhóm')));
 assert.ok(out.warnings.some(x=>x.includes('không xuất dạng bài luận')));
 assert.ok(out.warnings.some(x=>x.includes('bỏ qua vì có hình')));
 assert.ok(!out.xml.includes('Không hiển thị'));
 assert.ok(out.xml.includes('>2/3<'));
 assert.ok(out.xml.includes('An &amp; Bình &lt;Lớp&gt;'));
 const result=execFileSync('python3',['-c',`import sys
import xml.etree.ElementTree as ET
q=ET.fromstring(sys.stdin.buffer.read())
assert [n.attrib['type'] for n in q]==['multichoice','truefalse','truefalse','truefalse','truefalse','shortanswer']
assert '&lt;script&gt;' in q[0].find('questiontext/text').text
assert r'\\(x &lt; 5\\)' in q[0].find('questiontext/text').text
assert [a.attrib['fraction'] for a in q[0].findall('answer')]==['0','100','0','0']
assert [n.findall('answer')[0].attrib['fraction'] for n in list(q)[1:5]]==['100','0','100','0']
print(len(q))
`],{input:out.xml,encoding:'utf8'});
 assert.equal(result.trim(),'6');
});
test('neutralizes malformed XML Unicode and unsupported wildcard short answers',()=>{
 const out=moodleXML('\\begin{ex}a\u0001b \ud800 <c>\\shortans{?}\\end{ex}\\begin{ex}B\\shortans{*}\\end{ex}');
 assert.equal(out.count,1);
 assert.ok(!out.xml.includes('\u0001'));
 assert.ok(!out.xml.includes('\ud800'));
 assert.match(out.xml,/&amp;lt;c&amp;gt;/u);
});
