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
\newif\ifchdsolutions
\chdsolutionsfalse
\DeclareOption{solutions}{\chdsolutionstrue}
\ProcessOptions\relax
\providecommand\True{}
% Inspect only a leading marker; do not expand formulas or run choice text twice.
\ExplSyntaxOn
\cs_new_protected:Npn \chdoption #1#2 {
  \par\noindent\textbf{#1}\space
  \tl_if_head_eq_meaning:nNT {#2} \True {
    \ifchdsolutions\textbf{[Đúng]}\space\fi
  }
  #2
}
\ExplSyntaxOff
\providecommand\choice[4]{\par\smallskip\chdoption{A.}{#1}\chdoption{B.}{#2}\chdoption{C.}{#3}\chdoption{D.}{#4}\par}
\providecommand\choiceTF[4]{\par\smallskip\chdoption{a)}{#1}\chdoption{b)}{#2}\chdoption{c)}{#3}\chdoption{d)}{#4}\par}
\newenvironment{itemchoice}{\begin{enumerate}\renewcommand{\labelenumi}{\alph{enumi})}}{\end{enumerate}}
\providecommand\itemch{\item}
\NewDocumentCommand{\shortans}{O{}m}{\par\noindent\ifchdsolutions
  \textbf{Đáp án: }#2\else\textit{Trả lời: }\rule{2cm}{.4pt}\fi\par}
\providecommand\loigiai[1]{\ifchdsolutions\par\noindent\textbf{Lời giải. }#1\par\fi}
\NewDocumentCommand{\immini}{O{}mm}{\par\noindent\begin{minipage}{.55\linewidth}#2\end{minipage}\hfill\begin{minipage}{.4\linewidth}#3\end{minipage}\par}
\endinput
`;
