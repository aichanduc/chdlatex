const t=String.raw;
export const preamble=t`\documentclass[12pt,a4paper]{article}
\usepackage[utf8]{inputenc}
\usepackage[T5]{fontenc}
\usepackage{amsmath,amssymb,tikz}
\usepackage[margin=20mm]{geometry}
\usepackage{chdexam}
\begin{document}
`;
export const end=t`
\end{document}
`;
export const snippet={
mc:t`
\begin{ex}%[2D1N1-1]
Hàm số $f(x)=x^2$ đồng biến trên khoảng nào?
\choice{$(-2;0)$}{\True $(0;2)$}{$(-1;1)$}{$(-3;-1)$}
\loigiai{Vì $f'(x)=2x>0$ khi $x>0$.}
\end{ex}
`,
tf:t`
\begin{ex}%[2D1H1-2]
Xét hàm số $f(x)=x^2$.
\choiceTF{\True $f(0)=0$.}{$f'(x)=x$.}{\True $f(2)=4$.}{$f$ đồng biến trên $\mathbb{R}$.}
\loigiai{Đạo hàm là $f'(x)=2x$. Xét dấu ở hai phía của $0$.}
\end{ex}
`,
short:t`
\begin{ex}%[2D1V1-1]
Tìm giá trị nhỏ nhất của $x^2-4x+9$.
\shortans{5}
\loigiai{Ta có $x^2-4x+9=(x-2)^2+5\ge 5$. Dấu bằng khi $x=2$.}
\end{ex}
`,
tikz:t`
\begin{center}
\begin{tikzpicture}[scale=0.85,>=stealth]
 \draw[->,gray] (-2.8,0)--(2.8,0) node[right] {$x$};
 \draw[->,gray] (0,-0.5)--(0,4.8) node[above] {$y$};
 \draw[very thick,teal,domain=-2.05:2.05,samples=80,smooth] plot (\x,{\x*\x});
 \node[teal,anchor=west] at (0.8,3.9) {$y=x^2$};
\end{tikzpicture}
\end{center}
`};
export const samples={exam:preamble+t`\begin{center}
{\Large\bfseries ChdTex | Ôn tập Toán 12}\\[4pt]
Đề mẫu: Đạo hàm và đồ thị
\end{center}

\section*{I. Trắc nghiệm nhiều lựa chọn}
`+snippet.mc+t`
\begin{ex}%[2D1H2-1]
Đồ thị nào sau đây được vẽ trong hình?
`+snippet.tikz+t`
\choice{\True $y=x^2$}{$y=-x^2$}{$y=x^3$}{$y=2x$}
\loigiai{Đồ thị là một parabol có đỉnh tại gốc tọa độ.}
\end{ex}
\section*{II. Trắc nghiệm đúng / sai}
`+snippet.tf+t`\section*{III. Trả lời ngắn}
`+snippet.short+end,basic:preamble+t`
\section*{Đọc đồ thị từ trái sang phải}
Hàm số $y=x^2$ nghịch biến trên $(-\infty;0)$ và đồng biến trên $(0;+\infty)$.
\[
 f'(x)=2x.
\]
`+snippet.tikz+end,blank:preamble+end};
export const chdExam=t`\NeedsTeXFormat{LaTeX2e}
\ProvidesPackage{chdexam}[2026/12/05 ChdTex demo exam dialect]
\RequirePackage{xparse}
\newcounter{chdquestion}
\newenvironment{ex}{\refstepcounter{chdquestion}\par\medskip\noindent\textbf{Câu \thechdquestion. }\ignorespaces}{\par\medskip}
\newenvironment{bt}{\begin{ex}}{\end{ex}}
\providecommand\True{}
\providecommand\choice[4]{\par\smallskip\noindent\textbf{A. }#1\par\noindent\textbf{B. }#2\par\noindent\textbf{C. }#3\par\noindent\textbf{D. }#4\par}
\providecommand\choiceTF[4]{\par\smallskip\noindent\textbf{a) }#1\par\noindent\textbf{b) }#2\par\noindent\textbf{c) }#3\par\noindent\textbf{d) }#4\par}
\NewDocumentCommand{\shortans}{O{}m}{\par\noindent\textit{Trả lời: }\rule{2cm}{.4pt}}
\newif\ifchdsolutions
\chdsolutionsfalse
\DeclareOption{solutions}{\chdsolutionstrue}
\ProcessOptions\relax
\providecommand\loigiai[1]{\ifchdsolutions\par\noindent\textbf{Lời giải. }#1\par\fi}
\providecommand\immini[2]{\par\noindent\begin{minipage}{.55\linewidth}#1\end{minipage}\hfill\begin{minipage}{.4\linewidth}#2\end{minipage}\par}
\endinput
`;
