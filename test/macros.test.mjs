// Macros that program TeX. What each should print is what pdfLaTeX (TeX Live)
// prints for the same lines, spaces aside.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toHTML } from '../dist/hatex.mjs';

const r = String.raw;
const CASES = [
  ['def-delim', r`\def\pair(#1,#2){[#1;#2]}\pair(a,b) \pair({x,y},z)`, "[a;b][x,y;z]"],
  ['def-delim2', r`\def\until#1\stop{<#1>}\until abc def\stop{} end`, "<abcdef>end"],
  ['def-delim-word', r`\def\kv#1=#2;{#1 is #2.}\kv a=b; \kv colour=red;`, "aisb.colourisred."],
  ['def-prefix', r`\def\x!#1!{(#1)}\x!hi! done`, "(hi)done"],
  ['csname', r`\expandafter\def\csname my-name\endcsname{Hello}\csname my-name\endcsname`, "Hello"],
  ['csname-num', r`\expandafter\newcommand\csname v1\endcsname[1]{V(#1)}\csname v1\endcsname{q}`, "V(q)"],
  ['namedef', r`\makeatletter\@namedef{foo:1}{one}\@namedef{foo:2}#1{two #1}\@nameuse{foo:1} \@nameuse{foo:2}{x}\makeatother`, "onetwox"],
  ['expandafter', r`\def\a{b}\def\show#1{(#1)}\expandafter\show\a c`, "(b)c"],
  ['edef', r`\def\n{1}\edef\m{\n 2}\def\n{9}\m\ and \n`, "12and9"],
  ['gdef-group', r`{\gdef\gg{global}\def\hh{local}\hh}\gg`, "localglobal"],
  ['scope', r`\def\sc{outer}{\def\sc{inner}\sc} \sc`, "innerouter"],
  ['scope-env', r`\newcommand\se{outer}\begin{center}\renewcommand\se{inner}\se\end{center}\se`, "innerouter"],
  ['let-copy', r`\def\q{old}\let\qq\q\def\q{new}\qq\ \q`, "oldnew"],
  ['let-wrap', r`\let\oldemph\emph\renewcommand\emph[1]{\oldemph{<#1>}}\emph{x}`, "<x>"],
  ['ifx', r`\def\a{x}\def\b{x}\def\c{y}\ifx\a\b same\else diff\fi, \ifx\a\c same\else diff\fi`, "same,diff"],
  ['ifx-empty', r`\makeatletter\newcommand\opt[1]{\def\tmp{#1}\ifx\tmp\@empty empty\else got #1\fi}\opt{} \opt{z}\makeatother`, "emptygotz"],
  ['if-empty2', r`\newcommand\oo[1]{\if\relax\detokenize{#1}\relax none\else [#1]\fi}\oo{} \oo{k}`, "none[k]"],
  ['if-char', r`\newcommand\ch[1]{\if a#1first\else other\fi}\ch a \ch b`, "firstother"],
  ['ifnum', r`\newcommand\bsize[1]{\ifnum#1>10 large\else small\fi}\bsize{5} \bsize{50}`, "smalllarge"],
  ['ifnum-nest', r`\newcommand\sgn[1]{\ifnum#1<0 neg\else\ifnum#1=0 zero\else pos\fi\fi}\sgn{-3} \sgn{0} \sgn{4}`, "negzeropos"],
  ['ifcase', r`\newcommand\dday[1]{\ifcase#1 Mon\or Tue\or Wed\else Other\fi}\dday{0} \dday{2} \dday{7}`, "MonWedOther"],
  ['ifodd', r`\newcommand\od[1]{\ifodd#1 odd\else even\fi}\od{3} \od{8}`, "oddeven"],
  ['ifdim', r`\ifdim 2cm>1in yes\else no\fi \ifdim 3cm>1in yes\else no\fi`, "noyes"],
  ['ifdefined', r`\ifdefined\nothere A\else B\fi \ifdefined\textbf A\else B\fi`, "BA"],
  ['ifcsname', r`\ifcsname nothere\endcsname A\else B\fi \ifcsname textbf\endcsname A\else B\fi`, "BA"],
  ['unless', r`\unless\ifnum1>2 good\else bad\fi`, "good"],
  ['count', r`\newcount\k \k=5 \advance\k by 3 \the\k\ \multiply\k by 2 \number\k`, "816"],
  ['counter', r`\newcounter{z}\setcounter{z}{4}\stepcounter{z}\addtocounter{z}{10}\arabic{z} \roman{z} \Alph{z} \thez`, "15xvO15"],
  ['counter-macro', r`\newcounter{ex}\newcommand\ex{\stepcounter{ex}Example \theex: }\ex a. \ex b.`, "Example1:a.Example2:b."],
  ['counter-the', r`\newcounter{q}\renewcommand\theq{Q-\arabic{q}}\newcommand\qq{\refstepcounter{q}\theq}\qq, \qq`, "Q-1,Q-2"],
  ['counter-within', r`\newcounter{o}\newcounter{i}[o]\stepcounter{o}\stepcounter{i}\stepcounter{i}\theo.\thei\ \stepcounter{o}\theo.\thei`, "1.22.0"],
  ['value', r`\newcounter{w}\setcounter{w}{7}\ifnum\value{w}>5 big\else small\fi`, "big"],
  ['numexpr', r`\the\numexpr 3*(4+5)-1\relax\ \the\numexpr 7/2\relax`, "264"],
  ['loop', r`\newcount\i \i=1 \loop \the\i, \advance\i by 1 \ifnum\i<5 \repeat done`, "1,2,3,4,done"],
  ['whiledo', r`\newcounter{c}\setcounter{c}{0}\whiledo{\value{c}<3}{\stepcounter{c}[\arabic{c}]} end`, "[1][2][3]end"],
  ['foreach', r`\foreach \x in {a,b,c} {<\x>} end`, "<a><b><c>end"],
  ['foreach-range', r`\foreach \x in {1,...,5} {\x;}`, "1;2;3;4;5;"],
  ['foreach-step', r`\foreach \x in {0,2,...,8} {\x;}`, "0;2;4;6;8;"],
  ['foreach-pair', r`\foreach \x/\y in {1/a,2/b} {\x=\y;}`, "1=a;2=b;"],
  ['foreach-count', r`\foreach \x [count=\i] in {p,q} {\i:\x;}`, "1:p;2:q;"],
  ['for', r`\makeatletter\@for\x:=a,b,c\do{(\x)}\makeatother`, "(a)(b)(c)"],
  ['tfor', r`\makeatletter\@tfor\x:=xyz\do{(\x)}\makeatother`, "(x)(y)(z)"],
  ['ifstar', r`\makeatletter\newcommand\cmd{\@ifstar\cmds\cmdn}\newcommand\cmds[1]{star #1}\newcommand\cmdn[1]{plain #1}\makeatother\cmd{a} \cmd*{b}`, "plainastarb"],
  ['ifnextchar', r`\makeatletter\newcommand\opta{\@ifnextchar[{\optb}{\optb[def]}}\def\optb[#1]#2{#1-#2}\makeatother\opta{a} \opta[z]{b}`, "def-az-b"],
  ['onedot', r`\makeatletter\DeclareRobustCommand\onedot{\futurelet\@let@token\@onedot}\def\@onedot{\ifx\@let@token.\else.\null\fi\xspace}\def\eg{\emph{e.g}\onedot}\def\etal{\emph{et al}\onedot}\makeatother\eg cats, \etal. End`, "e.g.cats,etal.End"],
  ['firstoftwo', r`\makeatletter\@firstoftwo{a}{b}\@secondoftwo{c}{d}\@gobble{e}f\makeatother`, "adf"],
  ['ifundefined', r`\makeatletter\@ifundefined{nope}{undef}{def} \@ifundefined{textbf}{undef}{def}\makeatother`, "undefdef"],
  ['romannumeral', r`\romannumeral 14 \uppercase\expandafter{\romannumeral 9}`, "xivIX"],
  ['rmnum', r`\makeatletter\newcommand\Rmnum[1]{\uppercase\expandafter{\romannumeral #1\relax}}\newcommand\rmnum[1]{\romannumeral #1}\makeatother Type \Rmnum{3} and \rmnum{4}.`, "TypeIIIandiv."],
  ['nested-def', r`\newcommand\mk[2]{\expandafter\newcommand\csname get#1\endcsname{#2}}\mk{abc}{ABC}\mk{def}{DEF}\getabc\ \getdef`, "ABCDEF"],
  ['nested-def-args', r`\def\mkk#1{\def\inner##1{#1:##1}}\mkk{A}\inner{x} \mkk{B}\inner{y}`, "A:xB:y"],
  ['newif', r`\newif\iffoo\foofalse\iffoo a\else b\fi\footrue\iffoo a\else b\fi`, "ba"],
  ['newif-macro', r`\newif\ifbar\newcommand\on{\bartrue}\on\ifbar yes\else no\fi`, "yes"],
  ['ifthenelse', r`\newcommand\itt[1]{\ifthenelse{\equal{#1}{a}}{is a}{not a}}\itt{a} \itt{b}`, "isanota"],
  ['ifthenelse-num', r`\ifthenelse{3>2 \and \not 1>2}{T}{F} \ifthenelse{\isodd{4}}{odd}{even}`, "Teven"],
  ['etool-csdef', r`\csdef{key-a}{valA}\csuse{key-a}\ifcsdef{key-b}{B}{noB}`, "valAnoB"],
  ['etool-list', r`\renewcommand\do[1]{<#1>}\docsvlist{a,b,c}`, "<a><b><c>"],
  ['etool-forcsv', r`\newcommand\w[1]{<#1>}\forcsvlist{\w}{a,b,c}`, "<a><b><c>"],
  ['etool-ifempty', r`\newcommand\e[1]{\ifstrempty{#1}{none}{has #1}}\e{} \e{x}`, "nonehasx"],
  ['etool-ifdefstring', r`\def\mode{fast}\ifdefstring{\mode}{fast}{F}{S}`, "F"],
  ['etool-ifnumcomp', r`\ifnumcomp{3}{<}{5}{lt}{ge} \ifnumequal{2}{2}{eq}{ne} \ifnumgreater{1}{2}{gt}{ng}`, "lteqng"],
  ['etool-appto', r`\def\li{a}\appto\li{b}\preto\li{c}\li`, "cab"],
  ['etool-toggle', r`\newtoggle{t}\toggletrue{t}\iftoggle{t}{on}{off}`, "on"],
  ['etool-ifdef', r`\ifdef{\nope}{D}{U} \ifundef{\nope}{U}{D} \ifdefempty{\empty}{E}{N}`, "UUE"],
  ['xparse-o', r`\NewDocumentCommand\xo{o m}{\IfNoValueTF{#1}{none}{#1}:#2}\xo{a} \xo[b]{c}`, "none:ab:c"],
  ['xparse-s', r`\NewDocumentCommand\xs{s m}{\IfBooleanTF{#1}{star}{plain} #2}\xs{a} \xs*{b}`, "plainastarb"],
  ['xparse-O', r`\NewDocumentCommand\xO{O{def} m O{end}}{#1/#2/#3}\xO{a} \xO[b]{c}[d]`, "def/a/endb/c/d"],
  ['xparse-e', r`\NewDocumentCommand\xe{m e{^_}}{#1\IfValueT{#2}{ up #2}\IfValueT{#3}{ down #3}}\xe{a} \xe{a}^{b} \xe{a}_{c}^{d}`, "aaupbaupddownc"],
  ['xparse-split', r`\NewDocumentCommand\xl{>{\SplitList{,}}m}{\ProcessList{#1}{\xli}}\newcommand\xli[1]{<#1>}\xl{a,b,c}`, "<a><b><c>"],
  ['xparse-env', r`\NewDocumentEnvironment{xenv}{O{T} m}{[#1 #2: }{]}\begin{xenv}{a}body\end{xenv} \begin{xenv}[U]{b}body\end{xenv}`, "[Ta:body][Ub:body]"],
  ['xstring', r`\IfStrEq{a}{a}{same}{diff} \IfSubStr{hello}{ell}{in}{out} \StrLen{hello} \StrSubstitute{a-b-c}{-}{+} \StrBefore{key=val}{=} \StrBehind{key=val}{=}`, "samein5a+b+ckeyval"],
  ['xstring-store', r`\StrLen{abcd}[\len]\len\ \StrLeft{abcd}{2} \StrRight{abcd}{1} \StrMid{abcd}{2}{3}`, "4abdbc"],
  ['pgfmath', r`\pgfmathsetmacro\r{2*3+1}\r\ \pgfmathparse{10/4}\pgfmathresult\ \pgfmathtruncatemacro\t{7/2}\t`, "7.02.53"],
  ['aftergroup', r`{\aftergroup X inner}outer`, "innerXouter"],
  ['toks', r`\newtoks\tk \tk={abc}\the\tk`, "abc"],
  ['newlength', r`\newlength\ml\setlength\ml{12pt}\addtolength\ml{3pt}\the\ml`, "15.0pt"],
  ['afterassign', r`\begingroup\def\a{in}\a\endgroup\ out`, "inout"],
  ['recursion', r`\newcommand\rep[2]{\ifnum#1>0 #2\expandafter\rep\expandafter{\the\numexpr#1-1\relax}{#2}\fi}\rep{4}{x}`, "xxxx"],
  ['recursion-list', r`\makeatletter\def\lst#1{\lst@a#1,\@nil,}\def\lst@a#1,{\ifx\@nil#1\else(#1)\expandafter\lst@a\fi}\makeatother\lst{a,b,c}`, "(a)(b)(c)"],
  ['optarg-two', r`\newcommand\two[1][x]{\twoaux{#1}}\newcommand\twoaux[2]{#1#2}\two{b} \two[c]{d}`, "xbcd"],
  ['letters', r`\makeatletter\def\@abc#1{A#1}\newcommand\pub{\@abc}\makeatother\pub{z}`, "Az"],
  ['providecmd', r`\providecommand\textbf[1]{BAD}\providecommand\fresh{ok}\textbf{x} \fresh`, "xok"],
  ['loop-table', r`\newcommand\rows{}\foreach \x in {1,2} {\xdef\rows{\rows \x,}}\rows`, "1,2,"],
  ['gobble-opt', r`\makeatletter\newcommand\maybe{\@ifnextchar\bgroup{\arg}{none}}\def\arg#1{arg #1}\makeatother\maybe{x} \maybe.`, "argxnone."],
  ['keyval', r`\makeatletter\define@key{fam}{color}{\def\mycolor{#1}}\define@key{fam}{size}[big]{\def\mysize{#1}}\setkeys{fam}{color=red,size}\mycolor\ \mysize\makeatother`, "redbig"],
  ['today-cmd', r`\def\ver{1.\number\numexpr2+3\relax}v\ver`, "v1.5"],
  ['ignorespaces', r`\newcommand\ig{\ignorespaces}\ig   a\unskip b`, "ab"],
  ['expandonce', r`\def\a{\b}\def\b{x}\edef\c{\unexpanded\expandafter{\a}}\def\b{y}\c`, "y"],
  ['protected', r`\protected\def\p{P}\edef\q{\p}\def\p{Z}\q`, "Z"],
  ['long', r`\long\def\l#1{[#1]}\l{a}`, "[a]"],
  ['newcommandx', r`\newcommandx\nx[2][1=A,2=B]{#1#2}\nx \nx[c] \nx[c][d]`, "ABcBcd"],
  ['listadd', r`\listadd\ml{a}\listadd\ml{b}\renewcommand\do[1]{(#1)}\dolistloop\ml \ifinlist{a}{\ml}{in}{out}`, "(a)(b)in"],
  ['addtomacro', r`\makeatletter\def\h{a}\g@addto@macro\h{b}\h\makeatother`, "ab"],
  ['hash-active', r`\def\a#1#2#3{#3#2#1}\a{x}{y}{z} \a xyz`, "zyxzyx"],
  ['space-gobble', r`\def\a{A}\a b\a{} c`, "AbAc"],
  ['ifmmode', r`\newcommand\mm{\ifmmode math\else text\fi}\mm`, "text"],
  ['savebox', r`\newsavebox\bx\sbox\bx{saved}\usebox\bx\ \usebox\bx`, "savedsaved"],
  ['lrbox', r`\newsavebox\bx\begin{lrbox}{\bx}boxed\end{lrbox}\usebox\bx`, "boxed"],
  ['setbox', r`\setbox0\hbox{abc}\copy0 \box0`, "abcabc"],
  ['newenv', r`\newenvironment{ex}[1][T]{\par[#1] }{ end}\begin{ex}a\end{ex}\begin{ex}[U]b\end{ex}`, "[T]aend[U]bend"],
  ['newenv-counter', r`\newcounter{exn}\newenvironment{ex}{\refstepcounter{exn}\textbf{Example \theexn.} }{\hfill done}\begin{ex}a\end{ex}\begin{ex}b\end{ex}`, "Example1.adoneExample2.bdone"],
  ['environ', r`\NewEnviron{twice}{[\BODY][\BODY]}\begin{twice}ab\end{twice}`, "[ab][ab]"],
  ['xparse-body', r`\NewDocumentEnvironment{up}{+b}{(#1)}{}\begin{up}abc\end{up}`, "(abc)"],
  ['expl', r`\ExplSyntaxOn\tl_new:N\l_x_tl\cs_new:Npn\my_f:n#1{(#1)}\NewDocumentCommand\myf{m}{\my_f:n{#1}}\ExplSyntaxOff\myf{a}`, "(a)"],
  ['expl-tl', r`\ExplSyntaxOn\tl_set:Nn\l_tmpa_tl{abc}\newcommand\showit{\tl_use:N\l_tmpa_tl}\ExplSyntaxOff\showit`, "abc"],
  ['expl-clist', r`\ExplSyntaxOn\cs_new:Npn\_my_item:n#1{<#1>~}\NewDocumentCommand\mylist{m}{\clist_map_function:nN{#1}\_my_item:n}\ExplSyntaxOff\mylist{a,b,c}`, "<a><b><c>"],
  ['expl-seq', r`\ExplSyntaxOn\seq_new:N\l_my_seq\NewDocumentCommand\authors{m}{\seq_set_split:Nnn\l_my_seq{;}{#1}\seq_use:Nnnn\l_my_seq{~and~}{,~}{,~and~}}\ExplSyntaxOff\authors{A;B;C} \authors{A;B}`, "A,B,andCAandB"],
  ['expl-int', r`\ExplSyntaxOn\int_new:N\l_my_int\NewDocumentCommand\tick{}{\int_incr:N\l_my_int\int_use:N\l_my_int}\NewDocumentCommand\cmpr{m}{\int_compare:nTF{#1>3}{big}{small}\int_compare:nNnT{#1}={5}{!}}\ExplSyntaxOff\tick\ \cmpr{5}\ \cmpr{2}`, "1big!small"],
  ['expl-tl2', r`\ExplSyntaxOn\NewDocumentCommand\chk{m}{\tl_if_empty:nTF{#1}{none}{\str_if_eq:nnTF{#1}{x}{is~x}{other}}}\ExplSyntaxOff\chk{} \chk{x} \chk{y}`, "noneisxother"],
  ['expl-inline', r`\ExplSyntaxOn\NewDocumentCommand\stp{m}{\int_step_inline:nnnn{1}{1}{#1}{##1;}}\ExplSyntaxOff\stp{4}`, "1;2;3;4;"],
];
const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: ' ', emsp: ' ', ensp: ' ', thinsp: ' ' };
const text = (html) => html.replace(/<[^>]+>/g, '').replace(/&([#\w]+);/g, (m, e) => ENTITIES[e] ?? m).replace(/[\s\u200b]+/g, '').replace(/[“”]/g, '"').replace(/−/g, '-');
const draw = (tex, problems = []) => text(toHTML(tex, { onError: (what, error) => problems.push(`${what}: ${error.message}`) }));

test('TeX\'s macro language, against pdfLaTeX', () => {
  const wrong = [];
  for (const [name, tex, want] of CASES) {
    const problems = [], got = draw(tex, problems);
    if (got !== want || problems.length) wrong.push(`${name}: ${got} instead of ${want} ${problems.join()}`);
  }
  assert.deepEqual(wrong, []);
});

test('macros that never end are given up, and reported', () => {
  for (const tex of [r`\def\x{a\x}\x b`, r`\newcommand\y[1]{\y{#1#1}}\y{q} b`, r`\loop\iftrue a\repeat b`, r`\newcommand\z{\ifx\z\undefined\else\expandafter\z\fi}\z b`]) {
    const start = Date.now();
    assert.match(draw(tex), /b$/);
    assert.ok(Date.now() - start < 5000, tex);
  }
  for (const tex of ['{{{\\csname', '\\ifnum1<', '\\edef\\q{\\q}', '\\expandafter', '}}}\\fi\\else\\or', '\\def', '\\foreach', '\\let']) assert.doesNotThrow(() => draw(tex), tex);
});

test('a macro redefined on the way is the new one from there on, in formulas too', () => {
  const calls = [];
  globalThis.katex = { renderToString: (tex) => { calls.push(tex); return '<span class="katex">x</span>'; } };
  try {
    toHTML(r`\newcommand{\v}{a}$\v$ \renewcommand{\v}{b}$\v$ {\renewcommand{\v}{c}$\v$} $\v$ \let\oldvec\vec\renewcommand{\vec}[1]{\oldvec{\mathbf{#1}}}$\vec{x}$`);
  } finally { delete globalThis.katex; }
  assert.deepEqual(calls.map(c => c.trim()).slice(1, 4), ['b', 'c', 'b']);
  assert.match(calls[4], /^\\vec\s*\{\\mathbf\s*\{x\}\}$/);
});

test('titlesec', () => {
  const html = toHTML(r`\titleformat{\section}[block]
  {\normalfont\large\bfseries}
  {\thesection}{1em}{}
\begin{document}\section{One}\end{document}`);
  assert.equal(text(html), '1One');
  assert.match(html, /<h2[^>]*latex-titled[^>]*>(?:<span class="latex-up latex-md">)?<span style="font-size:1.2em"><strong><span class="latex-secnum" style="margin-right:1em">1<\/span>One/);
  assert.match(toHTML(r`\titleformat{\section}{\centering}{\Roman{section}.}{1em}{}[\titlerule]\section{One}`), /text-align:center[^>]*>.*I\..*One.*latex-title-rule/);
  assert.match(toHTML(r`\makeatletter\renewcommand\section{\@startsection{section}{1}{\z@}{-3ex \@plus -1ex}{2ex}{\itshape}}\makeatother\section{One}`), /margin-top:3ex;margin-bottom:2ex"><em>/);
});
