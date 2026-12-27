// Everyday LaTeX, one small source at a time (cases.mjs), and what several
// of them do together.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import HaTeX, { toHTML } from '../dist/hatex.core.mjs';
import cases from './cases.mjs';

HaTeX.use({ katex: createRequire(import.meta.url)('katex') });
const ENTITY = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: ' ', emsp: ' ', ensp: ' ', thinsp: ' ' };
const textOf = (html) => html.replace(/<(script|style)[\s\S]*?<\/\1>/g, '')
  .replace(/<(?:br|\/p|\/li|\/t[dhr]|\/h\d|\/d[dt]|\/div|\/figcaption|\/figure|\/pre)[^>]*>/g, ' ').replace(/<[^>]+>/g, '')
  .replace(/&(\w+);/g, (m, e) => ENTITY[e] ?? m).replace(/\u200b/g, '').replace(/[\s\u00a0\u2002\u2003\u2009]+/g, ' ').trim();
const quiet = (fn) => { const warn = console.warn; console.warn = () => {}; try { return fn(); } finally { console.warn = warn; } };

for (const group of new Set(cases.map(c => c[0]))) {
  test(`everyday LaTeX: ${group}`, () => {
    for (const [, source, want, html, not] of cases.filter(c => c[0] === group)) {
      const got = quiet(() => toHTML(source, { onError() {} })), text = textOf(got);
      if (want) assert.match(text, want, source);
      if (html) assert.match(got, html, source);
      if (not) assert.doesNotMatch(text, not, source);
      assert.doesNotMatch(got, /katex-error|#cc0000/, `KaTeX does not take: ${source}`);
    }
  });
}

test('the rule under a table runs below a cell that spans the last rows', () => {
  const got = toHTML('\\begin{tabular}{lcc}\\toprule A&B&C\\\\\\midrule\n\\multirow{3}{*}{x}&\\multirow{3}{*}{y}&1\\\\ &&2\\\\ &&3\\\\\n\\bottomrule\\end{tabular}');
  assert.equal((got.match(/<td rowspan="3" class="rule-bottom rule-heavy[^"]*"/g) || []).length, 2);
  assert.match(got, /<tr class="rule-bottom rule-heavy"/);
});

test('a comment takes the end of its line along; a line of its own leaves nothing', () => {
  assert.match(textOf(toHTML('wo% note\n  rd\n% gone\nnext')), /^word next$/);
  assert.equal((toHTML('one\n\\setlength{\\parskip}{1em}\ntwo\n\\iffalse\nx\n\\fi\nthree').match(/<p/g) || []).length, 1);
  assert.equal((toHTML('one\n\ntwo').match(/<p/g) || []).length, 2);
});

test('a number set in a figure, or a name in an environment, ends with it', () => {
  const text = textOf(toHTML('\\begin{figure}\\renewcommand\\thefigure{X}\\caption{a}\\end{figure}\\begin{figure}\\caption{b}\\end{figure}'));
  assert.match(text, /Figure X: a Figure 2: b/);
});

test('pageSetup: the page of the class, and what the document changes', () => {
  const at = (s) => HaTeX.pageSetup(s), near = (a, b) => assert.ok(Math.abs(a - b) < 0.6, `${a} is not ${b}`), PT = 96 / 72.27;
  const cvpr = at('\\documentclass[10pt,twocolumn,letterpaper]{article}\\usepackage{cvpr}');
  assert.equal(cvpr.name, 'cvpr');
  assert.equal(cvpr.columns, 2);
  near(cvpr.width, 816);
  near(cvpr.columnWidth, 237.13 * PT);
  const own = at('\\documentclass{article}\\usepackage[letterpaper,margin=1in]{geometry}');
  near(own.left, 96);
  near(own.textWidth, 624);
  assert.equal(at('\\documentclass[conference]{IEEEtran}').name, 'ieee');
  assert.equal(at('').columns, 1);
});

test('pageSetup: fonts, floats, line breaking and the running heads', () => {
  const at = (s, o) => HaTeX.pageSetup(s, o);
  const iclr = at('\\documentclass{article}\\usepackage{iclr2026_conference,times}\\iclrfinalcopy\\begin{document}\\end{document}');
  assert.equal(iclr.name, 'iclr');
  assert.match(iclr.running.first.head.join(''), /Published as a conference paper at ICLR 2026/);
  assert.match(iclr.running.first.foot.join(''), /data-page/);
  assert.ok(iclr.running.rule);
  const own = at('\\documentclass{article}\\usepackage{fancyhdr}\\pagestyle{fancy}\\fancyhead[L]{Left \\textbf{head}}\\begin{document}\\end{document}');
  assert.match(own.running.odd.head[0], /Left .*head/);
  const none = at('\\documentclass{article}\\pagestyle{empty}\\begin{document}\\end{document}');
  assert.equal([...none.running.odd.head, ...none.running.odd.foot].join(''), '');
  const floats = at('\\documentclass{article}\\renewcommand{\\topfraction}{0.9}\\setcounter{topnumber}{5}\\begin{document}\\end{document}');
  assert.equal(floats.floats[0], 0.9);
  assert.equal(floats.floats[5], 5);
  assert.equal(at('\\documentclass{article}\\widowpenalty=10000').tex.widow, 10000);
  assert.ok(iclr.fonts.length && iclr.tex.lineHeight > 0);
});

test('page numbers, listings and quotes as LaTeX has them', () => {
  assert.match(toHTML('a\n\n\\pagenumbering{roman}\n\nb'), /data-break="number"/);
  const listing = (o) => toHTML(`\\begin{lstlisting}[${o}]\nx\n\\end{lstlisting}`);
  assert.doesNotMatch(listing('caption={One}'), /data-place/);
  assert.match(listing('caption={One}'), /Listing 1:/);
  assert.match(listing('float=tp, caption={One}'), /data-place="tp"/);
  assert.match(listing('float, caption={One}'), /data-place="tbp"/);
  assert.doesNotMatch(listing('floatplacement=t, caption={One}'), /data-place/);
  assert.match(textOf(toHTML('\\documentclass{article}\\begin{document}a "b" c\\end{document}')), /a ”b” c/);
});

test('\\onecolumn and \\twocolumn in the middle of a paper', () => {
  const turn = (n) => `<div class="latex-break" data-break="page" data-columns="${n}"></div>`, two = '<div class="hatex-cols hatex-twocolumn">';
  const appendix = toHTML('\\documentclass[twocolumn]{article}\\begin{document}\\section{A} one\n\n\\onecolumn\\section{B} two\\end{document}');
  const [before, after] = appendix.split(turn(1));
  assert.ok(before.includes(two) && /one/.test(before));
  assert.ok(!after.includes(two) && /two/.test(after));
  const later = toHTML('\\documentclass{article}\\begin{document}\\section{A} one\\twocolumn two\\end{document}');
  assert.ok(later.startsWith(turn(1)) && later.indexOf(two) > later.indexOf(turn(2)));
  assert.doesNotMatch(toHTML('\\documentclass[twocolumn]{article}\\onecolumn\\begin{document}\\section{A} one\\end{document}'), /hatex-twocolumn|data-columns/);
  assert.doesNotMatch(toHTML('\\documentclass{article}\\usepackage{icml2026}\\begin{document}\\twocolumn[\\icmltitle{T}]\\section{A} one\\end{document}'), /data-columns/);
});

test('\\allowdisplaybreaks', () => {
  const rows = (s) => HaTeX.pageSetup('\\documentclass{article}' + s).tex.rows;
  assert.equal(rows(''), undefined);
  assert.equal(rows('\\allowdisplaybreaks'), 0);
  assert.equal(rows('\\allowdisplaybreaks[1]'), 9999);
  assert.equal(rows('% \\allowdisplaybreaks'), undefined);
});

test('title blocks: acmart boxes, IEEE notes and abstract, a size in \\title', () => {
  const doc = (cls, body) => HaTeX.toHTML(`\\documentclass${cls}\n\\begin{document}\n${body}\n\\maketitle\nText.\n\\end{document}`);
  const acm = doc('[sigconf]{acmart}', '\\title{T}\n\\author{A}\\email{a_b@c.d}\n\\author{B}\\affiliation{\\institution{U}\\city{C}\n% \\state{Ohio}\n\\country{D}}\n\\author{E}\\affiliation{\\institution{V}}\n\\ccsdesc[500]{X~Y}\\ccsdesc[300]{X~Z}');
  assert.match(acm, /hatex-authors-grid" style="--hx-row:2"/);
  assert.match(acm, /U<br>C, D</);
  assert.doesNotMatch(acm, /Ohio/);
  assert.match(acm, /CCS Concepts/);
  const cs = doc('[journal,compsoc]{IEEEtran}', '\\title{\\LARGE T}\n\\author{A, \\IEEEmembership{Member,~IEEE}\\IEEEcompsocitemizethanks{\\IEEEcompsocthanksitem One.\\IEEEcompsocthanksitem Two.}}\n\\IEEEtitleabstractindextext{\\begin{abstract}Abs.\\end{abstract}\\begin{IEEEkeywords}k\\end{IEEEkeywords}}');
  assert.match(cs, /--hx-title:1\.7/);
  assert.match(cs, /<em>Member,/);
  assert.equal(cs.match(/hatex-dot/g).length, 2);
  assert.ok(cs.indexOf('hatex-titleblock') < cs.indexOf('latex-abstract') && cs.indexOf('latex-abstract') < cs.indexOf('hatex-diamond'));
});

test('white at the rules of a table is booktabs\' own', () => {
  const table = (rule) => HaTeX.toHTML(`\\begin{tabular}{l}\\${rule} a\\\\ \\end{tabular}`);
  assert.match(table('toprule'), /latex-table booktabs/);
  assert.doesNotMatch(table('hline'), /booktabs/);
});

test('\\hrulefill, \\dotfill and \\hfill fill the line', () => {
  assert.match(toHTML('Name \\hrulefill\\ Date'), /Name <span class="latex-fill rule"><\/span> Date/);
  assert.match(toHTML('One \\dotfill 12'), /<span class="latex-fill dots"><\/span>12/);
  assert.match(toHTML('a \\hfill b\\hspace*{\\fill}c'), /a\s+<span class="latex-fill"><\/span>b\s*<span class="latex-fill"><\/span>c/);
  assert.match(toHTML('\\noindent\\hrulefill'), /<p[^>]*><span class="latex-fill rule">/); // not an empty paragraph
});

test('a large first letter', () => {
  const ieee = toHTML('\\IEEEPARstart{T}{his} is');
  assert.match(ieee, /<p[^>]* class="latex-noindent"><span class="latex-drop bold" style="--n:2;--d:1\.1"><span>T<\/span><\/span><span style="text-transform:uppercase">his<\/span> is/);
  assert.match(toHTML('\\documentclass[journal,compsoc]{IEEEtran}\\begin{document}\\IEEEPARstart{T}{his} is\\end{document}'), /latex-drop" [^>]*><span>T<\/span><\/span><span class="latex-sc">his/);
  assert.match(toHTML('\\lettrine[lines=3]{W}{hen} it'), /latex-drop lettrine" style="--n:3;--d:2"/);
});

test('ACM Reference Format', () => {
  const doc = (cls, more = '') => HaTeX.toHTML(`\\documentclass[${cls}]{acmart}\n\\acmYear{2025}\\acmConference[MM '25]{Proc. of MM}{May 1}{Rome}\\acmBooktitle{Proc. of MM (MM '25)}\\acmDOI{10.1145/1.2}${more}\n\\begin{document}\n\\title{A\\footnote{n} B}\n\\author{X}\\author{Y\\authornotemark[1]}\\author{Z}\n\\begin{abstract}Abs.\\end{abstract}\n\\keywords{k}\n\\maketitle\nText.\n\\end{document}`);
  const html = doc('sigconf'), text = html.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');
  assert.match(text, /ACM Reference Format: ?X, Y, and Z\. 2025\. A B\. In Proc\. of MM \(MM ’25\)\. ACM, New York, NY, USA, 10 pages\. https:\/\/doi\.org\/10\.1145\/1\.2/);
  assert.ok(text.indexOf('Keywords') < text.indexOf('ACM Reference') && text.indexOf('ACM Reference') < text.indexOf('Text.'));
  assert.doesNotMatch(doc('sigconf,nonacm'), /ACM Reference/);
  assert.doesNotMatch(doc('sigconf', '\\settopmatter{printacmref=false}'), /ACM Reference/);
  assert.match(doc('sigconf,nonacm', '\\settopmatter{printacmref=true}'), /ACM Reference/);
});

test('acmart: marks and notes of the authors', () => {
  const html = HaTeX.toHTML('\\documentclass[sigconf]{acmart}\n\\begin{document}\n\\title{T}\n\\author{A}\\authornote{Both.}\n\\author{B\\authornotemark[1]}\n\\maketitle\nText.\n\\end{document}');
  assert.doesNotMatch(html, /HXTITLE/);
  assert.match(html, /A<sup>\*<\/sup>/);
  assert.match(html, /B<sup>\*<\/sup>/);
  assert.match(html, /hatex-sym">\*<\/span>Both\./);
});

test('boxes side by side: one row, \\hfill between them, a blank line ends it', () => {
  const mini = (o, x) => `\\begin{minipage}${o}{0.49\\linewidth}${x}\\end{minipage}`;
  const cap = (x) => `\\includegraphics{${x}.png}\\captionof{figure}{${x}.}\\vspace{0pt}`;
  const two = toHTML(`\\begin{figure}[tb!]\\centering\n  ${mini('[t]', cap('A'))}\n  \\hfill\n  ${mini('[t]', cap('B'))}\n\\end{figure}`);
  assert.match(two, /<div class="latex-row spread"><figure[^>]*latex-subfloat at-t latex-float[^]*Figure 1:[^]*<\/figure><figure[^>]*latex-subfloat at-t latex-float[^]*Figure 2:/);
  const rows = (s) => (toHTML(s).match(/class="latex-row/g) || []).length;
  assert.equal(rows(`${mini('', 'a')}\n${mini('', 'b')}`), 1);
  assert.equal(rows(`${mini('', 'a')}\n\n${mini('', 'b')}`), 2);
  assert.equal(rows(`${mini('', 'a')}${mini('', 'b')}\\\\[2mm]${mini('', 'c')}`), 2);
  const after = toHTML(`${mini('', 'a')} Words after it.`);
  assert.match(after, /<\/div><\/div><p[^>]*>Words after it\.<\/p>/);
  const legend = toHTML('\\begin{figure}\\begin{minipage}{\\textwidth}\\includegraphics{l.png}\\vspace{2mm}\\begin{subfigure}{.3\\textwidth}x\\end{subfigure}%\n\\hfill%\n\\begin{subfigure}{.3\\textwidth}y\\end{subfigure}\\end{minipage}\\end{figure}');
  assert.match(legend, /<div class="latex-row spread"><figure[^>]*>[^]*x[^]*<\/figure><figure[^>]*>[^]*y/);
});

test('a checklist: \\item[] has no number, the answers come from the style file', async () => {
  const html = toHTML('\\begin{enumerate}\n\\item A\n\\item[] Question\n\\item[] Answer\n\\item B\n\\item C\n\\end{enumerate}');
  assert.match(html, /<li[^>]* value="2">B<\/li><li(?![^>]*value)[^>]*>C/);
  const main = '\\documentclass{article}\\usepackage[final]{neurips_2025}\\begin{document}Answer: \\answerYes{} \\answerNA[why]\\end{document}';
  const sty = '\\newcommand{\\answerYes}[1][]{\\textcolor{blue}{[Yes] #1}}\n\\newcommand{\\answerNA}[1][]{\\textcolor{gray}{[NA] #1}}\n';
  assert.match(textOf(toHTML(main, { files: { 'neurips_2025.sty': sty } })), /Answer: \[Yes\] \[NA\] why/);
});

test('a full-width picture, a space and \\vspace: TeX leaves one empty line', () => {
  const lines = (x) => (toHTML(`\\begin{figure}\\centering\n${x}\n\\caption{C}\\end{figure}`).match(/--v:1lh/g) || []).length;
  // A caption in between ends that paragraph, and the \\vspace is only itself.
  assert.equal(lines('\\resizebox{\\linewidth}{!}{\\begin{tabular}{c}a\\end{tabular}}\n\\caption{D}\n\\label{d}\n\\vspace{-1em}'), 0);
  const pic = (w) => `\\includegraphics[width=${w}\\linewidth]{a.png}`;
  assert.equal(lines(`${pic('')}\n\\vspace{-10pt}`), 1);
  assert.equal(lines(`${pic('')}\n\\vspace{-10pt}\n\\vspace{-3pt}`), 1);
  assert.equal(lines(`${pic('')}\\vspace{-10pt}`), 0);
  assert.equal(lines(`${pic('')}%\n  \\vspace{-10pt}`), 0);
  assert.equal(lines(`${pic('0.98')}\n\\vspace{-10pt}`), 0);
  assert.equal(lines(`${pic('')}\n\n\\vspace{-10pt}`), 0);
  assert.equal(lines(`${pic('')}\n\\vspace{-10pt}\n${pic('')}`), 0);
  assert.equal(lines('\\resizebox{\\linewidth}{!}{\\begin{tabular}{c}x\\end{tabular}}\n\\vspace{-10pt}'), 1);
  assert.equal(lines('\\resizebox{\\linewidth}{!}{\\begin{tabular}{c}x\\end{tabular}}\n\n\\vspace{-10pt}'), 0);
});

test('wrapfigure: widths of the page, two captions, \\vspace above the picture', () => {
  const html = toHTML('\\begin{wrapfigure}[9]{r}{0.5\\textwidth}\\centering\n\\vspace{-9pt}\n\\includegraphics[width=0.4\\columnwidth]{a.png}\n\\caption{A}\\label{a}\n\\includegraphics[width=.5\\textwidth]{b.png}\n\\caption{B}\\label{b}\\end{wrapfigure}\nSee \\ref{a}, \\ref{b}.');
  assert.match(html, /latex-wrap-r[^]*--v:-9pt[^]*a\.png[^]*width:80%[^]*Figure 1:[^]*b\.png[^]*width:100%[^]*Figure 2:/);
  assert.match(textOf(html), /See 1, 2\./);
  assert.match(html, /<span id="[^"]*-b"><\/span>/);
});

test('listings have the size of their basicstyle', () => {
  const pre = '\\lstdefinestyle{my}{commentstyle=\\color{green},basicstyle=\\ttfamily\\scriptsize,numbers=left}\n';
  const code = (o = '') => `\\begin{lstlisting}${o}\nx = 1\n\\end{lstlisting}`;
  const size = (x) => (/--hx-code:([\d.]+)/.exec(toHTML(x)) || [])[1];
  assert.equal(size(code()), undefined);
  assert.equal(size(`${pre}\\lstset{style=my}\n${code()}`), '0.7');
  assert.equal(size(`${pre}\\lstset{basicstyle={\\footnotesize\\ttfamily}}\n${code()}`), '0.8');
  assert.equal(size(`${pre}${code('[style=my,language=Python]')}`), '0.7');
  assert.equal(size(`${pre}\\lstset{style=my}${code('[basicstyle=\\tiny]')}`), '0.5');
  assert.equal(size('\\begin{minted}[fontsize=\\small]{python}\nx\n\\end{minted}'), '0.9');
});

test('what a listing of a printed paper takes from \\lstset', () => {
  const doc = (set, code, cls = '\\documentclass{article}') => HaTeX.toHTML(`${cls}\n\\usepackage{listings,xcolor}\n\\newcommand{\\who}[1]{\\textbf{#1:}}\n\\lstset{${set}}\n\\begin{document}\n${code}\n\\end{document}\n`);
  const code = '\\begin{lstlisting}[\n  caption={Some code},\n  label={c}\n]\n(*@\\who{Sys}@*) one\n\ttwo-three\n\\end{lstlisting}\nSee \\ref{c}.';
  const html = doc('basicstyle=\\footnotesize\\ttfamily,numbers=left,numberstyle=\\tiny\\color{red},xleftmargin=20pt,escapeinside={(*@}{@*)},breaklines=true,frame=single', code);
  assert.match(html, /Listing 1:<\/span> Some code/);
  assert.match(html, /<strong>Sys:<\/strong><\/span> one/);
  assert.match(html, /class="[^"]*latex-lst[^"]*latex-code-box[^"]*latex-code-fixed latex-code-num"/);
  assert.match(html, /--hx-code-left:20pt/);
  assert.match(html, /data-first="1"/);
  assert.match(html, /See <a[^>]*>1<\/a>/);
  assert.doesNotMatch(doc('columns=fullflexible', '\\begin{lstlisting}\nx\n\\end{lstlisting}'), /latex-code-fixed|latex-code-num/);
  assert.match(doc('escapechar=|', '\\begin{lstlisting}\na |$x^2$| b\n\\end{lstlisting}'), /latex-code-tex"><span class="katex/);
});

test('tcolorbox: colours, rules, styles of \\tcbset, and what may break', () => {
  const box = (o, pre = '') => HaTeX.toHTML(`${pre}\\begin{tcolorbox}[${o}]body\\end{tcolorbox}`);
  assert.match(box(''), /class="latex-box tcb whole" style="--bx-back:#f2f2f2;--bx-frame:#404040;[^"]*--bx-title-ink:#ffffff;--bx-rule-top:0\.5mm/);
  assert.match(box('colback=red,breakable,title={A, b},fonttitle=\\bfseries'), /class="latex-box tcb" style="--bx-back:#ff0000[\s\S]*<strong>\s*A, b/);
  assert.match(box('mine={3mm},size=small', '\\tcbset{mine/.style={arc=#1,colframe=blue},boxsep=9pt}'), /--bx-frame:#0000ff[^"]*--bx-arc:0\.5mm;--bx-sep:1mm/);
  assert.match(HaTeX.toHTML('\\begin{mdframed}[linewidth=2pt,backgroundcolor=yellow]x\\end{mdframed}'), /--bx-back:#ffff00;--bx-frame:currentColor;--bx-rule-top:2pt/);
});

test('scaled boxes: of the line, of a length, at most; lists by level', () => {
  const t = '{\\begin{tabular}{c}x\\end{tabular}}';
  for (const [src, has] of [['\\resizebox{0.5\\linewidth}{!}', 'data-width="0.5"'], ['\\resizebox{5cm}{!}', 'data-wide="188.98"'], ['\\resizebox{!}{1in}', 'data-high="96"'], ['\\scalebox{0.8}', 'data-scale="0.8"'], ['\\adjustbox{max width=\\textwidth}', 'data-most="1"']]) assert.ok(HaTeX.toHTML(src + t).includes(has), src);
  assert.match(HaTeX.toHTML('\\begin{adjustbox}{width=0.9\\textwidth,center}\\begin{tabular}{c}x\\end{tabular}\\end{adjustbox}'), /data-width="0\.9"/);
  const list = HaTeX.toHTML('\\begin{itemize}\\item a\\begin{enumerate}\\item b\\begin{enumerate}\\item c\\end{enumerate}\\end{enumerate}\\end{itemize}');
  assert.match(list, /<ol[^>]*type="1" data-level="1"[\s\S]*<ol[^>]*type="a" data-level="2"/);
});

test('papers: theorems and proofs of the venue, floating boxes, \\\\ at the end, \\small before a formula', () => {
  const doc = (body, pre = '') => HaTeX.toHTML(`\\documentclass{article}${pre}\\begin{document}\n${body}\n\\end{document}`);
  // \renewenvironment{proof} of its own making, and the empty line that \\[2mm] leaves.
  const own = doc('\\begin{proof}It is.\\end{proof}\n\nNext.', '\\newcommand{\\BlackBox}{\\rule{1.5ex}{1.5ex}}\\renewenvironment{proof}{\\par\\noindent{\\bf Proof\\ }}{\\hfill\\BlackBox\\\\[2mm]}');
  assert.match(own, /<strong>\s*Proof[\s\S]*latex-emptyline[\s\S]*--v:2mm[\s\S]*Next/);
  assert.doesNotMatch(own, /latex-qed/);
  // One that builds on amsthm's stays amsthm's.
  assert.match(doc('\\begin{proof}It is.\\end{proof}', '\\let\\oldproof\\proof\\renewenvironment{proof}{\\oldproof}{\\qed}'), /latex-qed/);
  // The end of a proof after a formula.
  assert.match(doc('\\begin{proof}So \\[a=b\\]\\end{proof}'), /latex-qed-line/);
  // \emph and {\rm …} in a theorem are upright.
  assert.match(doc('\\begin{theorem}A \\emph{b} {\\rm c}\\end{theorem}', '\\newtheorem{theorem}{Theorem}'), /<em class="latex-up">b<\/em>[\s\S]*<span class="latex-up latex-md">\s*c/);
  assert.match(doc('A \\emph{b}'), /<em>b<\/em>/);
  assert.match(doc('\\begin{tcolorbox}[float=tb]x\\end{tcolorbox}'), /<figure[^>]*latex-float-box" data-place="tb"/);
  assert.doesNotMatch(doc('\\begin{tcolorbox}x\\end{tcolorbox}'), /<figure/);
  const small = doc('One \\[a\\] two\n{\\small\n\\begin{equation}b\\end{equation}\n}\nthree.');
  assert.match(small, /<p[^>]*>One[\s\S]*<\/p><p class="latex-noindent latex-goes-on latex-tight" style="--tight:0\.9\d*">\s*two[\s\S]*<\/p><p class="latex-noindent latex-goes-on">[\s\S]*three/);
  assert.doesNotMatch(doc('One {\\small $b$} two.'), /latex-tight/);
});

test('\\vspace around formulas: above the one that follows, below the one it stands in', () => {
  const doc = (x) => toHTML(`\\documentclass{article}\\usepackage{amsmath}\\begin{document}\n${x}\n\\end{document}`);
  const css = (x) => (/class="katex-display" style="([^"]*)"/.exec(doc(x)) || [])[1] || '';
  assert.equal(css('Text:\n\\vspace{-2mm}\n\\begin{equation}\n\\vspace{-1mm}\n x=y\n\\vspace{-3pt}\n\\end{equation}\nwhere'), '--v-below:calc(-3pt + -1mm);--v-above:calc(-2mm);');
  assert.doesNotMatch(doc('Text:\n\\vspace{-2mm}\n\\begin{equation}x\\end{equation}\nwhere'), /latex-vskip/);
  assert.equal(css('Text:\n\\begin{align}\n\\vspace{-1mm}\n x&=y\n\\end{align}\nwhere'), ''); // nothing, as in TeX
  // After a formula, with the paragraph at its end: an empty line, and the space.
  assert.match(doc('Text\n\\begin{equation}x\\end{equation}\n\\vspace{-2mm}\n\nNext'), /--v:1lh[^]*--v:-2mm[^]*Next/);
});
