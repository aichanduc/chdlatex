const t=String.raw;
// Original minimal ChdTex compatibility layer, not the ex_test package.
export const chdExam=t`\NeedsTeXFormat{LaTeX2e}
\ProvidesPackage{chdexam}[2026/12/05 ChdTex demo exam dialect]
\RequirePackage{xparse}
\newcounter{chdquestion}
\let\c@ex\c@chdquestion
\let\theex\thechdquestion
\newenvironment{ex}{\refstepcounter{chdquestion}\par\medskip\noindent\textbf{Câu \thechdquestion. }\ignorespaces}{\par\medskip}
\newenvironment{bt}{\begin{ex}}{\end{ex}}
\newenvironment{vd}{\refstepcounter{chdquestion}\par\medskip\noindent\textbf{Ví dụ \thechdquestion. }\ignorespaces}{\par\medskip}
\providecommand\True{}
\providecommand\choice[4]{\par\smallskip\noindent\textbf{A. }#1\par\noindent\textbf{B. }#2\par\noindent\textbf{C. }#3\par\noindent\textbf{D. }#4\par}
\providecommand\choiceTF[4]{\par\smallskip\noindent\textbf{a) }#1\par\noindent\textbf{b) }#2\par\noindent\textbf{c) }#3\par\noindent\textbf{d) }#4\par}
\NewDocumentCommand{\shortans}{O{}m}{\par\noindent\textit{Trả lời: }\rule{2cm}{.4pt}}
\newif\ifchdsolutions
\chdsolutionsfalse
\DeclareOption{solutions}{\chdsolutionstrue}
\ProcessOptions\relax
\providecommand\loigiai[1]{\ifchdsolutions\par\noindent\textbf{Lời giải. }#1\par\fi}
\NewDocumentCommand{\immini}{O{}mm}{\par\noindent\begin{minipage}{.55\linewidth}#2\end{minipage}\hfill\begin{minipage}{.4\linewidth}#3\end{minipage}\par}
\endinput
`;
