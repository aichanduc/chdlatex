const t=String.raw;
export const snippets={
 formula:t`\[
  \frac{a}{b}+\sqrt{x} = \lim_{n\to\infty}u_n.
\]`,
 aligned:t`\[
  \begin{cases}
    2x+y=7,\\
    x-y=2.
  \end{cases}
\]`,
 matrix:t`\[
  A=\begin{pmatrix}
    1 & 2 \\
    3 & 4
  \end{pmatrix}.
\]`,
 table:t`\begin{center}
\begin{tabular}{lrr}
\hline
Đại lượng & Giá trị & Đơn vị \\
\hline
Chiều dài & 12 & cm \\
Chiều rộng & 4 & cm \\
\hline
\end{tabular}
\end{center}`,
 list:t`\begin{enumerate}
  \item Xác định dữ kiện.
  \item Chọn cách giải.
  \item Kiểm tra kết quả.
\end{enumerate}`,
 tikz:t`\begin{center}
\begin{tikzpicture}[x=.75cm,y=.55cm,>=stealth]
  \draw[->,gray] (-3,0)--(3,0) node[right] {$x$};
  \draw[->,gray] (0,-.4)--(0,5) node[above] {$y$};
  \draw[teal,very thick,domain=-2.12:2.12,samples=65] plot (\x,{\x*\x});
  \fill (0,0) circle (2pt) node[below left] {$O$};
  \node[teal] at (1.5,4.6) {$y=x^2$};
\end{tikzpicture}
\end{center}`,
 theorem:t`\noindent\textbf{Định lí.}
Nếu tam giác $ABC$ vuông tại $A$ thì $BC^2=AB^2+AC^2$.

\smallskip
\noindent\textit{Ví dụ.} Nếu $AB=3$ và $AC=4$ thì $BC=5$.`,
 vectors:t`\[
  \vec{AB}=(x_B-x_A;\,y_B-y_A;\,z_B-z_A),
  \qquad \lVert\vec u\rVert=\sqrt{u_1^2+u_2^2+u_3^2}.
\]`,
 triangle:t`\begin{center}
\begin{tikzpicture}[scale=.9]
  \coordinate (A) at (0,2.7);
  \coordinate (B) at (-2,0);
  \coordinate (C) at (2,0);
  \coordinate (M) at (0,0);
  \draw[teal,thick,fill=teal!8] (A)--(B)--(C)--cycle;
  \draw[dashed] (A)--(M);
  \foreach \p/\pos in {A/above,B/below left,C/below right,M/below}
    \fill (\p) circle (2pt) node[\pos] {$\p$};
\end{tikzpicture}
\end{center}`,
 piecewise:t`\[
 f(x)=
 \begin{cases}
    x^2, & x\ge 0,\\
    -x, & x<0.
 \end{cases}
\]`,
 integral:t`\[
  \int_0^1 x^2\,\mathrm{d}x
  =\left[\frac{x^3}{3}\right]_0^1
  =\frac13.
\]`,
 variation:t`\begin{center}
\begin{tikzpicture}
  \tkzTabInit[lgt=1.1,espcl=2]{$x$/1,$f'(x)$/1,$f(x)$/2}
    {$-\infty$,$0$,$+\infty$}
  \tkzTabLine{,-,0,+,}
  \tkzTabVar{+/$+\infty$,-/$0$,+/$+\infty$}
\end{tikzpicture}
\end{center}`,
 timeline:t`\begin{center}
\begin{tikzpicture}[>=stealth]
  \draw[->,thick] (0,0)--(8,0);
  \foreach \x/\label in {1/Đọc đề,4/Giải,7/Soát lại}
    \fill[teal] (\x,0) circle (2pt) node[above=4pt] {\label};
\end{tikzpicture}
\end{center}`
};
export const sampleBody=t`% Dán TeX vào đây, rồi bấm Biên dịch PDF.
% ChdTex tự thêm phần khai báo nếu bạn không viết.

\section*{LaTeX, bắt đầu bằng một ví dụ}
Parabol bên dưới có đỉnh tại gốc tọa độ.
\[
  f(x)=x^2,\qquad f'(x)=2x.
\]

`+snippets.tikz;
const blank=t`\documentclass[12pt,a4paper]{article}
\usepackage[utf8]{inputenc}
\usepackage[T5]{fontenc}
\usepackage{amsmath,amssymb,tikz}
\usepackage[margin=22mm]{geometry}
\begin{document}
% Viết nội dung của bạn ở đây.
\end{document}
`;
const lesson=t`\section*{Bài học: Đọc đồ thị parabol}
\textbf{Mục tiêu:} Nhận biết khoảng tăng và giảm của $f(x)=x^2$.
\subsection*{1. Quan sát}
`+snippets.tikz+t`
\subsection*{2. Giải thích}
Ta có $f'(x)=2x$. Từ trái sang phải, đồ thị đi xuống
khi $x<0$ và đi lên khi $x>0$.
\subsection*{3. Tự luyện}
Phác họa đồ thị $y=x^2+1$. Hai khoảng đơn điệu có thay đổi không?
`;
const worksheet=t`\section*{Phiếu học tập: Tam giác}
\textbf{Họ tên:} \rule{7cm}{0.4pt} \hfill \textbf{Lớp:} \rule{2cm}{0.4pt}

`+snippets.triangle+t`
\begin{enumerate}
  \item Liệt kê các cạnh của tam giác $ABC$.
  \item Giải thích vai trò của điểm $M$ trong hình.
  \item Tự vẽ một tam giác khác và ghi tên các đỉnh.
\end{enumerate}
`;
const handout=t`\section*{Một trang công thức}
\subsection*{Đại số}
`+snippets.aligned+t`
\subsection*{Vectơ trong không gian}
`+snippets.vectors+t`
\subsection*{Giải tích}
`+snippets.integral;
// Original ChdTex book template inspired by MAIN3's separation of class,
// layout, maths, drawing and document content. Uses standard public packages.
export const mathBook=t`% CHDTEX / SỔ TAY TOÁN A4
% 01. Kiểu tài liệu và cách đánh số
\documentclass[12pt,a4paper,oneside]{book}
\setcounter{secnumdepth}{2}
\setcounter{tocdepth}{1}

% 02. Tiếng Việt, lề, đầu và chân trang
\usepackage[T5]{fontenc}
\usepackage[margin=20mm,headheight=16pt]{geometry}
\usepackage{fancyhdr}
\pagestyle{fancy}
\fancyhf{}
\lhead{\small Sổ tay Toán}
\rhead{\small ChdTex}
\cfoot{\thepage}

% 03. Công thức, bảng và hình vẽ
\usepackage{amsmath,amssymb}
\usepackage{graphicx,booktabs}
\usepackage{tikz,pgfplots,tkz-tab}
\pgfplotsset{compat=1.18}
\usetikzlibrary{arrows.meta,calc,angles,quotes,positioning}

% 04. Tên và nội dung tài liệu: sửa từ đây
\newcommand{\ChdTenSach}{Sổ tay ôn tập Toán}
\newcommand{\ChdTacGia}{Tên người soạn}
\begin{document}
\title{\ChdTenSach}
\author{\ChdTacGia}
\date{}
\maketitle
\renewcommand{\contentsname}{Mục lục}
\tableofcontents

\chapter{Hàm số và đồ thị}
\section{Đọc bảng biến thiên}
Xét hàm số $f(x)=x^2$. Vì $f'(x)=2x$, hàm số nghịch biến trên
$(-\infty;0)$ và đồng biến trên $(0;+\infty)$.

`+snippets.variation+t`
\section{Đối chiếu với đồ thị}
\begin{center}
\begin{tikzpicture}
  \begin{axis}[axis lines=middle,width=8cm,height=5.5cm,xlabel={$x$},ylabel={$y$},
               domain=-2:2, samples=65]
    \addplot[teal,very thick] {x^2};
  \end{axis}
\end{tikzpicture}
\end{center}
\textbf{Tự kiểm tra.} Đồ thị $y=x^2+1$ có đỉnh ở đâu?
\end{document}
`;
export const croppedTikz=t`% PDF cắt sát hình. Thay phần tikzpicture bằng hình của bạn.
\documentclass[tikz,border=4pt]{standalone}
\usepackage[T5]{fontenc}
\usetikzlibrary{calc}
\begin{document}
\begin{tikzpicture}
  \coordinate (A) at (0,0);
  \coordinate (B) at (3.4,0);
  \coordinate (C) at (1.3,2.4);
  \coordinate (M) at ($(A)!0.5!(B)$);
  \draw[teal,thick,fill=teal!8] (A)--(B)--(C)--cycle;
  \draw[dashed] (C)--(M);
  \foreach \p/\pos in {A/below left,B/below right,C/above,M/below}
    \fill (\p) circle (1.3pt) node[\pos] {$\p$};
\end{tikzpicture}
\end{document}
`;
const labels={
 formula:['Phân số, căn và giới hạn','Nhập công thức toán trên một dòng tách riêng.'],
 aligned:['Hệ phương trình','Dùng cases để xếp các phương trình dưới một dấu ngoặc.'],
 matrix:['Ma trận','Bố trí các phần tử theo hàng và cột.'],
 table:['Bảng số liệu','Mẫu bảng có tiêu đề, đơn vị và đường kẻ.'],
 list:['Danh sách có số thứ tự','Chia lời giải hoặc nhiệm vụ thành nhiều bước.'],
 tikz:['Đồ thị parabol','Vẽ trục tọa độ, đánh dấu gốc và đồ thị bằng TikZ.'],
 theorem:['Định lí và ví dụ','Một khối văn bản đơn giản để giải thích kiến thức.'],
 vectors:['Tọa độ vectơ','Công thức vectơ và độ dài trong không gian.'],
 triangle:['Tam giác và trung tuyến','Một mẫu TikZ có tọa độ, tên đỉnh và nét đứt.'],
 piecewise:['Hàm số từng đoạn','Đặt biểu thức và điều kiện tương ứng cạnh nhau.'],
 integral:['Tích phân có cận','Trình bày các bước tính một tích phân đơn giản.'],
 variation:['Bảng biến thiên TikZ','Bảng dấu đạo hàm và biến thiên của hàm y=x²; dùng tkz-tab.'],
 timeline:['Sơ đồ ba bước','Dùng TikZ để vẽ các mốc trên một mũi tên.']
};
export const libraryProjects=[
 ['mathbook','Sổ tay Toán A4 kiểu MAIN3','Mẫu sách chia rõ phần khai báo, lề, đầu trang, ký hiệu Toán, mục lục, bảng biến thiên và đồ thị.',mathBook],
 ['cropped','Hình TikZ cắt sát lề','Mẫu standalone để tải PDF cắt sát hình, thay vì để cả trang A4.',croppedTikz],
 ['blank','Tài liệu trắng A4','Tệp hoàn chỉnh, có lề và cấu hình tiếng Việt.',blank],
 ['lesson','Bài giảng có đồ thị','Mẫu chia mục: quan sát, giải thích và tự luyện.',lesson],
 ['worksheet','Phiếu học tập hình học','Có hình minh họa, dòng họ tên và bài tự luyện.',worksheet],
 ['handout','Tóm tắt công thức Toán','Một trang có hệ phương trình, vectơ và tích phân.',handout],
 ['tikz','Hình TikZ đầu tiên','Một hình tam giác, có thể biên dịch ngay.',snippets.triangle],
 ['report','Báo cáo ngắn','Mẫu trình bày mục tiêu, kết quả và bảng số liệu.',t`\section*{Báo cáo đo đạc}
\subsection*{Mục tiêu}
Ghi lại các kích thước đo được.
\subsection*{Kết quả}
`+snippets.table]
];
export const librarySnippets=Object.entries(snippets).map(([id,value])=>[id,...labels[id],value]);
export const lessons=[
 ['01 · Từ công thức đến tệp .tex','Thử trong 3 phút: mở bài và nhìn PDF. $…$ đặt công thức trong câu; \\[…\\] tách công thức thành dòng riêng. Đổi −3x thành −6x, dự đoán đạo hàm rồi sửa −3 thành −6 ở dòng dưới và biên dịch lại. Mở “Xem mã .tex đầy đủ” để xem ChdTex thêm gì phía trên.',t`Xét hàm số $f(x)=x^3-3x$. Ta có
\[
  f'(x)=3x^2-3.
\]`],
 ['02 · Công thức','Thử gõ ký hiệu. Đặt một dấu $ ở mỗi đầu để công thức nằm trong dòng chữ.',t`Diện tích hình vuông là $S=a^2$.`],
 ['03 · Chia mục','Dùng section để đặt tiêu đề. Dấu sao giúp tiêu đề không đánh số.',t`\section*{Định lí Pythagore}
Trong tam giác vuông, ta có
\[
  a^2+b^2=c^2.
\]`],
 ['04 · Hình đầu tiên','Một lệnh TikZ đã đủ để vẽ. ChdTex thêm phần bao cần thiết ở lần biên dịch.',t`\draw[thick,teal] (0,0)--(2,0)--(1,1.7)--cycle;`]
];
export const recipeFields={
 fraction:[['Tử số','x^2+1'],['Mẫu số','x-2']],
 radical:[['Biểu thức dưới dấu căn','x^2+4']],
 system:[['Mỗi dòng một phương trình','2x+y=7\nx-y=2']],
 matrix:[['Mỗi dòng là một hàng, ngăn cột bằng dấu chấm phẩy','1; 2\n3; 4']],
 table:[['Mỗi dòng là một hàng, ngăn cột bằng dấu chấm phẩy','Đại lượng; Giá trị\nChiều dài; 12\nChiều rộng; 4']],
 list:[['Mỗi dòng một mục','Đọc yêu cầu.\nViết lời giải.\nKiểm tra kết quả.']]
};
const textTex=s=>s.replace(/[\\{}$&#%_~^]/g,c=>({'\\':'\\textbackslash{}','~':'\\textasciitilde{}','^':'\\textasciicircum{}'}[c]??'\\'+c));
export function makeRecipe(kind,values){
 const lines=String(values[0]).split(/\r?\n/).map(s=>s.trim()).filter(Boolean).slice(0,20);
 const math=s=>'\\[\n  '+s+'\n\\]';
 if(kind==='fraction')return math('\\frac{'+(values[0].trim()||'a')+'}{'+(values[1].trim()||'b')+'}');
 if(kind==='radical')return math('\\sqrt{'+(values[0].trim()||'x')+'}');
 if(kind==='system')return math('\\begin{cases}\n    '+(lines.length?lines:['x+y=1','x-y=0']).join(' \\\\\n    ')+'\n  \\end{cases}');
 if(kind==='list')return '\\begin{enumerate}\n'+(lines.length?lines:['Mục thứ nhất']).map(s=>'  \\item '+textTex(s)).join('\n')+'\n\\end{enumerate}';
 if(kind==='matrix'||kind==='table'){
  const rows=(lines.length?lines:['1; 2']).map(s=>s.split(';',10).map(c=>c.trim()));
  const width=Math.max(...rows.map(r=>r.length));
  const tabular=kind==='table';
  const grid=rows.map(r=>Array.from({length:width},(_,i)=>tabular?textTex(r[i]||''):r[i]||'0').join(' & ')).join(' \\\\\n    ');
  if(tabular)return '\\begin{tabular}{'+'l'.repeat(width)+'}\n    '+grid+'\n\\end{tabular}';
  return math('\\begin{pmatrix}\n    '+grid+'\n  \\end{pmatrix}');
 }
 return '';
}
