/*! hatex v3.1.3 — LaTeX to HTML in the browser. MIT License. Built from src/ by scripts/build.mjs. */
const HaTeX = (function (window) {
const hx = {};
// ── src/tikz-nn.js ──
// TikZ preamble for neural-network diagrams.
//
// It is added to a picture's preamble automatically when the picture uses any
// nn* style or the \usennstyles marker, so posts can draw architectures without
// carrying a preamble around:
//
//   \begin{tikzpicture}[nn]
//     \node[nnconv] (c1) {Conv 3×3\\64};
//     \node[nnpool, right=of c1] (p1) {Max pool};
//     \draw[nnflow] (c1) -- (p1);
//   \end{tikzpicture}
//
// Styles: nnconv nnpool nnfc nnact nnnorm nnattn nnembed nnout nndata nnloss
//         (layers), nnenc nndec (encoder / decoder trapezia), nnfeat (a
//         feature vector), nnflow nnskip nnback (arrows), nngroup nnbrace
//         (grouping), and the pic "nnfeatmap" for a 3-D feature-map block.
(function () {
  'use strict';

  hx.nnPreamble = String.raw`
\definecolor{nnconvc}{HTML}{8AAA8C}
\definecolor{nnpoolc}{HTML}{C47C5A}
\definecolor{nnfcc}{HTML}{6E8CA8}
\definecolor{nnactc}{HTML}{C9A227}
\definecolor{nnnormc}{HTML}{9B8AA6}
\definecolor{nnattnc}{HTML}{4F8A8B}
\definecolor{nnembedc}{HTML}{B0836A}
\definecolor{nnoutc}{HTML}{7A9E7E}
\definecolor{nndatac}{HTML}{8A8278}
\definecolor{nnlossc}{HTML}{B3524B}
\definecolor{nnencc}{HTML}{5F80A6}
\definecolor{nndecc}{HTML}{A6707F}
\definecolor{nnfeatc}{HTML}{D29A4A}
\tikzset{
  nn/.style={
    font=\small,
    node distance=8mm and 10mm,
    every node/.append style={align=center},
  },
  nnbox/.style 2 args={
    draw=#1!75!black, fill=#1!18, rounded corners=2pt, align=center,
    inner sep=3pt, minimum width=#2, minimum height=8mm, font=\small,
  },
  nnconv/.style={nnbox={nnconvc}{16mm}},
  nnpool/.style={nnbox={nnpoolc}{14mm}},
  nnfc/.style={nnbox={nnfcc}{16mm}},
  nnact/.style={nnbox={nnactc}{12mm}},
  nnnorm/.style={nnbox={nnnormc}{14mm}},
  nnattn/.style={nnbox={nnattnc}{18mm}},
  nnembed/.style={nnbox={nnembedc}{16mm}},
  nnout/.style={nnbox={nnoutc}{16mm}},
  nnloss/.style={nnbox={nnlossc}{14mm}},
  nndata/.style={
    draw=nndatac!75!black, fill=nndatac!15, align=center, font=\small,
    trapezium, trapezium left angle=70, trapezium right angle=110,
    minimum width=14mm, minimum height=8mm, inner sep=3pt,
  },
  % Encoder and decoder: a trapezium that narrows (encoder) or widens (decoder)
  % along a left-to-right flow. For a downward flow add shape border rotate=180
  % to nnenc and shape border rotate=0 to nndec.
  nncodec/.style={
    draw=#1!75!black, fill=#1!18, align=center, font=\small,
    trapezium, trapezium stretches body, trapezium left angle=72, trapezium right angle=72,
    rounded corners=1.5pt, minimum width=16mm, minimum height=14mm, inner sep=2pt,
  },
  nnenc/.style={nncodec=nnencc, shape border rotate=270},
  nndec/.style={nncodec=nndecc, shape border rotate=90},
  % Feature vector: a column of cells, \node[nnfeat] (z) {$z$}; nnfeat=7 for
  % seven cells (at least 2; an odd count keeps the label inside a cell).
  nnfeat/.style={
    draw=nnfeatc!75!black, fill=nnfeatc!14, align=center, font=\small,
    minimum width=6mm, minimum height=18mm, inner sep=1.5pt,
    path picture={
      \foreach \k in {2,4,...,#1}
        \fill[nnfeatc!36] ($(path picture bounding box.south west)!{(\k-1)/#1}!(path picture bounding box.north west)$)
          rectangle ($(path picture bounding box.south east)!{\k/#1}!(path picture bounding box.north east)$);
      \foreach \k in {1,...,#1}
        \draw[nnfeatc!75!black, line width=0.3pt]
          ($(path picture bounding box.south west)!{\k/#1}!(path picture bounding box.north west)$) --
          ($(path picture bounding box.south east)!{\k/#1}!(path picture bounding box.north east)$);
    },
  },
  nnfeat/.default=5,
  nnsum/.style={
    draw=black!65, fill=white, circle, inner sep=0pt, minimum size=5mm, font=\footnotesize,
  },
  nnflow/.style={-{Stealth[length=2mm,width=1.6mm]}, draw=black!65, thick},
  nnskip/.style={nnflow, dashed, rounded corners=3mm},
  nnback/.style={nnflow, draw=nnlossc!80!black, dashed},
  nnlabel/.style={font=\scriptsize, text=black!60, inner sep=1.5pt},
  nngroup/.style={draw=black!30, dashed, rounded corners=4pt, inner sep=3.5mm},
  nngrouplabel/.style={font=\scriptsize\itshape, text=black!55},
  nnbrace/.style={decorate, decoration={brace, amplitude=4pt, raise=1pt}, draw=black!45},
  % 3-D feature map: \pic[…] (name) {nnfeatmap={w=1.2, h=2, d=0.5, fill=nnconvc, label=64}};
  nnfeatmap/.pic={
    \tikzset{nnfm/.cd, #1}
    \def\w{\pgfkeysvalueof{/tikz/nnfm/w}}
    \def\h{\pgfkeysvalueof{/tikz/nnfm/h}}
    \def\d{\pgfkeysvalueof{/tikz/nnfm/d}}
    \def\c{\pgfkeysvalueof{/tikz/nnfm/fill}}
    \fill[\c!22, draw=\c!70!black] (0,0) rectangle (\w,\h);
    \fill[\c!38, draw=\c!70!black] (0,\h) -- (\d,\h+\d) -- (\w+\d,\h+\d) -- (\w,\h) -- cycle;
    \fill[\c!30, draw=\c!70!black] (\w,0) -- (\w+\d,\d) -- (\w+\d,\h+\d) -- (\w,\h) -- cycle;
    \node[font=\scriptsize, text=black!70] at (\w/2,-0.28) {\pgfkeysvalueof{/tikz/nnfm/label}};
  },
  nnfm/.cd, w/.initial=1.2, h/.initial=2, d/.initial=0.5, fill/.initial=nnconvc, label/.initial={},
}
`;
})();

// ── src/tex.js ──
// What TeX does before typesetting, as far as papers rely on it: macros in
// running text (with optional arguments), environments made with
// \newenvironment, \iffalse … \fi and \newif, acronyms, and package commands
// that are another way of writing something the renderer knows.
//
// Formulas and TikZ pictures are left alone: KaTeX and TeX expand their own
// macros. The number of lines never changes, so data-line stays right.
//
// hx.expand(source) → source
(function () {
  'use strict';

  // ── What goes wrong ──
  // HaTeX renders what it can. Something missing or broken is left out (a
  // figure leaves a placeholder) and reported to `onError(what, error)`, or
  // in the console. Only when there is nothing to render does a call throw,
  // and then always a HaTeXError, with a `code`:
  //   'not-found'    the paper itself can't be read
  //   'bad-archive'  the file is damaged, or not a zip or tar
  //   'no-source'    there is no .tex file in it
  //   'no-target'    render() found no element
  class HaTeXError extends Error {
    constructor(code, message, cause) {
      super(message);
      this.name = 'HaTeXError';
      this.code = code;
      if (cause) this.cause = cause;
    }
  }
  hx.Error = HaTeXError;
  hx.fail = (code, message, cause) => (cause instanceof HaTeXError ? cause : new HaTeXError(code, message, cause));
  // An onError that throws must not stop the rendering either.
  hx.report = (options, what, error) => {
    if (options && options.onError) { try { options.onError(what, error); } catch (e) { console.error(e); } }
    else console.warn(`HaTeX: ${what}: ${error.message}`);
  };
  hx.current = null; // the options of the parse that is running

  const VERBATIM = /^(?:verbatim\*?|Verbatim\*?|lstlisting|minted)$/;
  const PICTURE = /^(?:tikzpicture|tikzcd)$/;
  const MATH = /^(?:equation|align|gather|multline|eqnarray|alignat|flalign|displaymath|math)\*?$/;
  // Redefining these changes TeX's page, not the text.
  const KEEP = /^(?:the[a-zA-Z]+|(?:sub)*(?:section|paragraph)|cite[a-z]*|(?:eq|auto|c|C|page)?ref|label|caption|footnote|includegraphics|item|begin|end|maketitle|title|author|date|and|thanks|(?:abstract|ref|bib|figure|table|contents|appendix|algorithm|proof|section|equation)name|arraystretch|baselinestretch|(?:top|bottom|text|floatpage|dbltop)fraction|(?:head|foot)rulewidth|qedsymbol|label(?:item|enum)[iv]+|input|include|bibliography|url|href|algorithmic[a-z]+|bibfont|topfraction|UrlFont|do|par|footnoterule|normalsize|small|footnotesize|vec|\W)$/;
  const lines = (s) => (s.match(/\n/g) || []).length;

  function groupAt(s, i, open = '{', close = '}') {
    while (/\s/.test(s[i] || '')) i++;
    if (s[i] !== open) return null;
    for (let k = i, depth = 0, braces = 0; k < s.length; k++) {
      const c = s[k];
      if (c === '\\') { k++; continue; }
      if (c === '%' && open === '{') { const n = s.indexOf('\n', k); if (n < 0) break; k = n; continue; }
      if (open !== '{') {
        if (c === '{') { braces++; continue; }
        if (c === '}') { if (--braces < 0) return null; continue; }
        if (braces) continue;
      }
      if (c === open) depth++;
      else if (c === close && --depth === 0) return { text: s.slice(i + 1, k), end: k + 1 };
    }
    return null;
  }
  const optAt = (s, i) => {
    const ws = /^[ \t]*\n?[ \t]*/.exec(s.slice(i, i + 80))[0].length;
    return s[i + ws] === '[' ? groupAt(s, i + ws, '[', ']') : null;
  };
  function argAt(s, i) {
    const g = groupAt(s, i);
    if (g) return g;
    while (/\s/.test(s[i] || '')) i++;
    const m = /^\\(?:[a-zA-Z]+|[\s\S])|^[^{}\\$%&]/.exec(s.slice(i, i + 60));
    return m ? { text: m[0], end: i + m[0].length } : null;
  }

  // Where the formula opened by `mark` ends: \text{$x$} inside it doesn't.
  hx.mathEnd = (s, i, mark) => {
    let first = -1;
    for (let k = i, depth = 0; k < s.length; k++) {
      const c = s[k];
      if (c === '\\') { k++; continue; }
      if (c === '{') depth++;
      else if (c === '}') depth--;
      else if (c === '$' && s.startsWith(mark, k)) {
        if (depth <= 0) return k;
        if (first < 0) first = k;
      } else if (c === '\n' && first >= 0 && /^\n[ \t]*\n/.test(s.slice(k, k + 40))) return first; // braces that never close
    }
    return first;
  };

  // A macro's body on one line: a blank line is \par, any other a space.
  const flat = (body) => body.replace(/\\[\s\S]|%[^\n]*(?:\n[ \t]*|$)/g, (m) => (m[0] === '%' ? '' : m)).replace(/\n[ \t]*\n\s*/g, '\\par ').replace(/\n[ \t]*/g, ' ');

  function fill(body, args) {
    const used = new Set();
    return body.replace(/##|#(\d)/g, (m, n, at) => {
      if (!n) return '#';
      let a = args[n - 1] == null ? '' : args[n - 1];
      if (/^[a-zA-Z]/.test(a) && /\\[a-zA-Z]+$/.test(body.slice(Math.max(0, at - 30), at))) a = `{${a}}`; // \selectfont#1
      if (used.has(n)) return flat(a);
      used.add(n);
      return a;
    });
  }

  function expand(source) {
    const src = String(source || '').replace(/\r\n?/g, '\n');
    const macros = Object.create(null), envs = Object.create(null), flags = Object.create(null);
    const restated = Object.create(null), toggles = Object.create(null);
    const acronyms = Object.create(null), acroUsed = new Set();
    let steps = 0, afterTitle = '';

    // Same number of lines as before; "%" keeps the break from being a space.
    const even = (made, was) => made + '%\n'.repeat(Math.max(0, lines(was) - lines(made)));

    function define(name, nargs, dflt, body, renew) {
      if (renew && KEEP.test(name)) return;
      if (/\\[a-zA-Z]*@|\\(?:csname|expandafter|futurelet|catcode|noexpand)(?![a-zA-Z])/.test(body)) return;
      if (new RegExp(`\\\\${name}(?![a-zA-Z])`).test(body)) return; // \let-style wrappers
      macros[name] = { nargs, dflt, body: flat(body) };
    }

    // The branch of \if… … \else … \fi to keep, from just after the condition.
    function branches(s, i) {
      const re = /\\(if[a-zA-Z@]*|else|fi)(?![a-zA-Z@])/g;
      re.lastIndex = i;
      const m = hx.mask(s);
      let depth = 0, mid = -1;
      for (let x; (x = re.exec(m));) {
        if (x[1] === 'fi') {
          if (depth-- === 0) return { yes: [i, mid < 0 ? x.index : mid], no: mid < 0 ? null : [mid + 5, x.index], end: re.lastIndex };
        } else if (x[1] === 'else') { if (!depth) mid = x.index; }
        else if (!/^(?:iff|ifthenelse|ifstrequal|ifblank|ifstrempty)$/.test(x[1])) depth++;
      }
      return null;
    }

    function run(s, depth) {
      let out = '';
      const openEnvs = [];
      for (let i = 0; i < s.length;) {
        const c = s[i];
        if (c === '%') { // to the end of the line, as it is
          const n = s.indexOf('\n', i);
          const end = n < 0 ? s.length : n;
          out += s.slice(i, end); i = end;
          continue;
        }
        if (c === '$') {
          const mark = s[i + 1] === '$' ? '$$' : '$';
          const at = hx.mathEnd(s, i + mark.length, mark);
          const k = at < 0 ? i + mark.length : at + mark.length;
          out += s.slice(i, k); i = k;
          continue;
        }
        if (c !== '\\') {
          const n = /[\\$%]/.exec(s.slice(i + 1));
          const end = n ? i + 1 + n.index : s.length;
          out += s.slice(i, end); i = end;
          continue;
        }
        const x = /^\\([a-zA-Z]+|[\s\S])/.exec(s.slice(i, i + 80));
        if (!x) { out += c; i++; continue; }
        const name = x[1], from = i;
        let at = i + x[0].length;
        const copy = (end) => { out += s.slice(from, end); i = end; };
        const put = (text, end) => { out += even(text, s.slice(from, end)); i = end; };
        // A letter must not join the command before it: \selectfont\ours.
        const glue = (t) => (/^[a-zA-Z]/.test(t) && /\\[a-zA-Z]+$/.test(out) ? `{${t}}` : t);
        const again = (text, end) => put(glue(depth < 24 && steps++ < 50000 ? run(text, depth + 1) : text), end);

        if (name === '(' || name === '[') {
          const end = s.indexOf(name === '(' ? '\\)' : '\\]', at);
          copy(end < 0 ? at : end + 2);
          continue;
        }

        // ── Environments ──
        if (name === 'begin' || name === 'end') {
          const g = groupAt(s, at);
          if (!g) { copy(at); continue; }
          const env = g.text.trim();
          if (name === 'begin' && (VERBATIM.test(env) || PICTURE.test(env) || MATH.test(env))) {
            const close = s.indexOf(`\\end{${env}}`, g.end);
            // The end may be a macro: \newcommand{\ee}{\end{equation}}.
            if (close >= 0) copy(close + env.length + 6);
            else {
              const by = Object.keys(macros).find(k => macros[k].body.includes(`\\end{${env}}`) && new RegExp(`\\\\${k}(?![a-zA-Z])`).test(s.slice(g.end)));
              copy(by ? g.end + new RegExp(`\\\\${by}(?![a-zA-Z])`).exec(s.slice(g.end)).index : g.end);
            }
            continue;
          }
          if (env === 'comment' && name === 'begin') {
            const close = s.indexOf('\\end{comment}', g.end);
            const end = close < 0 ? s.length : close + 13;
            put('', end);
            continue;
          }
          // thm-restate: the theorem here, and again, unnumbered, at \Name*.
          if (name === 'begin' && /^restatable\*?$/.test(env)) {
            const o = optAt(s, g.end), kind = groupAt(s, o ? o.end : g.end), id = kind && groupAt(s, kind.end);
            const close = id ? s.indexOf(`\\end{${env}}`, id.end) : -1;
            if (close > 0) {
              const title = o ? `[${o.text}]` : '', body = s.slice(id.end, close);
              restated[id.text.trim()] = flat(`\\begin{${kind.text}*}${title}${body.replace(/\\label\s*\{[^{}]*\}/g, '')}\\end{${kind.text}*}`);
              again(`\\begin{${kind.text}}${title}${body}\\end{${kind.text}}`, close + env.length + 6);
              continue;
            }
          }
          const own = envs[env];
          if (own && name === 'begin') {
            const [args, end] = argsOf(s, g.end, own);
            openEnvs.push({ env, args });
            again(fill(own.begin, args), end);
            continue;
          }
          if (own) {
            const last = openEnvs.map(e => e.env).lastIndexOf(env);
            const args = last < 0 ? [] : openEnvs.splice(last, 1)[0].args;
            again(fill(own.end, args), g.end);
            continue;
          }
          copy(g.end);
          continue;
        }

        // ── Definitions: noted, and left for KaTeX and TikZ ──
        if (/^(?:newcommand|renewcommand|providecommand|DeclareRobustCommand)$/.test(name)) {
          if (s[at] === '*') at++;
          const n = argAt(s, at);
          const count = n && optAt(s, n.end), dflt = count && optAt(s, count.end);
          const body = n && groupAt(s, (dflt || count || n).end);
          if (!body) { copy(at); continue; }
          const id = n.text.trim().replace(/^\\/, '');
          if (/^[a-zA-Z]+$/.test(id)) define(id, count ? parseInt(count.text, 10) || 0 : 0, dflt ? dflt.text : null, body.text, name === 'renewcommand' || name === 'providecommand');
          copy(body.end);
          continue;
        }
        if (/^(?:def|gdef|edef|xdef)$/.test(name)) {
          // \def\ba#1\ea{…}: the argument runs up to \ea.
          const until = /^\s*\\([a-zA-Z]+)\s*#1\s*(\\[a-zA-Z]+)\s*(?=\{)/.exec(s.slice(at));
          if (until) {
            const b = groupAt(s, at + until[0].length);
            if (b) { macros[until[1]] = { nargs: 1, dflt: null, until: until[2], body: flat(b.text) }; put('', b.end); continue; }
          }
          const inner = /^\s*\\[a-zA-Z]*@[a-zA-Z@]*[^{}\n]*(?=\{)/.exec(s.slice(at)); // \def\@captype{table}
          const own = inner && groupAt(s, at + inner[0].length);
          if (own) { put('', own.end); continue; }
          const h = /^\s*\\([a-zA-Z]+)((?:#\d)*)\s*(?=\{)/.exec(s.slice(at));
          const body = h && groupAt(s, at + h[0].length);
          if (!body) { copy(at); continue; }
          define(h[1], h[2].length / 2, null, body.text, true);
          copy(body.end);
          continue;
        }
        if (name === 'let') {
          const h = /^\s*\\([a-zA-Z@]+)\s*=?\s*(\\(?:[a-zA-Z@]+|[^a-zA-Z])|.)/.exec(s.slice(at));
          if (!h) { copy(at); continue; }
          const to = h[2].slice(1);
          if (macros[to]) macros[h[1]] = macros[to];
          else if (/^\\[a-zA-Z]+$/.test(h[2]) && !KEEP.test(h[1]) && h[1] !== to && !/^(?:old|orig|save)/i.test(h[1])) macros[h[1]] = { nargs: 0, dflt: null, body: h[2] };
          put('', at + h[0].length);
          continue;
        }
        if (name === 'newenvironment' || name === 'renewenvironment') {
          if (s[at] === '*') at++;
          const n = groupAt(s, at);
          const count = n && optAt(s, n.end), dflt = count && optAt(s, count.end);
          const b = n && groupAt(s, (dflt || count || n).end), e = b && groupAt(s, b.end);
          if (!e) { copy(at); continue; }
          if (!/\\[a-zA-Z]*@/.test(b.text + e.text) && !/^(?:abstract|thebibliography|figure|table|itemize|enumerate|proof)\*?$/.test(n.text)) {
            envs[n.text.trim()] = { nargs: count ? parseInt(count.text, 10) || 0 : 0, dflt: dflt ? dflt.text : null, begin: flat(b.text), end: flat(e.text) };
          }
          put('', e.end);
          continue;
        }
        if (/^(?:re)?newtcolorbox$/.test(name)) {
          const pre = optAt(s, at);
          const n = groupAt(s, pre ? pre.end : at);
          const count = n && optAt(s, n.end), dflt = count && optAt(s, count.end);
          const o = n && groupAt(s, (dflt || count || n).end);
          if (!o) { copy(at); continue; }
          envs[n.text.trim()] = { nargs: count ? parseInt(count.text, 10) || 0 : 0, dflt: dflt ? dflt.text : null, begin: `\\begin{tcolorbox}[hxbox=${n.text.trim()},${flat(o.text)}]`, end: '\\end{tcolorbox}' };
          put('', o.end);
          continue;
        }

        if (/^(?:re)?newtcbtheorem$/.test(name)) { // \begin{thm}{title}{label}
          const pre = optAt(s, at);
          const g = [];
          for (let e = pre ? pre.end : at, k = 0; k < 4; k++) { const a = groupAt(s, e); if (!a) break; g.push(a); e = a.end; }
          if (g.length < 4) { copy(at); continue; }
          const env = g[0].text.trim(), pfx = g[3].text.trim();
          envs[env] = { nargs: 2, dflt: null, begin: `\\begin{tcolorbox}[hxbox=${env},title={${flat(g[1].text)} \\thetcbcounter: #1},label={${pfx}:#2}]`, end: '\\end{tcolorbox}' };
          put('', g[3].end);
          continue;
        }

        // ── Conditionals ──
        if (name === 'newif') {
          const h = /^\s*\\if([a-zA-Z]+)/.exec(s.slice(at));
          if (h) { flags[h[1]] = false; put('', at + h[0].length); } else copy(at);
          continue;
        }
        const flag = /^([a-zA-Z]+)(true|false)$/.exec(name);
        if (flag && flag[1] in flags) { flags[flag[1]] = flag[2] === 'true'; put('', at); continue; }
        if (/^if/.test(name) && name !== 'iff') {
          let value = null;
          if (name === 'iffalse') value = false;
          else if (name === 'iftrue') value = true;
          else if (name.slice(2) in flags) value = flags[name.slice(2)];
          else if (name === 'ifdefined') {
            const h = /^\s*\\([a-zA-Z@]+)/.exec(s.slice(at));
            if (h) { value = h[1] in macros; at += h[0].length; }
          } else if (/^if(?:[a-z]*submission|latexml|draft|review|CLASSOPTION[a-z]+|anonymous|arxiv)$/i.test(name)) {
            value = /arxiv/i.test(name); // set by the paper's class: not a draft
          } else if (name === 'ifx') {
            const h = /^\s*(\\[a-zA-Z@]+|\S)\s*(\\[a-zA-Z@]+|\S)/.exec(s.slice(at));
            if (h) { value = h[1] === h[2]; at += h[0].length; }
          }
          const b = value === null ? null : branches(s, at);
          if (!b) { copy(at); continue; }
          const keep = value ? b.yes : b.no;
          // The lines of what is left out stay, before and after what is kept.
          const kept = keep ? run(s.slice(keep[0], keep[1]), depth + 1) : '';
          const blank = (t) => '%\n'.repeat(lines(t));
          out += keep ? blank(s.slice(from, keep[0])) + kept + blank(s.slice(keep[1], b.end)) : blank(s.slice(from, b.end));
          i = b.end;
          continue;
        }

        // ── Acronyms (acronym, acro, glossaries) ──
        if (/^(?:DeclareAcronym|newacronym|acrodef|newacro|acro)$/.test(name)) {
          const pre = optAt(s, at);
          const key = groupAt(s, pre ? pre.end : at);
          const short = key && optAt(s, key.end);
          const a = key && groupAt(s, (short || key).end);
          if (!a) { copy(at); continue; }
          let end = a.end;
          if (name === 'DeclareAcronym') {
            const f = (k) => { const h = new RegExp(`(?:^|,)\\s*${k}\\s*=\\s*`).exec(a.text); if (!h) return ''; const r = a.text.slice(h.index + h[0].length); const g = groupAt(r, 0); return (g && r[0] === '{' ? g.text : r.split(',')[0]).trim(); };
            acronyms[key.text.trim()] = [f('short') || key.text, f('long')];
          } else if (name === 'newacronym') {
            const long = groupAt(s, a.end);
            if (long) end = long.end;
            acronyms[key.text.trim()] = [a.text, long ? long.text : ''];
          } else acronyms[key.text.trim()] = [short ? short.text : key.text, a.text];
          put('', end);
          continue;
        }
        const ac = /^(?:([Aa]c|[Gg]ls)(p|pl|s|l|f|lp|fp|sp|short|long|full|xtrshort|xtrlong|xtrfull)?|(?:acrshort|acrlong|acrfull)(?:pl)?)$/.exec(name);
        if (ac && Object.keys(acronyms).length) {
          if (s[at] === '*') at++;
          const key = groupAt(s, at), got = key && acronyms[key.text.trim()];
          if (!got) { copy(at); continue; }
          const kind = ac[2] || name.replace(/^acr/, '');
          const plural = /^(?:p|pl|lp|fp|sp)$|pl$/.test(kind) ? 's' : '';
          const first = !acroUsed.has(key.text) && !/^(?:s|l|sp|lp)$|short|long/.test(kind);
          if (!/^(?:s|l|sp|lp)$|short|long/.test(kind)) acroUsed.add(key.text);
          const [short, long] = got;
          again(/^(?:l|lp)$|long/.test(kind) ? long + plural : (first || /^f|full/.test(kind)) && long ? `${long}${plural} (${short}${plural})` : short + plural, key.end);
          continue;
        }

        // ── Other ways of writing what the renderer knows ──
        if (name === 'xspace') { put('', at); continue; }
        if (name === 'penalty') { // "45\penalty0 (9)", as BibTeX styles write it
          const h = /^\s*=?\s*-?\d+/.exec(s.slice(at));
          if (h) { put('', at + h[0].length); continue; }
        }
        // The .bbl of ACM papers: \bibinfo{person}{…} and its like.
        if ((name === 'bibfield' || name === 'bibinfo') && !macros[name]) {
          const a = groupAt(s, at), b = a && groupAt(s, a.end);
          if (b) { again(b.text, b.end); continue; }
        }
        const show = /^show(?:(articletitle|eprint|URL|DOI|note)|CODEN|ISBNx|ISBNxiii|ISSN|LCCN)$/.exec(name);
        if (show) {
          const o = optAt(s, at), g = groupAt(s, o ? o.end : at);
          if (g) { again(show[1] ? g.text : '', g.end); continue; }
        }
        if (name === 'ensuremath') {
          const g = argAt(s, at);
          if (g) put(`$${g.text}$`, g.end); else copy(at);
          continue;
        }
        if (name === 'url' || name === 'nolinkurl' || name === 'href' || name === 'path') {
          const h = /^\s*(?:\[[^\]]*\])?\s*\{((?:[^{}\\]|\\.)*)\}/.exec(s.slice(at));
          if (!h) { copy(at); continue; }
          // A bare % in an address is not a comment.
          const by = /^\s*\\([a-zA-Z]+)\s*$/.exec(h[1]); // \url{\projectpage}
          if (by && macros[by[1]] && !macros[by[1]].nargs) h[1] = macros[by[1]].body.replace(/^\s*\\(?:url|nolinkurl)\s*\{([^{}]*)\}\s*$/, '$1');
          put(`\\${name === 'href' ? 'href' : 'url'}{${h[1].replace(/(^|[^\\])%/g, '$1\\%')}}`, at + h[0].length);
          continue;
        }
        if (/^(?:subfloat|subfigure|subtable|subcaptionbox)$/.test(name)) {
          // subfig's \subfloat[caption]{content}, as the environment.
          let cap = null, body = null;
          if (name === 'subcaptionbox') {
            if (s[at] === '*') at++;
            cap = groupAt(s, at);
            const w = cap && optAt(s, cap.end);
            body = cap && groupAt(s, (w || cap).end);
          } else {
            const a = optAt(s, at), b = a && optAt(s, a.end);
            cap = b || a;
            body = groupAt(s, cap ? cap.end : at);
          }
          if (!body) { copy(at); continue; }
          const w = /\\includegraphics\*?\s*\[[^\]]*?width\s*=\s*([\d.]*\s*\\(?:linewidth|textwidth|columnwidth|hsize))/.exec(body.text);
          again(`\\begin{${name === 'subtable' ? 'subtable' : 'subfigure'}}{${w ? w[1] : ''}}${body.text}${cap ? `\\caption{${cap.text}}` : ''}\\end{${name === 'subtable' ? 'subtable' : 'subfigure'}}`, body.end);
          continue;
        }
        // A teaser hung on the title: \apptocmd{\@maketitle}{…}{}{}.
        if (name === 'apptocmd' ) {
          const g = [];
          for (let e = at, k = 0; k < 4; k++) { const b = groupAt(s, e); if (!b) break; g.push(b); e = b.end; }
          if (name === 'apptocmd' && g.length === 4) {
            if (/^\s*\\@?maketitle\s*$/.test(g[0].text)) afterTitle += flat(g[1].text);
            put('', g[3].end);
            continue;
          }
        }
        if (name === 'maketitle' && afterTitle) {
          const more = afterTitle;
          afterTitle = '';
          out += '\\maketitle ';
          // Under the title, so across the whole page.
          const env = /\\begin\s*\{(?:figure|table)/.test(more) ? 'center' : 'figure*';
          again(`\\begin{${env}}${more}\\end{${env}}`, at);
          continue;
        }
        if (/^(?:acks?|acknowledge?ments?)$/.test(name) && !macros[name]) {
          const g = groupAt(s, at);
          again(`\\section*{Acknowledgments} ${g ? g.text : ''}`, g ? g.end : at);
          continue;
        }
        if (name === 'maketitlesupplementary') { put('\\section*{Supplementary Material}', at); continue; }
        if (name === 'link') { // AAAI's \link{Code}{https://…}
          const a = groupAt(s, at), b = a && groupAt(s, a.end);
          if (b && /^\s*(?:https?:|www\.)/.test(b.text)) { put(`\\par\\textbf{${a.text}} --- \\url{${b.text.trim()}}\\par `, b.end); continue; }
        }
        if (name === 'centerline') {
          const g = groupAt(s, at);
          if (g) { again(`\\begin{center}${g.text}\\end{center}`, g.end); continue; }
        }
        if (name === 'verb' || name === 'lstinline') {
          const h = /^\*?(?:\[[^\]]*\])?([^a-zA-Z\s])/.exec(s.slice(at));
          if (h) {
            const end = s.indexOf(h[1] === '{' ? '}' : h[1], at + h[0].length);
            if (end > 0) { copy(end + 1); continue; }
          }
        }
        // Lengths and page settings carry nothing to show.
        const len = /^(?:tabcolsep|arraycolsep|parindent|parskip|baselineskip|lineskip|topsep|itemsep|parsep|partopsep|leftmargin|floatsep|textfloatsep|intextsep|dblfloatsep|dbltextfloatsep|abovecaptionskip|belowcaptionskip|abovedisplayskip|belowdisplayskip|abovedisplayshortskip|belowdisplayshortskip|fboxsep|fboxrule|arrayrulewidth|aboverulesep|belowrulesep|cmidrulekern|heavyrulewidth|lightrulewidth|spaceskip|xspaceskip|columnsep|hsize|looseness|tolerance|emergencystretch|hbadness|vbadness|interfootnotelinepenalty|clubpenalty|widowpenalty|hskip|kern|penalty|vskip|jot)$/.test(name) &&
          /^\s*=?\s*(?:-?[\d.]+\s*\\?[a-zA-Z@]*(?:\s*(?:plus|minus)\s*-?[\d.]+\s*[a-z]+)*|\\[a-zA-Z]+)/.exec(s.slice(at));
        if (len) {
          const v = /^[ \t]*=?[ \t]*(?:-?[\d.]+[ \t]*(?:(?:pt|in|cm|mm|em|ex|bp|pc|sp)(?![a-zA-Z])|\\[a-zA-Z]*(?:width|height|skip|sep|size|indent|dimen)(?![a-zA-Z]))?(?:\s*(?:plus|minus)\s*-?[\d.]+\s*(?:pt|in|cm|mm|em|ex|bp|pc|sp|fil+))*|\\[a-zA-Z]*(?:width|height|skip|sep|size|indent|dimen)(?![a-zA-Z]))/.exec(s.slice(at));
          if (v) { put(name === 'hskip' ? ' ' : '', at + v[0].length); continue; }
        }
        if (name === 'setlength' || name === 'addtolength' || name === 'settowidth') {
          const h = /^\s*(?:\{\s*\\[a-zA-Z@]+\s*\}|\\[a-zA-Z@]+)\s*/.exec(s.slice(at));
          const v = h && groupAt(s, at + h[0].length);
          if (v) { put('', v.end); continue; }
        }

        if (restated[name]) { again(restated[name], s[at] === '*' ? at + 1 : at); continue; }
        if (name === 'urldef') {
          const h = /^\s*\\([a-zA-Z]+)\s*(?:%[^\n]*\n\s*)?\\url\s*(?:\{([^{}]*)\}|(\S)(.*?)\3)/.exec(s.slice(at, at + 600));
          if (h) { macros[h[1]] = { nargs: 0, dflt: null, body: `\\url{${h[2] || h[4]}}` }; put('', at + h[0].length); continue; }
        }
        // etoolbox and ifthen
        if (/^(?:newtoggle|newboolean|provideboolean|toggletrue|togglefalse|settoggle|setboolean|iftoggle|ifthenelse|ifbool)$/.test(name)) {
          const a = groupAt(s, at), b = a && groupAt(s, a.end), c2 = b && groupAt(s, b.end);
          if (a) {
            const key = a.text.replace(/^\s*\\(?:boolean|toggle)\s*\{([^{}]*)\}\s*$/, '$1').trim();
            if (/^new|^provide|^toggle/.test(name)) { toggles[key] = name === 'toggletrue'; put('', a.end); continue; }
            if (/^set/.test(name) && b) { toggles[key] = b.text.trim() === 'true'; put('', b.end); continue; }
            if (c2) { again((toggles[key] ? b : c2).text, c2.end); continue; }
          }
        }

        // ── A macro of the paper ──
        const macro = macros[name];
        if (macro) {
          const [args, end] = argsOf(s, at, macro);
          again(fill(macro.body, args), end);
          continue;
        }
        copy(at);
      }
      return out;
    }

    function argsOf(s, at, def) {
      const args = [];
      if (def.until) {
        const end = s.indexOf(def.until, at);
        return end < 0 ? [[''], at] : [[s.slice(at, end)], end + def.until.length];
      }
      if (def.dflt !== null) {
        const o = optAt(s, at);
        args.push(o ? o.text : def.dflt);
        if (o) at = o.end;
      }
      while (args.length < def.nargs) {
        const a = argAt(s, at);
        if (!a) break;
        args.push(a.text);
        at = a.end;
      }
      return [args, at];
    }

    return run(src, 0);
  }

  hx.expand = (source, options) => {
    try { return expand(source); }
    catch (error) { hx.report(options, 'the macros are not expanded', error); return String(source || ''); }
  };
  hx.groupAt = groupAt;
})();

// ── src/latex.js ──
// LaTeX → HTML renderer for blog posts.
//
// Covers the article-level subset people actually write in posts: sections,
// lists, tabular (booktabs / \hline / \multicolumn / \multirow), figures and
// tables with captions, theorem-like environments, footnotes, \label/\ref,
// \newcommand, verbatim/lstlisting/minted. Math goes to KaTeX, code to Prism.
// Unknown commands degrade to their argument text instead of failing.
//
// Exposes hx.parseLatex(source) → HTML string.
(function () {
  'use strict';

  const MATH_ENVS = [
    'equation', 'equation*', 'align', 'align*', 'gather', 'gather*',
    'multline', 'multline*', 'eqnarray', 'eqnarray*', 'alignat', 'alignat*',
    'flalign', 'flalign*', 'displaymath', 'math', 'IEEEeqnarray', 'IEEEeqnarray*',
  ];
  const TABULAR_ENVS = ['tabular', 'tabular*', 'tabularx', 'tabulary', 'longtable', 'longtable*'];
  const FLOAT_ENVS = {
    figure: 'figure', 'figure*': 'figure', wrapfigure: 'figure', teaserfigure: 'figure', sidewaysfigure: 'figure', SCfigure: 'figure',
    table: 'table', 'table*': 'table', wraptable: 'table', sidewaystable: 'table', 'sidewaystable*': 'table',
    algorithm: 'algorithm', 'algorithm*': 'algorithm', algorithm2e: 'algorithm', 'algorithm2e*': 'algorithm',
  };
  const LIST_ENVS = { itemize: 'ul', enumerate: 'ol', description: 'dl', tablenotes: 'ul', compactitem: 'ul', compactenum: 'ol', inparaenum: 'ol', 'enumerate*': 'ol', 'itemize*': 'ul' };
  const QUOTE_ENVS = ['quote', 'quotation', 'verse'];

  const NAMES = {
    en: {
      figure: 'Figure', table: 'Table', abstract: 'Abstract', proof: 'Proof',
      theorem: 'Theorem', lemma: 'Lemma', corollary: 'Corollary', proposition: 'Proposition',
      definition: 'Definition', remark: 'Remark', example: 'Example', section: 'Section', equation: 'Equation',
      references: 'References', algorithm: 'Algorithm', appendix: 'Appendix', listing: 'Listing', above: 'above',
    },
    zh: {
      figure: '图', table: '表', abstract: '摘要', proof: '证明',
      theorem: '定理', lemma: '引理', corollary: '推论', proposition: '命题',
      definition: '定义', remark: '注', example: '例', section: '节', equation: '式',
      references: '参考文献', algorithm: '算法', appendix: '附录', listing: '代码', above: '上文',
    },
  };

  const SIZES = {
    tiny: 0.6, scriptsize: 0.7, footnotesize: 0.8, small: 0.9, normalsize: 1,
    large: 1.2, Large: 1.44, LARGE: 1.73, huge: 2.07, Huge: 2.49,
  };
  const DECLARATIONS = {
    bf: ['<strong>', '</strong>'], bfseries: ['<strong>', '</strong>'],
    it: ['<em>', '</em>'], itshape: ['<em>', '</em>'], em: ['<em>', '</em>'],
    sl: ['<em>', '</em>'], slshape: ['<em>', '</em>'],
    tt: ['<code class="latex-tt">', '</code>'], ttfamily: ['<code class="latex-tt">', '</code>'],
    sc: ['<span class="latex-sc">', '</span>'], scshape: ['<span class="latex-sc">', '</span>'],
    sf: ['<span class="latex-sf">', '</span>'], sffamily: ['<span class="latex-sf">', '</span>'],
    rm: ['', ''], rmfamily: ['', ''], upshape: ['', ''], mdseries: ['', ''], normalfont: ['', ''],
  };
  const WRAPPERS = {
    textbf: ['<strong>', '</strong>'], textit: ['<em>', '</em>'], emph: ['<em>', '</em>'],
    textsl: ['<em>', '</em>'], underline: ['<u>', '</u>'], underbar: ['<u>', '</u>'], ul: ['<u>', '</u>'], uline: ['<u>', '</u>'],
    texttt: ['<code class="latex-tt">', '</code>'], textsc: ['<span class="latex-sc">', '</span>'],
    textsf: ['<span class="latex-sf">', '</span>'], sout: ['<s>', '</s>'], st: ['<s>', '</s>'],
    hl: ['<mark>', '</mark>'], textsuperscript: ['<sup>', '</sup>'], textsubscript: ['<sub>', '</sub>'],
    natexlab: ['', ''], textrm: ['', ''], textup: ['', ''], textmd: ['', ''], textnormal: ['', ''],
    mbox: ['', ''], hbox: ['', ''], text: ['', ''], fbox: ['<span class="latex-fbox">', '</span>'],
    smash: ['', ''], makecell: ['<span class="latex-stack">', '</span>'], shortstack: ['<span class="latex-stack">', '</span>'],
    thead: ['<strong class="latex-stack">', '</strong>'], Centerstack: ['<span class="latex-stack">', '</span>'],
    textls: ['', ''], uppercase: ['', ''], MakeUppercase: ['<span style="text-transform:uppercase">', '</span>'], MakeLowercase: ['<span style="text-transform:lowercase">', '</span>'],
    IEEEmembership: ['', ''], inst: ['<sup>', '</sup>'], textnumero: ['', ''], uwave: ['<u>', '</u>'], dashuline: ['<u>', '</u>'],
    IEEEtitleabstractindextext: ['', ''], IEEEraisesectionheading: ['', ''], num: ['', ''], textquote: ['“', '”'], enquote: ['“', '”'],
  };
  const SYMBOLS = {
    ldots: '…', dots: '…', textellipsis: '…', textbackslash: '\\', textasciitilde: '~',
    textasciicircum: '^', textbar: '|', textless: '&lt;', textgreater: '&gt;', textbullet: '•',
    textendash: '–', textemdash: '—', textquoteleft: '‘', textquoteright: '’',
    textquotedblleft: '“', textquotedblright: '”', copyright: '©', textcopyright: '©',
    textregistered: '®', texttrademark: '™', S: '§', P: '¶', dag: '†', ddag: '‡',
    pounds: '£', euro: '€', texteuro: '€', textdegree: '°', textperiodcentered: '·',
    quad: '&emsp;', qquad: '&emsp;&emsp;', enspace: '&ensp;', thinspace: '&thinsp;',
    newblock: ' ', newline: '<br>', linebreak: '<br>', par: ' ', hfill: ' ', hfil: ' ', indent: '',
    noindent: '', centering: '', raggedright: '', raggedleft: '', nolinebreak: '',
    maketitle: '', tableofcontents: '', newpage: '', clearpage: '', cleardoublepage: '',
    bigskip: '', medskip: '', smallskip: '', protect: '', relax: '', null: '',
    checkmark: '✓', cmark: '✓', xmark: '✗', dagger: '†', ddagger: '‡', degree: '°', space: ' ', textdagger: '†', textdaggerdbl: '‡',
    textminus: '−', textrightarrow: '→', textleftarrow: '←', textuparrow: '↑', textdownarrow: '↓', textasteriskcentered: '*',
    textquotesingle: "'", textquotedbl: '"', textunderscore: '_', textbraceleft: '{', textbraceright: '}', textdollar: '$', textpercent: '%',
    textalpha: 'α', textbeta: 'β', textmu: 'µ', texttimes: '×', textpm: '±', textonehalf: '½', textordfeminine: 'ª', i: 'ı', j: 'ȷ', DH: 'Ð', dh: 'ð', TH: 'Þ', th: 'þ',
    XSolidBrush: '✗', Checkmark: '✓', CheckmarkBold: '✔', Letter: '✉', faGithub: '', faEnvelope: '✉', Envelope: '✉', bigstar: '★',
    begingroup: '', endgroup: '', bgroup: '', egroup: '', selectfont: '', boldmath: '', unboldmath: '', global: '', ignorespaces: '', unskip: '',
    hss: '', vfil: '', vfill: '', strut: '', break: ' ', allowbreak: '', sloppy: '', fussy: '', flushbottom: '', raggedbottom: '', xspace: '', hrulefill: '',
    onecolumn: '', balance: '', IEEEpeerreviewmaketitle: '', IEEEdisplaynontitleabstractindextext: '', IEEEoverridecommandlockouts: '', makeatletter: '', makeatother: '',
    singlespacing: '', doublespacing: '', onehalfspacing: '', justifying: '', landscape: '', footnoterule: '', FloatBarrier: '', listoffigures: '', listoftables: '',
    slash: '/', leavevmode: '', qed: '<span class="latex-qed">∎</span>', unskip: '', pubidadjcol: '', BIBentryALTinterwordspacing: '', BIBentrySTDinterwordspacing: '', pagebreak: '', nopagebreak: '', begingroup: '', endgroup: '', rlap: '', sep: ', ',
    appendix: '', frontmatter: '', mainmatter: '', backmatter: '', item: '',
    o: 'ø', O: 'Ø', aa: 'å', AA: 'Å', ae: 'æ', AE: 'Æ', oe: 'œ', OE: 'Œ', ss: 'ß', l: 'ł', L: 'Ł',
    TeX: '<span class="latex-logo">T<span class="e">e</span>X</span>',
    LaTeX: '<span class="latex-logo">L<span class="a">a</span>T<span class="e">e</span>X</span>',
    LaTeXe: '<span class="latex-logo">L<span class="a">a</span>T<span class="e">e</span>X&thinsp;2<sub>ε</sub></span>',
    XeTeX: '<span class="latex-logo">X<span class="e">Ǝ</span>T<span class="e">e</span>X</span>',
  };
  // Commands whose arguments are consumed and dropped (preamble / layout noise).
  const DROP_ARGS = {
    crefformat: 2, Crefformat: 2, crefrangeformat: 2, Crefrangeformat: 2, crefmultiformat: 4, Crefmultiformat: 4, crefalias: 2, pdfbookmark: 2, refstepcounter: 1, addvspace: 1,
    Description: 1, ead: 1, twemoji: 1, copyrightclause: 1, conference: 1, cormark: 0, iftoggle: 1, authormark: 1, doparttoc: 0, faketableofcontents: 0, etocdepthtag: 1, etocsettagdepth: 2,
    title: 1, author: 1, date: 1, thanks: 1, vspace: 1, 'vspace*': 1, hspace: 1, 'hspace*': 1,
    pagestyle: 1, thispagestyle: 1, pagenumbering: 1, setlength: 2, addtolength: 2,
    setcounter: 2, addtocounter: 2, stepcounter: 1, bibliographystyle: 1, bibliography: 1,
    graphicspath: 1, hypersetup: 1, geometry: 1, captionsetup: 1, lstset: 1, setminted: 1,
    usetikzlibrary: 1, addbibresource: 1, printbibliography: 0, phantom: 1,
    vskip: 0, kern: 0, index: 1, nocite: 1, input: 1, include: 1, usepackage: 1,
    documentclass: 1, newenvironment: 3, renewenvironment: 3, linespread: 1, color: 1,
    fontsize: 2, fontseries: 1, fontfamily: 1, fontshape: 1, fontencoding: 1, usefont: 4, hphantom: 1, vphantom: 1, captionsetup: 1, markboth: 2, markright: 1,
    authorrunning: 1, titlerunning: 1, orcidlink: 1, orcidID: 1, orcid: 1, institute: 1, affil: 1, definecolor: 3, colorlet: 2, rowcolors: 3, arrayrulecolor: 1,
    addcontentsline: 3, addtocontents: 2, etocsettocstyle: 4, phantomsection: 0, enlargethispage: 1, looseness: 0, noalign: 1, vadjust: 1, crefname: 3, Crefname: 3,
    theoremstyle: 1, newcolumntype: 2, titleformat: 5, titlespacing: 4, sisetup: 1, tcbset: 1, tcbuselibrary: 1, urlstyle: 1, floatname: 2, algsetup: 1, setlist: 1,
    newlength: 1, newcounter: 1, numberwithin: 2, counterwithin: 2, DeclareGraphicsExtensions: 1, DeclareUnicodeCharacter: 2, hyphenation: 1, bibliographyunit: 0, minitoc: 0,
    printacronyms: 0, printglossary: 0, acresetall: 0, balance: 0, lstdefinestyle: 2, lstdefinelanguage: 3, setcitestyle: 1, bibpunct: 6, etoctocstyle: 2, tag: 1,
  };
  const ACCENTS = {
    "'": '́', '`': '̀', '^': '̂', '"': '̈', '~': '̃',
    '=': '̄', '.': '̇', u: '̆', v: '̌', H: '̋', c: '̧', r: '̊',
  };

  // Source line markers: "\u0005<line>\u0005" is put at the start of every
  // non-blank source line and ends up as data-line attributes / anchors in the
  // HTML, which is what the editor's source ↔ preview jumps use.
  const MARK_RE = /\u0005(\d+)\u0005/g;
  const stripMarks = (t) => t.replace(MARK_RE, '');
  const lineAnchor = (n) => `<span class="latex-line" data-line="${n}"></span>`;

  const CJK = /[　-〿぀-ヿ㐀-鿿＀-￯]/;
  const SLOT = '\u0001';
  const REF = '\u0002';

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // "Short(Year)Long" → { short, year }, or null for a plain label.
  function natbibLabel(label) {
    if (!label) return null;
    let l = stripMarks(label).trim();
    if (l[0] === '{' && l[l.length - 1] === '}') l = l.slice(1, -1).trim();
    const m = /^([\s\S]*?)\(([^()]*)\)[\s\S]*$/.exec(l);
    return m && m[1].trim() && m[2].trim() ? { short: m[1].trim(), year: m[2].trim() } : null;
  }

  // ── Low-level scanning helpers ──

  // Read a balanced {...} group starting at or after i (skipping whitespace).
  function readGroup(s, i) {
    let j = i;
    for (; j < s.length; j++) {
      if (s[j] === '\u0005') j = s.indexOf('\u0005', j + 1); // a line marker
      else if (!/[ \t\n]/.test(s[j])) break;
    }
    if (s[j] !== '{') return null;
    let depth = 0;
    for (let k = j; k < s.length; k++) {
      const c = s[k];
      if (c === '\\') { k++; continue; }
      if (c === '{') depth++;
      else if (c === '}' && --depth === 0) return { content: s.slice(j + 1, k), end: k + 1 };
    }
    return { content: s.slice(j + 1), end: s.length };
  }

  // Read an optional [...] argument (brace-aware) at or after i.
  function readOptional(s, i) {
    let j = i;
    while (j < s.length && /[ \t]/.test(s[j])) j++;
    if (s[j] !== '[') return null;
    let depth = 0;
    for (let k = j + 1; k < s.length; k++) {
      const c = s[k];
      if (c === '\\') { k++; continue; }
      if (c === '{') depth++;
      else if (c === '}') depth--;
      else if (c === ']' && depth === 0) return { content: s.slice(j + 1, k), end: k + 1 };
    }
    return null;
  }

  // Read a mandatory argument: a {group} or a single token.
  function readArg(s, i) {
    const g = readGroup(s, i);
    if (g) return g;
    let j = i;
    while (j < s.length && /[ \t\n]/.test(s[j])) j++;
    if (j >= s.length) return { content: '', end: j };
    if (s[j] === '\\') {
      const m = /^\\([a-zA-Z]+|.)/.exec(s.slice(j));
      return { content: m[0], end: j + m[0].length };
    }
    return { content: s[j], end: j + 1 };
  }

  // Find the \end{name} matching a \begin{name} whose body starts at i.
  function findEnd(s, name, i) {
    const b = '\\begin{' + name + '}', e = '\\end{' + name + '}';
    let depth = 1, k = i;
    while (k < s.length) {
      const nb = s.indexOf(b, k), ne = s.indexOf(e, k);
      if (ne < 0) break;
      if (nb >= 0 && nb < ne) { depth++; k = nb + b.length; continue; }
      if (--depth === 0) return { bodyEnd: ne, end: ne + e.length };
      k = ne + e.length;
    }
    return { bodyEnd: s.length, end: s.length };
  }

  // Split s at top-level occurrences of a separator matcher, ignoring
  // anything inside braces or nested environments.
  function splitTopLevel(s, matchAt) {
    const parts = [];
    let depth = 0, envDepth = 0, last = 0;
    for (let k = 0; k < s.length; k++) {
      const c = s[k];
      if (c === '{') { depth++; continue; }
      if (c === '}') { depth--; continue; }
      if (c === '\\') {
        if (s.startsWith('\\begin{', k)) { envDepth++; k += 5; continue; }
        if (s.startsWith('\\end{', k)) { envDepth--; k += 3; continue; }
      }
      if (depth === 0 && envDepth === 0) {
        const len = matchAt(s, k);
        if (len) {
          parts.push(s.slice(last, k));
          last = k + len;
          k = last - 1;
          continue;
        }
      }
      if (c === '\\') k++;
    }
    parts.push(s.slice(last));
    return parts;
  }

  // ── Renderer ──

  // The ids of a document start with a mark made from its text, so the same
  // source always gives the same HTML. idPrefix tells two copies apart.
  function idsFor(source) {
    const prefix = hx.current && hx.current.idPrefix;
    if (prefix) return 'tex' + (String(prefix).toLowerCase().replace(/[^a-z0-9]/g, '') || '0');
    let h = 0x811c9dc5;
    for (let i = 0; i < source.length; i++) h = Math.imul(h ^ source.charCodeAt(i), 0x01000193);
    return 'tex' + (h >>> 0).toString(36).padStart(7, '0').slice(-6);
  }

  function parseLatex(source) {
    const ctx = {
      uid: idsFor(String(source || '')),
      slots: [],
      footnotes: [],
      labels: {},
      macros: {},
      katexMacros: Object.assign({}, MATH_MACROS),
      theorems: {
        theorem: { name: 'theorem', counter: 'theorem' }, lemma: { name: 'lemma', counter: 'lemma' },
        corollary: { name: 'corollary', counter: 'corollary' }, proposition: { name: 'proposition', counter: 'proposition' },
        definition: { name: 'definition', counter: 'definition' }, remark: { name: 'remark', counter: 'remark' },
        example: { name: 'example', counter: 'example' }, proof: { name: 'proof', counter: null },
      },
      counters: { section: 0, subsection: 0, subsubsection: 0, figure: 0, table: 0, equation: 0, algorithm: 0, listing: 0 },
      bib: {},
      bibAY: {},  // key → { short, year } for natbib author-year entries
      inMath: [],
      tikzLibs: new Set(),
      tikzPreamble: [],
      tikzPgfplots: false,
      currentRef: null,
      listDepth: 0,
      names: NAMES.en,
    };

    let s = String(source || '').replace(/\r\n?/g, '\n');
    // Chinese words for "Figure" and the like when the text is Chinese, not
    // for a Chinese comment or an author's name in an English paper.
    const words = s.replace(/(^|[^\\])%[^\n]*/g, '$1');
    const cjk = (words.match(/[\u3400-\u9fff]/g) || []).length;
    if (cjk && cjk * 40 > (words.match(/[a-zA-Z]/g) || []).length) ctx.names = NAMES.zh;
    s = s.split('\n').map((line, i) => line.trim() ? line.replace(/^[ \t]*/, (ws) => `${ws}\u0005${i + 1}\u0005`) : line).join('\n');

    // 1. Verbatim-like content first, before comments or math touch it.
    s = s.replace(/\\begin\{([vV]erbatim\*?|lstlisting|minted)\}([\s\S]*?)\\end\{\1\}/g, (m, env, body) => {
      let lang = '', caption = '', label = '';
      if (env === 'lstlisting') {
        const opt = readOptional(body, 0);
        if (opt) {
          body = body.slice(opt.end);
          const l = /language\s*=\s*(?:\[[^\]]*\])?\s*\{?([\w+#-]+)/i.exec(opt.content);
          if (l) lang = l[1];
          caption = optionOf(opt.content, 'caption');
          label = optionOf(opt.content, 'label');
        }
      } else if (/^V/.test(env)) body = body.replace(/^\s*\[[^\]]*\]/, '');
      else if (env === 'minted') {
        const opt = /^\s*(\[[^\]]*\])?\s*\{([^}]*)\}/.exec(body);
        if (opt) { body = body.slice(opt[0].length); lang = opt[2]; }
      }
      body = stripMarks(body);
      const code = slot(ctx, codeBlock(body.replace(/^[ \t]*\n/, '').replace(/\n[ \t]*$/, ''), lang), true);
      if (!caption && !label) return code;
      // A listing with a caption: numbered like a figure, once macros are known.
      return `\\begin{hxlisting}{${stripMarks(caption)}}{${stripMarks(label)}}${code}\\end{hxlisting}`;
    });
    s = s.replace(/\\(?:verb\*?|lstinline)([^a-zA-Z\s{])([\s\S]*?)\1/g, (m, d, code) =>
      slot(ctx, '<code>' + esc(stripMarks(code)) + '</code>', false));
    s = s.replace(/\\mintinline\{[^}]*\}\{([^}]*)\}/g, (m, code) => slot(ctx, '<code>' + esc(code) + '</code>', false));

    // 2. Comments (this also removes the "% ---" front matter block).
    s = s.replace(/(^|[^\\])%.*$/gm, '$1');

    // \definecolor{name}{HTML|rgb|RGB}{value}
    userColors = {};
    s = s.replace(/\\definecolor\s*\{([^}]*)\}\s*\{([^}]*)\}\s*\{([^}]*)\}/g, (m, name, model, val) => {
      const v = val.split(',').map(x => parseFloat(x));
      if (/^html$/i.test(model.trim())) userColors[name.trim()] = '#' + val.trim();
      else if (model.trim() === 'rgb' && v.length === 3) userColors[name.trim()] = `rgb(${v.map(x => Math.round(x * 255)).join(',')})`;
      else if (model.trim() === 'RGB' && v.length === 3) userColors[name.trim()] = `rgb(${v.join(',')})`;
      ctx.tikzPreamble.push({ text: m, color: name.trim() });
      return '';
    });

    // TikZ setup commands feed the preamble of every tikzpicture.
    s = s.replace(/\\(tikzset|pgfplotsset|usepgfplotslibrary|tikzstyle)(?![a-zA-Z])/g, (m) => '\u0004' + m);
    {
      let out = '', i = 0, k;
      while ((k = s.indexOf('\u0004', i)) >= 0) {
        out += s.slice(i, k);
        const cmd = /^\u0004\\([a-zA-Z]+)/.exec(s.slice(k));
        let j = k + cmd[0].length;
        if (cmd[1] === 'tikzstyle') {
          // \tikzstyle{name}=[...]
          const g = readGroup(s, j); if (g) j = g.end;
          const eq = /^\s*=\s*/.exec(s.slice(j)); if (eq) j += eq[0].length;
          const o = readOptional(s, j); if (o) j = o.end;
        } else {
          const g = readGroup(s, j); if (g) j = g.end;
        }
        ctx.tikzPreamble.push({ text: stripMarks(s.slice(k + 1, j)) });
        if (cmd[1] !== 'tikzstyle' && cmd[1] !== 'tikzset') ctx.tikzPgfplots = true;
        i = j;
      }
      s = out + s.slice(i);
    }

    // Bibliography numbers are needed before any \cite is rendered. A natbib
    // label, \bibitem[Vaswani et~al.(2017)Vaswani, Shazeer, …]{key} (as in a
    // .bbl file, sometimes wrapped in braces), makes the entry author-year.
    const bibRe = /\\bibitem\s*(?:\[((?:[^[\]{}]|\{(?:[^{}]|\{[^{}]*\})*\})*)\])?\s*\{([^}]*)\}/g;
    for (let b; (b = bibRe.exec(s));) {
      const key = b[2].trim();
      if (ctx.bib[key]) continue;
      ctx.bib[key] = Object.keys(ctx.bib).length + 1;
      const ay = natbibLabel(b[1]);
      if (ay) ctx.bibAY[key] = ay;
    }

    // 3. Preamble: keep only the document body when there is one.
    const docStart = s.indexOf('\\begin{document}');
    if (docStart >= 0) {
      collectDefinitions(ctx, s.slice(0, docStart));
      const bodyStart = docStart + '\\begin{document}'.length;
      const docEnd = s.indexOf('\\end{document}', bodyStart);
      s = s.slice(bodyStart, docEnd < 0 ? s.length : docEnd);
    }
    s = collectDefinitions(ctx, s);

    // TikZ is compiled by real TeX (TikZJax), so it leaves before math does.
    s = extractTikz(ctx, s);

    // 4. Math → KaTeX slots.
    s = extractMath(ctx, s);

    // 5. Line breaks between CJK characters vanish, as with ctex.
    s = s.replace(new RegExp('(' + CJK.source + ')[ \\t]*\\n[ \\t]*(?=(?:\\u0005\\d+\\u0005)?' + CJK.source + ')', 'g'), '$1');

    // Scaling wrappers around tables/figures only matter on paper.
    s = unwrapBoxes(s);

    // 6. Blocks + inline.
    let html = renderBlocks(ctx, s);

    if (ctx.footnotes.length) {
      html += '<div class="latex-footnotes"><ol>' + ctx.footnotes.map((fn, n) =>
        `<li id="${ctx.uid}-fn${n + 1}">${fn} <a href="#${ctx.uid}-fnref${n + 1}" class="latex-fn-back">↩</a></li>`
      ).join('') + '</ol></div>';
    }

    // Resolve slots (they may nest) then cross-references.
    for (let pass = 0; pass < 4 && html.includes(SLOT); pass++) {
      html = html.replace(/\u0001(\d+)\u0001/g, (m, n) => ctx.slots[+n].html);
    }
    html = html.replace(IN_MATH, (m, n) => ctx.inMath[inMathIndex(n)] || m);
    html = html.replace(/\u0002([^\u0002]*)\u0002/g, (m, key) => {
      // \autoref / \cref put "@type:key" in front of the number for the type word.
      if (key.startsWith('@type:')) {
        const l = ctx.labels[key.slice(6)];
        const word = l && (ctx.names[l.type] || (ctx.theorems[l.type] && ctx.theorems[l.type].title));
        return word ? esc(word) + '&nbsp;' : '';
      }
      const l = ctx.labels[key];
      return l ? esc(l.num || ctx.names.above) : '??';
    });
    return html;
  }

  // \resizebox{w}{h}{X}, \scalebox{s}{X}, \adjustbox{opts}{X}, \rotatebox{a}{X} → X
  function unwrapBoxes(s) {
    const re = /\\(resizebox\*?|scalebox|adjustbox|rotatebox)(?![a-zA-Z])/g;
    const skip = { resizebox: 2, 'resizebox*': 2, scalebox: 1, adjustbox: 1, rotatebox: 1 };
    let m;
    while ((m = re.exec(s))) {
      let i = m.index + m[0].length;
      const o = readOptional(s, i); if (o) i = o.end;
      for (let k = 0; k < skip[m[1]]; k++) { const g = readGroup(s, i); if (!g) break; i = g.end; }
      const body = readGroup(s, i);
      if (!body) continue;
      const fit = m[1].startsWith('resizebox') || m[1] === 'adjustbox';
      s = s.slice(0, m.index) +
        (fit ? '\\begin{latexfit}' + body.content + '\\end{latexfit}' : body.content) + s.slice(body.end);
      re.lastIndex = m.index;
    }
    return s;
  }

  // TikZ libraries a picture needs, guessed from what it uses, so posts don't
  // have to remember \usetikzlibrary.
  const TIKZ_LIBS = [
    [/(?:above|below|left|right)\s*=\s*(?:[^,\]\n]*\s+)?of\s|node distance|(?:above|below) (?:left|right)=/, 'positioning'],
    [/-\{|\}-|Stealth|Latex\[|\bTo\[|Circle\]|Bar\]|Square\]|arrows\.meta/, 'arrows.meta'],
    [/\(\$|\$\)|let\s+\\p|\\pgfextra|\bcalc\b/, 'calc'],
    [/\bfit\s*=/, 'fit'],
    [/on background layer|background rectangle|framed\]|show background/, 'backgrounds'],
    [/\b(?:ellipse|diamond|trapezium|regular polygon|star|cylinder|semicircle|kite|dart)\b/, 'shapes.geometric'],
    [/rounded rectangle|cross out|strike out|forbidden sign|\bchamfered rectangle\b/, 'shapes.misc'],
    [/\bcloud\b|\bstarburst\b|\bsignal\b|\btape\b|\bmagnifying glass\b/, 'shapes.symbols'],
    [/rectangle split/, 'shapes.multipart'],
    [/single arrow|double arrow|arrow box/, 'shapes.arrows'],
    [/\bcallout\b/, 'shapes.callouts'],
    [/\bstart chain\b|\bon chain\b|\bjoin\s*=|\bchain\b/, 'chains'],
    [/\\matrix|matrix of (?:nodes|math nodes)/, 'matrix'],
    [/decoration\s*=\s*\{?\s*(?:brace|mirror|bracket)|\bdecorate\b/, 'decorations.pathreplacing'],
    [/decoration\s*=\s*\{?\s*(?:snake|coil|zigzag|bumps|random steps|wave)/, 'decorations.pathmorphing'],
    [/decoration\s*=\s*\{?\s*(?:markings|text along path|text effects)/, 'decorations.markings'],
    [/pattern\s*=/, 'patterns'],
    [/name path|name intersections/, 'intersections'],
    [/canvas is |plane origin|\bz\s*=\s*\{/, '3d'],
    [/drop shadow|copy shadow|circular drop shadow/, 'shadows'],
    [/spy using|spy scope/, 'spy'],
    [/\bedge node\b|\bto\s*\[[^\]]*"/, 'quotes'],
    [/\\tikzmath|\bevaluate\s*=/, 'math'],
    [/\bmindmap\b|\bconcept\b/, 'mindmap'],
    [/\bfolder\b|\bgrow via three points\b/, 'trees'],
    [/\bbarchart\b|\bdatavisualization\b/, 'datavisualization'],
    [/\bpin\b|\blabel distance\b|\bcoordinate label\b/, 'positioning'],
  ];

  function tikzLibrariesFor(code) {
    const found = new Set();
    TIKZ_LIBS.forEach(([re, lib]) => { if (re.test(code)) found.add(lib); });
    return found;
  }

  // tikzpicture / tikzcd → <script type="text/tikz">, which TikZJax (loaded
  // on demand by the page) compiles to SVG in the browser.
  function extractTikz(ctx, s) {
    // One pass in document order: a \usetikzlibrary applies to the pictures
    // after it (as in LaTeX), so adding one later doesn't change the earlier
    // pictures — and their pre-rendered SVGs stay valid.
    return s.replace(/\\usetikzlibrary\s*\{([^}]*)\}|\\begin\{(tikzpicture|tikzcd)\}[\s\S]*?\\end\{\2\}/g, (whole, declared, env) => {
      if (declared !== undefined) {
        declared.split(',').map(x => x.trim()).filter(Boolean).forEach(l => ctx.tikzLibs.add(l));
        return '';
      }
      let m = stripMarks(whole);
      const packages = {};
      if (env === 'tikzcd') packages['tikz-cd'] = '';
      if (ctx.tikzPgfplots || /\\begin\{(axis|semilogxaxis|semilogyaxis|loglogaxis|polaraxis)\}|\\addplot/.test(m)) {
        packages.pgfplots = '';
      }
      // Only colours and macros this picture uses go into its preamble, so an
      // unrelated \definecolor elsewhere doesn't change the hash (and thereby
      // invalidate the pre-rendered SVG).
      const preamble = ctx.tikzPreamble.filter(p =>
        p.color ? new RegExp('(^|[^a-zA-Z0-9])' + p.color.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^a-zA-Z0-9]|$)').test(m)
        : p.macro ? new RegExp('\\\\' + p.macro + '(?![a-zA-Z])').test(m)
        : true).map(p => p.text);
      if (/\\(mathbb|mathfrak|text|operatorname|boldsymbol)\b|\\begin\{(align|pmatrix|bmatrix|cases)/.test(m + preamble.join(''))) {
        packages.amsmath = ''; packages.amssymb = '';
      }
      const libs = new Set([...ctx.tikzLibs, ...tikzLibrariesFor(m)]);
      // Neural-network styles ship with the site; pull them in when used.
      if (/\\usennstyles|\bnn(?:conv|pool|fc|act|norm|attn|embed|out|data|loss|enc|dec|codec|feat|sum|flow|skip|back|label|group|grouplabel|brace|box|featmap|fm)\b|\[\s*nn\s*[,\]]/.test(m) && hx.nnPreamble) {
        preamble.unshift(hx.nnPreamble);
        ['positioning', 'arrows.meta', 'calc', 'fit', 'backgrounds', 'shapes.geometric', 'decorations.pathreplacing'].forEach(l => libs.add(l));
      }
      const attrs = [
        libs.size ? `data-tikz-libraries="${esc([...libs].sort().join(','))}"` : '',
        Object.keys(packages).length ? `data-tex-packages="${esc(JSON.stringify(packages))}"` : '',
        preamble.length ? `data-add-to-preamble="${esc(preamble.join('\n'))}"` : '',
      ].filter(Boolean).join(' ');
      const code = m.replace(/\\usennstyles\b/g, '').replace(/<\/(script)/gi, '<\\/$1');
      // The page looks for a pre-rendered notes/tikz/<hash>.svg first and only
      // hands the (inert) script to TikZJax when there is none.
      const hash = fnv1a(attrs + '\n' + code);
      return slot(ctx, `<div class="latex-tikz" data-tikz-hash="${hash}"><script type="text/x-tikz" ${attrs}>${code}</script></div>`, true);
    });
  }

  function fnv1a(str) {
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return h.toString(16).padStart(8, '0');
  }

  function slot(ctx, html, block) {
    ctx.slots.push({ html, block });
    return SLOT + (ctx.slots.length - 1) + SLOT;
  }

  function codeBlock(code, lang) {
    lang = String(lang || '').toLowerCase();
    const P = window.Prism;
    const grammar = P && P.languages[lang];
    const body = grammar ? P.highlight(code, grammar, lang) : esc(code);
    const cls = 'language-' + (grammar ? lang : 'plaintext');
    return `<pre class="${cls}"><code class="${cls}">${body}</code></pre>`;
  }

  // A KaTeX macro whose first argument is optional.
  function withDefault(body, dflt) {
    return (context) => {
      let first = dflt;
      context.consumeSpaces();
      if (context.future().text === '[') {
        context.popToken();
        first = context.consumeArg([']']).tokens.map(t => t.text).reverse().map(t => (/^\\[a-zA-Z]+$/.test(t) ? t + ' ' : t)).join('');
      }
      // The rest are KaTeX's to read: #2 is its #1.
      return body.replace(/#(\d)/g, (m, n) => (n === '1' ? first : '#' + (n - 1)));
    };
  }

  // Commands of common packages that KaTeX lacks.
  const MATH_MACROS = {
    '\\mbox': '\\text{#1}', '\\emph': '\\textit{#1}', '\\mathlarger': '#1', '\\larger': '', '\\smaller': '', '\\textglotstop': 'ʔ', '\\Bar': '\\bar',
    '\\milli': 'm', '\\micro': 'µ', '\\nano': 'n', '\\kilo': 'k', '\\mega': 'M', '\\giga': 'G', '\\tera': 'T', '\\centi': 'c', '\\second': 's', '\\metre': 'm', '\\meter': 'm', '\\hertz': 'Hz',
    '\\ohm': 'Ω', '\\volt': 'V', '\\ampere': 'A', '\\watt': 'W', '\\byte': 'B', '\\bit': 'bit', '\\gram': 'g', '\\minute': 'min', '\\hour': 'h', '\\kelvin': 'K', '\\celsius': '°C', '\\decibel': 'dB', '\\newton': 'N', '\\joule': 'J', '\\radian': 'rad', '\\Hat': '\\hat', '\\Tilde': '\\tilde', '\\Vec': '\\vec', '\\Dot': '\\dot', '\\Ddot': '\\ddot', '\\Check': '\\check',
    '\\ensuremath': '#1', '\\xspace': '', '\\mathds': '\\mathbb{#1}', '\\mathbbm': '\\mathbb{#1}', '\\mathbbmss': '\\mathbb{#1}',
    '\\nicefrac': '{#1}/{#2}', '\\sfrac': '{#1}/{#2}', '\\textsc': '\\text{#1}', '\\textsl': '\\textit{#1}', '\\boldmath': '', '\\unboldmath': '',
    '\\num': '#1', '\\si': '\\mathrm{#1}', '\\SI': '#1\\,\\mathrm{#2}', '\\qty': '#1\\,\\mathrm{#2}', '\\mathpzc': '\\mathcal{#1}', '\\mathbold': '\\boldsymbol{#1}',
    '\\intertext': '\\text{#1}', '\\eqdef': '\\stackrel{\\text{def}}{=}', '\\triangleq': '\\mathrel{\\stackrel{\\tiny\\triangle}{=}}',
    '\\protect': '', '\\relax': '', '\\displaylimits': '', '\\hfill': '\\quad', '\\allowdisplaybreaks': '', '\\linebreak': '', '\\medspace': '\\:', '\\checkmark': '✓', '\\mathsmaller': '#1',
    '\\scaleobj': '#2', '\\hdots': '\\ldots',
  };

  // The value of `name` in "a=1, name={x, y}".
  function optionOf(opts, name) {
    const h = new RegExp(`(?:^|,)\\s*${name}\\s*=\\s*`).exec(opts);
    if (!h) return '';
    const rest = opts.slice(h.index + h[0].length);
    const g = rest[0] === '{' ? readGroup(rest, 0) : null;
    return (g ? g.content : rest.split(',')[0]).trim();
  }

  // \newcommand / \def / \DeclareMathOperator / \newtheorem → registries.
  function collectDefinitions(ctx, s) {
    const re = /\\(newcommand|renewcommand|providecommand|DeclareMathOperator|def|newtheorem)(\*?)/g;
    let out = '', last = 0, m;
    while ((m = re.exec(s))) {
      let i = m.index + m[0].length;
      const kind = m[1];
      if (kind === 'newtheorem') {
        const env = readGroup(s, i); if (!env) continue;
        i = env.end;
        const shared = readOptional(s, i); if (shared) i = shared.end;
        const title = readGroup(s, i); if (!title) continue;
        i = title.end;
        const within = readOptional(s, i); if (within) i = within.end;
        ctx.theorems[env.content.trim()] = {
          title: title.content.trim(),
          counter: m[2] ? null : (shared ? shared.content.trim() : env.content.trim()),
        };
      } else {
        let name, defArgs = 0;
        if (kind === 'def') {
          const nm = /^\s*\\([a-zA-Z]+)/.exec(s.slice(i)); if (!nm) continue;
          name = nm[1]; i += nm[0].length;
          const from = i;
          while (s[i] && s[i] !== '{') i++;
          defArgs = (s.slice(from, i).match(/#\d/g) || []).length;
        } else {
          const g = readArg(s, i); if (!g) continue;
          name = g.content.trim().replace(/^\\/, ''); i = g.end;
        }
        let nargs = defArgs;
        const n = readOptional(s, i);
        if (n && /^\d$/.test(n.content.trim())) { nargs = +n.content.trim(); i = n.end; }
        const dflt = readOptional(s, i); if (dflt) i = dflt.end;
        const body = readGroup(s, i); if (!body) continue;
        i = body.end;
        const expansion = stripMarks(kind === 'DeclareMathOperator'
          ? `\\operatorname${m[2] ? '*' : ''}{${body.content}}` : body.content);
        // The usual "independent of" sign is drawn with \mathpalette.
        if (/\\mathpalette/.test(body.content)) { ctx.katexMacros['\\' + name] = /\\perp|\\bot/.test(body.content) ? '\\mathrel{\\perp\\!\\!\\!\\perp}' : ''; out += s.slice(last, m.index); last = i; re.lastIndex = i; continue; }
        // Redefining a sectioning or reference command must not undo it here.
        if (kind === 'newcommand' || kind === 'DeclareMathOperator' || !/^(?:the[a-zA-Z]+|arraystretch|baselinestretch|(?:sub)*(?:section|paragraph)|cite[a-z]*|ref|label|caption|footnote)$/.test(name)) ctx.macros[name] = { nargs, body: expansion };
        // \let\old\x \renewcommand{\x}{…\x…} would never end.
        if (!new RegExp(`\\\\${name}(?![a-zA-Z])`).test(expansion)) ctx.katexMacros['\\' + name] = dflt ? withDefault(expansion, stripMarks(dflt.content)) : expansion;
        if (kind !== 'DeclareMathOperator') ctx.tikzPreamble.push({ text: stripMarks(s.slice(m.index, i)), macro: name });
      }
      out += s.slice(last, m.index);
      last = i;
      re.lastIndex = i;
    }
    return out + s.slice(last);
  }

  // Marks for them that KaTeX takes in text mode: Armenian letters as digits.
  const IN_MATH = /\u0553([\u0531-\u053a]+)\u0554/g;
  const inMathMark = (n) => '\u0553' + String(n).replace(/\d/g, (d) => String.fromCharCode(0x531 + +d)) + '\u0554';
  const inMathIndex = (t) => +t.replace(/[\s\S]/g, (c) => c.charCodeAt(0) - 0x531);

  // What TeX would stop at and a reader wouldn't mind: "$" inside a formula,
  // and "&" with no alignment around it.
  function forgive(tex, display) {
    let out = '', depth = 0, env = 0, loose = false;
    const text = [];
    for (let i = 0; i < tex.length; i++) {
      const c = tex[i];
      if (c === '\\') {
        const m = /^\\(?:([a-zA-Z]+)|[\s\S])/.exec(tex.slice(i, i + 40)) || [c];
        if (m[1] === 'tag' && depth) { // a \tag that got inside a \substack
          const g = readGroup(tex, i + 4);
          if (g) { i = g.end - 1; continue; }
        }
        if (m[1] === 'begin') env++;
        else if (m[1] === 'end') env--;
        else if (m[1] && /^(?:text[a-z]*|mbox|hbox|fbox|intertext|tag|mathrlap|[rlc]lap)$/.test(m[1])) {
          const g = readGroup(tex, i + m[0].length);
          if (g) { out += tex.slice(i, g.end); i = g.end - 1; continue; }
        }
        out += m[0]; i += m[0].length - 1;
        continue;
      }
      if (c === '$') continue;
      if (c === '{') depth++;
      else if (c === '}') depth--;
      else if (c === '&' && !env && !depth) loose = true;
      out += c;
    }
    return loose ? (display ? `\\begin{align*}${out}\\end{align*}` : out.replace(/(^|[^\\])&/g, '$1')) : out;
  }

  function renderMath(ctx, tex, display) {
    const K = window.katex;
    if (!K) return '<code>' + esc(tex) + '</code>';
    // References inside \text{…} travel as one private character each, and
    // become links when the formula is done.
    tex = tex.replace(/\\(?:eq|auto|c|C|page)?ref\*?\s*\{[^{}]*\}|\\[cC]ite[a-z]*\*?\s*(?:\[[^\]]*\]\s*){0,2}\{[^{}]*\}/g, (m) => {
      ctx.inMath.push(renderInline(ctx, m));
      return `\\text{${inMathMark(ctx.inMath.length - 1)}}`;
    });
    // What only matters on paper, and boxes around a formula.
    tex = tex.replace(/\\(?:setlength|addtolength)\s*(?:\{[^{}]*\}|\\[a-zA-Z]+)\s*\{[^{}]*\}|\\(?:vspace|vskip|label|MoveEqLeft(?:\[[^\]]*\])?|belowdisplayskip|abovedisplayskip)\*?(?:\s*\{[^{}]*\})?(?![a-zA-Z])/g, (m) => (m.startsWith('\\MoveEqLeft') ? '&' : ''));
    for (let k = 0, x; k < 20 && (x = /\\(resizebox|scalebox)\*?(?![a-zA-Z])/.exec(tex)); k++) {
      let at = x.index + x[0].length;
      for (let n = x[1] === 'resizebox' ? 2 : 1; n > 0; n--) { const g = readGroup(tex, at); if (g) at = g.end; }
      const g = readGroup(tex, at);
      tex = tex.slice(0, x.index) + (g ? g.content.replace(/^\s*\$+|\$+\s*$/g, '').replace(/^\s*\\displaystyle/, '') + tex.slice(g.end) : tex.slice(at));
    }
    tex = tex.replace(/\\(begin|end)\{flalign(\*?)\}/g, '\\$1{align$2}');
    // KaTeX knows CSS colours, not the paper's own.
    tex = tex.replace(/\\(textcolor|mathcolor|color|colorbox|cellcolor)\s*(\[[^\]]*\])?\s*\{([^{}]*)\}/g, (m, cmd, model, col) => {
      if (cmd === 'cellcolor') return '';
      if (cmd === 'mathcolor') cmd = 'textcolor';
      const css = safeColor(col, model && model.slice(1, -1));
      const rgb = /^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/.exec(css);
      return `\\${cmd}{${rgb ? '#' + rgb.slice(1).map(n => (+n).toString(16).padStart(2, '0')).join('') : /^(?:#[0-9a-f]{3,8}|[a-z]+)$/i.test(css) ? css : 'black'}}`;
    });
    try {
      // KaTeX writes every formula twice: the visual HTML and a hidden MathML
      // copy for screen readers. The MathML costs about three quarters of the
      // layout time of a maths-heavy post, so it is dropped and the source is
      // handed to assistive tech as a label instead.
      const draw = (t, strictly) => K.renderToString(t, {
        displayMode: display, throwOnError: strictly, macros: ctx.katexMacros, output: 'html', strict: 'ignore',
      });
      let html;
      try { html = draw(tex, true); } catch (e) { html = draw(forgive(tex, display), false); }
      const label = esc(tex.replace(IN_MATH, '').replace(/\s+/g, ' ').trim());
      return html.replace('<span class="katex">', () => `<span class="katex" role="math" aria-label="${label}">`);
    } catch (e) {
      return '<code>' + esc(tex) + '</code>';
    }
  }

  // Split an alignment body into its rows: "\\\\" at the top level only, so a
  // nested matrix or cases keeps its own row breaks.
  function splitRows(body) {
    const rows = [];
    let depth = 0, start = 0;
    for (let i = 0; i < body.length; i++) {
      if (body[i] !== '\\') continue;
      if (/^\\begin\b/.test(body.slice(i))) { depth++; i += 5; continue; }
      if (/^\\end\b/.test(body.slice(i))) { depth = Math.max(0, depth - 1); i += 3; continue; }
      if (body[i + 1] === '\\') {
        if (!depth) { rows.push(body.slice(start, i)); start = i + 2; }
        i++;
      } else i++;                                  // skip the escaped character
    }
    rows.push(body.slice(start));
    return rows;
  }

  function extractMath(ctx, s) {
    // Numbered display environments: record \label → equation number.
    const envRe = new RegExp('\\\\begin\\{(' + MATH_ENVS.map(e => e.replace('*', '\\*')).join('|') + ')\\}([\\s\\S]*?)\\\\end\\{\\1\\}', 'g');
    s = s.replace(envRe, (m, env, body) => {
      body = stripMarks(body);
      const name = (key, num) => {
        ctx.labels[key] = { num, type: 'equation' };
        anchors += `<span class="latex-anchor" id="${esc(ctx.uid + '-' + key)}"></span>`;
      };
      const numbered = !env.endsWith('*') && env !== 'displaymath' && env !== 'math';
      const rows = /^(multline|equation)$/.test(env) ? [body] : splitRows(body);
      let anchors = '';
      const waiting = [];
      const numbers = rows.map(row => {
        const isNumbered = numbered && row.trim() && !/\\(nonumber|notag)\b/.test(row);
        if (!isNumbered) { // its label goes to the next number there is
          for (const l of row.matchAll(/\\label\{([^}]*)\}/g)) waiting.push(l[1].trim());
          return null;
        }
        ctx.counters.equation++;
        const lbl = /\\label\{([^}]*)\}/.exec(row);
        if (lbl) {
          name(lbl[1].trim(), String(ctx.counters.equation));
        }
        for (const key of waiting.splice(0)) name(key, String(ctx.counters.equation));
        return ctx.counters.equation;
      });
      for (const key of waiting) name(key, numbered && ctx.counters.equation ? String(ctx.counters.equation) : '');
      // Show the number the way LaTeX does; KaTeX takes \tag per row.
      body = rows.map((row, i) => (numbers[i] && !/\\tag\b/.test(row) ? `${row}\\tag{${numbers[i]}}` : row))
        .join('\\\\');
      body = body.replace(/\\label\{[^}]*\}/g, '');
      let tex;
      if (/^multline/.test(env)) {
        const n = /\\tag\{[^{}]*\}/.exec(body);
        const parts = splitRows(n ? body.replace(n[0], '') : body);
        return slot(ctx, anchors + renderMath(ctx, `\\begin{aligned}${parts.map((p, k) => (k ? '&\\qquad ' : '&') + p).join('\\\\')}\\end{aligned}${n ? n[0] : ''}`, true), false);
      }
      if (env === 'math') return slot(ctx, renderMath(ctx, body, false), false);
      if (env === 'displaymath') tex = body;
      else if (env.startsWith('IEEEeqnarray')) {
        const g = readGroup(body, 0);
        tex = `\\begin{aligned}${(g ? body.slice(g.end) : body).replace(/&\s*(=|\\[a-zA-Z]+|[<>])\s*&/g, '&$1')}\\end{aligned}`;
      } else if (env.startsWith('eqnarray')) tex = `\\begin{array}{rcl}${body}\\end{array}`;
      else tex = `\\begin{${env}}${body}\\end{${env}}`;
      return slot(ctx, anchors + renderMath(ctx, tex, true), false);
    });

    // \[..\], \(..\), $$..$$, $..$ — scanned so that \$ is left alone.
    let out = '';
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (c === '\\' && (s[i + 1] === '[' || s[i + 1] === '(')) {
        const close = s[i + 1] === '[' ? '\\]' : '\\)';
        const j = s.indexOf(close, i + 2);
        if (j >= 0) {
          const tex = stripMarks(s.slice(i + 2, j)).replace(/\\label\{[^}]*\}/g, '');
          out += slot(ctx, renderMath(ctx, tex, s[i + 1] === '['), false);
          i = j + 1;
          continue;
        }
      }
      if (c === '\\') { out += c + (s[i + 1] || ''); i++; continue; }
      if (c === '$') {
        const display = s[i + 1] === '$';
        const open = display ? 2 : 1;
        const j = hx.mathEnd(s, i + open, display ? '$$' : '$');
        if (j >= 0) {
          out += slot(ctx, renderMath(ctx, stripMarks(s.slice(i + open, j)), display), false);
          i = j + open - 1;
          continue;
        }
      }
      out += c;
    }
    return out;
  }

  // ── Block level ──

  const BLOCK_RE = /\\begin\{([^}]+)\}|\\(part|chapter|section|subsection|subsubsection|paragraph|subparagraph)(\*?)|\n[ \t]*\n|\\par\b|\\appendix(?![a-zA-Z])|\\(?:hrule|noindent|maketitle|tableofcontents|newpage|clearpage)\b|\\rule\s*(?:\[[^\]]*\])?\s*\{[^}]*\}\s*\{[^}]*\}/g;

  const LAYOUT_GLUE = /\\(?:hfill|hfil|quad|qquad|centering|par|medskip|bigskip|smallskip|vfill|noindent)(?![a-zA-Z])|\\[hv]space\*?\s*\{[^}]*\}|~|\\\\/g;

  function renderBlocks(ctx, s) {
    let out = '', para = '';
    const flush = () => {
      const text = para.trim();
      para = '';
      if (!text) return;
      // A paragraph made only of block-level slots is emitted bare.
      // Layout glue between them (\hfill, \quad, ...) is dropped, as on paper.
      const glueless = text.replace(LAYOUT_GLUE, '');
      const bare = stripMarks(glueless).trim();
      const onlySlots = /^(\u0001\d+\u0001\s*)+$/.test(bare) &&
        bare.match(/\u0001(\d+)\u0001/g).every(t => ctx.slots[+t.slice(1, -1)].block);
      if (onlySlots) { out += glueless.replace(MARK_RE, (x, n) => lineAnchor(n)).trim(); return; }
      const first = /^\s*\u0005(\d+)\u0005/.exec(text);
      const html = renderInline(ctx, first ? text.slice(first[0].length) : text).trim();
      if (html.replace(/<(?!img|hr|br|\u0001)[^>]*>/g, '').trim()) {
        out += (first ? `<p data-line="${first[1]}">` : '<p>') + html + '</p>';
      }
    };

    // The marker of the line a block starts on tags that block's element.
    const takeLine = () => {
      const t = /\u0005(\d+)\u0005[ \t]*$/.exec(para);
      if (!t) return null;
      para = para.slice(0, t.index);
      return t[1];
    };
    const tagLine = (html, line) => line ? html.replace(/^<([a-zA-Z][\w-]*)/, `<$1 data-line="${line}"`) : html;

    const re = new RegExp(BLOCK_RE.source, 'g');
    let last = 0, m;
    while ((m = re.exec(s))) {
      para += s.slice(last, m.index);
      last = re.lastIndex;
      const tok = m[0];
      const line = /^\\/.test(tok) ? takeLine() : null;
      if (m[1]) {
        const env = m[1].trim();
        const { bodyEnd, end } = findEnd(s, env, re.lastIndex);
        const body = s.slice(re.lastIndex, bodyEnd);
        flush();
        out += tagLine(renderEnvironment(ctx, env, body), line);
        last = end;
        re.lastIndex = end;
      } else if (m[2]) {
        let i = re.lastIndex;
        const short = readOptional(s, i); if (short) i = short.end;
        const title = readGroup(s, i);
        if (!title) continue;
        last = re.lastIndex = title.end;
        if (m[2] === 'paragraph' || m[2] === 'subparagraph') {
          if (line) para += `\u0005${line}\u0005`;
          para += slot(ctx, '<strong class="latex-paragraph">' + renderInline(ctx, title.content) + '</strong> ', false);
          continue;
        }
        flush();
        out += tagLine(renderHeading(ctx, m[2], !!m[3], title.content, s.slice(last)), line);
      } else if (/^\\(hrule|rule)/.test(tok)) {
        flush();
        out += tagLine('<hr class="latex-rule">', line);
      } else if (tok === '\\appendix') {
        flush();
        ctx.appendix = true;
        Object.assign(ctx.counters, { section: 0, subsection: 0, subsubsection: 0 });
      } else if (/^\n|^\\par/.test(tok)) {
        flush();
      }
      // \noindent, \maketitle, ... are dropped (their line marker stays with the text).
      else if (line) para += `\u0005${line}\u0005`;
    }
    para += s.slice(last);
    flush();
    return out;
  }

  const plainText = (ctx, tex) => renderInline(ctx, tex).replace(/<[^>]*>|[\u0001\u0002\u0005][^\u0001\u0002\u0005]*[\u0001\u0002\u0005]/g, '')
    .replace(/&(amp|lt|gt|quot|nbsp|#39);/g, (m, k) => ({ amp: '&', lt: '<', gt: '>', quot: '"', nbsp: ' ', '#39': "'" })[k]).trim();

  function renderHeading(ctx, kind, starred, title, rest) {
    const level = { part: 2, chapter: 2, section: 2, subsection: 3, subsubsection: 4 }[kind];
    let num = '';
    if (!starred && /section$/.test(kind)) {
      const c = ctx.counters;
      const top = (n) => (ctx.appendix ? String.fromCharCode(64 + Math.min(26, Math.max(1, n))) : n);
      if (kind === 'section') { c.section++; c.subsection = 0; c.subsubsection = 0; num = `${top(c.section)}`; }
      if (kind === 'subsection') { c.subsection++; c.subsubsection = 0; num = `${top(c.section)}.${c.subsection}`; }
      if (kind === 'subsubsection') { c.subsubsection++; num = `${top(c.section)}.${c.subsection}.${c.subsubsection}`; }
    }
    // A \label right after the heading names it.
    const lbl = /^\s*\\label\{([^}]*)\}/.exec(rest);
    const id = lbl ? `${ctx.uid}-${lbl[1].trim()}` : '';
    // The heading carries the id itself, so the same \label must not also
    // render its own anchor further down — that would be a duplicate id.
    if (lbl) (ctx.headingLabels || (ctx.headingLabels = new Set())).add(lbl[1].trim());
    // Without a number, a reference to it shows its title.
    if (lbl) ctx.labels[lbl[1].trim()] = num ? { num, type: 'section' } : { num: plainText(ctx, title), type: 'title' };
    ctx.currentRef = num ? { num, type: 'section' } : null;
    return `<h${level}${id ? ` id="${esc(id)}"` : ''}>` +
      (num ? `<span class="latex-secnum">${num}</span>` : '') +
      renderInline(ctx, title) + `</h${level}>`;
  }

  // One environment that can't be rendered must not take the page with it:
  // its words are shown instead.
  function renderEnvironment(ctx, env, body) {
    try { return environment(ctx, env, body); }
    catch (error) {
      hx.report(hx.current, `the environment ${env}`, error);
      return `<p>${esc(stripMarks(body).replace(/\u0001\d+\u0001/g, ' ').replace(/\\[a-zA-Z]+\*?|[{}]/g, ' ').replace(/\s+/g, ' ').trim())}</p>`;
    }
  }

  function environment(ctx, env, body) {
    const base = env.replace(/\*$/, '');
    if (LIST_ENVS[env]) return renderList(ctx, env, body);
    if (TABULAR_ENVS.includes(env)) return renderTabular(ctx, env, body, null);
    if (FLOAT_ENVS[env]) return renderFloat(ctx, FLOAT_ENVS[env], env, body);
    if (env === 'subfigure' || env === 'subtable') {
      return renderSubfloat(ctx, env === 'subtable' ? 'table' : 'figure', String(ctx.counters.figure + 1), body);
    }
    if (QUOTE_ENVS.includes(env)) return '<blockquote class="latex-quote">' + renderBlocks(ctx, body) + '</blockquote>';
    if (env === 'center') return '<div class="latex-center">' + renderBlocks(ctx, body) + '</div>';
    if (env === 'flushright') return '<div class="latex-right">' + renderBlocks(ctx, body) + '</div>';
    if (env === 'flushleft') return '<div>' + renderBlocks(ctx, body) + '</div>';
    if (env === 'abstract') {
      return '<div class="latex-abstract"><p class="latex-abstract-title">' + ctx.names.abstract + '</p>' +
        renderBlocks(ctx, body) + '</div>';
    }
    if (env === 'hxlisting') {
      const c = readGroup(body, 0), l = readGroup(body, c.end), key = l.content.trim();
      const num = String(++ctx.counters.listing);
      if (key) ctx.labels[key] = { num, type: 'listing' };
      return `<figure class="latex-float latex-listing"${key ? ` id="${esc(ctx.uid + '-' + key)}"` : ''}>` +
        (c.content.trim() ? `<figcaption><span class="latex-cap-label">${ctx.names.listing} ${num}${ctx.names === NAMES.zh ? '' : ':'}</span> ${renderInline(ctx, c.content)}</figcaption>` : '') +
        `${body.slice(l.end).trim()}</figure>`;
    }
    if (env === 'appendices') return renderBlocks(ctx, '\\appendix ' + body);
    if (/^(?:acks?|acknowledg(?:e)?ments?)$/i.test(env)) return `<h2>${esc(ctx.names === NAMES.zh ? '致谢' : 'Acknowledgments')}</h2>` + renderBlocks(ctx, body);
    if (/^(?:IEEEkeywords|keywords?|CCSdesc)$/i.test(env)) return renderBlocks(ctx, `\\textbf{${ctx.names === NAMES.zh ? '关键词：' : 'Keywords:'}} ` + body.trim().replace(/\s*\\(?:sep|and|quad|qquad)(?![a-zA-Z])\s*/g, ', '));
    if (env === 'tcolorbox' || env === 'mdframed' || env === 'framed' || env === 'shaded' || env === 'mybox') {
      const o = readOptional(body, 0);
      const opts = o ? stripMarks(o.content) : '';
      let title = optionOf(opts, 'title') || optionOf(opts, 'frametitle');
      const label = optionOf(opts, 'label'), kind = optionOf(opts, 'hxbox');
      if (kind && (label || /\\thetcbcounter/.test(title))) {
        const num = ctx.counters['box-' + kind] = (ctx.counters['box-' + kind] || 0) + 1;
        title = title.replace(/\\thetcbcounter(?![a-zA-Z])/g, () => String(num));
        if (label) ctx.labels[label] = { num: String(num), type: 'box' };
      }
      return `<div class="latex-box"${label ? ` id="${esc(ctx.uid + '-' + label)}"` : ''}>${title.trim() ? `<div class="latex-box-title">${renderInline(ctx, title)}</div>` : ''}<div class="latex-box-body">${renderBlocks(ctx, o ? body.slice(o.end) : body)}</div></div>`;
    }
    if (env === 'thebibliography') return renderBibliography(ctx, body);
    if (env === 'algorithmic' || env === 'algorithmic*') {
      const opt = readOptional(body, 0);
      return renderAlgorithmic(ctx, opt ? body.slice(opt.end) : body, !!opt);
    }
    if (env === 'adjustbox') {
      const g = readGroup(body, 0);
      return '<div class="latex-fit"><div>' + renderBlocks(ctx, g ? body.slice(g.end) : body) + '</div></div>';
    }
    if (env === 'latexfit') return '<div class="latex-fit"><div>' + renderBlocks(ctx, body) + '</div></div>';
    if (env === 'minipage') {
      const opt = readOptional(body, 0);
      const w = readGroup(body, opt ? opt.end : 0);
      const width = w ? cssWidth(w.content) : '';
      return `<div class="latex-minipage"${width ? ` style="width:${width}"` : ''}>` +
        renderBlocks(ctx, w ? body.slice(w.end) : body) + '</div>';
    }
    if (ctx.theorems[env] || ctx.theorems[base]) return renderTheorem(ctx, ctx.theorems[env] || ctx.theorems[base], env, body);
    // document, unknown environments, ...: just their content.
    return renderBlocks(ctx, body);
  }

  function renderList(ctx, env, body) {
    const tag = LIST_ENVS[env];
    const chunks = splitTopLevel(body, (s, k) => {
      if (!s.startsWith('\\item', k) || /[a-zA-Z]/.test(s[k + 5] || '')) return 0;
      return 5;
    });
    // The line marker in front of each \item trails the previous chunk.
    const lines = [];
    for (let k = 0; k < chunks.length - 1; k++) {
      const t = /\u0005(\d+)\u0005[ \t]*$/.exec(chunks[k]);
      lines.push(t ? t[1] : null);
      if (t) chunks[k] = chunks[k].slice(0, t.index);
    }
    const items = chunks.slice(1);
    // [label=(\roman*), start=3] of enumitem, [(a)] of enumerate.
    const lead = readOptional(stripMarks(chunks[0]).trim(), 0);
    const opts = lead ? lead.content : '';
    let pattern = optionOf(opts, 'label');
    if (!pattern && tag === 'ol' && opts && !/=|^\s*(?:\w{2,})\b/.test(opts)) {
      pattern = opts.replace(/[1aAiI](?![a-zA-Z])/, (c) => ({ 1: '\\arabic*', a: '\\alph*', A: '\\Alph*', i: '\\roman*', I: '\\Roman*' })[c]);
    }
    if (tag === 'dl' || /^\\arabic\*\.?$/.test(pattern)) pattern = '';
    const start = Math.max(1, parseInt(optionOf(opts, 'start'), 10) || 1);
    const labelOf = (n) => pattern.replace(/\\(arabic|alph|Alph|roman|Roman)\s*\*/g, (m, how) => {
      if (how === 'arabic') return String(n);
      if (/alph/i.test(how)) return String.fromCharCode((how === 'alph' ? 96 : 64) + ((n - 1) % 26) + 1);
      let t = '', k = n;
      for (const [v, r] of [[50, 'l'], [40, 'xl'], [10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i']]) while (k >= v) { t += r; k -= v; }
      return how === 'Roman' ? t.toUpperCase() : t;
    });
    let count = start - 1;
    if (env.endsWith('*') || env === 'inparaenum') { // inside the sentence
      return items.map((raw) => {
        const own = readOptional(raw, 0);
        const label = own ? own.content : pattern ? labelOf(++count) : tag === 'ol' ? `(${++count})` : '•';
        return `${renderInline(ctx, label)} ${renderInline(ctx, own ? raw.slice(own.end) : raw).trim()}`;
      }).join(' ');
    }
    ctx.listDepth++;
    const types = ['1', 'a', 'i', 'A'];
    const inner = items.map((raw, n) => {
      const dl = lines[n] ? ` data-line="${lines[n]}"` : '';
      let label = null;
      const opt = readOptional(raw, 0);
      if (opt) { label = opt.content; raw = raw.slice(opt.end); }
      else if (pattern) label = labelOf(++count);
      let html = renderBlocks(ctx, raw);
      // A single paragraph stays tight inside its list item.
      if (/^<p[ >][\s\S]*<\/p>$/.test(html) && html.indexOf('<p', 1) < 0) html = html.replace(/^<p[^>]*>/, '').slice(0, -4);
      if (tag === 'dl') return `<dt${dl}>${label != null ? renderInline(ctx, label) : ''}</dt><dd>${html}</dd>`;
      if (label != null) return `<li${dl} class="latex-custom-label"><span class="latex-item-label">${renderInline(ctx, label)}</span>${html}</li>`;
      return `<li${dl}>${html}</li>`;
    }).join('');
    ctx.listDepth--;
    const type = tag === 'ol' ? ` type="${types[ctx.listDepth % 4]}"` : '';
    return `<${tag} class="latex-list"${type}${tag === 'ol' && start > 1 ? ` start="${start}"` : ''}>${inner}</${tag}>`;
  }

  const SUBFLOAT_ENVS = ['subfigure', 'subtable', 'minipage'];

  // \caption{...} → a block slot rendered in place (above or below the content).
  function replaceCaptions(ctx, body, label) {
    body = body.replace(/\\caption(?:of\s*\{[^}]*\}|\*)?\s*(?:\[(?:[^\[\]]|\[[^\]]*\])*\])?\s*(?=\{)/g, '\\caption');
    let out = '', i = 0, k;
    while ((k = body.indexOf('\\caption', i)) >= 0) {
      const g = readGroup(body, k + 8);
      if (!g) break;
      out += body.slice(i, k);
      // The caption's own source line goes on the <figcaption>.
      const t = /\u0005(\d+)\u0005[ \t]*$/.exec(out);
      if (t) out = out.slice(0, t.index);
      const cap = `<figcaption${t ? ` data-line="${t[1]}"` : ''}><span class="latex-cap-label">${label}</span> ` +
        renderInline(ctx, g.content) + '</figcaption>';
      out += '\n\n' + slot(ctx, cap, true) + '\n\n';
      i = g.end;
    }
    return out + body.slice(i);
  }

  function takeLabels(ctx, body, num, type) {
    let id = '';
    body = body.replace(/\\label\{([^}]*)\}/g, (m, key) => {
      key = key.trim();
      if (num) ctx.labels[key] = { num, type };
      if (!id) id = `${ctx.uid}-${key}`;
      return '';
    });
    return { body, id };
  }

  function capLabel(ctx, kind, num) {
    return `${ctx.names[kind]} ${num}${ctx.names === NAMES.zh ? '' : ':'}`;
  }

  // Like LaTeX, a float is numbered by its own \caption; sub-figures inside it
  // are rendered first so their captions and labels stay theirs.
  function renderFloat(ctx, kind, env, body) {
    const prev = ctx.currentRef;
    if (env === 'wrapfigure' || env === 'wraptable') {
      const o = readOptional(body, 0);
      let j = o ? o.end : 0;
      for (let a = 0; a < 2; a++) { const g = readGroup(body, j); if (g) j = g.end; }
      body = body.slice(j);
    } else {
      const o = readOptional(body, 0); // placement like [htbp]
      if (o && /^[!htbpH]*$/.test(o.content.trim())) body = body.slice(o.end);
    }

    // Mask nested sub-floats so the top-level caption check sees only ours.
    const nested = [];
    let top = '', i = 0;
    const openRe = new RegExp('\\\\begin\\{(' + SUBFLOAT_ENVS.join('|') + ')\\}', 'g');
    let m;
    while ((m = openRe.exec(body))) {
      const { bodyEnd, end } = findEnd(body, m[1], m.index + m[0].length);
      top += body.slice(i, m.index) + `\u0003${nested.length}\u0003`;
      nested.push({ env: m[1], body: body.slice(m.index + m[0].length, bodyEnd) });
      i = end;
      openRe.lastIndex = end;
    }
    top += body.slice(i);

    const hasCaption = /\\caption/.test(top);
    const n = hasCaption ? String(++ctx.counters[kind]) : null;
    ctx.currentRef = n ? { num: n, type: kind } : prev;
    ctx.subCounter = 0;

    top = top.replace(/\u0003(\d+)\u0003/g, (x, idx) => {
      const { env: e, body: b } = nested[+idx];
      if (e === 'minipage' && !/\\caption/.test(b)) return slot(ctx, renderEnvironment(ctx, e, b), true);
      if (e === 'minipage') return slot(ctx, renderMinipageFloat(ctx, kind, b), true);
      return slot(ctx, renderSubfloat(ctx, e === 'subtable' ? 'table' : kind, n || String(ctx.counters[kind] + 1), b), true);
    });

    const lab = takeLabels(ctx, n ? replaceCaptions(ctx, top, capLabel(ctx, kind, n)) : top, n, kind);
    const html = kind === 'algorithm' && ALG2E.test(lab.body) && !/\\begin\{algorithmic/.test(lab.body)
      ? renderAlgorithm2e(ctx, lab.body) : renderBlocks(ctx, lab.body);
    ctx.currentRef = prev;
    return `<figure class="latex-float latex-float-${kind}"${lab.id ? ` id="${esc(lab.id)}"` : ''}>${html}</figure>`;
  }

  // A captioned minipage inside a float is a float of its own (side-by-side figures).
  function renderMinipageFloat(ctx, kind, body) {
    const o = readOptional(body, 0);
    const w = readGroup(body, o ? o.end : 0);
    const width = w ? cssWidth(w.content) : '';
    const of = /\\captionof\s*\{\s*(figure|table|algorithm)\s*\}/.exec(body);
    if (of) kind = of[1];
    const inner = renderFloat(ctx, kind, 'minipage', w ? body.slice(w.end) : body);
    return inner.replace('<figure class="latex-float', `<figure${width ? ` style="width:${width}"` : ''} class="latex-subfloat latex-float`);
  }

  // subfigure / subtable: "(a) caption", referenced as "1a".
  function renderSubfloat(ctx, kind, parentNum, body) {
    const o = readOptional(body, 0);
    const w = readGroup(body, o ? o.end : 0);
    const width = w ? cssWidth(w.content) : '';
    body = w ? body.slice(w.end) : body;
    const letter = String.fromCharCode(97 + (ctx.subCounter++ % 26));
    const prev = ctx.currentRef;
    ctx.currentRef = { num: parentNum + letter, type: kind };
    body = replaceCaptions(ctx, body, `(${letter})`);
    const lab = takeLabels(ctx, body, parentNum + letter, kind);
    const html = renderBlocks(ctx, lab.body);
    ctx.currentRef = prev;
    return `<figure class="latex-subfloat"${width ? ` style="width:${width}"` : ''}${lab.id ? ` id="${esc(lab.id)}"` : ''}>${html}</figure>`;
  }

  // "0.45\linewidth" → "45%", "5cm" → "5cm"
  function cssWidth(w) {
    const rel = /^\s*([\d.]*)\s*\\(linewidth|textwidth|columnwidth|hsize)/.exec(w);
    if (rel) return Math.floor(parseFloat(rel[1] || '1') * 1000 + 1e-6) / 10 + '%';
    const abs = /^\s*([\d.]+)\s*(cm|mm|in|pt|em|px)\s*$/.exec(w);
    return abs ? abs[1] + abs[2] : '';
  }

  // algorithmicx / algpseudocode: \State, \If{…}, \For{…}, \Function{…}{…} …
  // Rendered as indented, optionally numbered lines with bold keywords.
  const ALG_OPEN = {
    If: ['if', 'then', 1], ElsIf: ['else if', 'then', 0], For: ['for', 'do', 1],
    ForAll: ['for all', 'do', 1], While: ['while', 'do', 1], Until: ['until', '', -1],
    Function: ['function', '', 1], Procedure: ['procedure', '', 1],
  };
  const ALG_PLAIN = {
    Else: ['else', 0], Loop: ['loop', 1], Repeat: ['repeat', 1],
    EndIf: ['end if', -1], EndFor: ['end for', -1], EndWhile: ['end while', -1],
    EndLoop: ['end loop', -1], EndFunction: ['end function', -1], EndProcedure: ['end procedure', -1],
  };
  const ALG_LABELLED = {
    Require: 'Require', Ensure: 'Ensure', Input: 'Input', Output: 'Output', Initialize: 'Initialize',
  };

  // The algorithmic package writes \STATE, \IF, \ENDIF …
  const ALG_CAPS = {
    STATE: 'State', IF: 'If', ELSIF: 'ElsIf', ELSE: 'Else', ENDIF: 'EndIf', FOR: 'For', FORALL: 'ForAll', ENDFOR: 'EndFor',
    WHILE: 'While', ENDWHILE: 'EndWhile', REPEAT: 'Repeat', UNTIL: 'Until', LOOP: 'Loop', ENDLOOP: 'EndLoop',
    REQUIRE: 'Require', ENSURE: 'Ensure', INPUT: 'Input', OUTPUT: 'Output', RETURN: 'Return', COMMENT: 'Comment', PRINT: 'Print', STATEX: 'Statex',
  };

  function renderAlgorithmic(ctx, body, numbered) {
    body = body.replace(/\\([A-Z]{2,})(?![a-zA-Z])/g, (m, w) => (ALG_CAPS[w] ? '\\' + ALG_CAPS[w] : m))
      .replace(/\\(?:LComment|Comment\*)(?![a-zA-Z])/g, '\\Comment').replace(/\\Print(?![a-zA-Z])/g, '\\State \\textbf{print} ');
    const kw = (t) => `<span class="latex-alg-kw">${t}</span>`;
    const lines = [];
    let indent = 0, i = 0;
    const push = (html, opts = {}) => lines.push({ indent: Math.max(0, indent), html, numbered: opts.plain !== true });

    while (i < body.length) {
      const m = /^\\([A-Za-z]+)\*?/.exec(body.slice(i));
      if (!m) { i++; continue; }
      const name = m[1];
      i += m[0].length;
      const arg = () => { const g = readGroup(body, i); if (g) { i = g.end; return renderInline(ctx, g.content); } return ''; };
      const rest = () => {
        // text up to the next algorithmic command on its own
        const next = /\\(State|Statex|If|ElsIf|Else|EndIf|For|ForAll|EndFor|While|EndWhile|Repeat|Until|Loop|EndLoop|Function|EndFunction|Procedure|EndProcedure|Require|Ensure|Input|Output|Initialize|Return|Comment)\b/.exec(body.slice(i));
        const chunk = body.slice(i, next ? i + next.index : body.length);
        i = next ? i + next.index : body.length;
        return renderInline(ctx, chunk.trim());
      };
      if (name === 'State' || name === 'Statex') {
        // "\State \Return x" is one line, so an empty \State adds nothing.
        const text = rest();
        if (text) push(text, { plain: name === 'Statex' });
      } else if (ALG_LABELLED[name]) {
        push(`${kw(ALG_LABELLED[name] + ':')} ${rest()}`, { plain: true });
      } else if (ALG_OPEN[name]) {
        const [open, close, delta] = ALG_OPEN[name];
        // \ElsIf and \Until sit one level out, like \Else.
        if (delta < 0 || name === 'ElsIf') indent -= 1;
        if (name === 'Function' || name === 'Procedure') {
          const fn = arg(), args = arg();
          push(`${kw(open)} ${fn}(${args})`);
        } else {
          const cond = arg();
          push(`${kw(open)} ${cond}${close ? ' ' + kw(close) : ''}${rest()}`);
        }
        if (name === 'ElsIf') indent += 1;
        if (delta > 0) indent += delta;
      } else if (ALG_PLAIN[name]) {
        const [text, delta] = ALG_PLAIN[name];
        if (delta < 0) indent += delta;
        if (name === 'Else') { indent -= 1; push(kw(text)); indent += 1; }
        else push(kw(text) + rest());
        if (delta > 0) indent += delta;
      } else if (name === 'Return') {
        push(`${kw('return')} ${rest()}`);
      } else if (name === 'Comment') {
        const c = arg();
        const last = lines[lines.length - 1];
        const note = `<span class="latex-alg-comment">▷ ${c}</span>`;
        if (last) last.html += ' ' + note; else push(note);
      } else if (name === 'Call') {
        const fn = arg(), args = arg();
        const last = lines[lines.length - 1];
        const call = `${fn}(${args})`;
        if (last) last.html += call; else push(call);
      } else if (name === 'algstore' || name === 'algrestore' || name === 'algsetup') {
        readGroup(body, i);
      }
    }

    return algLines(lines, numbered);
  }

  function algLines(lines, numbered) {
    const items = lines.map((l, n) =>
      `<div class="latex-alg-line" style="padding-left:${l.indent * 1.4}em">` +
      (numbered ? `<span class="latex-alg-num">${l.numbered ? lines.slice(0, n + 1).filter(x => x.numbered).length : ''}</span>` : '') +
      `<span>${l.html}</span></div>`).join('');
    return `<div class="latex-alg${numbered ? ' numbered' : ''}">${items}</div>`;
  }

  // ── algorithm2e: \KwIn{…}, \For{…}{…}, statements that end with \; ──
  const ALG2E = /\\(?:;|Kw[A-Z]|SetK|SetAlgo|DontPrintSemicolon|For(?:Each|All)?\s*\{|If\s*\{|eIf|While\s*\{|Repeat\s*\{|LinesNumbered)/;
  function renderAlgorithm2e(ctx, body) {
    const kw = (t) => `<span class="latex-alg-kw">${t}</span>`;
    const lines = [], captions = [];
    const inputs = { KwIn: 'Input', KwOut: 'Output', KwData: 'Data', KwResult: 'Result', Input: 'Input', Output: 'Output', KwInput: 'Input', KwOutput: 'Output' };
    const words = { KwTo: 'to', KwRet: 'return', Return: 'return', KwBy: 'by', KwAnd: 'and' };
    const fns = {}, progs = { Fn: 'function', Function: 'function', Procedure: 'procedure' }, comments = new Set(['tcp', 'tcc', 'Comment', 'tcm']);
    body = body.replace(/\u0001(\d+)\u0001/g, (m, n) => (/^<figcaption/.test(ctx.slots[+n].html) ? (captions.push(m), '') : m));
    // \SetKwInOut{Input}{Input}, \SetKwFunction{F}{Name}, …
    for (let x, re = /\\SetKw(InOut|Input|Function|Prog|Comment|Data|For|Repeat|IF|Switch|)(?![a-zA-Z])/g; (x = re.exec(body));) {
      const a = readGroup(body, re.lastIndex), b = a && readGroup(body, a.end);
      if (!b) continue;
      let end = b.end;
      if (/^(?:InOut|Input)$/.test(x[1])) inputs[a.content.trim()] = b.content;
      else if (x[1] === '') words[a.content.trim()] = b.content;
      else if (x[1] === 'Comment') { comments.add(a.content.trim()); }
      else if (x[1] === 'Prog') progs[a.content.trim()] = b.content;
      else a.content.split(',').forEach((n, k) => { fns[n.trim()] = b.content.split(',')[k] || n; });
      for (let k = { Comment: 1, Prog: 2, For: 4, Repeat: 1, IF: 6, Switch: 7 }[x[1]] || 0; k > 0; k--) { const g = readGroup(body, end); if (!g) break; end = g.end; }
      body = body.slice(0, x.index) + body.slice(end);
      re.lastIndex = x.index;
    }
    const numbered = /\\LinesNumbered|\\nl(?![a-zA-Z])/.test(body);
    const OPEN = { If: ['if', 'then'], uIf: ['if', 'then'], lIf: ['if', 'then'], ElseIf: ['else if', 'then'], uElseIf: ['else if', 'then'], lElseIf: ['else if', 'then'],
      For: ['for', 'do'], lFor: ['for', 'do'], ForEach: ['for each', 'do'], lForEach: ['for each', 'do'], ForAll: ['for all', 'do'], lForAll: ['for all', 'do'],
      While: ['while', 'do'], lWhile: ['while', 'do'], Switch: ['switch', 'do'], Case: ['case', 'do'], uCase: ['case', 'do'] };
    const block = (s, indent) => {
      let text = '';
      const push = (html, plain) => lines.push({ indent, html, numbered: !plain });
      const inline = (t) => renderInline(ctx, t.replace(/\\([a-zA-Z]+)(?![a-zA-Z])\s*(\{)?/g, (m, n, g) => (words[n] && !(n in WRAPPERS) ? `\\textbf{${words[n]}} ${g || ''}` : m))
        .replace(/\\([a-zA-Z]+)\s*\{/g, (m, n) => (fns[n] ? `\\texttt{${fns[n]}}(\u0007{` : m)).replace(/\u0007(\{(?:[^{}]|\{[^{}]*\})*\})/g, '$1)').replace(/\\([a-zA-Z]+)(?![a-zA-Z])/g, (m, n) => (fns[n] ? `\\texttt{${fns[n]}}` : m)));
      const flush = () => { const t = text.trim(); text = ''; if (stripMarks(t).trim()) { const h = inline(stripMarks(t).trim()); if (h.trim()) push(h); } };
      for (let i = 0; i < s.length;) {
        const m = s[i] === '\\' && /^\\([a-zA-Z]+|.)/.exec(s.slice(i, i + 60));
        if (!m) { text += s[i++]; continue; }
        const n = m[1];
        let j = i + m[0].length;
        const arg = () => { const g = readGroup(s, j); if (g) j = g.end; return g ? g.content : ''; };
        const side = () => { // \If(\tcp*[h]{note}){…}
          const p = /^\s*\(((?:[^()]|\([^()]*\))*)\)/.exec(s.slice(j));
          if (!p) return '';
          j += p[0].length;
          const g = /\{([\s\S]*)\}\s*$/.exec(p[1]);
          return g ? ` <span class="latex-alg-comment">▷ ${inline(g[1])}</span>` : '';
        };
        if (n === ';') { flush(); i = j; continue; }
        if (inputs[n] && /^\s*\{/.test(s.slice(j))) { flush(); push(`${kw(inline(inputs[n]) + ':')} ${inline(arg())}`, true); i = j; continue; }
        if (OPEN[n]) {
          flush();
          const note = side(), [a, b] = OPEN[n], cond = arg(), inner = arg();
          push(`${kw(a)} ${inline(cond)} ${kw(b)}${note}`);
          block(inner, indent + 1); i = j; continue;
        }
        if (n === 'eIf') {
          flush();
          const note = side(), cond = arg(), yes = arg(), no = arg();
          push(`${kw('if')} ${inline(cond)} ${kw('then')}${note}`); block(yes, indent + 1);
          push(kw('else')); block(no, indent + 1); i = j; continue;
        }
        if (/^[ul]?Else$/.test(n)) { flush(); const note = side(); push(kw('else') + note); block(arg(), indent + 1); i = j; continue; }
        if (n === 'Repeat') { flush(); const note = side(), cond = arg(); push(kw('repeat') + note); block(arg(), indent + 1); push(`${kw('until')} ${inline(cond)}`); i = j; continue; }
        if (n === 'Begin') { flush(); push(kw('begin')); block(arg(), indent + 1); push(kw('end')); i = j; continue; }
        if (progs[n] && /^\s*\{/.test(s.slice(j))) { flush(); push(`${kw(inline(progs[n]))} ${inline(arg())}`); block(arg(), indent + 1); i = j; continue; }
        if (comments.has(n) && /^\*?\s*(?:\[[^\]]*\])?\s*\{/.test(s.slice(j))) {
          j += /^\*?\s*(?:\[[^\]]*\])?/.exec(s.slice(j))[0].length;
          const own = stripMarks(text).trim() === '';
          flush();
          const note = `<span class="latex-alg-comment">▷ ${inline(arg())}</span>`;
          // \tcp* stands at the end of the line before it.
          if (own && lines.length && /^\\[a-zA-Z]+\*/.test(s.slice(i))) lines[lines.length - 1].html += ' ' + note; else push(note);
          i = j; continue;
        }
        if (/^(?:SetAlgo[A-Z]|DontPrintSemicolon|LinesNumbered|LinesNotNumbered|SetNlSty|SetArgSty|SetFuncSty|SetKwSty|SetCommentSty|SetInd|IncMargin|DecMargin|SetSideCommentRight|SetSideCommentLeft|SetAlCap|SetAlFnt|ResetInOut|PrintSemicolon|BlankLine|nl|SetNoFillComment|AlgoDontDisplayBlockMarkers|RestyleAlgo|label)/.test(n)) {
          while (/^\s*\{/.test(s.slice(j)) && n !== 'BlankLine') arg();
          i = j; continue;
        }
        text += m[0]; i = j;
      }
      flush();
    };
    block(body.replace(/^\s*\[[^\]]*\]/, ''), 0);
    return captions.join('') + algLines(lines, numbered);
  }

  function renderBibliography(ctx, body) {
    const w = readGroup(body, 0); // widest-label argument
    const items = splitTopLevel(w ? body.slice(w.end) : body, (s, k) =>
      s.startsWith('\\bibitem', k) && !/[a-zA-Z]/.test(s[k + 8] || '') ? 8 : 0);
    // As with \item: the marker before each \bibitem trails the previous chunk.
    const lines = items.map((c, k) => {
      const t = /\u0005(\d+)\u0005[ \t]*$/.exec(c);
      if (t) items[k] = c.slice(0, t.index);
      return t && t[1];
    });
    const lis = items.slice(1).map((raw, n) => {
      const o = readOptional(raw, 0);
      const key = readGroup(raw, o ? o.end : 0);
      if (!key) return '';
      const k = key.content.trim();
      const num = ctx.bibAY[k] ? '' : `<span class="latex-bib-num">[${ctx.bib[k]}]</span>`;
      return `<li id="${esc(ctx.uid + '-bib-' + k)}"${lines[n] ? ` data-line="${lines[n]}"` : ''}>${num}` +
        renderInline(ctx, raw.slice(key.end).trim()) + '</li>';
    }).join('');
    const ay = Object.keys(ctx.bibAY).length === Object.keys(ctx.bib).length && Object.keys(ctx.bib).length > 0;
    return `<div class="latex-bib${ay ? ' latex-bib-ay' : ''}"><h2>${ctx.names.references}</h2><ol>${lis}</ol></div>`;
  }

  function renderTheorem(ctx, def, env, body) {
    const key = env.replace(/\*$/, '');
    const title = def.title || ctx.names[def.name || key] || key;
    let num = '';
    if (def.counter && !env.endsWith('*')) {
      ctx.counters['thm-' + def.counter] = (ctx.counters['thm-' + def.counter] || 0) + 1;
      num = String(ctx.counters['thm-' + def.counter]);
    }
    let note = '';
    const opt = readOptional(body, 0);
    if (opt) { note = opt.content; body = body.slice(opt.end); }
    let id = '';
    body = body.replace(/\\label\{([^}]*)\}/, (m, k) => {
      k = k.trim();
      if (num) ctx.labels[k] = { num, type: key };
      id = `${ctx.uid}-${k}`;
      return '';
    });
    const isProof = key === 'proof';
    const head = `<span class="latex-thm-head">${esc(title)}${num ? ' ' + num : ''}` +
      (note ? ` <span class="latex-thm-note">(${renderInline(ctx, note)})</span>` : '') +
      (isProof ? '.' : (ctx.names === NAMES.zh ? '' : '.')) + '</span> ';
    let html = renderBlocks(ctx, body);
    if (/^<p[ >]/.test(html)) html = html.replace(/^(<p[^>]*>)/, (m) => m + head);
    else html = '<p>' + head + '</p>' + html;
    if (isProof) {
      const qed = '<span class="latex-qed">∎</span>';
      html = html.endsWith('</p>') ? html.slice(0, -4) + qed + '</p>' : html + qed;
    }
    return `<div class="latex-theorem latex-${isProof ? 'proof' : 'thm'}"${id ? ` id="${esc(id)}"` : ''}>${html}</div>`;
  }

  // ── Tables ──

  function parseColumnSpec(spec) {
    const cols = [];
    let pendingLeftRule = false;
    for (let i = 0; i < spec.length; i++) {
      const c = spec[i];
      if (c === '|') {
        if (cols.length && !pendingLeftRule) cols[cols.length - 1].right = true;
        else pendingLeftRule = true;
        if (!cols.length) pendingLeftRule = true;
        continue;
      }
      if (c === '@' || c === '!' || c === '>' || c === '<') {
        const g = readGroup(spec, i + 1); if (g) i = g.end - 1;
        continue;
      }
      if (c === '*') {
        const n = readGroup(spec, i + 1); if (!n) continue;
        const sub = readGroup(spec, n.end); if (!sub) continue;
        const rep = sub.content.repeat(Math.max(0, parseInt(n.content, 10) || 0));
        spec = spec.slice(0, i) + rep + spec.slice(sub.end);
        i--;
        continue;
      }
      let align = null;
      if (c === 'l' || c === 'L') align = 'left';
      else if (c === 'c' || c === 'C') align = 'center';
      else if (c === 'r' || c === 'R' || c === 'S') align = 'right';
      else if (c === 'p' || c === 'm' || c === 'b') {
        align = 'left';
        const g = readGroup(spec, i + 1); if (g) i = g.end - 1;
      } else if (c === 'X' || c === 'J') align = 'left';
      if (align) {
        cols.push({ align, left: pendingLeftRule, right: false });
        pendingLeftRule = false;
      }
    }
    return cols;
  }

  const RULE_RE = /^\s*\\(hline|toprule|midrule|bottomrule|cline|cmidrule|specialrule|addlinespace|morecmidrules|endhead|endfirsthead|endfoot|endlastfoot|Xhline|hlineB|hdashline|cdashline|firsthline|lasthline|noalign|arrayrulecolor|pagebreak|nopagebreak)\b/;

  function renderTabular(ctx, env, body, captionHtml) {
    let i = 0;
    if (env.startsWith('tabular*') || env === 'tabularx' || env === 'tabulary') {
      const w = readGroup(body, i); if (w) i = w.end;
    }
    const pos = readOptional(body, i); if (pos) i = pos.end;
    const specG = readGroup(body, i);
    const cols = parseColumnSpec(specG ? specG.content : '');
    body = specG ? body.slice(specG.end) : body.slice(i);

    // longtable may carry its own caption.
    const capAt = /\\caption\*?\s*(?:\[[^\]]*\])?\s*(?=\{)/.exec(body);
    const capText = capAt && readGroup(body, capAt.index + capAt[0].length);
    if (capText) {
      const cap = capText.content;
      body = body.slice(0, capAt.index) + body.slice(capText.end).replace(/^\s*(?:\\label\{[^}]*\})?\s*\\\\/, (m) => m.replace('\\\\', ''));
      const n = ++ctx.counters.table;
      ctx.currentRef = { num: String(n), type: 'table' };
      captionHtml = `<figcaption><span class="latex-cap-label">${ctx.names.table} ${n}${ctx.names === NAMES.zh ? '' : ':'}</span> ${renderInline(ctx, cap)}</figcaption>`;
    }

    const rawRows = splitTopLevel(body, (s, k) => {
      if (s.startsWith('\\\\', k)) {
        const opt = /^\\\\\*?\s*(\[[^\]]*\])?/.exec(s.slice(k));
        return opt[0].length;
      }
      if (s.startsWith('\\tabularnewline', k)) return 15;
      return 0;
    });

    const rows = [];
    let pending = [];
    rawRows.forEach(raw => {
      const lm = /\u0005(\d+)\u0005/.exec(raw);
      let rest = stripMarks(raw).replace(/^\s*(?:\\par(?![a-zA-Z])\s*)+/, '');
      let m;
      while ((m = RULE_RE.exec(rest))) {
        let j = m[0].length;
        const kind = { Xhline: 'toprule', hlineB: 'toprule', hdashline: 'hline', cdashline: 'cline', firsthline: 'hline', lasthline: 'hline' }[m[1]] || m[1];
        if (/^(?:Xhline|hlineB|noalign|arrayrulecolor)$/.test(m[1])) { const g = readGroup(rest, j); if (g) j = g.end; }
        if (/^(?:hdashline|cdashline|toprule|midrule|bottomrule|cmidrule|arrayrulecolor)$/.test(m[1])) { const o = readOptional(rest, j); if (o) j = o.end; }
        let trim = '';
        if (kind === 'cmidrule') {
          const t = /^\s*\(([^)]*)\)/.exec(rest.slice(j));
          if (t) { j += t[0].length; trim = t[1]; }
        }
        let range = null;
        if (kind === 'cline' || kind === 'cmidrule') {
          const g = readGroup(rest, j);
          if (g) { j = g.end; const r = /(\d+)\s*-\s*(\d+)/.exec(g.content); if (r) range = [+r[1], +r[2]]; }
        }
        if (kind === 'specialrule') { for (let a = 0; a < 3; a++) { const g = readGroup(rest, j); if (g) j = g.end; } }
        if (kind === 'addlinespace') { const o = readOptional(rest, j); if (o) j = o.end; }
        if (!/^(addlinespace|endhead|endfirsthead|endfoot|endlastfoot|morecmidrules|noalign|arrayrulecolor|pagebreak|nopagebreak)$/.test(kind)) pending.push({ kind, range, trim });
        rest = rest.slice(j);
      }
      // \rowcolor must open the row.
      let bg = null;
      const rc = /^\s*\\rowcolor\s*(?:\[([^\]]*)\])?\s*\{([^}]*)\}/.exec(rest);
      if (rc) { bg = safeColor(rc[2], rc[1]); rest = rest.slice(rc[0].length); }
      if (rest.trim()) {
        rows.push({ cells: splitTopLevel(rest, (s, k) => (s[k] === '&' ? 1 : 0)), rules: pending, bg, line: lm && lm[1] });
        pending = [];
      }
    });
    const bottomRules = pending;

    // Header rows: everything before the first \midrule, or the first row
    // when the table opens with a rule and has one right after row 1.
    let headerCount = 0;
    const mid = rows.findIndex((r, k) => k > 0 && r.rules.some(x => x.kind === 'midrule'));
    if (mid > 0) headerCount = mid;
    else if (rows.length > 1 && rows[0].rules.length && rows[1].rules.some(x => x.kind === 'hline' || x.kind === 'midrule')) headerCount = 1;

    const rowspanLeft = [];
    const trHtml = rows.map((row, r) => {
      const isHead = r < headerCount;
      const tag = isHead ? 'th' : 'td';
      const topClass = ruleClass(row.rules);
      const partial = row.rules.filter(x => x.range);
      let col = 0;
      const cells = [];
      row.cells.forEach(raw => {
        while (rowspanLeft[col] > 0 && !raw.trim()) { rowspanLeft[col]--; col++; return; }
        let span = 1, rowspan = 1, align = cols[col] ? cols[col].align : 'left', content = raw.trim();
        let colSpec = cols[col];
        let cellBg = null;
        const takeBg = () => {
          content = content.replace(/\\cellcolor\s*(?:\[([^\]]*)\])?\s*\{([^}]*)\}/, (m, model, c) => {
            cellBg = safeColor(c, model);
            return '';
          }).trim();
        };
        takeBg();
        const mc = /^\\multicolumn\s*\{(\d+)\}\s*/.exec(content);
        if (mc) {
          span = +mc[1];
          const spec = readGroup(content, mc[0].length);
          const inner = spec && readGroup(content, spec.end);
          if (spec) {
            const c = parseColumnSpec(spec.content)[0];
            if (c) { align = c.align; colSpec = { ...c, left: c.left, right: spec.content.trim().endsWith('|') }; }
          }
          content = inner ? inner.content.trim() : '';
          takeBg();
        }
        const mr = /^\\multirow\s*(?:\[[^\]]*\])?\s*(?:\{\s*(-?[\d.]+)\s*\}|(\d))\s*/.exec(content);
        if (mr) {
          // A negative count (with colortbl) is written in the last row.
          rowspan = Math.max(1, Math.min(rows.length - r, Math.round(+(mr[1] || mr[2])) || 1));
          const w = readArg(content, mr[0].length);
          const o = readOptional(content, w.end);
          const inner = readGroup(content, o ? o.end : w.end);
          content = inner ? inner.content : '';
          for (let k = 0; k < span; k++) rowspanLeft[col + k] = rowspan - 1;
        }
        takeBg();
        const cls = [];
        if (colSpec && colSpec.left) cls.push('vl');
        const lastCol = cols[col + span - 1];
        if ((mc ? colSpec && colSpec.right : lastCol && lastCol.right)) cls.push('vr');
        // \cmidrule(lr) is trimmed only at the ends of its range.
        const cl = partial.find(p => col + 1 <= p.range[1] && col + span >= p.range[0]);
        if (cl) {
          cls.push('cline');
          if (cl.trim && cl.trim.includes('l') && col + 1 <= cl.range[0]) cls.push('cl-l');
          if (cl.trim && cl.trim.includes('r') && col + span >= cl.range[1]) cls.push('cl-r');
        }
        if (align !== 'left') cls.push('a-' + align);
        cells.push(`<${tag}${span > 1 ? ` colspan="${span}"` : ''}${rowspan > 1 ? ` rowspan="${rowspan}"` : ''}` +
          `${cls.length ? ` class="${cls.join(' ')}"` : ''}${cellBg ? ` style="background-color:${cellBg}"` : ''}>` +
          `${renderInline(ctx, content)}</${tag}>`);
        col += span;
      });
      // class stays first: the bottom-rule pass below merges into it.
      return `<tr${topClass ? ` class="${topClass}"` : ''}${row.line ? ` data-line="${row.line}"` : ''}${row.bg ? ` style="background-color:${row.bg}"` : ''}>${cells.join('')}</tr>`;
    });

    const bottom = ruleClass(bottomRules).replace(/rule-top/g, 'rule-bottom');
    const head = trHtml.slice(0, headerCount).join('');
    const bodyRows = trHtml.slice(headerCount);
    if (bottom && bodyRows.length) bodyRows[bodyRows.length - 1] = bodyRows[bodyRows.length - 1].replace(/^<tr( class="([^"]*)")?/, (m, a, c) => `<tr class="${c ? c + ' ' : ''}${bottom}"`);
    const table = '<div class="latex-table-wrap"><table class="latex-table">' +
      (head ? '<thead>' + head + '</thead>' : '') + '<tbody>' + bodyRows.join('') + '</tbody></table></div>';
    return captionHtml ? `<figure class="latex-float latex-table-float">${captionHtml}${table}</figure>` : table;
  }

  function ruleClass(rules) {
    const full = rules.filter(x => !x.range);
    if (!full.length) return '';
    const heavy = full.some(x => x.kind === 'toprule' || x.kind === 'bottomrule' || x.kind === 'specialrule');
    const double = full.length > 1;
    return 'rule-top' + (heavy ? ' rule-heavy' : '') + (double ? ' rule-double' : '');
  }

  // ── Inline ──

  function renderInline(ctx, s) {
    let out = '';
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (c === '\u0005') {
        const j = s.indexOf('\u0005', i + 1);
        out += lineAnchor(s.slice(i + 1, j));
        i = j;
        continue;
      }
      if (c === SLOT) {
        const j = s.indexOf(SLOT, i + 1);
        out += s.slice(i, j + 1);
        i = j;
        continue;
      }
      if (c === '\\') {
        const r = renderCommand(ctx, s, i);
        if (r.rest != null) return out + r.html + renderInline(ctx, r.rest) + r.close;
        out += r.html;
        i = r.end - 1;
        continue;
      }
      if (c === '{') {
        const g = readGroup(s, i);
        out += renderInline(ctx, g.content);
        i = g.end - 1;
        continue;
      }
      if (c === '}') continue;
      if (c === '~') { out += '&nbsp;'; continue; }
      if (c === '-' && s[i + 1] === '-') {
        if (s[i + 2] === '-') { out += '—'; i += 2; } else { out += '–'; i += 1; }
        continue;
      }
      if (c === '`') { if (s[i + 1] === '`') { out += '“'; i++; } else out += '‘'; continue; }
      if (c === "'") { if (s[i + 1] === "'") { out += '”'; i++; } else out += '’'; continue; }
      if (c === '\n') { out += ' '; continue; }
      if (c === '&') { out += '&amp;'; continue; }
      if (c === '<') { out += '&lt;'; continue; }
      if (c === '>') { out += '&gt;'; continue; }
      if (c === '"') { out += '&quot;'; continue; }
      out += c;
    }
    return out;
  }

  // Returns { html, end } or, for declarations like \bfseries that affect
  // the rest of the group, { html, rest, close }.
  function renderCommand(ctx, s, i) {
    const m = /^\\([a-zA-Z]+\*?|.)/.exec(s.slice(i));
    if (!m) return { html: '\\', end: i + 1 };
    const name = m[1];
    let end = i + m[0].length;

    // Control symbols.
    if (name.length === 1 && !/[a-zA-Z]/.test(name)) {
      if (name === '\\') {
        const opt = /^\*?\s*\[[^\]]*\]/.exec(s.slice(end));
        return { html: '<br>', end: end + (opt ? opt[0].length : 0) };
      }
      if (ACCENTS[name]) {
        const a = readArg(s, end);
        return { html: esc((a.content + ACCENTS[name]).normalize('NFC')), end: a.end };
      }
      const map = { ',': '&thinsp;', ';': '&ensp;', ':': '&ensp;', '!': '', ' ': ' ', '\n': ' ', '-': '', '/': '', '@': '', '&': '&amp;', '%': '%', '$': '$', '#': '#', '_': '_', '{': '{', '}': '}' };
      return { html: map[name] != null ? map[name] : esc(name), end };
    }

    // Letter accents like \c{c}, \v{s}.
    if (ACCENTS[name] && name.length === 1) {
      const a = readArg(s, end);
      return { html: esc((a.content + ACCENTS[name]).normalize('NFC')), end: a.end };
    }

    if (DECLARATIONS[name]) {
      const [open, close] = DECLARATIONS[name];
      return { html: open, rest: s.slice(end), close };
    }
    if (SIZES[name] != null) {
      return { html: `<span style="font-size:${SIZES[name]}em">`, rest: s.slice(end), close: '</span>' };
    }
    if (name === 'color') {
      const g = readGroup(s, end);
      if (g) return { html: `<span style="color:${safeColor(g.content)}">`, rest: s.slice(g.end), close: '</span>' };
    }

    if (WRAPPERS[name]) {
      if (/^(?:makecell|shortstack|thead|Centerstack|num)$/.test(name)) { if (s[end] === '*') end++; const o = readOptional(s, end); if (o) end = o.end; }
      const a = readArg(s, end);
      const [open, close] = WRAPPERS[name];
      return { html: open + renderInline(ctx, a.content) + close, end: a.end };
    }
    if (SYMBOLS[name] != null) {
      // TeX drops the spaces after a control word: "\textbackslash hline" → "\hline".
      if (/[a-zA-Z]$/.test(name)) while (s[end] === ' ' || s[end] === '\t') end++;
      return { html: SYMBOLS[name], end };
    }
    if (name === 'today') {
      return { html: esc(new Date().toLocaleDateString(ctx.names === NAMES.zh ? 'zh-CN' : 'en-US', { year: 'numeric', month: 'long', day: 'numeric' })), end };
    }

    switch (name) {
      case 'textcolor': {
        const o = readOptional(s, end); if (o) end = o.end;
        const col = readGroup(s, end); const txt = col && readArg(s, col.end);
        if (!txt) break;
        // The colour travels as a variable so the page can adapt it to a dark
        // theme without losing what the author wrote.
        return { html: `<span class="latex-color" style="--author-color:${safeColor(col.content, o && o.content)}">${renderInline(ctx, txt.content)}</span>`, end: txt.end };
      }
      case 'eg': case 'Eg': case 'ie': case 'Ie': case 'cf': case 'Cf': case 'etc': case 'wrt': case 'dof': case 'etal': case 'vs': case 'aka': case 'viz': {
        // The Latin of cvpr.sty; its \onedot adds the last full stop.
        const word = { eg: 'e.g', Eg: 'E.g', ie: 'i.e', Ie: 'I.e', cf: 'cf', Cf: 'Cf', etc: 'etc', wrt: 'w.r.t', dof: 'd.o.f', etal: 'et al', vs: 'vs', aka: 'a.k.a', viz: 'viz' }[name];
        const it = /^(?:eg|ie|cf|etal)$/i.test(name);
        const skip = s.startsWith('{}', end) ? 2 : 0;
        return { html: (it ? `<em>${word}</em>` : word) + (s[end + skip] === '.' ? '' : '.'), end: end + skip };
      }
      case 'onedot': return { html: s[end] === '.' ? '' : '.', end };
      case 'crefrange': case 'Crefrange': {
        const a = readGroup(s, end), b = a && readGroup(s, a.end); if (!b) break;
        return { html: renderInline(ctx, `\\cref{${a.content}}–\\ref{${b.content}}`), end: b.end };
      }
      case 'epigraph': {
        const a = readGroup(s, end), b = a && readGroup(s, a.end); if (!b) break;
        return { html: slot(ctx, `<blockquote class="latex-epigraph"><p>${renderInline(ctx, a.content)}</p><p>${renderInline(ctx, b.content)}</p></blockquote>`, true), end: b.end };
      }
      case 'diagbox': case 'backslashbox': {
        const a = readGroup(s, end), b = a && readGroup(s, a.end); if (!b) break;
        return { html: `${renderInline(ctx, a.content)} \\ ${renderInline(ctx, b.content)}`, end: b.end };
      }
      case 'nth': {
        const g = readGroup(s, end); if (!g) break;
        const n = g.content.trim(), t = /1\d$/.test(n) ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' })[n.slice(-1)] || 'th';
        return { html: `${esc(n)}<sup>${t}</sup>`, end: g.end };
      }
      case 'textcircled': {
        const g = readGroup(s, end); if (!g) break;
        const n = +g.content.trim();
        return { html: n > 0 && n < 21 ? String.fromCharCode(0x245f + n) : `(${renderInline(ctx, g.content)})`, end: g.end };
      }
      case 'rule': {
        const o = readOptional(s, end), a = readGroup(s, o ? o.end : end), b = a && readGroup(s, a.end); if (!b) break;
        return { html: '', end: b.end };
      }
      case 'doi': case 'Url': {
        const g = readGroup(s, end); if (!g) break;
        const id = unescapeUrl(g.content.trim()).replace(/^(?:https?:\/\/(?:dx\.)?doi\.org\/|doi:\s*)/i, '');
        const url = /^10\.\d/.test(id) ? `https://doi.org/${encodeURI(id)}` : /^https?:/.test(id) ? id : '';
        return { html: url ? `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(id)}</a>` : esc(id), end: g.end };
      }
      case 'ding': {
        const g = readGroup(s, end); if (!g) break;
        const n = +g.content;
        const at = n >= 182 && n <= 191 ? 0x2776 + n - 182 : n >= 172 && n <= 181 ? 0x2460 + n - 172 : n >= 192 && n <= 201 ? 0x2780 + n - 192 : n >= 33 && n <= 126 ? 0x2701 + n - 33 : 0;
        return { html: at ? String.fromCodePoint(at) : '', end: g.end };
      }
      case 'raisebox': case 'parbox': case 'makebox': case 'framebox': case 'rotatebox': case 'scalebox': {
        const dims = { raisebox: 1, parbox: 1, rotatebox: 1, scalebox: 1 }[name] || 0;
        const skipOpts = () => { for (let o; (o = readOptional(s, end));) end = o.end; };
        skipOpts();
        for (let k = 0; k < dims; k++) { const g = readGroup(s, end); if (!g) break; end = g.end; }
        skipOpts();
        const g = readGroup(s, end); if (!g) return { html: '', end };
        return { html: renderInline(ctx, g.content), end: g.end };
      }
      case 'footnotemark': {
        const o = readOptional(s, end);
        return { html: o ? `<sup>${esc(o.content)}</sup>` : '', end: o ? o.end : end };
      }
      case 'footnotetext': case 'blfootnote': {
        const o = readOptional(s, end);
        const a = readGroup(s, o ? o.end : end); if (!a) break;
        ctx.footnotes.push(renderInline(ctx, a.content));
        return { html: `<span id="${ctx.uid}-fnref${ctx.footnotes.length}"></span>`, end: a.end };
      }
      case 'IEEEPARstart': case 'lettrine': {
        const o = readOptional(s, end);
        const a = readGroup(s, o ? o.end : end), b = a && readGroup(s, a.end); if (!b) break;
        return { html: renderInline(ctx, a.content + b.content), end: b.end };
      }
      case 'texorpdfstring': {
        const a = readGroup(s, end), b = a && readGroup(s, a.end); if (!b) break;
        return { html: renderInline(ctx, a.content), end: b.end };
      }
      case 'captionof': {
        const t = readGroup(s, end), o = t && readOptional(s, t.end), c = t && readGroup(s, o ? o.end : t.end); if (!c) break;
        const kind = ctx.counters[t.content.trim()] != null ? t.content.trim() : 'figure';
        const n = String(++ctx.counters[kind]);
        ctx.currentRef = { num: n, type: kind };
        return { html: `<span class="latex-caption"><span class="latex-cap-label">${capLabel(ctx, kind, n)}</span> ${renderInline(ctx, c.content)}</span>`, end: c.end };
      }
      case 'SI': case 'qty': case 'SIrange': {
        const a = readGroup(s, end), b = a && readGroup(s, a.end); if (!b) break;
        return { html: `${renderInline(ctx, a.content)}&thinsp;${renderInline(ctx, b.content.replace(/\\([a-z]+)/g, (m, u) => ({ percent: '\\%', second: 's', metre: 'm', meter: 'm', kilo: 'k', giga: 'G', mega: 'M', milli: 'm', byte: 'B', hertz: 'Hz', gram: 'g', watt: 'W', hour: 'h', degreeCelsius: '°C' }[u] || u)))}`, end: b.end };
      }
      case 'colorbox': {
        const col = readGroup(s, end); const txt = col && readArg(s, col.end);
        if (!txt) break;
        return { html: `<span class="latex-colorbox" style="background:${safeColor(col.content)}">${renderInline(ctx, txt.content)}</span>`, end: txt.end };
      }
      case 'href': {
        const u = readGroup(s, end); const t = u && readArg(s, u.end);
        if (!t) break;
        return { html: `<a href="${esc(safeUrl(unescapeUrl(u.content)))}">${renderInline(ctx, t.content)}</a>`, end: t.end };
      }
      case 'url': {
        const u = readGroup(s, end); if (!u) break;
        const url = unescapeUrl(u.content);
        return { html: `<a href="${esc(safeUrl(url))}" class="latex-url">${esc(url)}</a>`, end: u.end };
      }
      case 'footnote': case 'tablefootnote': {
        const o = readOptional(s, end); if (o) end = o.end;
        const a = readArg(s, end);
        ctx.footnotes.push(renderInline(ctx, a.content));
        const n = ctx.footnotes.length;
        return { html: `<sup class="latex-fn-ref" id="${ctx.uid}-fnref${n}"><a href="#${ctx.uid}-fn${n}">${n}</a></sup>`, end: a.end };
      }
      case 'includegraphics':
      case 'includegraphics*': {
        const o = readOptional(s, end); if (o) end = o.end;
        const p = readGroup(s, end); if (!p) break;
        return { html: imageTag(p.content.trim(), o ? o.content : ''), end: p.end };
      }
      case 'label': {
        const a = readGroup(s, end); if (!a) break;
        const key = a.content.trim();
        if (ctx.currentRef && !ctx.labels[key]) ctx.labels[key] = { ...ctx.currentRef };
        if (ctx.headingLabels && ctx.headingLabels.has(key)) return { html: '', end: a.end };
        return { html: `<span id="${esc(ctx.uid + '-' + key)}"></span>`, end: a.end };
      }
      case 'ref': case 'eqref': case 'autoref': case 'cref': case 'Cref': case 'pageref': case 'nameref': case 'footref': case 'labelcref': case 'vref': case 'Autoref': case 'thref': case 'subref': case 'ref*': {
        const a = readGroup(s, end); if (!a) break;
        const keys = a.content.split(',').map(k => k.trim()).filter(Boolean);
        const html = keys.map(key => {
          const link = `<a class="latex-ref" href="#${esc(ctx.uid + '-' + key)}">${REF}${key}${REF}</a>`;
          if (name === 'eqref') return `(${link})`;
          if (!/^(?:autoref|cref|Cref|vref|Autoref|thref)$/.test(name)) return link;
          return `${REF}@type:${key}${REF}${link}`;
        }).join(', ');
        return { html, end: a.end };
      }
      case 'cite': case 'citep': case 'citet': case 'parencite': case 'textcite': case 'autocite':
      case 'citealp': case 'citealt': case 'citeauthor': case 'citeyear': case 'citeyearpar':
      case 'Citet': case 'Citep': case 'Citealp': case 'Citealt': case 'Citeauthor':
      case 'citealp*': case 'citealt*': case 'citeauthor*': case 'citenum': case 'supercite': case 'footcite': case 'fullcite': case 'shortcite': case 'citeA': case 'Cite': case 'cite*': case 'citep*': case 'citet*': case 'Citet*': case 'Citep*': {
        const o = readOptional(s, end); if (o) end = o.end;
        const o2 = readOptional(s, end); if (o2) end = o2.end;
        const a = readGroup(s, end); if (!a) break;
        const keys = a.content.split(',').map(k => k.trim()).filter(Boolean);
        const href = (k) => esc(ctx.uid + '-bib-' + k);
        const post = (o2 || o) && (o2 || o).content.trim() ? renderInline(ctx, (o2 || o).content) : '';
        // natbib author-year, when every key has a label like Vaswani et~al.(2017).
        if (keys.length && keys.every(k => ctx.bibAY[k])) {
          const kind = { parencite: 'citep', autocite: 'citep', textcite: 'citet', cite: 'citet' }[name.replace(/\*$/, '').toLowerCase()] ||
            name.replace(/\*$/, '').toLowerCase();
          const pre = o2 && o.content.trim() ? renderInline(ctx, o.content) + ' ' : '';
          const A = (k) => renderInline(ctx, ctx.bibAY[k].short), Y = (k) => renderInline(ctx, ctx.bibAY[k].year);
          const L = (k, inner) => `<a class="latex-cite-link" href="#${href(k)}">${inner}</a>`;
          const N = post ? ', ' + post : '';
          const last = keys.length - 1;
          let html;
          if (kind === 'citet') html = keys.map((k, n) => L(k, `${A(k)} (${Y(k)}${n === last ? N : ''})`)).join(', ');
          else if (kind === 'citep') html = `(${pre}${keys.map(k => L(k, `${A(k)}, ${Y(k)}`)).join('; ')}${N})`;
          else if (kind === 'citealp') html = `${pre}${keys.map(k => L(k, `${A(k)}, ${Y(k)}`)).join('; ')}${N}`;
          else if (kind === 'citealt') html = `${pre}${keys.map(k => L(k, `${A(k)} ${Y(k)}`)).join('; ')}${N}`;
          else if (kind === 'citeauthor') html = keys.map(k => L(k, A(k))).join(', ');
          else if (kind === 'citeyear') html = keys.map(k => L(k, Y(k))).join(', ');
          else html = `(${keys.map(k => L(k, Y(k))).join(', ')}${N})`; // citeyearpar
          return { html: `<span class="latex-cite latex-cite-ay">${html}</span>`, end: a.end };
        }
        const links = keys.map(k =>
          `<a class="latex-cite-link" href="#${href(k)}">${ctx.bib[k] || esc(k)}</a>`).join(', ');
        const note = post ? ', ' + post : '';
        return { html: `<span class="latex-cite">[${links}${note}]</span>`, end: a.end };
      }
      case 'caption': {
        const a = readArg(s, end);
        return { html: renderInline(ctx, a.content), end: a.end };
      }
      case 'begin': {
        // Inline environment (e.g. tabular inside a paragraph or cell).
        const g = readGroup(s, end); if (!g) break;
        const env = g.content.trim();
        const { bodyEnd, end: e } = findEnd(s, env, g.end);
        return { html: renderEnvironment(ctx, env, s.slice(g.end, bodyEnd)), end: e };
      }
      case 'end': {
        const g = readGroup(s, end);
        return { html: '', end: g ? g.end : end };
      }
    }

    // User macros from \newcommand / \def.
    const macro = ctx.macros[name];
    if (macro) {
      let body = macro.body;
      for (let k = 1; k <= macro.nargs; k++) {
        const a = readArg(s, end);
        body = body.split('#' + k).join(a.content);
        end = a.end;
      }
      return { html: renderInline(ctx, body), end };
    }

    if (DROP_ARGS[name] != null) {
      const o = readOptional(s, end); if (o) end = o.end;
      for (let k = 0; k < DROP_ARGS[name]; k++) {
        const g = readGroup(s, end); if (!g) break;
        end = g.end;
      }
      return { html: '', end };
    }

    if (/^fa[A-Z]/.test(name)) return { html: '', end }; // Font Awesome
    // Unknown: keep the text of any immediately following {arguments}.
    let html = '';
    const o = readOptional(s, end);
    if (o && s[end] === '[') end = o.end;
    while (s[end] === '{') {
      const g = readGroup(s, end);
      html += renderInline(ctx, g.content);
      end = g.end;
    }
    return { html, end };
  }

  function unescapeUrl(u) {
    return u.trim().replace(/\\([#%&_~$])/g, '$1');
  }

  let userColors = {};
  function safeColor(c, model) {
    c = String(c || '').trim();
    if (model && /html/i.test(model) && /^[0-9a-fA-F]{6}$/.test(c)) return '#' + c;
    const named = (n) => userColors[n] || (/^[a-zA-Z]+$/.test(n) ? n : null);
    const mix = /^([a-zA-Z0-9]+)!(\d+)/.exec(c); // xcolor "red!60"
    if (mix && named(mix[1])) return `color-mix(in srgb, ${named(mix[1])} ${mix[2]}%, white)`;
    return named(c) || 'inherit';
  }

  // A post is the author's own, but a link should still only be able to point
  // somewhere — not run something.
  function safeUrl(u) {
    const v = String(u || '').trim();
    return /^(?:https?:|mailto:|tel:|#|\/|\.{0,2}\/|[^:]*$)/i.test(v) ? v : '#';
  }

  function imageTag(path, opts) {
    const style = [];
    const width = /(?:^|,)\s*width\s*=\s*([\d.]*)\s*\\(linewidth|textwidth|columnwidth|hsize)/.exec(opts);
    if (width) style.push(`width:${Math.floor(parseFloat(width[1] || '1') * 1000 + 1e-6) / 10}%`);
    else {
      const abs = /(?:^|,)\s*width\s*=\s*([\d.]+)\s*(cm|mm|in|pt|em|px)/.exec(opts);
      if (abs) style.push(`width:${abs[1]}${abs[2]}`);
    }
    const height = /(?:^|,)\s*height\s*=\s*([\d.]+)\s*(cm|mm|in|pt|em|px)/.exec(opts);
    if (height) style.push(`height:${height[1]}${height[2]}`);
    else {
      // Of the page's height or width: those of letter paper.
      const part = /(?:^|,)\s*height\s*=\s*([\d.]*)\s*\\(textheight|textwidth|linewidth|columnwidth)/.exec(opts);
      if (part) style.push(`height:${Math.round(parseFloat(part[1] || '1') * { textheight: 9, textwidth: 6.5 }[part[2]] * 100 || parseFloat(part[1] || '1') * 330) / 100}in`);
    }
    const scale = /(?:^|,)\s*scale\s*=\s*([\d.]+)/.exec(opts);
    if (scale && !width) style.push(`width:${Math.min(100, Math.round(parseFloat(scale[1]) * 100))}%`);
    const scaled = scale && !width ? ` data-scale="${scale[1]}"` : '';
    const alt = path.split('/').pop();
    return `<img class="latex-img" src="${esc(path)}" alt="${esc(alt)}" loading="lazy"${scaled}${style.length ? ` style="${style.join(';')}"` : ''}>`;
  }

  hx.parseLatex = parseLatex;
})();

// ── src/extend.js ──
// Document classes and environments the core renderer (latex.js) doesn't
// know, added around it: two-column documents and multicols, beamer slide
// decks (frames, blocks, columns, title page), and vertical Chinese text
// (guji, vertical) with two-line interlinear notes (\jiazhu).
//
// The source is rewritten so that each boundary becomes an unnumbered
// heading holding a marker, \subsubsection*{@@HX…@@}. The core then renders
// the whole document as usual, so labels, citations and equation numbers
// stay document-wide, and the marker headings in its HTML are finally
// turned into wrappers. Rewrites keep the line count, so data-line
// attributes still point at the right source lines.
//
// hx.extend = { prepare(source, options) → { source, info }, finish(html, info, inline) → html }
(function () {
  'use strict';

  const mark = (kind, arg, text) => `\\subsubsection*{@@HX${kind}${arg ? ' ' + arg : ''}@@${text || ''}}`;
  const lines = (s) => (s.match(/\n/g) || []).length;

  // Comments and verbatim-like content blanked to spaces, positions kept, so
  // searches never match inside them while edits still apply to the source.
  function masked(src) {
    const blank = (m) => m.replace(/[^\n]/g, ' ');
    return src
      .replace(/\\begin\{(verbatim\*?|lstlisting|minted)\}[\s\S]*?\\end\{\1\}/g, blank)
      .replace(/\\(?:verb\*?|lstinline)([^a-zA-Z\s{])[\s\S]*?\1/g, blank)
      .replace(/\\(?:url|href|path|nolinkurl)\s*\{[^{}\n]*\}/g, m => m.replace(/%/g, '_')) // %2F is no comment
      .replace(/(^|[^\\])(%[^\n]*)/g, (m, p, c) => p + blank(c));
  }

  // {…} starting at i (after optional spaces and at most one line break).
  function group(m, src, i) {
    const ws = /^[ \t]*\n?[ \t]*/.exec(m.slice(i))[0];
    let j = i + ws.length;
    if (m[j] !== '{') return null;
    for (let k = j, depth = 0; k < m.length; k++) {
      const c = m[k];
      if (c === '\\') { k++; continue; }
      if (c === '{') depth++;
      else if (c === '}' && --depth === 0) return { text: src.slice(j + 1, k), end: k + 1 };
    }
    return null;
  }
  // […] or <…> starting at i (after optional spaces).
  function bracket(m, src, i, open, close) {
    const ws = /^[ \t]*/.exec(m.slice(i))[0];
    const j = i + ws.length;
    if (m[j] !== open) return null;
    for (let k = j + 1, depth = 0; k < m.length; k++) {
      const c = m[k];
      if (c === '{') depth++;
      else if (c === '}') depth--;
      else if (c === close && depth <= 0) return { text: src.slice(j + 1, k), end: k + 1 };
    }
    return null;
  }

  function prepare(source, options) {
    options = options || {};
    let src = String(source || '').replace(/\r\n?/g, '\n');
    // \frame{\titlepage} is the short form of a title frame.
    src = src.replace(/\\frame\s*\{\s*\\(titlepage|maketitle)\s*\}/g, '\\begin{frame}\\$1\\end{frame}');
    // \renewcommand\twocolumn[1][]{#1}: the usual recipe for a head picture.
    src = src.replace(/\\(?:re)?newcommand\*?\s*(?:\{\s*\\twocolumn\s*\}|\\twocolumn)\s*\[1\]\s*(?:\[[^\]]*\])?\s*\{\s*#1\s*\}/g, t => '\n'.repeat(lines(t)));
    const m = masked(src);
    const info = { twocolumn: false, beamer: false, meta: {}, sections: [], size: [768, 576], paper: null, titleBlock: options.titleBlock !== false };
    const edits = []; // [start, end, replacement]
    const edit = (start, end, repl) => {
      const orig = src.slice(start, end);
      edits.push([start, end, repl + '\n'.repeat(Math.max(0, lines(orig) - lines(repl)))]);
    };
    const each = (re, fn) => { re.lastIndex = 0; for (let x; (x = re.exec(m));) fn(x); };

    // ── Document class ──
    const cls = /\\documentclass\s*(?:\[([^\]]*)\])?\s*\{([^}]*)\}/.exec(m);
    if (cls) {
      const opts = src.slice(cls.index, cls.index + cls[0].length).match(/\[([^\]]*)\]/);
      const list = opts ? opts[1].split(',').map(s => s.trim()) : [];
      info.beamer = cls[2].trim() === 'beamer';
      const name = cls[2].trim();
      info.twocolumn = !info.beamer && (list.includes('twocolumn') ||
        // IEEE's class is two-column unless told otherwise; ACM's in its
        // proceedings formats.
        (/^(?:IEEEtran|ieeeconf)$/.test(name) && !list.includes('onecolumn') && !list.includes('draftcls')) ||
        /^(?:interspeech|uai\d*)$/i.test(name) ||
        (name === 'acmart' && list.some(o => /^(sigconf|sigplan)$/.test(o))));
      // Slide sizes are beamer's own (in mm, 6px per mm), so text keeps the
      // same proportion to the slide in every format; W:H (for example
      // aspectratio=1:1) gives a slide about 560px tall.
      const ar = list.map(o => /^aspectratio\s*=\s*([\d.]+)(?::([\d.]+))?$/.exec(o)).find(Boolean);
      const SIZES = { 169: [160, 90], 1610: [160, 100], 149: [140, 90], 141: [148.5, 105], 54: [125, 100],
        43: [128, 96], 32: [135, 90], 219: [210, 90], 2013: [200, 130], 1: [96, 96] };
      let mm = ar && !ar[2] && SIZES[ar[1]];
      if (ar && ar[2] && +ar[1] > 0 && +ar[2] > 0) mm = [93 * ar[1] / ar[2], 93];
      mm = mm || SIZES[43];
      info.size = [Math.round(mm[0] * 6), Math.round(mm[1] * 6)];
      edit(cls.index, cls.index + cls[0].length, '');
    }
    if (!info.beamer && /\\begin\{frame\}/.test(m)) info.beamer = true;
    // Conference styles that set the paper in two columns themselves: ACL
    // (and EMNLP, NAACL, which use it), AAAI, IJCAI, ICASSP/Interspeech.
    each(/\\usepackage\s*(?:\[[^\]]*\])?\s*\{([^}]*)\}/g, (x) => {
      if (!info.beamer && x[1].split(',').some(p => /^(acl|aaai\d*|ijcai\d*|spconf)$/.test(p.trim()))) info.twocolumn = true;
    });
    if (!info.beamer && options.classIsTwoColumn && !(cls && /\bonecolumn\b/.test(cls[1] || ''))) info.twocolumn = true;
    each(/\\(twocolumn|onecolumn)(?![a-zA-Z])/g, (x) => {
      if (x[1] === 'twocolumn') info.twocolumn = !info.beamer;
      // \twocolumn[…] sets its argument across both columns: keep what is in
      // it, drop the brackets.
      const b = bracket(m, src, x.index + x[0].length, '[', ']');
      if (b) {
        const open = src.indexOf('[', x.index + x[0].length);
        // One-column papers have no columns to span.
        const span = info.twocolumn && x[1] === 'twocolumn';
        edit(x.index, open + 1, span ? mark('SPAN') + ' ' : '');
        edit(b.end - 1, b.end, span ? ' ' + mark('SPANEND') : '');
      } else edit(x.index, x.index + x[0].length, '');
    });
    // \captionsetup{type=figure} makes the \caption after it, outside a
    // float, a figure's: the same as \captionof{figure}.
    each(/\\captionsetup\s*\{[^{}]*\btype\*?\s*=\s*(figure|table)\b[^{}]*\}/g, (x) => {
      const next = /\\(begin|end)\s*\{([^{}]*)\}|\\caption(?=\s*[\[{])/g;
      next.lastIndex = x.index + x[0].length;
      const inside = [];
      for (let t; (t = next.exec(m));) {
        if (t[1] === 'begin') inside.push(t[2]);
        else if (t[1] === 'end') { if (!inside.length) break; inside.pop(); }
        else if (inside.every(e => /^(?:center|minipage)$/.test(e))) edit(t.index, t.index + t[0].length, `\\captionof{${x[1]}}`);
      }
    });
    // \vskip 0.3in: the core drops the command; the length goes too.
    each(/\\vskip\s*-?[\d.]+\s*(?:pt|in|cm|mm|em|ex|bp|pc|sp)(?:\s*(?:plus|minus)\s*-?[\d.]+\s*(?:pt|in|cm|mm|em|ex|fil+))*/g,
      (x) => edit(x.index, x.index + x[0].length, ''));
    if (!info.beamer) preparePaper(src, m, info, edit, each, edits);
    if (!info.beamer && (options.bib || options.bbl)) prepareBibliography(src, m, info, edit, each, options);

    // ── multicols, and figure*/table* spanning both columns ──
    each(/\\begin\{multicols\*?\}/g, (x) => {
      const n = group(m, src, x.index + x[0].length);
      const pre = n && bracket(m, src, n.end, '[', ']');
      const end = pre ? pre.end : n ? n.end : x.index + x[0].length;
      const cols = Math.min(4, Math.max(1, parseInt(n && n.text, 10) || 2));
      edit(x.index, end, (pre ? '\\par ' + pre.text + '\\par ' : '') + mark('COLS', String(cols)));
    });
    each(/\\end\{multicols\*?\}/g, (x) => edit(x.index, x.index + x[0].length, mark('COLSEND')));
    each(/\\columnbreak(?![a-zA-Z])/g, (x) => edit(x.index, x.index + x[0].length, mark('COLBREAK')));
    each(/\\begin\{(?:(?:figure|table)\*|teaserfigure)\}/g, (x) => edit(x.index, x.index, mark('SPAN') + ' '));
    each(/\\end\{(?:(?:figure|table)\*|teaserfigure)\}/g, (x) => edit(x.index + x[0].length, x.index + x[0].length, ' ' + mark('SPANEND')));

    // In a float that fills one column, \textwidth is still the whole page:
    // two pictures of 0.24\textwidth fill the column, not half of it.
    if (info.twocolumn) {
      const share = (w) => Math.min(1, Math.round(parseFloat(w || '1') * 2070) / 1000) + '\\linewidth';
      each(/\\begin\{(figure|table)\}([\s\S]*?)\\end\{\1\}/g, (x) => {
        const from = x.index + x[0].indexOf(x[2], x[1].length + 8);
        // Inside a minipage or subfigure \textwidth is that box's own width.
        const inner = [];
        const boxes = /\\(begin|end)\{(?:minipage|subfigure|subtable)\}(?:\s*\[[^\]]*\])*(?:\s*\{[^{}]*\})?/g;
        for (let b, depth = 0, at = 0; (b = boxes.exec(x[2]));) {
          if (b[1] === 'begin') { if (!depth++) at = b.index + b[0].length; }
          else if (depth && !--depth) inner.push([at, b.index]);
        }
        const widths = /(\bwidth\s*=\s*|\\begin\{(?:minipage|subfigure|subtable)\}(?:\s*\[[^\]]*\])*\s*\{\s*)([\d.]*)\s*\\textwidth/g;
        for (let w; (w = widths.exec(x[2]));) {
          if (inner.some(([a, b]) => w.index >= a && w.index < b)) continue;
          const start = from + w.index + w[1].length;
          edit(start, from + w.index + w[0].length, share(w[2]));
        }
      });
    }

    // ── Blocks and columns (beamer's, usable anywhere) ──
    each(/\\begin\{(block|alertblock|exampleblock)\}/g, (x) => {
      const t = group(m, src, x.index + x[0].length);
      const kind = { block: 'plain', alertblock: 'alert', exampleblock: 'example' }[x[1]];
      edit(x.index, t ? t.end : x.index + x[0].length, mark('BLOCK', kind, t ? t.text : ''));
    });
    each(/\\end\{(block|alertblock|exampleblock)\}/g, (x) => edit(x.index, x.index + x[0].length, mark('BLOCKEND')));
    each(/\\begin\{columns\}/g, (x) => {
      const o = bracket(m, src, x.index + x[0].length, '[', ']');
      const top = o && /\b[tT]\b/.test(o.text);
      edit(x.index, o ? o.end : x.index + x[0].length, mark('COLUMNS', top ? 'top' : ''));
    });
    each(/\\end\{columns\}/g, (x) => edit(x.index, x.index + x[0].length, mark('COLUMNSEND')));
    each(/\\begin\{column\}/g, (x) => {
      const o = bracket(m, src, x.index + x[0].length, '[', ']');
      const w = group(m, src, o ? o.end : x.index + x[0].length);
      const f = w && /^\s*([\d.]*)\s*\\(?:textwidth|linewidth|columnwidth|paperwidth)/.exec(w.text);
      const pct = f ? Math.round(parseFloat(f[1] || '1') * 1000) / 10 : 0;
      edit(x.index, w ? w.end : x.index + x[0].length, mark('COLUMN', pct ? String(pct) : ''));
    });
    each(/\\end\{column\}/g, (x) => edit(x.index, x.index + x[0].length, mark('COLUMNEND')));

    // ── Vertical text: guji (a manuscript-scroll page) and vertical ──
    each(/\\begin\{(guji|vertical)\}/g, (x) => {
      const o = bracket(m, src, x.index + x[0].length, '[', ']');
      const chars = o && parseInt(o.text, 10);
      edit(x.index, o ? o.end : x.index + x[0].length, mark(x[1] === 'guji' ? 'GUJI' : 'VERT', chars > 0 ? String(chars) : ''));
    });
    each(/\\end\{(guji|vertical)\}/g, (x) => edit(x.index, x.index + x[0].length, mark(x[1] === 'guji' ? 'GUJIEND' : 'VERTEND')));
    // \jiazhu{…}: a two-line interlinear note. It rides through the core
    // renderer as small caps with a marker, and becomes its own span later.
    each(/\\jiazhu(?![a-zA-Z])/g, (x) => {
      const g = group(m, src, x.index + x[0].length);
      if (g) edit(x.index, g.end, '\\textsc{@@HXJZ@@' + g.text + '}');
    });

    if (info.beamer) prepareBeamer(src, m, info, edit, each);

    edits.sort((a, b) => b[0] - a[0] || b[1] - a[1]);
    for (const [s, e, r] of edits) src = src.slice(0, s) + r + src.slice(e);
    // Appended, not prepended, so every line keeps its number.
    if (info.beamer) src += '\n\\definecolor{hxalert}{HTML}{B3261E}';
    return { source: src, info };
  }

  // ── Papers: the title block ──
  // \title, \author (\and, \And, \AND, \thanks), \date, AAAI's \affiliations,
  // and ICML's \icmltitle / \icmlauthor / \icmlaffiliation, shown where
  // \maketitle (or \icmltitle) stands. The core drops them all otherwise.
  function preparePaper(src, m, info, edit, each, edits) {
    const p = { title: null, author: null, date: null, affiliations: null, icml: null, at: -1 };
    const arg = (x) => {
      const short = bracket(m, src, x.index + x[0].length, '[', ']');
      return group(m, src, short ? short.end : x.index + x[0].length);
    };
    // authblk: \author[1]{…} … \affil[1]{…}; Springer: \inst and \institute.
    const affil = [];
    each(/\\(aistatstitle|aistatsauthor|aistatsaddress|runningtitle|runningauthor|cortext|titlenote|authornote|authornotemark|subtitle)(?![a-zA-Z])/g, (x) => {
      const o = bracket(m, src, x.index + x[0].length, '[', ']');
      const g = group(m, src, o ? o.end : x.index + x[0].length);
      if (g && /^aistats/.test(x[1])) {
        if (x[1] === 'aistatstitle') { if (!p.title) { p.title = g.text; p.at = x.index; } }
        else if (x[1] === 'aistatsauthor') p.author = p.author || g.text;
        else if (!affil.length) affil.push(...g.text.split(/\\And(?![a-zA-Z])/).map(t => t.replace(/\\hspace\*?\s*\{[^}]*\}/g, '').trim()).filter(Boolean));
      }
      edit(x.index, g ? g.end : o ? o.end : x.index + x[0].length, '');
    });
    each(/\\affil(?![a-zA-Z])/g, (x) => {
      const o = bracket(m, src, x.index + x[0].length, '[', ']');
      const g = group(m, src, o ? o.end : x.index + x[0].length); if (!g) return;
      affil.push((o ? `\\textsuperscript{${o.text}}` : '') + g.text);
      edit(x.index, g.end, '');
    });
    each(/\\institute(?![a-zA-Z])/g, (x) => {
      const g = group(m, src, x.index + x[0].length); if (!g) return;
      const all = g.text.split(/\\and(?![a-zA-Z])/).map(t => t.trim()).filter(Boolean);
      if (!info.beamer) affil.push(...all.map((t, n) => (all.length > 1 ? `\\textsuperscript{${n + 1}}` : '') + t.replace(/\\email\s*(?=\{)/g, '\\texttt').replace(/\\\\/g, ' ')));
      edit(x.index, g.end, '');
    });
    // ICASSP and Interspeech: \name{A, B} \address{…}
    each(/\\(name|address)(?=\s*\{)/g, (x) => {
      if (!/\\(?:usepackage[^\n]*(?:spconf|interspeech)|documentclass[^\n]*interspeech)/i.test(m)) return;
      const g = group(m, src, x.index + x[0].length); if (!g) return;
      if (x[1] === 'name') p.author = g.text; else affil.push(...g.text.split(/\\\\/).map(t => t.trim()).filter(Boolean));
      edit(x.index, g.end, '');
    });
    p.affil = affil;
    const authors = []; // every \author, for ACM's one-per-author style
    each(/\\(title|author|date|affiliations)(?![a-zA-Z])/g, (x) => {
      const g = arg(x); if (!g) return;
      const o = x[1] === 'author' && bracket(m, src, x.index + x[0].length, '[', ']');
      const mark = o && /^[\s\d,*†‡a-z]{1,12}$/.test(o.text) && /\\affil(?![a-zA-Z])/.test(m) ? `\\textsuperscript{${o.text.trim()}}` : '';
      p[x[1]] = g.text + mark;
      if (x[1] === 'author') authors.push({ at: x.index, name: g.text + mark, lines: [] });
      edit(x.index, g.end, '');
    });
    // ACM: \email, \affiliation{\institution{…}\city{…}…} and \orcid follow
    // the \author they belong to.
    each(/\\(email|affiliation|additionalaffiliation|orcid)(?![a-zA-Z])/g, (x) => {
      // Inside an \author or \institute it belongs to that text.
      if (edits.some(e => x.index >= e[0] && x.index < e[1])) return;
      const g = group(m, src, x.index + x[0].length); if (!g) return;
      const owner = authors.filter(a => a.at < x.index).pop();
      if (owner && x[1] !== 'orcid') {
        const parts = [];
        g.text.replace(/\\(institution|department|city|state|country)\s*\{([^{}]*(?:\{[^{}]*\}[^{}]*)*)\}/g, (all, k, v) => { parts.push(v.trim()); return ''; });
        owner.lines.push(x[1] === 'email' ? `\\texttt{${g.text.trim()}}` : parts.length ? parts.join(', ') : g.text.trim());
      }
      edit(x.index, g.end, '');
    });
    if (authors.length > 1 || authors.some(a => a.lines.length)) p.authors = authors;
    each(/\\begin\{CCSXML\}[\s\S]*?\\end\{CCSXML\}/g, (x) => edit(x.index, x.index + x[0].length, ''));
    each(/\\(ccsdesc|acmBooktitle|acmConference|acmDOI|acmISBN|acmPrice|acmYear|copyrightyear|setcopyright|received|settopmatter|shortauthors)(?![a-zA-Z])\*?/g, (x) => {
      let i = x.index + x[0].length;
      for (let n = 0; n < 4; n++) {
        const o = bracket(m, src, i, '[', ']'); if (o) { i = o.end; continue; }
        const g = /^\s*\{/.test(m.slice(i, i + 40)) ? group(m, src, i) : null; if (g) { i = g.end; continue; }
        break;
      }
      edit(x.index, i, '');
    });
    each(/\\keywords(?![a-zA-Z])/g, (x) => {
      const g = group(m, src, x.index + x[0].length); if (!g) return;
      edit(x.index, g.end, `\\par\\noindent\\textbf{Keywords:} ${g.text.replace(/\s*\n\s*/g, ' ')}\\par`);
    });
    // ICML
    const icml = { authors: [], affils: [], symbols: {}, corr: [] };
    each(/\\icmltitle(?![a-zA-Z])/g, (x) => {
      const g = group(m, src, x.index + x[0].length); if (!g) return;
      p.title = g.text; if (p.at < 0) p.at = x.index;
      edit(x.index, g.end, '');
    });
    each(/\\icmlauthor(?![a-zA-Z])/g, (x) => {
      const a = group(m, src, x.index + x[0].length), b = a && group(m, src, a.end); if (!b) return;
      icml.authors.push({ name: a.text, keys: b.text.split(',').map(k => k.trim()).filter(Boolean) });
      edit(x.index, b.end, '');
    });
    each(/\\icmlaffiliation(?![a-zA-Z])/g, (x) => {
      const a = group(m, src, x.index + x[0].length), b = a && group(m, src, a.end); if (!b) return;
      icml.affils.push({ key: a.text.trim(), text: b.text });
      edit(x.index, b.end, '');
    });
    each(/\\icmlsetsymbol(?![a-zA-Z])/g, (x) => {
      const a = group(m, src, x.index + x[0].length), b = a && group(m, src, a.end); if (!b) return;
      icml.symbols[a.text.trim()] = b.text.trim();
      edit(x.index, b.end, '');
    });
    each(/\\icmlcorrespondingauthor(?![a-zA-Z])/g, (x) => {
      const a = group(m, src, x.index + x[0].length), b = a && group(m, src, a.end); if (!b) return;
      icml.corr.push(`${a.text} (${b.text})`);
      edit(x.index, b.end, '');
    });
    // The rest of ICML's title-block commands carry nothing to show.
    each(/\\(icmltitlerunning|icmlkeywords|printAffiliationsAndNotice)(?![a-zA-Z])/g, (x) => {
      const g = group(m, src, x.index + x[0].length);
      edit(x.index, g ? g.end : x.index + x[0].length, '');
    });
    each(/\\(begin|end)\{icmlauthorlist\}/g, (x) => edit(x.index, x.index + x[0].length, ''));
    if (icml.authors.length) p.icml = icml;
    each(/\\maketitle(?![a-zA-Z])/g, (x) => {
      if (p.at < 0) {
        // ACM writes the abstract before \maketitle; the title still comes first.
        const doc = m.indexOf('\\begin{document}');
        const abs = m.indexOf('\\begin{abstract}', doc < 0 ? 0 : doc);
        p.at = abs >= 0 && abs < x.index ? abs : x.index;
      }
      edit(x.index, x.index + x[0].length, '');
    });
    if (p.at >= 0 && info.titleBlock && (p.title || p.author || p.icml || p.authors)) {
      info.paper = p;
      edit(p.at, p.at, mark('TITLEBLOCK'));
    }
  }

  // Top-level {…} after position i in plain text (no masking needed here).
  function braced(t, i) {
    if (t[i] !== '{') return null;
    for (let k = i, d = 0; k < t.length; k++) {
      if (t[k] === '\\') { k++; continue; }
      if (t[k] === '{') d++;
      else if (t[k] === '}' && --d === 0) return { text: t.slice(i + 1, k), end: k + 1 };
    }
    return null;
  }

  // IEEE: \IEEEauthorblockN{name}\IEEEauthorblockA{affiliation} → name \\ affiliation
  function ieee(t) {
    for (const [cmd, after] of [['\\IEEEauthorblockN', '\\\\ '], ['\\IEEEauthorblockA', '']]) {
      let out = '', i = 0;
      for (let k; (k = t.indexOf(cmd, i)) >= 0;) {
        const g = braced(t, k + cmd.length + (/^\s*/.exec(t.slice(k + cmd.length))[0].length));
        if (!g) break;
        out += t.slice(i, k) + g.text + after;
        i = g.end;
      }
      t = out + t.slice(i);
    }
    return t;
  }

  function titleBlock(p, inline) {
    // JMLR's \name, \email and \addr, and IEEE's lists inside \thanks.
    const plain = (t) => t && t.replace(/\\(?:name|addr|orcidlink\s*\{[^{}]*\}|orcidID\s*\{[^{}]*\}|IEEEcompsoc(?:itemizethanks|thanksitem))(?![a-zA-Z])/g, ' ').replace(/\\email(?=\s*\{)/g, '\\texttt').replace(/\\email(?![a-zA-Z{])/g, ' ');
    p = Object.assign({}, p, { author: plain(p.author), authors: p.authors && p.authors.map(a => Object.assign({}, a, { name: plain(a.name) })) });
    const notes = [];
    const SYM = ['*', '†', '‡', '§', '¶', '‖'];
    // \thanks{…} becomes a symbol, and its text a note under the authors.
    const thanks = (t) => {
      let out = '', i = 0;
      for (let k; (k = t.indexOf('\\thanks', i)) >= 0;) {
        const g = braced(t, k + 7 + (/^\s*/.exec(t.slice(k + 7))[0].length));
        if (!g) break;
        const sym = SYM[notes.length % SYM.length];
        notes.push(`<span class="hatex-sym">${sym}</span>${inline(g.text)}`);
        out += t.slice(i, k) + `\\textsuperscript{${sym}}`;
        i = g.end;
      }
      return out + t.slice(i);
    };
    let authors = '', affils = '';
    if (p.icml) {
      const order = [];
      p.icml.authors.forEach(a => a.keys.forEach(k => { if (!p.icml.symbols[k] && !order.includes(k)) order.push(k); }));
      const used = new Set();
      authors = p.icml.authors.map(a => {
        const marks = a.keys.map(k => { if (p.icml.symbols[k]) { used.add(k); return p.icml.symbols[k]; } const n = order.indexOf(k); return n >= 0 ? String(n + 1) : ''; })
          .filter(Boolean).join(',');
        return `<span class="hatex-author-name">${inline(a.name)}${marks ? `<sup>${marks}</sup>` : ''}</span>`;
      }).join('<span class="hatex-author-sep">, </span>');
      authors = `<div class="hatex-authors hatex-authors-inline">${authors}</div>`;
      affils = order.map((k, n) => {
        const af = p.icml.affils.find(a => a.key === k);
        return af ? `<div><sup>${n + 1}</sup>${inline(af.text)}</div>` : '';
      }).join('');
      if (used.has('equal') || Object.keys(p.icml.symbols).some(k => used.has(k))) {
        Object.keys(p.icml.symbols).filter(k => used.has(k)).forEach(k =>
          notes.push(`<span class="hatex-sym">${p.icml.symbols[k]}</span>${k === 'equal' ? 'Equal contribution' : inline(k)}`));
      }
      if (p.icml.corr.length) notes.push('Correspondence to: ' + p.icml.corr.map(c => inline(c)).join('; '));
    } else if (p.authors) {
      authors = '<div class="hatex-authors">' + p.authors.map(a =>
        `<div class="hatex-author"><div class="hatex-author-name">${inline(thanks(a.name))}</div>` +
        (a.lines.length ? `<div class="hatex-author-affil">${a.lines.map(l => inline(l)).join('<br>')}</div>` : '') + '</div>').join('') + '</div>';
    } else if (p.author && /\\affiliations(?![a-zA-Z{])/.test(p.author)) {
      // IJCAI: \author{A \and B \affiliations … \emails …}
      const [names, rest] = p.author.split(/\\affiliations(?![a-zA-Z])/);
      const [aff, emails] = rest.split(/\\emails(?![a-zA-Z])/);
      authors = `<div class="hatex-authors hatex-authors-inline">${thanks(names).split(/\\(?:and|And|AND)(?![a-zA-Z])/).map(n => `<span class="hatex-author-name">${inline(n.trim())}</span>`).join('<span class="hatex-author-sep">, </span>')}</div>`;
      affils = aff.split(/\\\\(?:\s*\[[^\]]*\])?/).map(l => l.trim()).filter(Boolean).map(l => `<div>${inline(l)}</div>`).join('') +
        (emails && emails.trim() ? `<div>${inline(emails.trim())}</div>` : '');
    } else if (p.author) {
      const blocks = thanks(ieee(p.author)).split(/\\(?:and|And|AND)(?![a-zA-Z])/).map(b => b.trim()).filter(Boolean);
      authors = '<div class="hatex-authors">' + blocks.map(b => {
        const lines = b.split(/\\\\(?:\s*\[[^\]]*\])?/).map(l => l.trim()).filter(Boolean);
        return `<div class="hatex-author"><div class="hatex-author-name">${inline(lines[0] || '')}</div>` +
          (lines.length > 1 ? `<div class="hatex-author-affil">${lines.slice(1).map(l => inline(l)).join('<br>')}</div>` : '') + '</div>';
      }).join('') + '</div>';
      if (p.affiliations) affils = p.affiliations.split(/\\\\(?:\s*\[[^\]]*\])?/).map(l => l.trim()).filter(Boolean).map(l => `<div>${inline(l)}</div>`).join('');
    }
    if (p.affil && p.affil.length) affils += p.affil.map(a => `<div>${inline(plain(a))}</div>`).join('');
    const title = p.title ? `<div class="hatex-title" role="heading" aria-level="1">${inline(thanks(p.title).replace(/\\\\(?:\s*\[[^\]]*\])?/g, ' '))}</div>` : '';
    const date = p.date && p.date.trim() && !/^\\today\s*$/.test(p.date.trim()) ? `<div class="hatex-date">${inline(p.date)}</div>` : '';
    return `<div class="hatex-span hatex-titleblock">${title}${authors}` +
      (affils ? `<div class="hatex-affiliations">${affils}</div>` : '') + date +
      (notes.length ? `<div class="hatex-title-notes">${notes.map(n => `<div>${n}</div>`).join('')}</div>` : '') + '</div>';
  }

  // ── Papers: the bibliography from a .bbl or a .bib ──
  // \bibliography{…} (or biblatex's \printbibliography) is replaced by the
  // .bbl as given, or by a thebibliography built from the .bib with the
  // entries the text cites: author-year labels for natbib's \citep/\citet
  // styles, numbers otherwise. It is set on one line, so the lines after it
  // keep their numbers.
  function prepareBibliography(src, m, info, edit, each, options) {
    const at = /\\(?:bibliography\s*\{[^}]*\}|printbibliography(?:\s*\[[^\]]*\])?)/.exec(m);
    if (!at) return;
    let bib = '';
    if (options.bbl) {
      bib = hx.expand(String(options.bbl), options).replace(/(^|[^\\])%[^\n]*/g, '$1');
      // The definitions before the first entry are for BibTeX's own page.
      const list = /\\begin\{thebibliography\}\s*\{[^{}]*\}/.exec(bib), first = bib.indexOf('\\bibitem');
      if (list && first > 0) bib = list[0] + bib.slice(first);
    } else if (hx.Bib) {
      const entries = hx.Bib.parse(String(options.bib));
      const byKey = new Map(entries.map(e => [e.key, e]));
      const cited = [];
      let all = false;
      each(/\\(?:no)?cite[a-zA-Z]*\*?\s*(?:\[[^\]]*\]\s*){0,2}\{([^}]*)\}/g, (x) => {
        x[1].split(',').map(k => k.trim()).filter(Boolean).forEach(k => {
          if (k === '*') all = true; else if (!cited.includes(k)) cited.push(k);
        });
      });
      const keys = (all ? cited.concat(entries.map(e => e.key).filter(k => !cited.includes(k))) : cited).filter(k => byKey.has(k));
      const style = (/\\bibliographystyle\s*\{([^}]*)\}/.exec(m) || [])[1] || '';
      const natOpts = (/\\usepackage\s*\[([^\]]*)\]\s*\{natbib\}/.exec(m) || [])[1] || '';
      const numeric = /\bnumbers\b/.test(natOpts) || !/\\cite[pt]\b|\\citeauthor\b|\\citealp\b/.test(m) ||
        /^(plain|unsrt|abbrv|alpha)$|^(ieee|IEEE|splncs|ACM-Reference-Format)/.test(style.trim());
      const last = (a) => a.replace(/[{}]/g, '').trim().split(/\s+/).pop() || '';
      const year = (e) => (e.fields.year || (e.fields.date || '').slice(0, 4) || '').replace(/[^\d]/g, '') || 'n.d.';
      const shortOf = (e) => {
        const a = hx.Bib.authorList(e.fields.author || e.fields.editor || '').map(last);
        return a.length === 0 ? (e.fields.title || e.key).split(/\s+/).slice(0, 3).join(' ') :
          a.length === 1 ? a[0] : a.length === 2 ? `${a[0]} and ${a[1]}` : `${a[0]} et~al.`;
      };
      let list = keys.map(k => byKey.get(k));
      if (!numeric) list.sort((a, b) => shortOf(a).localeCompare(shortOf(b)) || year(a).localeCompare(year(b)));
      const seen = {};
      list.forEach(e => { const t = shortOf(e) + '|' + year(e); seen[t] = (seen[t] || 0) + 1; });
      const n = {};
      const items = list.map(e => {
        const text = hx.Bib.format(e).replace(/^\\bibitem\{[^}]*\}\s*/, '');
        let label = '';
        if (!numeric) {
          const t = shortOf(e) + '|' + year(e);
          const suffix = seen[t] > 1 ? String.fromCharCode(97 + (n[t] = (n[t] || 0) + 1) - 1) : '';
          label = `[${shortOf(e)}(${year(e)}${suffix})]`;
        }
        return `\\bibitem${label}{${e.key}} ${text}`;
      });
      if (items.length) bib = `\\begin{thebibliography}{${items.length}} ${items.join(' ')} \\end{thebibliography}`;
    }
    if (bib) edit(at.index, at.index + at[0].length, bib.replace(/\s*\n\s*/g, ' ').trim());
  }

  function prepareBeamer(src, m, info, edit, each) {
    // Title page data; the core drops \title and friends, so they are kept here.
    each(/\\(title|subtitle|author|institute|date)(?![a-zA-Z])/g, (x) => {
      const short = bracket(m, src, x.index + x[0].length, '[', ']');
      const g = group(m, src, short ? short.end : x.index + x[0].length);
      if (!g) return;
      info.meta[x[1]] = g.text;
      if (short) info.meta[x[1] + 'Short'] = short.text;
      edit(x.index, g.end, '');
    });
    // Sections live between frames: they feed \tableofcontents.
    each(/\\(section|subsection)\*?(?![a-zA-Z])/g, (x) => {
      const short = bracket(m, src, x.index + x[0].length, '[', ']');
      const g = group(m, src, short ? short.end : x.index + x[0].length);
      if (!g) return;
      if (x[1] === 'section') info.sections.push(short ? short.text : g.text);
      edit(x.index, g.end, '');
    });
    // Frames.
    let n = 0;
    each(/\\begin\{frame\}/g, (x) => {
      let i = x.index + x[0].length;
      const ov = bracket(m, src, i, '<', '>'); if (ov) i = ov.end;
      const opt = bracket(m, src, i, '[', ']'); if (opt) i = opt.end;
      const title = group(m, src, i); if (title) i = title.end;
      const sub = title && group(m, src, i); if (sub) i = sub.end;
      const flags = [];
      if (opt) {
        const o = opt.text.split(',').map(s => s.trim());
        if (o.includes('plain')) flags.push('plain');
        if (o.includes('t')) flags.push('top');
        if (o.includes('b')) flags.push('bottom');
      }
      n++;
      edit(x.index, i, mark('SLIDE', [n].concat(flags).join(' ')) +
        (title ? mark('TITLE', '', title.text) : '') + (sub ? mark('SUBTITLE', '', sub.text) : ''));
    });
    each(/\\end\{frame\}/g, (x) => edit(x.index, x.index + x[0].length, mark('SLIDEEND')));
    each(/\\(frametitle|framesubtitle)(?![a-zA-Z])/g, (x) => {
      const ov = bracket(m, src, x.index + x[0].length, '<', '>');
      const g = group(m, src, ov ? ov.end : x.index + x[0].length);
      if (g) edit(x.index, g.end, mark(x[1] === 'frametitle' ? 'TITLE' : 'SUBTITLE', '', g.text));
    });
    each(/\\(titlepage|maketitle)(?![a-zA-Z])/g, (x) => edit(x.index, x.index + x[0].length, mark('TITLEPAGE')));
    each(/\\tableofcontents(?![a-zA-Z])(\s*\[[^\]]*\])?/g, (x) => edit(x.index, x.index + x[0].length, mark('TOC')));
    // Overlays: every step is shown at once.
    each(/\\pause(?![a-zA-Z])(\s*\[[^\]]*\])?/g, (x) => edit(x.index, x.index + x[0].length, ''));
    each(/(\\(?:item|only|onslide|uncover|visible|invisible|alt|temporal|alert|structure|action|textbf|textit|emph|color|textcolor|includegraphics|frametitle|framesubtitle|begin\{(?:block|alertblock|exampleblock|itemize|enumerate)\})\*?)\s*<[^<>{}\n$\\]*>/g,
      (x) => edit(x.index + x[1].length, x.index + x[0].length, ''));
    each(/\\onslide(?![a-zA-Z])(?!\s*[<{])/g, (x) => edit(x.index, x.index + x[0].length, ''));
    each(/\\(note)(?![a-zA-Z])/g, (x) => {
      const o = bracket(m, src, x.index + x[0].length, '[', ']');
      const g = group(m, src, o ? o.end : x.index + x[0].length);
      if (g) edit(x.index, g.end, '');
    });
    each(/\\alert(?![a-zA-Z])/g, (x) => edit(x.index, x.index + x[0].length, '\\textcolor{hxalert}'));
    each(/\\structure(?![a-zA-Z])/g, (x) => edit(x.index, x.index + x[0].length, '\\textbf'));
  }

  // ── HTML ──
  const MARK_RE = /<h4\b[^>]*>\s*(?:<span class="latex-line"[^>]*><\/span>\s*)*@@HX([A-Z]+)(?: ([^@]*))?@@\s*([\s\S]*?)<\/h4>/g;

  function wrappers(html) {
    return html.replace(MARK_RE, (all, kind, arg = '', text) => {
      switch (kind) {
        case 'COLS': return `<div class="hatex-cols hatex-multicols" style="--hx-cols:${+arg || 2}"><div class="hatex-cols-flow">`;
        case 'COLSEND': return '</div></div>';
        case 'COLBREAK': return '<div class="hatex-colbreak"></div>';
        case 'SPAN': return '<div class="hatex-span">';
        case 'SPANEND': return '</div>';
        case 'BLOCK': return `<div class="hatex-block ${arg}">` + (text.trim() ? `<div class="hatex-block-title">${text}</div>` : '') + '<div class="hatex-block-body">';
        case 'BLOCKEND': return '</div></div>';
        case 'COLUMNS': return `<div class="hatex-columns${arg ? ' ' + arg : ''}">`;
        case 'COLUMN': return `<div class="hatex-column"${+arg ? ` style="flex:0 1 ${+arg}%"` : ''}>`;
        case 'COLUMNEND': case 'COLUMNSEND': return '</div>';
        case 'GUJI': return `<div class="hatex-guji-wrap"><div class="hatex-guji"${+arg ? ` style="--hx-guji-chars:${+arg}"` : ''}>`;
        case 'GUJIEND': return '</div></div>';
        case 'VERT': return `<div class="hatex-vertical-wrap"><div class="hatex-vertical"${+arg ? ` style="--hx-guji-chars:${+arg}"` : ''}>`;
        case 'VERTEND': return '</div></div>';
        default: return all; // slide markers, handled by deck()
      }
    });
  }

  // Old books have no modern punctuation: a reader marks a full stop with a
  // small circle beside the character (句) and a pause with a dot (讀), and
  // there are no quotation or title marks. Inside guji, punctuation becomes
  // those marks (the original character stays in the text for copying).
  const HEAD = '<h4\\b[^>]*>\\s*(?:<span class="latex-line"[^>]*><\\/span>\\s*)*';
  const GUJI_RE = new RegExp('(' + HEAD + '@@HXGUJI(?: [^@]*)?@@[\\s\\S]*?<\\/h4>)([\\s\\S]*?)(' + HEAD + '@@HXGUJIEND@@)', 'g');
  function judou(body) {
    return body.replace(/(<[^>]*>)|([，、；：,;:])|([。！？.!?])|([「」『』《》〈〉“”‘’·])/g, (all, tag, dou, ju) =>
      tag ? tag : dou ? `<span class="hatex-dou">${dou}</span>` : ju ? `<span class="hatex-ju">${ju}</span>` : '');
  }

  function finish(html, info, inline) {
    html = html.replace(MARK_RE, (all, kind) => kind === 'TITLEBLOCK' ? (info.paper ? titleBlock(info.paper, inline) : '') : all);
    html = html.replace(GUJI_RE, (all, open, body, close) => open + judou(body) + close);
    html = html.replace(/<span class="latex-sc">@@HXJZ@@/g, '<span class="hatex-jiazhu">');
    html = wrappers(html);
    if (info.beamer) return deck(html, info, inline);
    if (info.twocolumn) html = `<div class="hatex-cols hatex-twocolumn"><div class="hatex-cols-flow">${html}</div></div>`;
    return html;
  }

  function deck(html, info, inline) {
    const [W, H] = info.size;
    const meta = {};
    for (const k of ['title', 'subtitle', 'author', 'institute', 'date', 'titleShort', 'authorShort']) {
      if (info.meta[k] != null) meta[k] = inline(info.meta[k].replace(/\s*\\and(?![a-zA-Z])\s*/g, ', ').replace(/\\inst\s*\{([^}]*)\}/g, '\\textsuperscript{$1}'));
    }
    const parts = html.split(/<h4\b[^>]*>\s*(?:<span class="latex-line"[^>]*><\/span>\s*)*@@HXSLIDE ([^@]*)@@\s*<\/h4>/);
    let before = parts[0], after = '';
    const slides = [];
    for (let i = 1; i < parts.length; i += 2) {
      const flags = parts[i].split(' ');
      let body = parts[i + 1] || '';
      const end = body.search(/<h4\b[^>]*>\s*(?:<span class="latex-line"[^>]*><\/span>\s*)*@@HXSLIDEEND@@/);
      if (end >= 0) {
        const rest = body.slice(end).replace(/^<h4\b[^>]*>[\s\S]*?<\/h4>/, '');
        body = body.slice(0, end);
        if (i + 2 >= parts.length) after = rest; else if (rest.trim()) body += rest;
      }
      let title = '', subtitle = '', titlepage = false;
      body = body.replace(MARK_RE, (all, kind, arg, text) => {
        if (kind === 'TITLE') { if (!title) title = text; return ''; }
        if (kind === 'SUBTITLE') { if (!subtitle) subtitle = text; return ''; }
        if (kind === 'TITLEPAGE') { titlepage = true; return titlePage(meta); }
        if (kind === 'TOC') return '<ul class="hatex-toc">' + info.sections.map(s => `<li>${inline(s)}</li>`).join('') + '</ul>';
        return all;
      });
      slides.push({ flags, title, subtitle, titlepage, body });
    }
    const N = slides.length;
    const foot = meta.authorShort || meta.author || '';
    const shortTitle = meta.titleShort || meta.title || '';
    const out = slides.map((s, k) => {
      const cls = ['hatex-slide'].concat(s.flags.slice(1)).concat(s.titlepage ? ['titlepage'] : []).join(' ');
      // Classed divs rather than header/footer/section/h1, so a page's own
      // element styles can't leak into the slides.
      const head = s.title ? `<div class="hatex-slide-title" role="heading" aria-level="2">${s.title}${s.subtitle ? `<small>${s.subtitle}</small>` : ''}</div>` : '';
      const plain = s.flags.includes('plain') || s.titlepage;
      const footer = plain ? '' : `<div class="hatex-slide-foot"><span>${foot}</span><span>${shortTitle}</span><span>${k + 1} / ${N}</span></div>`;
      return `<div class="hatex-slide-frame"><div class="${cls}" role="group" aria-roledescription="slide" aria-label="${k + 1} / ${N}" data-slide="${k + 1}">${head}` +
        `<div class="hatex-slide-body"><div class="hatex-slide-content">${s.body}</div></div>${footer}</div></div>`;
    }).join('');
    return (before.trim() ? before : '') +
      `<div class="hatex-deck" data-w="${W}" data-h="${H}" style="--hx-ratio:${W}/${H}">${out}</div>` + after;
  }

  function titlePage(meta) {
    const row = (k, attrs) => meta[k] ? `<div class="hatex-tp-${k}"${attrs || ''}>${meta[k]}</div>` : '';
    return '<div class="hatex-titlepage">' + row('title', ' role="heading" aria-level="1"') + row('subtitle') + row('author') +
      row('institute') + row('date') + '</div>';
  }

  hx.extend = { prepare, finish };
  hx.mask = masked;
})();

// ── src/bib.js ──
// References: parse BibTeX, fetch it for a DOI or arXiv id, and turn entries
// into the \bibitem lines the site's renderer shows.
//
// Browsers can reach doi.org's content negotiation (which also covers arXiv
// through its 10.48550 DOIs) but not arXiv's own API, so every lookup goes
// through https://doi.org/<doi> asking for application/x-bibtex.
//
// hx.Bib = { parse, format, key, lookup, isLookup }
(function () {
  'use strict';

  // ── BibTeX ──
  function parse(text) {
    const entries = [];
    const re = /@(\w+)\s*\{\s*([^,\s]*)\s*,/g;
    for (let m; (m = re.exec(text));) {
      const fields = {};
      let i = m.index + m[0].length, depth = 1, key = '', value = '', inKey = true, quote = false;
      for (; i < text.length; i++) {
        const c = text[i];
        if (inKey) {
          if (c === '=') { inKey = false; value = ''; continue; }
          if (c === '}' && !key.trim()) { depth--; break; }
          if (c === ',') { key = ''; continue; }
          key += c;
          continue;
        }
        if (c === '{') { depth++; if (depth === 2) continue; }
        else if (c === '}') { depth--; if (depth === 1) continue; if (depth === 0) break; }
        else if (c === '"' && depth === 1) { quote = !quote; continue; }
        else if (c === ',' && depth === 1 && !quote) {
          fields[key.trim().toLowerCase()] = clean(value);
          key = ''; value = ''; inKey = true;
          continue;
        }
        value += c;
      }
      if (!inKey && key.trim()) fields[key.trim().toLowerCase()] = clean(value);
      entries.push({ type: m[1].toLowerCase(), key: m[2], fields });
      re.lastIndex = i;
    }
    return entries;
  }

  // Accents and ligatures as Unicode, before the braces that hold them go.
  const MARKS = { "'": '\u0301', '`': '\u0300', '^': '\u0302', '"': '\u0308', '~': '\u0303', '=': '\u0304', '.': '\u0307', u: '\u0306', v: '\u030c', H: '\u030b', c: '\u0327', r: '\u030a', k: '\u0328', d: '\u0323' };
  const LETTERS = { ss: 'ß', o: 'ø', O: 'Ø', l: 'ł', L: 'Ł', ae: 'æ', AE: 'Æ', oe: 'œ', OE: 'Œ', aa: 'å', AA: 'Å', i: 'i', j: 'j' };
  const unTex = (t) => t
    .replace(/\\([`'^"~=.])\s*(?:\{\s*\\?([a-zA-Z])\s*\}|\\?([a-zA-Z]))/g, (m, a, x, y) => ((x || y) + MARKS[a]).normalize('NFC'))
    .replace(/\\([uvHcrkd])\s*(?:\{\s*\\?([a-zA-Z])\s*\}|\s([a-zA-Z]))/g, (m, a, x, y) => ((x || y) + MARKS[a]).normalize('NFC'))
    .replace(/\\(ss|o|O|l|L|ae|AE|oe|OE|aa|AA|i|j)(?![a-zA-Z])\s?/g, (m, n) => LETTERS[n])
    .replace(/\\(?:url|emph|textit|textbf|texttt|textsc|textrm|text|mathrm|natexlab|href\s*\{[^{}]*\})\s*\{([^{}]*)\}/g, '$1');

  function clean(v) {
    // Formulas keep their braces.
    return String(v).split(/(\$[^$]*\$)/).map((t, i) => (i % 2 ? t : unTex(t).replace(/[{}]/g, ''))).join('').replace(/\s+/g, ' ').trim().replace(/,$/, '');
  }

  // "Ho, Jonathan and Jain, Ajay" → ["Jonathan Ho", "Ajay Jain"]
  function authorList(raw) {
    if (!raw) return [];
    return raw.split(/\s+and\s+/i).map(a => {
      a = a.trim();
      if (a.includes(',')) {
        const [last, first] = a.split(',', 2);
        return `${first.trim()} ${last.trim()}`.trim();
      }
      return a;
    }).filter(Boolean);
  }

  // "Jonathan Ho" → "J. Ho"
  function abbreviate(name) {
    const parts = name.split(/\s+/).filter(Boolean);
    if (parts.length < 2) return name;
    const last = parts.pop();
    return parts.map(p => (p.length > 1 && !p.endsWith('.') ? p[0] + '.' : p)).join(' ') + ' ' + last;
  }

  function venueOf(e) {
    const f = e.fields;
    const arxiv = arxivIdOf(e);
    const venue = f.booktitle || f.journal || f.journaltitle || f.school || f.institution ||
      (/^arxiv$/i.test(f.publisher || '') ? '' : f.publisher);
    if (venue) return venue;
    return arxiv ? `arXiv:${arxiv}` : (f.howpublished || '');
  }

  function arxivIdOf(e) {
    const f = e.fields;
    if (f.eprint && /^\d{4}\.\d{4,5}/.test(f.eprint)) return f.eprint;
    const doi = f.doi || '';
    const m = /10\.48550\/arxiv\.(.+)$/i.exec(doi);
    if (m) return m[1];
    const url = /arxiv\.org\/(?:abs|pdf)\/([^\s/]+)/i.exec(f.url || '');
    return url ? url[1].replace(/v\d+$/, '') : '';
  }

  // A stable, readable citation key: ho2020denoising
  function key(e) {
    if (e.key && !/^https?:/i.test(e.key) && !/^10\./.test(e.key)) return e.key;
    const first = authorList(e.fields.author)[0] || '';
    const last = (first.split(/\s+/).pop() || 'ref').toLowerCase().replace(/[^a-z]/g, '');
    const year = (e.fields.year || (e.fields.date || '').slice(0, 4) || '').replace(/\D/g, '');
    const word = (e.fields.title || '').split(/\s+/)
      .map(w => w.toLowerCase().replace(/[^a-z]/g, ''))
      .find(w => w.length > 3 && !['the', 'and', 'for', 'with', 'from', 'into', 'this', 'that', 'towards'].includes(w)) || '';
    return `${last}${year}${word}` || 'ref';
  }

  // → "\bibitem{key} J. Ho, A. Jain. Title. In \emph{NeurIPS}, 2020."
  function format(e) {
    const f = e.fields;
    const authors = authorList(f.author).map(abbreviate);
    const people = authors.length > 6
      ? authors.slice(0, 3).join(', ') + ' et al.'
      : authors.join(', ');
    const title = (f.title || 'Untitled').replace(/\.$/, '');
    const venue = venueOf(e);
    const year = (f.year || (f.date || '').slice(0, 4) || '').replace(/\D/g, '');
    // Join with ". " without doubling a period ("et al." already ends with one).
    const bits = [people, title].filter(Boolean).map(x => x.replace(/\.$/, ''));
    let tail = '';
    // "In" for proceedings only: a journal is named as it is, a publisher plainly.
    if (venue) tail = /^arXiv:/i.test(venue) ? venue : f.booktitle ? `In \\emph{${venue}}` :
      (f.journal || f.journaltitle) && venue === (f.journal || f.journaltitle) ? `\\emph{${venue}}` : venue;
    if (tail && year) tail += `, ${year}`;
    else if (year) tail = year;
    return `\\bibitem{${key(e)}} ${bits.join('. ')}${tail ? '. ' + tail : ''}.`;
  }

  // ── Lookups ──
  const ARXIV = /(?:arxiv\.org\/(?:abs|pdf)\/|arxiv[:\s]+)?(\d{4}\.\d{4,5})(v\d+)?/i;
  const DOI = /(10\.\d{4,9}\/[^\s"'<>]+)/;

  function isLookup(text) {
    const t = text.trim();
    if (t.includes('@')) return false; // looks like BibTeX already
    return ARXIV.test(t) || DOI.test(t);
  }

  async function lookup(text) {
    const t = text.trim();
    let doi = (DOI.exec(t) || [])[1];
    if (!doi) {
      const a = ARXIV.exec(t);
      if (!a) throw new Error('Not a DOI or arXiv id');
      doi = `10.48550/arXiv.${a[1]}`;
    }
    doi = doi.replace(/[.,;]+$/, '');
    const resp = await fetch(`https://doi.org/${doi}`, { headers: { Accept: 'application/x-bibtex' } });
    if (!resp.ok) throw new Error(resp.status === 404 ? `Nothing found for ${doi}` : `Lookup failed (${resp.status})`);
    const bibtex = await resp.text();
    const entries = parse(bibtex);
    if (!entries.length) throw new Error('Could not read the returned BibTeX');
    return entries;
  }

  hx.Bib = { parse, format, key, lookup, isLookup, authorList };
})();

// ── src/html.js ──
// The core of HaTeX: LaTeX in, an HTML string out. It reads no files and
// touches no page; everything it needs is handed in. Finding files (paper.js),
// unzipping (archive.js) and page behaviour (runtime.js) are built on this.
// dist/hatex.core.js has this and nothing above it.
//
// hx.toHTML(source, options) → string
// hx.assemble(source, file, options, find, onProblem) → { source, lines, file, o }
//   find: { get(name) → text, null (there is none) or undefined (not loaded
//   yet), names: list or null, why(name) → what is wrong with it }
(function () {
  'use strict';

  // \input of these is for pdfTeX; no paper ships the file.
  const TEX_OWN = /^glyphtounicode(?:\.tex)?$/;
  const FIGURE_TYPES = ['pdf', 'png', 'jpg', 'jpeg', 'svg', 'webp', 'gif', 'eps', 'ps'];

  // ── \input ──
  const FILE_COMMANDS = new RegExp([
    /\\(input|include|subfile|subfileinclude)(?![a-zA-Z])\s*(?:\{([^{}]*)\}|([^\s{}\\]+))/,
    /\\(import|subimport|includefrom|subincludefrom|inputfrom|subinputfrom)\*?\s*\{([^{}]*)\}\s*\{([^{}]*)\}/,
    /\\(lstinputlisting|verbatiminput|inputminted)\s*(\[[^\]]*\])?\s*(?:\{([^{}]*)\})\s*(?:\{([^{}]*)\})?/,
    /\\(usepackage|RequirePackage)\s*(?:\[[^\]]*\])?\s*\{([^{}]*)\}/,
  ].map(r => r.source).join('|'), 'g');
  // Style files that lay out the page: HaTeX has its own way of doing that.
  const LAYOUT_STYLE = /^(?:neurips|nips|iclr|icml|cvpr|iccv|eccv|wacv|acl|emnlp|naacl|coling|aaai|ijcai|colm|corl|aistats|uai|jmlr|tmlr|interspeech|spconf|icassp|miccai|llncs|splncs|acmart|ieee|conference|natbib|fancyhdr|algorithm|algpseudo|times|subfig|subcaption|booktabs|multirow|hyperref|cleveref|caption|titlesec|geometry|microtype|xcolor|enumitem|tcolorbox|graphicx|ams|math(?:tools|rsfs)|bbm|bm|arxiv|preprint)/i;
  const slash = (p) => p.replace(/\\/g, '/').split('/').reduce((out, part) => {
    if (part === '..' && out.length && out[out.length - 1] !== '..') out.pop();
    else if (part !== '.' && (part || !out.length)) out.push(part);
    return out;
  }, []).join('/');
  const folderOf = (p) => (p || '').replace(/[^/]*$/, '');

  // The definitions in a paper's own style file.
  function definitionsOf(sty) {
    const src = sty.replace(/\r\n?/g, '\n').replace(/\\make@?at(?:letter|other)/g, '');
    const m = hx.mask(src);
    const out = [];
    const group = (i) => {
      while (/\s/.test(m[i] || '')) i++;
      if (m[i] !== '{') return -1;
      for (let depth = 0; i < m.length; i++) {
        if (m[i] === '\\') i++;
        else if (m[i] === '{') depth++;
        else if (m[i] === '}' && --depth === 0) return i + 1;
      }
      return -1;
    };
    const re = /\\(newcommand|renewcommand|providecommand|DeclareRobustCommand|DeclareMathOperator|def|newtheorem|definecolor|colorlet|DeclarePairedDelimiter)\*?(?![a-zA-Z@])/g;
    for (let x; (x = re.exec(m));) {
      let i = re.lastIndex;
      const groups = { definecolor: 3, DeclarePairedDelimiter: 2 }[x[1]] || (x[1] === 'def' ? 1 : 2);
      let n = 0;
      const name = /^\s*\\[a-zA-Z@]+/.exec(m.slice(i));
      if (name) { i += name[0].length; if (x[1] !== 'def') n++; }
      if (x[1] === 'def') i += /^[^{]*/.exec(m.slice(i))[0].length;
      while (n < groups && i > 0) {
        const opt = /^\s*\[[^\]]*\]/.exec(m.slice(i));
        if (opt) { i += opt[0].length; continue; }
        i = group(i); n++;
      }
      if (i < 0) continue;
      const text = src.slice(x.index, i);
      re.lastIndex = i;
      if (!/\\[a-zA-Z]*@/.test(text)) out.push(text.replace(/%[^\n]*\n\s*/g, '').replace(/\n+/g, ' '));
    }
    return out.join(' ');
  }

  // The source with its \input files in place, as pieces that remember where
  // they came from: [{ text, file, line }]. `get(path, from)` gives a file's
  // text, null if there is none, or undefined if it isn't loaded yet.
  function join(source, file, open, get, onCycle) {
    let src = source.replace(/\r\n?/g, '\n');
    if (open.length) {
      const doc = /\\begin\s*\{document\}([\s\S]*?)\\end\s*\{document\}/.exec(hx.mask(src));
      if (doc) { // a \subfile: only its body, on its own lines
        const from = doc.index + doc[0].indexOf('}') + 1;
        src = src.slice(0, from).replace(/[^\n]/g, '') + src.slice(from, doc.index + doc[0].length - doc[0].length + doc[0].lastIndexOf('\\end'));
      }
      const end = /\\endinput(?![a-zA-Z])/.exec(hx.mask(src));
      if (end) src = src.slice(0, end.index);
      src = src.replace(/\s+$/, '');
      // Its last comment must not swallow what follows the \input.
      if (/%.*$/.test(src)) src += '\n';
    }
    const lineAt = (i) => src.slice(0, i).split('\n').length;
    const piece = (from, to) => ({ text: src.slice(from, to), file, line: lineAt(from) });
    const out = [];
    let at = 0;
    const replace = (m, pieces) => {
      out.push(piece(at, m.index), ...pieces);
      at = m.index + m[0].length;
    };
    for (const m of hx.mask(src).matchAll(FILE_COMMANDS)) {
      const line = lineAt(m.index);
      if (m[1] || m[4]) {
        const name = (m[1] ? m[2] || m[3] || '' : `${m[5]}/${m[6]}`).trim().replace(/^"(.*)"$/, '$1');
        if (!name || /[#\\@]/.test(name)) continue; // inside a macro definition
        if (TEX_OWN.test(name)) { replace(m, []); continue; }
        const path = slash(/\.[a-z]{2,5}$/i.test(name) ? name : name + '.tex');
        if (open.includes(path) || (open.length && path === open[0])) { onCycle(path); replace(m, []); continue; }
        const text = get(path, file);
        replace(m, text == null ? [] : join(text, path, [...(open.length ? open : [file]), path], get, onCycle));
      } else if (m[7]) {
        const minted = m[7] === 'inputminted';
        const path = (minted ? m[10] : m[9] || '').trim();
        if (!path || /[#\\]/.test(path)) continue;
        const text = get(slash(path), file);
        if (text == null) { replace(m, []); continue; }
        const [open_, close] = minted ? [`\\begin{minted}{${m[9]}}`, '\\end{minted}']
          : m[7] === 'verbatiminput' ? ['\\begin{verbatim}', '\\end{verbatim}']
            : [`\\begin{lstlisting}${src.slice(m.index, m.index + m[0].length).match(/\[[^\]]*\]/) || ''}`, '\\end{lstlisting}'];
        replace(m, [{ text: `${open_}\n${text.replace(/\s+$/, '')}\n${close}`, file, line, still: true }]);
      } else {
        const own = m[12].split(',').map(n => n.trim()).filter(n => n && !/[#\\]/.test(n) && !LAYOUT_STYLE.test(n));
        const defs = own.map(n => get(n + '.sty', file, true)).filter(Boolean).map(definitionsOf).filter(Boolean);
        if (defs.length) {
          out.push(piece(at, m.index), { text: defs.join(' '), file, line, still: true });
          at = m.index;
        }
      }
    }
    out.push(piece(at, src.length));
    return out;
  }

  // The file and line of each line of the joined source. An \input at the
  // start of a line gives that line to its file, `within` the one it is in.
  function lineMap(pieces) {
    const lines = [];
    let fresh = true, blank = true;
    for (const { text, file, line, still } of pieces) {
      if (!text) continue;
      text.split('\n').forEach((part, i) => {
        if (i || fresh) lines.push({ file, line: still ? line : line + i });
        else if (blank && file !== lines[lines.length - 1].file) lines.push({ file, line, within: lines.pop() });
        blank = (i || fresh || blank) && !part.trim();
      });
      fresh = false;
    }
    return lines;
  }

  // The lines of the main file that each joined line belongs to: text from
  // an \input file counts as the line of the \input.
  // For any other file (`linesOf`) only its own lines count.
  function mainLines(lines, file, main) {
    if (file !== main) return lines.map(l => (l.file === file ? l.line : 0));
    let last = 1;
    return lines.map(l => {
      while (l && l.file !== file) l = l.within;
      return l ? (last = l.line) : last;
    });
  }

  function braced(src, m, i) {
    while (/\s/.test(m[i] || '')) i++;
    if (m[i] === '[') { i = m.indexOf(']', i) + 1; while (/\s/.test(m[i] || '')) i++; }
    if (m[i] !== '{') return '';
    for (let k = i, depth = 0; k < m.length; k++) {
      if (m[k] === '\\') k++;
      else if (m[k] === '{') depth++;
      else if (m[k] === '}' && --depth === 0) return src.slice(i + 1, k);
    }
    return '';
  }
  function argOf(src, names) {
    const m = hx.mask(src);
    const x = new RegExp(`\\\\(?:${names})(?![a-zA-Z])`).exec(m);
    return x ? braced(src, m, x.index + x[0].length) : '';
  }
  // ── The document and the files it names, as one source ──
  function assemble(source, file, options, find, onProblem) {
    const o = Object.assign({}, options);
    const said = new Set();
    const problem = (what, message) => { if (!said.has(what)) { said.add(what); onProblem(what, new Error(message)); } };
    const get = (path, from, quiet) => {
      const near = folderOf(from);
      for (const p of near && !path.startsWith(near) ? [path, slash(near + path)] : [path]) {
        const text = find.get(p);
        if (text !== null) return text;
      }
      if (!quiet) problem(path, `${find.why(path)}; it is left out`);
      return null;
    };
    const pieces = join(source, file, [], get, path => problem(path, 'it includes itself, so it is left out here'));
    const joined = pieces.map(p => p.text).join('');
    // A class that comes with the paper says itself that it is two-column.
    const cls = find.names && /\\documentclass\s*(?:\[[^\]]*\])?\s*\{([^{}]*)\}/.exec(hx.mask(joined));
    const own = cls && find.get(cls[1].trim() + '.cls');
    if (own && /\\LoadClass\s*\[[^\]]*\btwocolumn\b/.test(hx.mask(own))) o.classIsTwoColumn = true;
    bibliography(joined, file, o, find, get, problem);
    return { source: joined, lines: lineMap(pieces), file, o };
  }

  // `bib` and `bbl` may be file names. Without them, the .bib files that
  // the source names are read, or else the paper's .bbl, as arXiv ships it.
  function bibliography(source, file, o, find, get, problem) {
    for (const kind of ['bib', 'bbl']) {
      const given = o[kind];
      if (typeof given === 'string' && new RegExp(`^[^\\n@{}\\\\]+\\.${kind}$`).test(given.trim())) o[kind] = get(given.trim()) || '';
    }
    if (o.bib || o.bbl) return;
    const m = hx.mask(source);
    const wanted = [];
    for (const x of m.matchAll(/\\(?:bibliography|addbibresource)\s*(?:\[[^\]]*\])?\s*\{([^{}]*)\}/g)) {
      for (const name of x[1].split(',').map(s => s.trim()).filter(Boolean)) wanted.push(/\.bib$/i.test(name) ? name : name + '.bib');
    }
    if (!wanted.length) return;
    const usable = (t) => t && t.includes('\\begin{thebibliography}');
    const own = file && file.replace(/\.tex$/i, '') + '.bbl';
    // In an archive looking is free, and the .bbl has the paper's own style.
    if (find.names) {
      const bbls = [own, ...wanted.map(w => w.replace(/bib$/i, 'bbl')), ...find.names.filter(n => /\.bbl$/i.test(n))];
      const bbl = bbls.map(n => n && find.get(n)).find(usable);
      // An older .bbl can lack a paper that was added to the .bib since.
      const bib = wanted.map(path => get(path, file, true)).filter(Boolean).join('\n');
      const has = (text, key) => text.includes(`{${key}`);
      const late = bbl && [...m.matchAll(/\\[a-zA-Z]*cite[a-zA-Z]*\*?\s*(?:\[[^\]]*\]\s*)*\{([^{}]*)\}/g)]
        .some(x => x[1].split(',').map(k => k.trim()).some(k => k && !has(bbl, k) && has(bib, k)));
      if (late) { o.bib = bib; return; }
      if (bbl) { o.bbl = bbl; return; }
    }
    const texts = wanted.map(path => get(path, file, true));
    if (texts.some(Boolean)) o.bib = texts.filter(Boolean).join('\n');
    else if (texts.every(t => t === null) && own) {
      const bbl = get(own, null, true);
      if (bbl === undefined) return;
      if (usable(bbl)) { o.bbl = bbl; return; }
    }
    wanted.forEach((path, i) => { if (texts[i] === null) problem(path, `the bibliography is missing (${find.why(path)})`); });
  }

  // The paper among several .tex files. text: Map of name → text.
  function mainOf(text, said) {
    if (said && text.has(said)) return said;
    if (text.has('main.tex')) return 'main.tex';
    const depth = (n) => n.split('/').length;
    const body = (n) => hx.mask(text.get(n));
    const all = [...text.keys()].filter(n => /\.(?:tex|ltx)$/i.test(n) || !/\./.test(n))
      .sort((a, b) => depth(a) - depth(b) || text.get(b).length - text.get(a).length);
    const whole = all.filter(n => /\\document(?:class|style)\b/.test(body(n)) && /\\begin\s*\{document\}/.test(body(n)));
    // Several documents: not the supplement, the rebuttal or a template's sample.
    return whole.find(n => !/supp|rebuttal|response|template|sample|cover|poster|checklist/i.test(n)) || whole[0] ||
      all.find(n => /\.tex$/i.test(n)) || null;
  }

  // ── Figures ──
  // LaTeX looks for a figure in the folders of \graphicspath and adds the
  // extension itself: the names a path may stand for, best first.
  function figureNames(source) {
    const list = argOf(source, 'graphicspath').match(/\{([^{}]*)\}/g) || [];
    const folders = ['', ...new Set(list.map(g => slash(g.slice(1, -1).trim()).replace(/\/?$/, '/')))];
    return (path) => {
      const plain = path.replace(/[{}"]/g, '').trim();
      const exts = new RegExp(`\\.(?:${FIGURE_TYPES.join('|')})$`, 'i').test(plain) ? [''] : FIGURE_TYPES.map(e => '.' + e);
      return folders.flatMap(f => exts.map(e => slash(f + plain + e)));
    };
  }

  // ── To HTML ──
  // One source, nothing left to look up.
  function convert(source, options) {
    const X = hx.extend;
    const before = hx.current;
    hx.current = options || {};
    try {
      const expanded = hx.expand(source, options);
      try {
        const { source: prepared, info } = X.prepare(expanded, options);
        return X.finish(hx.parseLatex(prepared), info, inline);
      } catch (error) {
        // The document's own layout failed: the text without it.
        hx.report(options, 'the document layout', error);
        return hx.parseLatex(expanded);
      }
    } finally { hx.current = before; }
  }

  // A fragment (a title, an author line) rendered without its paragraph.
  function inline(tex) {
    return hx.parseLatex(tex).trim()
      .replace(/<span class="latex-line"[^>]*><\/span>/g, '')
      .replace(/^<p\b[^>]*>([\s\S]*)<\/p>$/, '$1').trim();
  }

  // An assembled document → HTML. o.sizes: { figure: [width, height] };
  // o.figure(name) → the URL to use for it.
  const unesc = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  function finish({ source, lines, file, o }, has) {
    const to = mainLines(lines, o.linesOf || file, file);
    const names = figureNames(source);
    const sizes = Object.fromEntries(Object.entries(o.sizes || {}).map(([n, size]) => [n.toLowerCase(), size]));
    return convert(source, o)
      .replace(/(<img class="latex-img" src=")([^"]*)"/g, (tag, start, src) => {
        const all = names(unesc(src));
        const size = sizes[(all.find(n => sizes[n.toLowerCase()]) || '').toLowerCase()];
        const name = o.figure && ((has && all.map(has).find(Boolean)) || unesc(src));
        const url = name && o.figure(name);
        return `${url ? `${start}${esc(url)}"` : tag}${size ? ` width="${size[0]}" height="${size[1]}"` : ''}`;
      })
      .replace(/ data-line="(\d+)"/g, (m, n) => (to[n - 1] === 0 ? '' : ` data-line="${to[n - 1] || n}"`));
  }

  // source: LaTeX, or with `files` the name of one of them, or null for the
  // main one. options:
  //   files      { name: text } (or a Map): \input files, .bib, .bbl, .sty, and
  //              tikz/<hash>.svg. Bytes are read as UTF-8 text when needed.
  //   main       the file to start from, when source is null
  //   bib, bbl   the bibliography's text, without files
  //   figure     (name) → URL for a figure; without it the path stays as written
  //   sizes      { figure: [width, height] }
  //   titleBlock false leaves out \maketitle's block
  //   idPrefix   for the same document twice on one page
  //   linesOf    the file that data-line counts in (the main one)
  //   onError    (what, error): something was left out
  function toHTML(source, options) {
    const o = options || {};
    if (!o.files) return convert(source == null ? '' : source, o);
    const files = o.files instanceof Map ? o.files : new Map(Object.entries(o.files));
    const text = (name) => {
      const t = files.get(name);
      return t === undefined ? null : typeof t === 'string' ? t : new TextDecoder().decode(t);
    };
    let low = null;
    const has = (name) => {
      if (files.has(name)) return name;
      low = low || new Map([...files.keys()].map(n => [n.toLowerCase(), n]));
      return low.get(name.toLowerCase()) || null;
    };
    const get = (name) => { const n = has(name); return n === null ? null : text(n); };
    let file = null;
    if (source == null) {
      file = o.main && has(o.main);
      if (!file) file = mainOf(new Map([...files.keys()].filter(n => /\.(?:tex|ltx)$|(?:^|\/)[^.\/]+$/i.test(n)).map(n => [n, text(n)])));
      if (!file) throw hx.fail('no-source', 'HaTeX: there is no .tex file in it');
    } else if (/^[^\n\\{}$%]+\.tex$/i.test(source.trim()) && has(source.trim())) file = has(source.trim());
    const problems = [];
    const got = assemble(file ? text(file) : source, file, o, { get, names: [...files.keys()], why: () => 'not in the paper' }, (...p) => problems.push(p));
    problems.forEach(([what, error]) => hx.report(o, what, error));
    return finish(got, has).replace(/(<div class="latex-tikz" data-tikz-hash="([^"]+)"[^>]*>)<script[\s\S]*?<\/script>/g, (m, open, hash) => {
      const svg = get(`tikz/${hash}.svg`);
      return svg && svg.trim().startsWith('<svg') ? open + svg.trim() : m;
    });
  }

  Object.assign(hx, { toHTML, assemble, finish, inline, mainOf, figureNames, argOf, slash });
})();

// ── src/core.js ──
// What dist/hatex.core.js exports: the converter and nothing else.
(function () {
  'use strict';
  const HaTeX = {
    version: '3.1.3',
    Error: hx.Error,
    toHTML: hx.toHTML,
    // Hand in KaTeX / Prism where they aren't globals.
    use(libs) {
      if (libs && libs.katex) window.katex = libs.katex;
      if (libs && libs.Prism) window.Prism = libs.Prism;
      return HaTeX;
    },
  };
  if (!window.HaTeX) window.HaTeX = HaTeX; // the whole library has all of this too
  if (typeof module === 'object' && module && module.exports) module.exports = HaTeX;
  hx.core = HaTeX;
})();
return hx.core;
}).call(undefined, typeof window !== 'undefined' ? window : globalThis);
export default HaTeX;
export const { toHTML, use } = HaTeX;
