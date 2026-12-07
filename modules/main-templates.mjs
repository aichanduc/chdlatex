// Original ChdTex classroom templates. Standard TeX Live packages only.
const t=String.raw;
function document({title,series,sub,accent,body,extra='',paper='a4paper,11pt',footer='ChdTex Studio'}){
 return t`% !TeX program = pdflatex
% CHĐ: sửa tiêu đề, dòng phụ hoặc mã màu bên dưới để dùng cho bài của mình.
\documentclass[${paper}]{article}
\usepackage[utf8]{inputenc}
\usepackage[T5]{fontenc} % Tiếng Việt: cài VnTeX nếu bản TeX Live còn thiếu.
\usepackage[margin=2cm]{geometry}
\usepackage{amsmath,amssymb,xcolor}
\usepackage{fancyhdr,booktabs,array}
${extra}
\definecolor{MainAccent}{HTML}{${accent}}
\definecolor{MainInk}{HTML}{182638}
\newcommand{\chuDe}{${title}}
\newcommand{\dongPhu}{${sub}}
\newcommand{\nhanTrang}[1]{\noindent\textcolor{MainAccent}{\textbf{\small #1}}\par}
% Khung dùng được ở mọi bài: \begin{ghinho}{Tên khung} ... \end{ghinho}.
\newenvironment{ghinho}[1]{\par\medskip\noindent\begin{minipage}{\linewidth}
  {\color{MainAccent}\hrule height 1pt}\smallskip
  \noindent\textbf{\textcolor{MainAccent}{#1}}\par\smallskip\noindent
}{\par\smallskip{\color{MainAccent!35}\hrule}\end{minipage}\par\medskip}
\newcommand{\muc}[1]{\par\medskip\noindent{\large\textbf{\textcolor{MainAccent}{#1}}}\par\smallskip}
\setlength{\parindent}{0pt}
\setlength{\parskip}{0.48em}
\setlength{\headheight}{15pt}
\pagestyle{fancy}
\fancyhf{}
\fancyhead[L]{\small\textcolor{MainAccent}{${series}}}
\fancyhead[R]{\small CHĐ}
\fancyfoot[L]{\footnotesize ${footer}}
\fancyfoot[R]{\footnotesize Trang \thepage}
\renewcommand{\headrulewidth}{0.35pt}
\begin{document}
\color{MainInk}
{\Huge\bfseries \chuDe\par}
\vspace{0.3em}
{\large\textcolor{MainAccent}{\dongPhu}\par}
\medskip
${body}
\end{document}
`;
}
const graph=t`\usepackage{pgfplots}
\pgfplotsset{compat=1.18}`;
const tikz=t`\usepackage{tikz}`;
const rows=[
 {
 id:'chuyen-de',name:'Chuyên đề Toán',category:'Bài giảng',accent:'145D52',
 description:'Mục tiêu, ghi nhớ và ví dụ giải từng bước. Đồ thị giúp học sinh nhìn thấy dấu của đạo hàm.',
 title:'Tính đơn điệu của hàm số',series:'CHUYÊN ĐỀ TOÁN 12',sub:'Nhìn đồ thị trước, kiểm tra bằng đạo hàm sau',extra:graph,
 body:t`\nhanTrang{01 / MỤC TIÊU}
Đọc khoảng đồng biến, nghịch biến từ đồ thị và dùng dấu của đạo hàm để giải thích.

\begin{ghinho}{Điều cần nhớ}
Nếu \(f'(x)>0\) trên một khoảng thì \(f\) đồng biến trên khoảng đó. Nếu \(f'(x)<0\) thì \(f\) nghịch biến trên khoảng đó.
\end{ghinho}

\muc{02 / Một ví dụ}
Với \(f(x)=x^2-2x+2\), ta có \(f'(x)=2(x-1)\).
Đạo hàm âm khi \(x<1\), dương khi \(x>1\). Vậy \(f\) nghịch biến trên
\((-\infty,1)\) và đồng biến trên \((1,+\infty)\).

\begin{center}
\begin{tikzpicture}
\begin{axis}[axis lines=middle,axis equal image,xmin=-1.6,xmax=3.6,ymin=-.4,ymax=6,
height=7cm,width=9cm,xlabel=$x$,ylabel=$y$,grid=major,grid style={gray!18}]
\addplot[MainAccent,very thick,domain=-1.1:1,samples=45]{x^2-2*x+2};
\addplot[orange!80!black,very thick,domain=1:3.1,samples=45]{x^2-2*x+2};
\addplot[only marks,mark=*,MainInk] coordinates {(1,1)};
\node[anchor=south] at (axis cs:1,1.15) {\((1;1)\)};
\end{axis}
\end{tikzpicture}
\end{center}

\muc{03 / Tự kiểm tra}
Tìm các khoảng đơn điệu nếu thay \(f(x)\) bằng \(-f(x)\).`
 },
 {
 id:'so-tay',name:'Sổ tay ôn tập',category:'Ôn tập',accent:'254C89',
 description:'Bố cục hai cột, dùng cho công thức, lỗi thường gặp và câu tự kiểm tra. Một trang dễ in.',
 title:'Sổ tay đạo hàm',series:'ÔN TẬP TOÁN 12',sub:'Nhớ công thức, tránh lỗi dấu',extra:t`\usepackage{multicol}`,
 body:t`Kiểm tra điều kiện xác định trước khi đạo hàm hoặc giải \(f'(x)=0\).
\setlength{\columnsep}{1cm}
\begin{multicols}{2}
\muc{Các quy tắc}
\[
(uv)'=u'v+uv',\qquad
\left(\frac{u}{v}\right)'=\frac{u'v-uv'}{v^2}.
\]
Công thức thương dùng tại những điểm \(v\ne0\).
\begin{ghinho}{Nhận diện hàm hợp}
Nếu \(y=g(u(x))\), hãy đạo hàm hàm ngoài rồi nhân với \(u'(x)\).
\end{ghinho}
\muc{Thử ngay}
Với \(y=(3x-1)^4\), hãy xác định hàm trong và tính \(y'\).
\columnbreak
\muc{Ba lỗi thường gặp}
\begin{enumerate}
\item Đảo thứ tự hai hạng tử ở tử số.
\item Quên nhân đạo hàm hàm trong.
\item Xét dấu qua điểm không thuộc tập xác định.
\end{enumerate}
\begin{ghinho}{Tự đối chiếu}
Hàm trong là \(u=3x-1\). Do đó \(y'=12(3x-1)^3\).
\end{ghinho}
\end{multicols}
\muc{Câu hỏi cuối trang}
Vì sao không được kết luận hàm số \(y=1/x\) nghịch biến trên toàn bộ
\(\mathbb R\setminus\{0\}\) chỉ dựa vào \(y'<0\)?`
 },
 {
 id:'phieu-lop',name:'Phiếu hoạt động trên lớp',category:'In phát tay',accent:'333A40',
 description:'Bản in đen trắng, có chỗ ghi tên nhóm, dự đoán, lập luận và kết luận.',
 title:'Thử thách hình chữ nhật',series:'PHIẾU HOẠT ĐỘNG',sub:'10 phút  /  làm việc theo cặp  /  trao đổi kết quả',
 body:t`Họ và tên: \rule{7cm}{0.35pt}\hfill Lớp: \rule{2cm}{0.35pt}

\begin{ghinho}{Tình huống}
Một hình chữ nhật có chu vi \(24\,\mathrm{m}\). Nhóm em muốn tìm kích thước để diện tích lớn nhất.
\end{ghinho}

\muc{1. Dự đoán}
Chiều dài và chiều rộng bằng nhau hay khác nhau? Giải thích trực giác của nhóm.\par
\vspace{1.1cm}\hrule\medskip

\muc{2. Lập mô hình}
Gọi một cạnh là \(x\) mét. Viết cạnh còn lại, điều kiện của \(x\) và biểu thức diện tích \(S(x)\).\par
\vspace{1.4cm}\hrule\medskip

\muc{3. Kiểm chứng}
Dùng \(S(x)=36-(x-6)^2\) để kiểm tra dự đoán. Ghi kích thước, diện tích và đơn vị.\par
\vspace{1.4cm}\hrule\medskip

\muc{4. Chia sẻ}
Nếu chu vi thay đổi, lập luận nào trong bài vẫn áp dụng được?`
 },
 {
 id:'hinh-hoc',name:'Ghi chú hình học TikZ',category:'Hình học',accent:'4F3C87',
 description:'Một hình hình học có dựng đường cao bằng phép chiếu TikZ, dấu vuông góc và tọa độ chỉnh được.',
 title:'Dựng đường cao',series:'GHI CHÚ HÌNH HỌC',sub:'Tam giác / hình chiếu vuông góc / TikZ chuẩn',
 extra:tikz+t`
\usetikzlibrary{calc,angles,quotes}`,
 body:t`\begin{ghinho}{Cách dựng}
Với \(A\notin BC\), gọi \(H\) là hình chiếu vuông góc của \(A\) lên đường thẳng \(BC\).
Khi ấy \(AH\perp BC\). Điểm \(H\) có thể nằm ngoài đoạn \(BC\).
\end{ghinho}

\begin{center}
\begin{tikzpicture}[scale=1.25]
\coordinate (A) at (1.1,2.6);
\coordinate (B) at (0,0);
\coordinate (C) at (4,0);
\coordinate (H) at ($(B)!(A)!(C)$);
\path[fill=MainAccent!7] (A)--(B)--(C)--cycle;
\draw[MainAccent,very thick] (A)--(B)--(C)--cycle;
\draw[MainAccent,dashed,thick] (A)--(H);
\pic[draw=MainAccent,angle radius=3mm]{right angle=C--H--A};
\foreach \P/\pos in {A/above,B/below left,C/below right,H/below}
 \fill[MainAccent] (\P) circle (1.35pt) node[\pos,text=MainInk] {$\P$};
\end{tikzpicture}
\end{center}

\muc{Đổi hình để quan sát}
Đưa \(A\) sang \((-1;2.6)\). TikZ dựng lại \(H\) từ các tọa độ, không cần tính tay.
Nếu \(H\) nằm ngoài đoạn \(BC\), vẽ thêm phần kéo dài để thấy chân đường cao.`
 },
 {
 id:'thong-ke',name:'Tài liệu thống kê',category:'Dữ liệu',accent:'8B4927',
 description:'Bảng tần số, biểu đồ cột với trục ghi rõ ý nghĩa và ví dụ tính trung bình có trọng số.',
 title:'Kể chuyện bằng dữ liệu',series:'THỐNG KÊ PHỔ THÔNG',sub:'Bảng tần số / biểu đồ / số trung bình',extra:graph,
 body:t`Một lớp khảo sát số buổi đọc sách trong tuần. Dưới đây là số liệu minh họa của \(20\) học sinh.

\begin{center}
\setlength{\tabcolsep}{14pt}
\begin{tabular}{lrrrr}
\toprule
Số buổi \(x_i\) & 0 & 1 & 2 & 3\\
\midrule
Tần số \(n_i\) & 2 & 5 & 8 & 5\\
\bottomrule
\end{tabular}

\medskip
\begin{tikzpicture}
\begin{axis}[ybar,bar width=16pt,width=10.5cm,height=5.8cm,
xmin=-.55,xmax=3.55,ymin=0,ymax=10,xtick={0,1,2,3},ytick={0,2,4,6,8,10},
xlabel={Số buổi},ylabel={Số học sinh},nodes near coords]
\addplot[fill=MainAccent!38,draw=MainAccent] coordinates {(0,2) (1,5) (2,8) (3,5)};
\end{axis}
\end{tikzpicture}
\end{center}

\begin{ghinho}{Đọc và giải thích}
Nhóm thường gặp nhất đọc \(2\) buổi. Trung bình mỗi học sinh đọc
\[
\overline x=\frac{0\cdot2+1\cdot5+2\cdot8+3\cdot5}{20}=1{,}8\text{ buổi}.
\]
Hai con số trả lời hai câu hỏi khác nhau: giá trị nào phổ biến nhất, và mỗi người đọc trung bình bao nhiêu.
\end{ghinho}`
 },
 {
 id:'bia',name:'Trang bìa tài liệu Toán',category:'Trang bìa',accent:'15576E',
 description:'Bìa A4 có lưới tọa độ và đồ thị bậc hai vẽ bằng TikZ. Sửa nhanh tên chủ đề, khối lớp, tác giả và năm học.',
 title:'Toán học qua hình vẽ',series:'TÀI LIỆU CHUYÊN ĐỀ',sub:'Tập 01 / Giải tích và đồ thị',extra:tikz,
 body:t`\thispagestyle{empty}
\newcommand{\tacGia}{Chân Đức}
\newcommand{\doiTuong}{Dành cho học sinh lớp 12}
\newcommand{\namHoc}{Năm học 2026--2027}
\vspace{1em}
\nhanTrang{\doiTuong}

\vfill
\begin{center}
\begin{tikzpicture}[x=1.3cm,y=1.05cm]
\fill[MainAccent!7,rounded corners=6pt] (-4,-.65) rectangle (4,5.65);
\draw[MainAccent!18,step=1cm] (-3.8,-.4) grid (3.8,5.4);
\draw[->,MainAccent!70] (-3.8,0)--(3.85,0) node[below left] {$x$};
\draw[->,MainAccent!70] (0,-.4)--(0,5.45) node[below right] {$y$};
\draw[MainAccent,line width=2pt,domain=-3.25:3.25,samples=85]
 plot (\x,{0.40*(\x)^2+0.45});
\node[MainAccent,fill=white,rounded corners,inner sep=5pt] at (2.55,4.75)
  {\(y=0{,}4x^2+0{,}45\)};
\end{tikzpicture}
\end{center}
\vfill

{\color{MainAccent}\hrule height 1pt}
\noindent\textbf{\tacGia}\hfill\namHoc\par`
 }
];
export const mainTemplates=rows.map(row=>({
 id:row.id,name:row.name,category:row.category,description:row.description,
 filename:'chdtex-'+row.id+'.tex',code:document(row)
}));
