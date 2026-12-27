/*! hatex v3.11.0 — LaTeX to HTML in the browser. MIT License. Built from src/ by scripts/build.mjs. */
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

// ── src/gullet.js ──
// TeX's own macro language, on tokens: \def with delimited arguments, \let,
// \csname, \expandafter, \edef, registers and \numexpr, every \if…, loops and
// groups, and what LaTeX, etoolbox, xparse, ifthen, pgffor, xstring and keyval
// build on them. (In The TeXbook this part of TeX is called the gullet.)
//
// tex.js walks through the paper and calls it where a macro has to be run
// rather than just written out:
//
//   const G = hx.gullet({ macros, envs, flags, toggles, … });
//   G.exec('\\foo', source, at, math) → { text, end }   run it, with its
//       arguments from source.slice(at); what is left is LaTeX without macros
//   G.test('ifnum', source, at)       → { value, end }  the condition alone
//
// A token is a string: "\name", "\," or one character. Macros are
//   { nargs, dflt, body }   \newcommand
//   { params, body }        \def with text between the arguments
//   { list, body }          xparse
//   { prim }                \let to a command that isn't a macro
//   { chr } { reg, v }      \let to a character; a count, length or \toks
(function () {
  'use strict';

  const PT = { pt: 1, bp: 1.00375, mm: 2.84528, cm: 28.45276, in: 72.27, em: 10, ex: 4.30554, pc: 12, sp: 1 / 65536, dd: 1.07, cc: 12.84, mu: 0.55556 };
  // A page of the article class; only tests on lengths ask for these.
  const LENGTHS = { textwidth: 345, linewidth: 345, columnwidth: 345, hsize: 345, paperwidth: 614.295, paperheight: 794.97, textheight: 550, vsize: 550, baselineskip: 12, parindent: 15, parskip: 0, tabcolsep: 6, arraycolsep: 5, fboxsep: 3, fboxrule: 0.4, columnsep: 10, 'p@': 1, 'z@': 0, itemsep: 4, leftmargin: 25, maxdimen: 16383.99999 };
  const NUMBERS = { 'z@': 0, '@ne': 1, 'tw@': 2, 'thr@@': 3, 'sixt@@n': 16, '@cclv': 255, '@cclvi': 256, '@m': 1000, '@M': 10000, '@MM': 20000, 'm@ne': -1, maxdimen: 1073741823 };
  const VERBATIM = /^(?:verbatim|Verbatim|lstlisting|minted)\*?$/;
  const PICTURE = /^(?:tikzpicture|tikzcd|pgfpicture|axis|forest)$/;
  const MATH = /^(?:equation|align|gather|multline|eqnarray|alignat|flalign|displaymath|math)\*?$/;
  // Commands LaTeX itself has: \ifdefined and \providecommand ask.
  const KERNEL = new Set(('textbf textit textsl textsc textsf texttt textrm textup textmd textnormal emph underline bfseries itshape section subsection subsubsection paragraph subparagraph chapter part title author date maketitle ' +
    'begin end item label ref pageref cite caption footnote input include includegraphics documentclass usepackage newcommand renewcommand def let hspace vspace mbox fbox parbox rule alpha beta gamma delta epsilon theta lambda mu pi sigma phi omega ' +
    'sum int frac sqrt left right mathbf mathrm mathcal mathit text par relax hbox vbox centering tiny scriptsize footnotesize small normalsize large Large LARGE huge Huge LaTeX TeX ldots dots cdot times quad qquad hfill vfill newpage clearpage ' +
    'tabcolsep textwidth linewidth columnwidth bibliography url href footnotemark footnotetext space protect appendix abstractname figurename tablename refname thesection thepage hline multicolumn verb S P bar hat vec tilde').split(' '));

  const isWord = (t) => t.length > 1 && t[0] === '\\' && /[a-zA-Z@_]/.test(t[1]) && t !== '\\_';
  const isCs = (t) => t !== undefined && t.length > 1 && t[0] === '\\';
  const NOVALUE = '\\-NoValue-';
  const roman = (n) => hx.packages.countAs('roman', n);

  // Tokens back to source: "\foo" and a letter need a space between them.
  function join(toks) {
    let out = '', word = false;
    for (const t of toks) {
      if (word && /^[a-zA-Z@]/.test(t)) out += ' ';
      out += t === '%' ? '\\%' : t;
      word = isWord(t);
    }
    return word && toks[toks.length - 1] === '\\par' ? out + ' ' : out;
  }

  // One token of s from i: [token, next i]. After a control word its spaces go.
  function read(s, i, letters) {
    const c = s[i];
    if (letters === 'expl') {
      if (c === ' ' || c === '\t' || c === '\n') { let k = i; while (/\s/.test(s[k] || '')) k++; return [null, k]; }
      if (c === '~') return [' ', i + 1];
    }
    if (c === '\\') {
      const re = letters === 'expl' ? /[a-zA-Z@_:]+/y : letters ? /[a-zA-Z@]+/y : /[a-zA-Z]+/y;
      re.lastIndex = i + 1;
      const m = re.exec(s);
      if (!m) {
        const ch = s[i + 1];
        if (ch === undefined) return ['\\', i + 1];
        if (/\s/.test(ch)) return ['\\ ', i + 2];
        const p = String.fromCodePoint(s.codePointAt(i + 1));
        return ['\\' + p, i + 1 + p.length];
      }
      let k = re.lastIndex;
      while (s[k] === ' ' || s[k] === '\t') k++;
      if (s[k] === '\n' && !/^\n[ \t]*(?:\n|$)/.test(s.slice(k, k + 80))) { k++; while (s[k] === ' ' || s[k] === '\t') k++; }
      return ['\\' + m[0], k];
    }
    if (c === '%') {
      let k = s.indexOf('\n', i);
      if (k < 0) return [null, s.length];
      k++;
      while (s[k] === ' ' || s[k] === '\t') k++;
      return [null, k];
    }
    if (c === '\n' || c === ' ' || c === '\t') {
      let k = i, n = 0;
      while (/\s/.test(s[k] || '')) { if (s[k] === '\n') n++; k++; }
      return [n > 1 ? '\\par' : ' ', k];
    }
    const p = String.fromCodePoint(s.codePointAt(i));
    return [p, i + p.length];
  }
  function tokens(s, letters) {
    const out = [];
    for (let i = 0, t; i < s.length;) { [t, i] = read(s, i, letters !== false); if (t !== null) out.push(t); }
    return out;
  }
  const isUrl = (t) => t === '\\url' || t === '\\href' || t === '\\nolinkurl' || t === '\\path';

  // ── pgfmath ── "2*3+max(1,4)" → a number
  function calc(text) {
    const s = text.replace(/\s+/g, '');
    let i = 0, whole = true;
    const FN = { abs: Math.abs, sqrt: Math.sqrt, exp: Math.exp, ln: Math.log, log10: Math.log10, log2: Math.log2, floor: Math.floor, ceil: Math.ceil, round: Math.round, int: Math.trunc, sign: Math.sign,
      sin: (x) => Math.sin(x * Math.PI / 180), cos: (x) => Math.cos(x * Math.PI / 180), tan: (x) => Math.tan(x * Math.PI / 180), asin: (x) => Math.asin(x) * 180 / Math.PI, acos: (x) => Math.acos(x) * 180 / Math.PI, atan: (x) => Math.atan(x) * 180 / Math.PI,
      max: Math.max, min: Math.min, mod: (a, b) => a % b, Mod: (a, b) => ((a % b) + b) % b, div: (a, b) => Math.trunc(a / b), pow: Math.pow, veclen: Math.hypot, divide: (a, b) => a / b, multiply: (a, b) => a * b, add: (a, b) => a + b, subtract: (a, b) => a - b, not: (a) => +!a, isodd: (a) => +(a % 2 !== 0), iseven: (a) => +(a % 2 === 0), ifthenelse: (a, b, c) => (a ? b : c), equal: (a, b) => +(a === b), greater: (a, b) => +(a > b), less: (a, b) => +(a < b) };
    const INT = /^(?:floor|ceil|round|int|sign|div|not|isodd|iseven|equal|greater|less|mod|Mod)$/;
    const eat = (t) => s.startsWith(t, i) && (i += t.length, true);
    function atom() {
      if (eat('-')) return -power();
      if (eat('+')) return power();
      if (eat('!')) return +!power();
      if (eat('(')) { const v = cond(); eat(')'); return v; }
      if (eat('{')) { const v = cond(); eat('}'); return v; }
      const n = /^(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/.exec(s.slice(i));
      if (n) {
        i += n[0].length;
        const u = /^(pt|bp|mm|cm|in|em|ex|pc|sp)(?![a-z])/.exec(s.slice(i));
        if (/[.e]/.test(n[0])) whole = false;
        if (u) { i += 2; return +n[0] * PT[u[1]]; }
        return +n[0];
      }
      const w = /^[a-zA-Z]+\d*/.exec(s.slice(i));
      if (!w) throw new Error(`can't calculate "${text}"`);
      i += w[0].length;
      if (w[0] === 'pi') { whole = false; return Math.PI; }
      if (w[0] === 'e') { whole = false; return Math.E; }
      if (w[0] === 'true') return 1;
      if (w[0] === 'false') return 0;
      const f = FN[w[0]];
      if (!f) throw new Error(`pgfmath has no "${w[0]}" here`);
      const args = [];
      if (eat('(')) { do args.push(cond()); while (eat(',')); eat(')'); }
      whole = INT.test(w[0]);
      return f(...args);
    }
    function power() { let v = atom(); while (eat('^')) v = Math.pow(v, atom()); if (eat('!')) { let f = 1; for (let k = 2; k <= v; k++) f *= k; v = f; } return v; }
    function term() { let v = power(); for (;;) { if (eat('*')) v *= power(); else if (eat('/')) v /= power(); else return v; } }
    function sum() { let v = term(); for (;;) { if (eat('+')) v += term(); else if (eat('-')) v -= term(); else return v; } }
    function rel() { const v = sum(); return eat('==') ? +(v === sum()) : eat('!=') ? +(v !== sum()) : eat('>=') ? +(v >= sum()) : eat('<=') ? +(v <= sum()) : eat('>') ? +(v > sum()) : eat('<') ? +(v < sum()) : v; }
    function both() { let v = rel(); for (;;) { if (eat('&&')) { const w = rel(); v = +(v && w); } else if (eat('||')) { const w = rel(); v = +(v || w); } else return v; } }
    function cond() { const v = both(); if (!eat('?')) return v; const a = cond(); eat(':'); const b = cond(); return v ? a : b; }
    const only = /^(?:floor|ceil|round|int|sign|div|not|isodd|iseven|equal|greater|less|mod|Mod)\(/.test(s);
    const v = cond();
    return { v, int: only && whole };
  }
  const places = (v, n) => String(+v.toFixed(n));
  // 7 → "7.0", as pgfmath and \the write it.
  const decimal = (v) => { const t = places(v, 5); return /\./.test(t) ? t : t + '.0'; };

  hx.gullet = function (state) {
    const { macros, envs, flags, toggles } = state;
    const counters = Object.create(null), resets = Object.create(null), keys = Object.create(null), boxes = Object.create(null);
    // ── Groups ── what to put back when each closes
    const scopes = [];
    function set(table, key, value, global) {
      if (global) for (const s of scopes) s.saved = s.saved.filter(([t, k]) => t !== table || k !== key);
      else if (scopes.length) scopes[scopes.length - 1].saved.push([table, key, table[key]]);
      table[key] = value;
      if (table === macros) { memo.clear(); if (state.defined) state.defined(key, value); }
    }
    const open = (kind) => { scopes.push({ kind, saved: [], after: [] }); };
    function close(kind) {
      let k = scopes.length - 1;
      while (k >= floor && scopes[k].kind !== kind) k--;
      if (k < floor) return [];
      const after = [];
      while (scopes.length > k) {
        const s = scopes.pop();
        for (let n = s.saved.length - 1; n >= 0; n--) {
          const [t, key, old] = s.saved[n];
          if (old === undefined) delete t[key]; else t[key] = old;
          if (t === macros) { memo.clear(); if (state.restored) state.restored(key, old); }
        }
        after.push(...s.after);
      }
      return after;
    }
    let floor = 0; // groups opened outside this run stay open

    // ── Reading ──
    let stack = [], src = null, last = null, math = 0, ifs = 0, budget = 3e6, letters = false, after = null;
    let prefix = {}, frozen = false; // frozen: this token isn't to be expanded
    function next() {
      while (stack.length) {
        const f = stack[stack.length - 1];
        if (f.i < f.t.length) { last = null; return f.t[f.i++]; }
        stack.pop();
      }
      while (src && src.i < src.s.length) {
        if (--budget < 0) throw new Error('it never ends');
        const at = src.i;
        if (src.url && src.s[at] === '%') { src.i++; return '%'; }
        const [t, i] = read(src.s, at, letters || atWord(src.s, at));
        src.i = i;
        if (t === null) continue;
        // Not as TeX does it, but \makeatletter in an argument is meant.
        if (t === '\\makeatletter') letters = true; else if (t === '\\makeatother') letters = false;
        if (isUrl(t)) { src.url = true; src.deep = 0; }
        else if (src.url) { if (t === '{') src.deep++; else if (t === '}' && --src.deep <= 0 && !/^\s*\{/.test(src.s.slice(i, i + 9))) src.url = false; }
        last = { t, at };
        return t;
      }
      return undefined;
    }
    // \foo@bar without \makeatletter is one name when the paper made it.
    // The rest of an \ExplSyntaxOn … \ExplSyntaxOff: l3 by its own names.
    function expl(key) {
      const m = /^(.+?):(\w*)$/.exec(key);
      if (!m) return false;
      let base = m[1].replace(/_protected|_nopar/g, ''), sig = m[2];
      const V = (t) => { const d = isCs(t[0]) && macros[t[0].slice(1)]; return d ? (d.reg ? [...String(d.v)] : bodyOf(d).slice()) : t; };
      // The arguments, each as its letter says.
      const take = (n = sig.replace(/[TFpw]/g, '').length) => Array.from({ length: n }, (x, k) => { const c = sig[k], a = c === 'c' ? ['\\' + words(arg())] : arg(); return c === 'V' || c === 'o' ? V(a) : c === 'x' || c === 'e' || c === 'f' ? expanded(a) : c === 'v' ? V(['\\' + join(a)]) : a; });
      const branch = (v) => { if (/TF$/.test(sig)) either(v); else { const a = arg(); if (/T$/.test(sig) ? v : !v) push(a); } return true; };
      const at = (t) => t[0].slice(1), glob = /_g(?:set|put|clear|zero|incr|decr|add|sub|concat|remove|pop|reverse)/.test(base);
      base = base.replace(/_g(set|put|clear|zero|incr|decr|add|sub|concat|remove|pop|reverse)/, '_$1');
      const store = (t, toks, more) => set(macros, at(t), { nargs: 0, dflt: null, toks, body: join(toks), g: true, ...more }, glob);
      const count = (t, v) => set(macros, at(t), { reg: 'count', v, g: true }, glob), now = (t) => (macros[at(t)] || {}).v || 0;
      const value2 = (t) => within(t, () => expression(int, true));
      const itemsOf = (t) => (isCs(t[0]) && t.length === 1 ? (macros[at(t)] || {}).items || [] : commas(t));
      const list = (t, items) => store(t, items.flatMap((x, k) => (k ? [',', ...x] : x)), { items });
      const each = (items, f) => { push(items.flatMap((x, k) => fill(f, [x, [...String(k + 1)]]))); return true; };
      if (/^cs_(?:new|set|gset|generate_from_arg_count)$/.test(base)) {
        if (sig[1] === 'p') { const k = sig[0] === 'c' ? words(arg()) : cs(), pat = []; for (let t; (t = next()) !== undefined && t !== '{';) pat.push(t); let toks = group(); if (sig[2] === 'x' || sig[2] === 'e') toks = expanded(toks); const parts = pattern(pat), plain = !parts[0].length && parts.slice(1).every(x => !x.length); set(macros, k, { nargs: parts.length - 1, dflt: null, params: plain ? null : parts, toks, body: join(toks), g: true }, true); } else { const k = sig[0] === 'c' ? words(arg()) : cs(), toks = arg(), n = (/:(\w*)$/.exec(k) || ['', ''])[1].replace(/[TFpw]/g, '').length; set(macros, k, { nargs: n, dflt: null, toks, body: join(toks), g: true }, true); }
        return true;
      }
      if (/^cs_(?:set|gset|new)_eq$/.test(base)) { const [a, b] = take(); letTo(at(a), b[0], true); return true; }
      if (base === 'cs_generate_variant') { take(); return true; }
      if (/^cs_if_exist(?:_p)?$/.test(base)) { const [a] = take(); return branch(meaning(a[0]) !== 'undefined'); }
      const type = /^(tl|str|int|bool|seq|clist|dim|fp|prop|box|coffin|msg|keys|group|exp|use|prg|token|regex|scan|quark|if|else|fi)(?:_(.*))?$/.exec(base);
      if (!type) return false;
      const [, kind, what = ''] = type;
      if (kind === 'group') { if (what === 'begin') open('\\hx'); else push(close('\\hx')); return true; }
      if (kind === 'use') { const a = take(); if (what === 'none' || what === 'none_delimit_by_q_stop') return true; const m2 = /^i+$/.test(what) ? what.length : 0; push(what === '' ? (sig === 'c' ? a[0] : a.flat()) : m2 ? a[m2 - 1] || [] : []); return true; }
      if (kind === 'exp') { if (what === 'args') { const f = next(), a = take(sig.length - 1 < 0 ? 0 : 0); sig = sig.slice(1); const got = take(sig.length); push([f, ...got.flatMap(braces)]); void a; return true; } if (what === 'not') { push(arg()); return true; } return false; }
      if (kind === 'msg' || kind === 'keys' || kind === 'regex' || kind === 'coffin') { take(); if (/[TF]$/.test(sig)) return branch(false); return true; }
      if (kind === 'prg' && /^replicate/.test(what)) { const [n, t] = take(); const v = within(n, () => expression(int, true)), all = []; for (let k = 0; k < Math.min(v, 1e4); k++) all.push(...t); push(all); return true; }
      if (kind === 'tl' || kind === 'str') {
        const has = (a) => (sig[0] === 'N' ? V(a) : a), same = (a, b) => join(a) === join(b);
        if (what === 'new' || /^(?:clear|clear_new)$/.test(what)) { const [t] = take(); store(t, []); return true; }
        if (what === 'const' || what === 'set') { const [t, v] = take(); store(t, v); return true; }
        if (what === 'set_eq') { const [t, v] = take(); store(t, V(v)); return true; }
        if (/^put_(?:left|right)$/.test(what)) { const [t, v] = take(); store(t, what === 'put_left' ? [...v, ...V(t)] : [...V(t), ...v]); return true; }
        if (what === 'use' || what === 'to_str') { const [t] = take(); push(V(t)); return true; }
        if (/^if_empty(?:_p)?$/.test(what)) { const [a] = take(); return branch(!has(a).length); }
        if (/^if_(?:blank|novalue)(?:_p)?$/.test(what)) { const [a] = take(); return branch(what.includes('novalue') ? a[0] === NOVALUE : !trim(a).length); }
        if (/^if_eq(?:_p)?$/.test(what)) { const [a, b] = take(); return branch(sig[0] === 'N' ? same(V(a), V(b)) : same(a, b)); }
        if (/^if_in$/.test(what)) { const [a, b] = take(); return branch(join(has(a)).includes(join(b))); }
        if (/^if_exist(?:_p)?$/.test(what)) { const [a] = take(); return branch(meaning(a[0]) !== 'undefined'); }
        if (what === 'case') { const [a, b] = take(); let hit = null; within(b, () => { while (skipSpaces() !== undefined) { const k = arg(), v = arg(); if (!hit && same(has(a), k)) hit = v; } }); if (/TF$/.test(sig)) { const y = arg(), n = arg(); push([...(hit || []), ...(hit ? y : n)]); } else if (/F$/.test(sig)) { const n = arg(); push(hit || n); } else push(hit || []); return true; }
        if (/^(?:map_inline)$/.test(what)) { const [a, f] = take(); return each(has(a).filter(x => x !== ' ').map(x => [x]), f); }
        if (/^map_function$/.test(what)) { const [a, f] = take(); push(has(a).filter(x => x !== ' ').flatMap(x => [...f, '{', x, '}'])); return true; }
        if (/^(?:count|length)$/.test(what)) { const [a] = take(); push([...String(has(a).filter(x => x !== ' ').length)]); return true; }
        if (/^trim_spaces$/.test(what)) { const [a] = take(); push(trim(a)); return true; }
        if (/^(?:upper_case|uppercase|lower_case|lowercase)$/.test(what)) { const [a] = take(); push(a.map(t => (isCs(t) ? t : /^up/.test(what) ? t.toUpperCase() : t.toLowerCase()))); return true; }
        if (/^replace_(?:all|once)$/.test(what)) { const [t, a, b] = take(), v = V(t), o = []; let once = false; for (let k = 0; k < v.length;) { if (a.length && !once && a.every((x, n) => v[k + n] === x)) { o.push(...b); k += a.length; once = what === 'replace_once'; } else o.push(v[k++]); } store(t, o); return true; }
        if (what === 'range') { const [a, b, c] = take(); push(has(a).slice(value2(b) - 1, value2(c) < 0 ? has(a).length + value2(c) + 1 : value2(c))); return true; }
      }
      if (kind === 'int') {
        if (what === 'new' || what === 'zero' || what === 'zero_new') { const [t] = take(); count(t, 0); return true; }
        if (what === 'const' || what === 'set') { const [t, v] = take(); count(t, value2(v)); return true; }
        if (what === 'incr' || what === 'decr') { const [t] = take(); count(t, now(t) + (what === 'incr' ? 1 : -1)); return true; }
        if (what === 'add' || what === 'sub') { const [t, v] = take(); count(t, now(t) + (what === 'add' ? 1 : -1) * value2(v)); return true; }
        if (what === 'use') { const [t] = take(); push([...String(now(t))]); return true; }
        if (what === 'eval' || what === 'to_arabic') { const [v] = take(); push([...String(value2(v))]); return true; }
        const as = { to_roman: 'roman', to_Roman: 'Roman', to_alph: 'alph', to_Alph: 'Alph' }[what];
        if (as) { const [v] = take(); push([...hx.packages.countAs(as, value2(v))]); return true; }
        if (/^compare(?:_p)?$/.test(what)) { if (sig[1] === 'N') { const [a, r, b] = take(); return branch(compare(value2(a), join(r), value2(b))); } const [t] = take(), h = /^([^<>=!]*)(<=|>=|!=|==|=|<|>)([^]*)$/.exec(join(expanded(t))); if (!h) return branch(false); const a = value2(tokens(h[1])), b = value2(tokens(h[3])); return branch({ '<': a < b, '>': a > b, '=': a === b, '==': a === b, '!=': a !== b, '<=': a <= b, '>=': a >= b }[h[2]]); }
        if (/^if_(odd|even)$/.test(what)) { const [v] = take(); return branch((value2(v) % 2 !== 0) === (what === 'if_odd')); }
        if (what === 'step_inline') { const [a, b, c, f] = take(), l = []; const x = value2(a), d = value2(b) || 1, y = value2(c); for (let v = x; (d > 0 ? v <= y : v >= y) && l.length < 1e4; v += d) l.push([...String(v)]); return each(l, f); }
      }
      if (kind === 'fp' && what === 'eval') { const [v] = take(); push([...places(calc(join(expanded(v))).v, 12)]); return true; }
      if (kind === 'fp' && what === 'to_decimal') { const [v] = take(); push([...places(calc(join(expanded(v))).v, 12)]); return true; }
      if (kind === 'bool') {
        if (what === 'new' || what === 'set_false') { const [t] = take(); store(t, ['0']); return true; }
        if (what === 'set_true') { const [t] = take(); store(t, ['1']); return true; }
        if (/^if(?:_p)?$/.test(what)) { const [t] = take(); return branch(join(V(t)) === '1'); }
      }
      if (kind === 'seq' || kind === 'clist') {
        if (/^(?:new|clear|clear_new)$/.test(what)) { const [t] = take(); list(t, []); return true; }
        if (what === 'set_split') { const [t, by, v] = take(); list(t, (by.length ? split(v, by[0]) : v.map(x => [x])).map(trim)); return true; }
        if (what === 'set_from_clist' || (kind === 'clist' && /^(?:set|const)$/.test(what))) { const [t, v] = take(); list(t, itemsOf(v)); return true; }
        if (/^put_(?:left|right)$/.test(what)) { const [t, v] = take(), i = itemsOf(t); list(t, what === 'put_left' ? [v, ...i] : [...i, v]); return true; }
        if (what === 'count') { const [t] = take(); push([...String(itemsOf(t).length)]); return true; }
        if (what === 'item') { const [t, n] = take(), i = itemsOf(t), k = value2(n); push(i[k > 0 ? k - 1 : i.length + k] || []); return true; }
        if (what === 'use') { const a = take(), i = itemsOf(a[0]); push(i.flatMap((x, k) => (!k ? x : [...(a.length < 3 ? a[1] || [] : k === i.length - 1 ? (i.length === 2 ? a[1] : a[3]) : a[2]), ...x]))); return true; }
        if (what === 'map_inline' || what === 'indexed_map_inline') { const [t, f] = take(); return each(itemsOf(t), f); }
        if (what === 'map_function') { const [t, f] = take(); push(itemsOf(t).flatMap(x => [...f, ...braces(x)])); return true; }
        if (/^if_empty$/.test(what)) { const [t] = take(); return branch(!itemsOf(t).length); }
        if (/^if_in$/.test(what)) { const [t, v] = take(); return branch(itemsOf(t).some(x => join(x) === join(v))); }
      }
      // What isn't here takes its arguments with it.
      take();
      if (/[TF]$/.test(sig)) return branch(false);
      return true;
    }
    function atWord(s, i) { if (s[i] !== '\\') return false; const m = /^\\([a-zA-Z]*@[a-zA-Z@]*)/.exec(s.slice(i, i + 60)); return !!m && m[1] in macros; }
    const push = (t) => { if (t.length) { stack.push({ t, i: 0 }); if ((budget -= t.length) < 0 || stack.length > 60000) throw new Error('it never ends'); } };
    const unread = (t) => { if (t === undefined) return; if (last && last.t === t && !stack.length) { src.i = last.at; last = null; } else push([t]); };
    const peek = () => { const t = next(); unread(t); return t; };
    const skipSpaces = () => { let t; do t = next(); while (t === ' '); unread(t); return t; };

    // What follows "{", up to its "}".
    function group() {
      const out = [];
      for (let depth = 1, t; (t = next()) !== undefined;) {
        if (t === '{') depth++;
        else if (t === '}' && --depth === 0) break;
        out.push(t);
      }
      return out;
    }
    function arg() {
      skipSpaces();
      const t = next();
      return t === undefined ? [] : t === '{' ? group() : t === '}' ? (unread(t), []) : [t];
    }
    // The same where TeX looks for the "{" with macros written out.
    function argx() { let t; do t = xnext(); while (t === ' '); if (t === '{') return group(); unread(t); return arg(); }
    // [ … ], or null
    function optional(l = '[', r = ']') {
      const t = skipSpaces();
      if (t !== l) return null;
      next();
      const out = [];
      for (let depth = 0, n = 0, u; (u = next()) !== undefined;) {
        if (u === '{') depth++; else if (u === '}') depth--;
        else if (!depth && u === r && n-- === 0) break;
        else if (!depth && u === l && l !== r) n++;
        out.push(u);
      }
      return out;
    }
    const star = () => skipSpaces() === '*' && !!next();
    const name = () => { let t = arg(); while (t[0] === ' ') t = t.slice(1); return isCs(t[0]) ? t[0].slice(1) : join(t).trim(); };
    // A bare control sequence, as \def and \let read it.
    const cs = () => { let t; do t = next(); while (t === ' '); if (t === '{') { const g = group(); return isCs(g[0]) ? g[0].slice(1) : ''; } return isCs(t) ? t.slice(1) : ''; };
    const words = (toks) => join(expanded(toks)).trim();

    // f over a list of its own, without touching what is being read.
    function within(toks, f) {
      const was = [stack, src, last];
      stack = [{ t: toks, i: 0 }]; src = null; last = null;
      try { return f(); } finally { [stack, src, last] = was; }
    }
    // As \edef does it: until nothing can be expanded any more.
    let edef = 0;
    function expanded(toks) {
      edef++;
      try {
        return within(toks, () => { const out = []; for (let t; (t = xnext()) !== undefined;) out.push(t); return out; });
      } finally { edef--; }
    }
    // The next token that can't be expanded.
    function xnext() {
      for (let t; (t = next()) !== undefined;) {
        if (frozen) { frozen = false; return t; }
        if (!isCs(t) || !expand1(t)) return t;
      }
      return undefined;
    }

    // ── Macros ──
    const memo = new Map();
    const bodyOf = (d) => d.toks || (d.toks = tokens(d.body || ''));
    function fill(toks, args) {
      const out = [];
      for (let i = 0; i < toks.length; i++) {
        const t = toks[i];
        if (t === '#' && i + 1 < toks.length) {
          const n = toks[++i];
          if (n === '#') out.push('#');
          else if (/^[1-9]$/.test(n)) { const a = args[n - 1]; if (a) for (const x of a) out.push(x); }
          else out.push(t, n);
        } else out.push(t);
      }
      return out;
    }
    // The arguments a macro takes, read from what follows it.
    function argsFor(d) {
      if (d.list) return d.list.map(xarg);
      if (d.until) return [upTo(tokens(d.until))];
      if (d.params) return delimited(d.params);
      const args = [];
      if (d.dflt !== null && d.dflt !== undefined) args.push(optional() || tokens(d.dflt));
      while (args.length < (d.nargs || 0)) args.push(arg());
      return args;
    }
    function upTo(end) {
      const out = [];
      let depth = 0;
      for (let t; (t = next()) !== undefined;) {
        if (t === '}' && !depth) { unread(t); break; }
        out.push(t);
        if (t === '{') depth++; else if (t === '}') depth--;
        else if (!depth && t === end[end.length - 1] && out.length >= end.length && end.every((e, k) => out[out.length - end.length + k] === e)) { out.length -= end.length; break; }
      }
      // {…} around the whole of it goes.
      if (out[0] === '{' && out[out.length - 1] === '}') {
        let d = 0;
        if (out.every((t, k) => { if (t === '{') d++; else if (t === '}') d--; return d > 0 || k === out.length - 1; })) return out.slice(1, -1);
      }
      return out;
    }
    // "(#1,#2)" as [before, after #1, after #2]
    function pattern(toks) {
      const parts = [[]];
      for (let i = 0; i < toks.length; i++) {
        if (toks[i] === '#' && /^\d$/.test(toks[i + 1] || '')) { parts.push([]); i++; }
        else if (toks[i] === '#') parts[parts.length - 1].push('{'); // #{
        else parts[parts.length - 1].push(toks[i]);
      }
      return parts;
    }
    function delimited(parts) {
      for (const p of parts[0]) { const t = next(); if (t !== p) { unread(t); break; } }
      return parts.slice(1).map(end => {
        if (!end.length) return arg();
        if (end.length === 1 && end[0] === '{') { const out = []; for (let t; (t = next()) !== undefined;) { if (t === '{') { unread(t); break; } out.push(t); } return out; }
        return upTo(end);
      });
    }
    function xarg(a) {
      let got;
      if (a.t === 's') { const on = skipSpaces() === a.mark; if (on) next(); return [on ? '\\BooleanTrue' : '\\BooleanFalse']; }
      if (a.t === 'o') got = optional(a.open, a.close) || (a.dflt === '-NoValue-' ? [NOVALUE] : tokens(a.dflt));
      else if (a.t === 'e') { // {^_}: one argument each, in any order; xarg is asked once for each
        if (a.first) { a.first.got = {}; for (let t; a.first.marks.includes(t = skipSpaces()) && !(t in a.first.got);) { next(); a.first.got[t] = arg(); } }
        got = a.group.got[a.mark] || (a.dflt === '-NoValue-' ? [NOVALUE] : tokens(a.dflt));
      } else got = a.t === 'given' ? a.got : arg();
      if (got[0] === NOVALUE) return got;
      for (const p of (a.by || []).slice().reverse()) got = process(p, got);
      return got;
    }
    // >{\SplitList{,}}, >{\SplitArgument{1}{;}}, >{\TrimSpaces}
    function process(p, got) {
      return within(p, () => {
        const how = next();
        if (how === '\\TrimSpaces') return trim(got);
        const n = how === '\\SplitArgument' ? +join(arg()) : 0, by = how === '\\SplitList' || n ? arg() : null;
        if (!by) return got;
        const parts = split(got, by[0]).map(trim);
        if (n) while (parts.length <= n) parts.push([NOVALUE]);
        return parts.flatMap(x => ['{', ...x, '}']);
      });
    }
    const trim = (t) => { let a = 0, b = t.length; while (t[a] === ' ') a++; while (b > a && t[b - 1] === ' ') b--; return t.slice(a, b); };
    function split(toks, by) {
      const out = [[]];
      let depth = 0;
      for (const t of toks) {
        if (t === '{') depth++; else if (t === '}') depth--;
        if (!depth && t === by) out.push([]); else out[out.length - 1].push(t);
      }
      return out;
    }
    const bare = (t) => { t = trim(t); if (t[0] !== '{') return t; let d = 0; for (let k = 0; k < t.length; k++) { if (t[k] === '{') d++; else if (t[k] === '}' && --d === 0) return k === t.length - 1 ? t.slice(1, -1) : t; } return t; };
    // "a, {b,c}, d", the empty ones left out
    const commas = (toks) => split(toks, ',').map(bare).filter(t => t.length);

    // "O{x} m s d()" → what each argument looks like.
    function xparse(spec) {
      const t = trim(typeof spec === 'string' ? tokens(spec) : spec), list = [];
      let by = [];
      const add = (a) => { if (by.length) a.by = by; by = []; list.push(a); };
      within(t, () => {
        const text = () => join(arg());
        for (let c; (c = next()) !== undefined;) {
          if (c === '>') by.push(arg());
          else if (/^[mvb]$/.test(c)) add({ t: c === 'b' ? 'b' : 'm' });
          else if (c === 's') add({ t: 's', mark: '*' });
          else if (c === 't') add({ t: 's', mark: next() });
          else if (c === 'o') add({ t: 'o', open: '[', close: ']', dflt: '-NoValue-' });
          else if (c === 'O') add({ t: 'o', open: '[', close: ']', dflt: text() });
          else if (/^[drDR]$/.test(c)) { const l = next(), r = next(); add({ t: 'o', open: l, close: r, dflt: /[DR]/.test(c) ? text() : '-NoValue-' }); }
          else if (c === 'e' || c === 'E') {
            const marks = arg().filter(x => x !== ' '), dflt = c === 'E' ? within(arg(), () => marks.map(() => join(arg()))) : [], g = { marks, got: {} };
            marks.forEach((mark, k) => add({ t: 'e', mark, group: g, first: k ? null : g, dflt: c === 'E' ? dflt[k] : '-NoValue-' }));
          }
        }
      });
      return list;
    }

    // Does it take more than writing the body out to run this macro?
    function programs(key) {
      if (memo.has(key)) return memo.get(key);
      memo.set(key, false);
      const d = macros[key];
      let yes = false;
      if (d) {
        yes = !!(d.list || d.params || d.until || d.prim || d.chr || d.reg || d.g);
        if (!yes) {
          const used = d.cs || (d.cs = [...new Set((d.body.match(/\\[a-zA-Z@]+/g) || []).map(t => t.slice(1)))]);
          yes = used.some(k => (k in macros ? programs(k) : !SIMPLE.has(k) && (k in EXPAND || k in DO || isIf(k) || /@/.test(k)))) || used.some(k => macros[k] && macros[k].prim);
        }
      }
      memo.set(key, yes);
      return yes;
    }

    // What a token stands for, for \ifx.
    function meaning(t) {
      if (t === undefined) return 'end';
      if (!isCs(t)) return 'char ' + t;
      const k = t.slice(1), d = macros[k];
      if (d) {
        if (d.chr) return 'char ' + d.chr;
        if (d.prim) return meaning1(d.prim);
        if (d.reg) return 'reg ' + k;
        return `macro ${d.nargs || 0}|${d.dflt == null ? '' : d.dflt}|${d.params ? JSON.stringify(d.params) : ''}|${join(bodyOf(d))}`;
      }
      return meaning1(k);
    }
    function meaning1(k) {
      if (k === '@empty' || k === 'empty') return 'macro 0|||';
      if (k === 'bgroup') return 'char {';
      if (k === 'egroup') return 'char }';
      if (k === 'space') return 'macro 0||| ';
      if (k === '@sptoken') return 'char  ';
      return known(k) ? 'prim ' + k : 'undefined';
    }
    const known = (k) => k in macros || k in EXPAND || k in DO || k in flagsIf(k) || KERNEL.has(k) || k in NUMBERS || k in LENGTHS || isIf(k);
    const flagsIf = (k) => (/^if/.test(k) && k.slice(2) in flags ? { [k]: 1 } : {});

    // ── Numbers and lengths ──
    const regOf = (t) => { const d = isCs(t) && macros[t.slice(1)]; return d && d.reg ? d : null; };
    function int() {
      let sign = 1, t;
      for (;;) { t = xnext(); if (t === '-') sign = -sign; else if (t !== '+' && t !== ' ') break; }
      if (t === undefined) return 0;
      if (/^\d$/.test(t)) return sign * digits(t, /^\d$/, 10);
      if (t === '"') return sign * digits('0', /^[0-9A-F]$/, 16);
      if (t === "'") return sign * digits('0', /^[0-7]$/, 8);
      if (t === '`') { const c = next(); if (peek() === ' ') next(); return sign * (isCs(c) ? c[1] : c).codePointAt(0); }
      const r = regOf(t);
      if (r) return sign * (r.reg === 'dimen' ? Math.round(r.v * 65536) : +r.v || 0);
      const k = isCs(t) ? t.slice(1) : '';
      if (k in NUMBERS) return sign * NUMBERS[k];
      if (k === 'value') return sign * (counters[words(arg())] || 0);
      if (k.startsWith('c@')) return sign * (counters[k.slice(2)] || 0);
      if (k === 'numexpr') { const v = expression(int, true); return sign * v; }
      if (k in LENGTHS) return sign * Math.round(LENGTHS[k] * 65536);
      if (k === 'year' || k === 'month' || k === 'day' || k === 'time') { const d = new Date(); return { year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate(), time: d.getHours() * 60 + d.getMinutes() }[k]; }
      unread(t);
      return 0;
    }
    function digits(first, ok, base) {
      let s = first, t;
      while ((t = xnext()) !== undefined && ok.test(t)) s += t;
      if (t !== ' ') unread(t);
      return parseInt(s, base);
    }
    // \numexpr … \relax and \dimexpr
    function expression(value, whole) {
      const look = () => { let t; do t = xnext(); while (t === ' '); return t; };
      const atom = () => { const t = look(); if (t === '(') { const v = sum(); const e = look(); if (e !== ')') unread(e); return v; } unread(t); return value(); };
      const term = () => {
        let v = atom();
        for (;;) {
          const t = look();
          if (t === '*') { const e = look(); if (e === '(') { unread(e); v *= atom0(); } else { unread(e); v *= int(); } } else if (t === '/') { v /= atom0(); if (whole) v = Math.sign(v) * Math.round(Math.abs(v)); } else { unread(t); return v; }
        }
      };
      const atom0 = () => { const t = look(); if (t === '(') { const v = sum0(); const e = look(); if (e !== ')') unread(e); return v; } unread(t); return int(); };
      const sum0 = () => { const was = value; value = int; try { return sum(); } finally { value = was; } };
      const sum = () => { let v = term(); for (;;) { const t = look(); if (t === '+') v += term(); else if (t === '-') v -= term(); else { unread(t); return v; } } };
      const v = sum(), t = look();
      if (t !== '\\relax') unread(t);
      return v;
    }
    const word2 = (list) => { // a unit or keyword, letter by letter
      let t = xnext();
      while (t === ' ') t = xnext();
      if (t === undefined) return '';
      const start = t.toLowerCase();
      const maybe = list.filter(w => w[0] === start);
      if (!maybe.length) { unread(t); return ''; }
      const got = [t];
      let s = start;
      while (!list.includes(s)) {
        const u = xnext();
        if (u === undefined || !maybe.some(w => w.startsWith(s + u.toLowerCase()))) { unread(u); push(got); return ''; }
        got.push(u); s += u.toLowerCase();
      }
      return s;
    };
    const UNITS = Object.keys(PT);
    function dimen(glue) {
      let sign = 1, t;
      for (;;) { t = xnext(); if (t === '-') sign = -sign; else if (t !== '+' && t !== ' ') break; }
      const lengthOf = (u) => {
        const r = regOf(u), k = isCs(u) ? u.slice(1) : '';
        if (r) return r.reg === 'dimen' ? r.v : +r.v / 65536;
        if (k in LENGTHS) return LENGTHS[k];
        if (k === 'dimexpr' || k === 'glueexpr') return expression(() => dimen(), false);
        if (/^(?:wd|ht|dp)$/.test(k)) { const b = boxes[within1()] || []; return k === 'wd' ? widthOf(b) : k === 'ht' ? (b.length ? 7 : 0) : 0; }
        return null;
      };
      let v = lengthOf(t);
      if (v === null) {
        let s = '';
        while (t !== undefined && /^[\d.,]$/.test(t)) { s += t === ',' ? '.' : t; t = xnext(); }
        if (!s) { unread(t); return 0; }
        while (t === ' ') t = xnext();
        const by = lengthOf(t);
        if (by !== null) v = +s * by;
        else {
          unread(t);
          word2(['true']);
          const fil = word2(['filll', 'fill', 'fil']);
          const u = fil ? 'pt' : word2(UNITS);
          v = fil ? 0 : +s * (PT[u] || 1);
        }
      }
      if (peek() === ' ') next();
      if (glue) for (let w; (w = word2(['plus', 'minus']));) dimen();
      return sign * v;
    }
    function within1() { const t = xnext(); if (isCs(t)) return t.slice(1); unread(t); return String(int()); }
    const widthOf = (toks) => toks.filter(t => !isCs(t) && !/[{}$]/.test(t)).length * 5;

    // ── Conditions ──
    const IFS = new Set(['if', 'ifx', 'ifcat', 'ifnum', 'ifdim', 'ifodd', 'ifcase', 'iftrue', 'iffalse', 'ifdefined', 'ifcsname', 'ifmmode', 'ifhmode', 'ifvmode', 'ifinner', 'ifvoid', 'ifhbox', 'ifvbox', 'ifeof', 'iffontchar', 'ifincsname', 'ifpdf', 'ifxetex', 'ifluatex', 'ifPDFTeX', 'ifXeTeX', 'ifLuaTeX', 'if@twocolumn', 'if@twoside', 'ifpdftex', 'if@filesw', 'if@tempswa', 'if@inlabel', 'if@newlist', 'if@noskipsec', 'ifpdfoutput']);
    const isIf = (k) => IFS.has(k) || (/^if/.test(k) && (k.slice(2) in flags || (!(k in EXPAND) && !(k in DO) && state.guess && state.guess(k) !== null)));
    function condition(k) {
      switch (k) {
        case 'iftrue': case 'ifpdf': case 'ifPDFTeX': case 'ifpdftex': case 'ifhmode': return true;
        case 'ifmmode': return math > 0;
        case 'if': { const a = xnext(), b = xnext(), c = (t) => { const m = meaning(t); return isCs(t) ? (m.startsWith('char ') ? m : 'cs') : t; }; return c(a) === c(b); }
        case 'ifcat': { const cat = (t) => { const m = meaning(t); return !m.startsWith('char ') ? 'cs' : /[a-zA-Z]/.test(m[5]) ? 'letter' : /[{}$&#^_~ ]/.test(m[5]) ? m[5] : 'other'; }; return cat(xnext()) === cat(xnext()); }
        case 'ifx': { const a = next(), b = next(); return meaning(a) === meaning(b); }
        case 'ifnum': { const a = int(), r = rel(), b = int(); return compare(a, r, b); }
        case 'ifdim': { const a = dimen(), r = rel(), b = dimen(); return compare(Math.round(a * 1000), r, Math.round(b * 1000)); }
        case 'ifodd': return int() % 2 !== 0;
        case 'ifdefined': return meaning(next()) !== 'undefined';
        case 'ifcsname': return known(csname());
        case 'ifvoid': return !boxes[within1()];
        case 'ifhbox': case 'ifvbox': case 'ifeof': int(); return false;
        default: {
          const f = k.slice(2);
          if (f in flags) return flags[f];
          const g = state.guess ? state.guess(k) : null;
          return !!g;
        }
      }
    }
    const rel = () => { let t; do t = xnext(); while (t === ' '); return t; };
    const compare = (a, r, b) => (r === '<' ? a < b : r === '>' ? a > b : a === b);
    // Past what isn't chosen: the \else, \or or \fi that ends it.
    function skip(or) {
      for (let depth = 0, t; (t = next()) !== undefined;) {
        if (!isWord(t)) continue;
        const k = t.slice(1);
        if (k === 'fi') { if (depth-- === 0) return 'fi'; }
        else if (!depth && (k === 'else' || (or && k === 'or'))) return k;
        else if (isIf(k)) depth++;
      }
      return 'fi';
    }
    function csname() {
      let s = '';
      for (let t; (t = xnext()) !== undefined && t !== '\\endcsname';) s += isCs(t) ? (t === '\\ ' ? ' ' : '') : t;
      return s;
    }
    const either = (yes) => { const a = arg(), b = arg(); push(yes ? a : b); };

    // The test of \ifthenelse and \whiledo.
    function holds(toks) {
      return within(toks, () => {
        const one = () => {
          const t = skipSpaces();
          const k = isCs(t) ? t.slice(1) : '';
          if (k === 'not' || k === 'NOT') { next(); return !one(); }
          if (k === '(') { next(); const v = all(); skipSpaces(); next(); return v; }
          if (k === 'equal') { next(); return words(arg()) === words(arg()); }
          if (k === 'isodd') { next(); return within(arg(), int) % 2 !== 0; }
          if (k === 'boolean') { next(); return truth(words(arg())); }
          if (k === 'toggle') { next(); return !!toggles[words(arg())]; }
          if (k === 'isundefined') { next(); return meaning(arg()[0]) === 'undefined'; }
          if (k === 'isempty') { next(); return !words(arg()); }
          if (k === 'lengthtest') { next(); return within(arg(), () => compare(dimen(), rel(), dimen())); }
          if (t === '{') { next(); return holds(group()); }
          const a = int(), r = rel(), b = int();
          return compare(a, r, b);
        };
        const all = () => {
          let v = one();
          for (;;) {
            const t = skipSpaces();
            if (t === '\\and' || t === '\\AND') { next(); const w = one(); v = v && w; }
            else if (t === '\\or' || t === '\\OR') { next(); const w = one(); v = v || w; }
            else return v;
          }
        };
        return all();
      });
    }
    const truth = (k) => (k in flags ? !!flags[k] : k === 'true' ? true : !!toggles[k]);

    // ── What can be expanded ──
    const TESTS = { // etoolbox and friends: (…){yes}{no}
      ifdef: () => meaning(arg()[0]) !== 'undefined', ifundef: () => { const m = meaning(arg()[0]); return m === 'undefined' || m === 'prim relax'; },
      ifcsdef: () => known(words(arg())), ifcsundef: () => !known(words(arg())), '@ifundefined': () => !known(words(arg())),
      ifdefempty: () => { const d = meaning(arg()[0]); return /^macro 0\|\|\|\s*$/.test(d); }, ifcsempty: () => { const d = macros[words(arg())]; return !d || !bodyOf(d).length; },
      ifdefvoid: () => { const d = meaning(arg()[0]); return d === 'undefined' || /^macro 0\|\|\|\s*$/.test(d); }, ifcsvoid: () => { const d = macros[words(arg())]; return !d || !bodyOf(d).length; },
      ifdefmacro: () => /^macro/.test(meaning(arg()[0])), ifdefstring: () => { const a = arg()[0], b = arg(); return isCs(a) && !!macros[a.slice(1)] && join(bodyOf(macros[a.slice(1)])) === join(b); },
      ifcsstring: () => { const a = macros[words(arg())], b = arg(); return !!a && join(bodyOf(a)) === join(b); }, ifdefequal: () => meaning(arg()[0]) === meaning(arg()[0]), ifdefstrequal: () => meaning(arg()[0]) === meaning(arg()[0]),
      ifstrequal: () => join(arg()) === join(arg()), ifstrempty: () => !arg().length, ifblank: () => !trim(arg()).length, notblank: () => !!trim(arg()).length,
      IfBlankTF: () => !trim(arg()).length, IfStrEq: () => { star(); return words(arg()) === words(arg()); }, ifnumequal: () => value(int) === value(int), ifnumgreater: () => value(int) > value(int), ifnumless: () => value(int) < value(int), ifnumodd: () => value(int) % 2 !== 0,
      ifnumcomp: () => compare(value(int), words(arg()), value(int)), ifdimequal: () => value(dimen) === value(dimen), ifdimgreater: () => value(dimen) > value(dimen), ifdimless: () => value(dimen) < value(dimen), ifdimcomp: () => compare(value(dimen), words(arg()), value(dimen)),
      iftoggle: () => !!toggles[words(arg())], nottoggle: () => !toggles[words(arg())], ifbool: () => truth(words(arg())), notbool: () => !truth(words(arg())),
      ifinlist: () => { const x = join(arg()), l = arg()[0]; return isCs(l) && !!macros[l.slice(1)] && (macros[l.slice(1)].items || []).some(i => join(i) === x); }, xifinlist: () => { const x = words(arg()), l = arg()[0]; return isCs(l) && !!macros[l.slice(1)] && (macros[l.slice(1)].items || []).some(i => join(i) === x); },
      ifthenelse: () => holds(arg()), IfSubStr: () => { star(); return words(arg()).includes(words(arg())); }, IfBeginWith: () => { star(); return words(arg()).startsWith(words(arg())); }, IfEndWith: () => { star(); return words(arg()).endsWith(words(arg())); },
      IfInteger: () => /^[+-]?\d+$/.test(words(arg())), IfDecimal: () => /^[+-]?(?:\d+[.,]?\d*|[.,]\d+)$/.test(words(arg())), IfEq: () => { const a = words(arg()), b = words(arg()); return a === b || (a !== '' && b !== '' && +a === +b); },
      '@ifpackageloaded': () => state.loads(words(arg())), '@ifclassloaded': () => state.isClass(words(arg())), IfPackageLoadedTF: () => state.loads(words(arg())), IfClassLoadedTF: () => state.isClass(words(arg())), '@ifpackagelater': () => { arg(); arg(); return true; }, IfFileExists: () => { arg(); return false; },
      '@ifempty': () => !trim(arg()).length, '@ifnotempty': () => !!trim(arg()).length, isundefined: () => meaning(arg()[0]) === 'undefined', IfFormatAtLeastTF: () => { arg(); return true; },
      if_: () => false,
    };
    const value = (f) => within(arg(), f);
    const chars = (s) => tokens(String(s).replace(/\\/g, '\\textbackslash '));
    const shown = (toks) => { let out = []; toks.forEach((t, k) => { if (isCs(t)) { out.push('\\textbackslash', '{', '}', ...t.slice(1)); if (isWord(t) && k < toks.length - 1) out.push(' '); } else if (t === '#') out.push('\\#', '\\#'); else if (/^[{}$&_%^~]$/.test(t)) out.push(t === '^' ? '\\textasciicircum' : t === '~' ? '\\textasciitilde' : '\\' + t, ...(/[\^~]/.test(t) ? ['{', '}'] : [])); else out.push(t); }); return out; };
    const EXPAND = {
      expandafter() { const a = next(), b = next(); if (b !== undefined && !(isCs(b) && expand1(b))) unread2(b); if (a !== undefined) push([a]); },
      csname() { const k = csname(); push([/^(?:[a-zA-Z@_:]+|[^a-zA-Z])$/.test(k) || k in macros ? '\\' + k : '\\relax']); },
      noexpand() { const t = next(); if (t !== undefined) { unread2(t); frozen = true; } },
      unexpanded() { const g = argx(); push(g.flatMap(t => (isCs(t) && edef ? ['\\noexpand', t] : [t]))); },
      detokenize() { push(shown(argx())); }, string() { const t = next(); push(t === undefined ? [] : shown([t])); }, meaning() { push(chars(meaning(next()))); },
      number() { push([...String(int())]); }, romannumeral() { const n = int(); push(n > 0 ? [...roman(n)] : []); },
      the() {
        let t = next();
        while (isCs(t) && !regOf(t) && expandable(t) && !/^\\(?:numexpr|dimexpr|value)$/.test(t)) { expand1(t); t = next(); }
        const r = regOf(t), k = isCs(t) ? t.slice(1) : '';
        if (r && r.reg === 'toks') push(edef ? r.v.flatMap(x => (isCs(x) ? ['\\noexpand', x] : [x])) : r.v.slice());
        else if (r) push([...(r.reg === 'dimen' ? decimal(r.v) + 'pt' : String(r.v))]);
        else if (k === 'dimexpr' || k === 'glueexpr') { unread(t); push([...decimal(dimen()) + 'pt']); }
        else if (k in LENGTHS && !(k in NUMBERS)) push([...decimal(LENGTHS[k]) + 'pt']);
        else if (k === 'numexpr' || k === 'value' || k.startsWith('c@') || k in NUMBERS || /^(?:year|month|day|time)$/.test(k)) { unread(t); push([...String(int())]); }
      },
      unless() { const t = next(), k = isCs(t) ? t.slice(1) : ''; choose(!condition(k)); },
      else() { if (ifs) { ifs--; skipAll(); } else return false; }, or() { if (ifs) { ifs--; skipAll(); } else return false; }, fi() { if (ifs) ifs--; else return false; },
      '@firstofone': () => push(arg()), '@firstoftwo': () => either(true), '@secondoftwo': () => either(false), '@gobble': () => { arg(); }, '@gobbletwo': () => { arg(); arg(); }, '@gobblefour': () => { arg(); arg(); arg(); arg(); }, '@iden': () => push(arg()),
      '@car': () => { const a = arg(); upTo(['\\@nil']); push(a); }, '@cdr': () => { arg(); push(upTo(['\\@nil'])); },
      '@nameuse': () => use(), csuse: () => use(), '@empty'() {}, empty() {}, expandonce() { const t = next(); const d = isCs(t) && macros[t.slice(1)]; push(d ? bodyOf(d).flatMap(x => (isCs(x) ? ['\\noexpand', x] : [x])) : t === undefined ? [] : [t]); },
      inteval: () => push([...String(value(() => expression(int, true)))]), fpeval: () => push([...places(calc(words(arg())).v, 12)]), dimeval: () => push([...decimal(value(() => expression(() => dimen(), false))) + 'pt']),
      'strip@pt': () => push([...places(dimen(), 5)]), 'rem@pt': () => {}, strcmp: () => cmp(), pdfstrcmp: () => cmp(), ProcessList: () => { const l = arg(), f = arg(); push(within(l, () => { const out = []; while (skipSpaces() !== undefined) out.push(...f, '{', ...arg(), '}'); return out; })); },
    };
    const cmp = () => { const a = words(arg()), b = words(arg()); push([...(a < b ? '-1' : a > b ? '1' : '0')]); };
    const use = () => { const k = words(arg()); if (known(k)) push(['\\' + k]); };
    for (const k in TESTS) EXPAND[k] = () => either(TESTS[k]());
    for (const [k, f] of [['NoValue', (t) => t[0] === NOVALUE], ['Value', (t) => t[0] !== NOVALUE], ['Boolean', (t) => t.includes('\\BooleanTrue')], ['Blank', (t) => !trim(t).length]]) {
      EXPAND[`If${k}TF`] = () => either(f(arg()));
      EXPAND[`If${k}T`] = () => { const y = f(arg()), a = arg(); if (y) push(a); };
      EXPAND[`If${k}F`] = () => { const y = f(arg()), a = arg(); if (!y) push(a); };
    }
    const unread2 = (t) => { if (last && last.t === t && !stack.length) { src.i = last.at; last = null; } else push([t]); };
    const skipAll = () => { let k; do k = skip(true); while (k !== 'fi'); };
    // On with the branch that is chosen.
    function choose(yes) { if (yes) ifs++; else if (skip() === 'else') ifs++; }
    const expandable = (t) => { const k = t.slice(1), d = macros[k]; return d ? !(d.reg || d.prim || d.chr) && !(edef && d.robust) : k in EXPAND || isIf(k); };
    // The numbers of counters are the renderer's, unless a number is wanted now.
    const COUNT = /^(arabic|roman|Roman|alph|Alph|fnsymbol)$/;
    function expand1(t) {
      const k = t.slice(1), d = macros[k];
      if (!d && k.includes(':') && k.length > 2 && expl(k)) return true;
      if (--budget < 0) throw new Error('it never ends');
      if (d) {
        if (d.prim && (d.prim in EXPAND || isIf(d.prim)) && !(d.prim in macros)) return run1(d.prim);
        if (d.reg || d.prim || d.chr || (edef && d.robust)) return false;
        const args = argsFor(d);
        push(fill(bodyOf(d), args));
        return true;
      }
      if (edef) {
        if (COUNT.test(k)) { const a = arg(), c = join(a).trim(); if (c in counters) { push([...hx.packages.countAs(k, counters[c])]); return true; } unread3([t, '{', ...a, '}']); return false; }
        if (/^the[a-zA-Z]+$/.test(k) && k.slice(3) in counters) { push([...theOf(k.slice(3))]); return true; }
        if (k === 'space') { push([' ']); return true; }
        if (k === 'protect') { frozen = true; return true; }
      }
      return run1(k);
    }
    // Leaves t itself to be returned by xnext, and the rest for later.
    const unread3 = (toks) => push(toks.slice(1));
    function run1(k) {
      if (k in EXPAND) return EXPAND[k]() !== false;
      if (k === 'ifcase') {
        let n = int(), which = 'or';
        while (n-- > 0 && which === 'or') which = skip(true);
        if (which !== 'fi') ifs++;
        return true;
      }
      if (isIf(k)) { choose(condition(k)); return true; }
      return false;
    }
    const theOf = (c) => { const w = resets[c]; return (w ? theOf(w) + '.' : '') + (counters[c] === undefined ? '' : counters[c]); };

    // ── What is carried out ── handlers emit through `out`
    let out = [];
    const emit = (...t) => { for (const x of t) out.push(x); };
    const braces = (toks) => ['{', ...toks, '}'];
    function define(key, d, global) {
      if (!key || /^[[\]()\\]$/.test(key)) return; // \def\[#1\]{…}: a display all the same
      if (state.keep(key)) { // the renderer's: how a number or a heading is written
        if (/^the[a-zA-Z]/.test(key)) { const c = key.slice(3); if (c in counters) resets[c] = null; }
        emit('\\renewcommand', '{', '\\' + key, '}', ...(d.nargs ? ['[', String(d.nargs), ']'] : []), ...(d.dflt != null ? ['[', ...tokens(d.dflt), ']'] : []), ...braces(d.toks || tokens(d.body)));
        return;
      }
      if (d.toks && d.body === undefined) d.body = join(d.toks);
      d.g = true; // made here: KaTeX hasn't seen it
      set(macros, key, d, global);
    }
    const taken = () => { const p = prefix; prefix = {}; return p; };
    function def(global, full) {
      const p = taken(), key = cs(), pat = [];
      for (let t; (t = next()) !== undefined && t !== '{';) pat.push(t);
      let toks = group();
      if (full) toks = expandedBody(toks);
      const parts = pattern(pat), plain = !parts[0].length && parts.slice(1).every(x => !x.length);
      if (pat[pat.length - 1] === '#') toks = [...toks, '{'];
      define(key, { nargs: parts.length - 1, dflt: null, params: plain ? null : parts, toks, robust: p.robust }, global || p.global);
      done();
    }
    // In \edef "##" stays for the macro that is made.
    const expandedBody = (toks) => expanded(toks);
    const done = () => { if (after) { const t = after; after = null; push([t]); } };
    function newcommand(kind) {
      star();
      const key = name(), n = optional(), dflt = n && optional(), toks = arg();
      taken();
      if (kind === 'provide' && known(key)) return;
      define(key, { nargs: n ? +join(n) || 0 : 0, dflt: dflt ? join(dflt) : null, toks, robust: kind === 'robust' });
    }
    function document() { // xparse
      const key = name(), list = xparse(arg()), toks = arg();
      define(key, { list, toks, robust: true });
    }
    function letTo(key, t, global) {
      const k = isCs(t) ? t.slice(1) : '';
      if (/^if/.test(key) && (k === 'iftrue' || k === 'iffalse')) { set(flags, key.slice(2), k === 'iftrue', global); return; }
      if (state.keep(key)) return;
      if (t === undefined) return;
      const d = k ? macros[k] : null;
      if (!k) set(macros, key, { chr: t, g: true }, global);
      else if (d) set(macros, key, Object.assign({}, d, { g: true }), global);
      else if (k === key) return;
      else if (/^(?:@?undefined|@undefined)$/.test(k)) { set(macros, key, undefined, global); delete macros[key]; }
      else set(macros, key, { prim: k, body: '', g: true }, global);
    }
    const reg = (kind, v) => () => { const k = cs(); if (k) set(macros, k, { reg: kind, v, g: true }, true); };
    const put = (key, d, v, global) => set(macros, key, Object.assign({}, d, { v }), global);
    // \k=5, \len=3pt, \toks={…}: what the register is given.
    function given(d) {
      let t; do t = next(); while (t === ' ');
      if (t !== '=') unread(t);
      if (d.reg === 'toks') { const u = skipSpaces(); if (regOf(u)) { next(); return regOf(u).v; } return argx(); }
      return d.reg === 'dimen' ? dimen(true) : int();
    }
    function arithmetic(how) {
      const p = taken();
      const t = xnext(), d = regOf(t);
      word2(['by']);
      if (!d && !(isCs(t) && t.slice(1).startsWith('c@'))) { if (isCs(t)) dimen(true); return; }
      const c = d ? null : t.slice(3), was = d ? d.v : counters[c] || 0;
      const n = how === 'advance' ? (d && d.reg === 'dimen' ? dimen(true) : int()) : int();
      const v = how === 'advance' ? was + n : how === 'multiply' ? was * n : d && d.reg === 'dimen' ? was / (n || 1) : Math.trunc(was / (n || 1));
      if (d) put(t.slice(1), d, v, p.global); else counters[c] = v;
      done();
    }
    // Counters: noted here, and left for the renderer to count along.
    function counter(what) {
      const c = words(arg());
      if (what === 'newcounter') {
        const o = optional();
        counters[c] = 0; if (o) resets[c] = join(o).trim();
        emit('\\newcounter', ...braces([...c]), ...(o ? ['[', ...o, ']'] : []));
        return;
      }
      const raw = what === 'setcounter' || what === 'addtocounter' ? arg() : null;
      // \value of a counter only the renderer knows is left to it.
      const theirs = raw && raw.some((t, k) => t === '\\value' && !(join(within(raw.slice(k + 1), arg)).trim() in counters));
      const n = raw ? within(raw, int) : 1;
      if (c in counters) counters[c] = what === 'setcounter' ? n : counters[c] + n;
      for (const k in resets) if (resets[k] === c && what !== 'setcounter' && what !== 'addtocounter') counters[k] = 0;
      emit('\\' + what, ...braces([...c]), ...(raw ? braces(theirs ? raw : [...String(n)]) : []));
    }
    function length(what) {
      const a = arg(), d = regOf(a[0]), b = arg();
      if (!d) { emit('\\' + what, ...braces(a), ...braces(b)); return; }
      const v = /^set?to/.test(what) || what.startsWith('settow') ? (what === 'settowidth' ? widthOf(b) : 7) : within(b, () => dimen(true));
      put(a[0].slice(1), d, what === 'addtolength' ? d.v + v : v);
    }
    let loops = 0;
    function items(toks) { // the list of \foreach, with "..." filled in
      const list = split(toks, ',').map(bare), made = [];
      for (let k = 0; k < list.length; k++) {
        if (join(list[k]) !== '...') { made.push(list[k]); continue; }
        const a = made[made.length - 1], b = list[k + 1], z = made[made.length - 2];
        if (!a || !b) continue;
        const num = (t) => { try { return calc(words(t)).v; } catch (e) { return NaN; } };
        const la = join(a), lb = join(b);
        if (/^[a-zA-Z]$/.test(la) && /^[a-zA-Z]$/.test(lb)) {
          const d = z && /^[a-zA-Z]$/.test(join(z)) ? la.charCodeAt(0) - join(z).charCodeAt(0) : la < lb ? 1 : -1;
          for (let c = la.charCodeAt(0) + d; d && (d > 0 ? c <= lb.charCodeAt(0) : c >= lb.charCodeAt(0)); c += d) made.push([String.fromCharCode(c)]);
        } else {
          const x = num(a), y = num(b), d = z && !Number.isNaN(num(z)) ? x - num(z) : x <= y ? 1 : -1;
          if (Number.isNaN(x + y) || !d) continue;
          for (let v = x + d, n = 0; (d > 0 ? v <= y + 1e-6 : v >= y - 1e-6) && n < 10000; v += d, n++) made.push([...places(v, 5)]);
        }
        k++;
      }
      return made;
    }
    function foreach() {
      const vars = [];
      let t = skipSpaces();
      while (isCs(t)) { next(); vars.push(t); t = skipSpaces(); if (t === '/') { next(); t = skipSpaces(); } else break; }
      const opts = optional();
      const o = opts ? commas(opts).map(x => split(x, '=')).map(([k, ...v]) => [join(k).trim(), v.length ? trim(v.flatMap((y, n) => (n ? ['=', ...y] : y))) : []]) : [];
      skipSpaces(); for (const c of 'in') { const u = next(); if (u !== c) { unread(u); break; } }
      t = skipSpaces();
      let list;
      if (t === '{') { next(); list = group(); if (list.length < 3 && isCs(trim(list)[0]) && macros[trim(list)[0].slice(1)]) list = expanded(list); } else { next(); list = isCs(t) && macros[t.slice(1)] ? expanded([t]) : [t]; }
      const body = skipSpaces() === '{' ? (next(), group()) : skipSpaces() === '\\foreach' ? restOf() : upTo([';']);
      const run = [], keep = [];
      let n = 0, before = null;
      const has = (k) => o.filter(([a]) => a === k).map(([, v]) => v);
      for (const item of items(list)) {
        const parts = split(item, '/').map(trim), lines = [];
        vars.forEach((v, k) => lines.push('\\def', v, ...braces(parts[k] || parts[parts.length - 1])));
        for (const c of has('count')) { const from = c.findIndex((x, k) => x === 'f' && c[k + 1] === 'r'); lines.push('\\def', c[0], ...braces([...String((from > 0 ? +join(c.slice(from + 4)) : 1) + n)])); }
        for (const e of has('evaluate')) { const as = e.findIndex((x, k) => x === 'a' && e[k + 1] === 's'), using = e.findIndex((x, k) => x === 'u' && e[k + 1] === 's' && e[k + 2] === 'i'); lines.push('\\pgfmathsetmacro', as > 0 ? trim(e.slice(as + 2))[0] : e[0], ...braces(using > 0 ? e.slice(using + 5) : [e[0]])); }
        for (const r of has('remember')) { const to = r.find((x, k) => k && isCs(x)), init = join(r).match(/initially\s*([^)]*)\)/); if (to) lines.push('\\def', to, ...braces(before ? before[vars.indexOf(r[0])] || before[0] : init ? tokens(init[1]) : [])); }
        before = vars.map((v, k) => parts[k] || parts[parts.length - 1]);
        run.push(...keep, '\\hx@open', ...lines, ...body, '\\hx@close');
        n++;
      }
      push([...run, '\\hx@endforeach']);
    }
    // \foreach … \foreach … {…}: the inner one is the body.
    function restOf() {
      const got = [next()];
      for (let t; (t = next()) !== undefined;) { if (t === '{') { const g = group(); got.push(...braces(g)); if (!/^\s*in$/.test(join(got.slice(-2 - g.length - 4, -2 - g.length)).slice(-2)) && skipSpaces() !== '{' && got.filter(x => x === '{').length > 1) break; } else got.push(t); }
      return got;
    }
    const each = (list, f) => push(list.flatMap(f));
    const string2 = (f) => () => { star(); const args = []; for (let k = 0; k < f.length; k++) args.push(words(arg())); const o = optional(), v = String(f(...args)); if (o) define(o[0].slice(1), { nargs: 0, dflt: null, toks: tokens(v) }); else push(tokens(v)); };
    const nth = (s, x, n) => { let at = -1; for (let k = 0; k < n; k++) { at = s.indexOf(x, at + 1); if (at < 0) return -1; } return at; };
    const num = (o) => (o ? +words(o) || 1 : 1);
    function change(fix, global) { return () => { const p = taken(), k = cs(), g = arg(); const d = macros[k] || { nargs: 0, dflt: null, toks: [] }; if (d.reg === 'toks') put(k, d, fix(d.v, g), global || p.global); else if (!d.prim && !d.chr) define(k, Object.assign({}, d, { toks: fix(bodyOf(d), g), body: undefined, cs: null }), global || p.global); }; }
    const listAdd = (full, global) => () => { const k = cs(), g = full ? expanded(arg()) : arg(); const d = macros[k] || { nargs: 0, dflt: null, toks: [], items: [] }; if (g.length) define(k, Object.assign({}, d, { items: [...(d.items || []), g], toks: [...bodyOf(d), ...g, '|'], body: undefined }), global); };
    const drop = (n) => () => { star(); optional(); for (let k = 0; k < n; k++) arg(); };
    const DO = {
      def: () => def(false, false), gdef: () => def(true, false), edef: () => def(false, true), xdef: () => def(true, true),
      'protected@edef': () => def(false, true), 'protected@xdef': () => def(true, true),
      long() {}, outer() {}, global() { prefix.global = true; return 'prefix'; }, protected() { prefix.robust = true; return 'prefix'; },
      let() { const p = taken(), k = cs(); let t = next(); if (t === '=') { t = next(); if (t === ' ') t = next(); } else if (t === ' ') { t = next(); if (t === '=') { t = next(); if (t === ' ') t = next(); } } letTo(k, t, p.global); done(); },
      futurelet() { const p = taken(), k = cs(), a = next(), b = next(); if (b !== undefined) unread(b); letTo(k, b, p.global); if (a !== undefined) push([a]); },
      newcommand: () => newcommand(), renewcommand: () => newcommand(), providecommand: () => newcommand('provide'), DeclareRobustCommand: () => newcommand('robust'), newrobustcmd: () => newcommand('robust'), renewrobustcmd: () => newcommand('robust'), providerobustcmd: () => newcommand('provide'),
      NewDocumentCommand: document, RenewDocumentCommand: document, ProvideDocumentCommand: document, DeclareDocumentCommand: document, NewExpandableDocumentCommand: document, RenewExpandableDocumentCommand: document, DeclareExpandableDocumentCommand: document, ProvideExpandableDocumentCommand: document,
      newcommandx: commandx, renewcommandx: commandx, providecommandx: commandx, DeclareRobustCommandx: commandx,
      robustify: drop(1), MakeRobust: drop(1), NewCommandCopy: () => { const a = name(), b = name(); letTo(a, '\\' + b); }, RenewCommandCopy: () => { const a = name(), b = name(); letTo(a, '\\' + b); }, DeclareCommandCopy: () => { const a = name(), b = name(); letTo(a, '\\' + b); },
      '@namedef'() { const p = taken(), k = words(arg()); push(['\\def', '\\' + k]); if (p.global) push(['\\global']); }, csdef() { const k = words(arg()); push(['\\def', '\\' + k]); }, csgdef() { const k = words(arg()); push(['\\gdef', '\\' + k]); }, csedef() { const k = words(arg()); push(['\\edef', '\\' + k]); }, csxdef() { const k = words(arg()); push(['\\xdef', '\\' + k]); },
      cslet() { const k = words(arg()), t = arg()[0]; letTo(k, t); }, letcs() { const k = cs(), t = words(arg()); letTo(k, '\\' + t); }, csletcs() { const k = words(arg()), t = words(arg()); letTo(k, '\\' + t); }, undef() { const k = cs(); set(macros, k, undefined); delete macros[k]; }, csundef() { const k = words(arg()); set(macros, k, undefined); delete macros[k]; },
      newif() { const k = cs(); set(flags, k.replace(/^if/, ''), false, true); },
      newcount: reg('count', 0), newdimen: reg('dimen', 0), newskip: reg('dimen', 0), newmuskip: reg('dimen', 0), newtoks: reg('toks', []), newlength() { const t = arg()[0]; if (isCs(t)) set(macros, t.slice(1), { reg: 'dimen', v: 0, g: true }, true); },
      newbox() { const k = cs(); boxes[k] = null; }, newsavebox() { const t = arg()[0]; if (isCs(t)) boxes[t.slice(1)] = null; }, newwrite: () => cs(), newread: () => cs(), newfam: () => cs(), newlanguage: () => cs(),
      chardef() { const k = cs(); let t; do t = next(); while (t === ' '); if (t !== '=') unread(t); const n = int(); letTo(k, String.fromCodePoint(n)); }, mathchardef() { cs(); let t = next(); if (t !== '=') unread(t); int(); },
      sbox() { const b = arg(); boxes[join(b).replace(/^\\/, '').trim()] = arg(); }, savebox() { const b = arg(); optional(); optional(); boxes[join(b).replace(/^\\/, '').trim()] = arg(); }, usebox() { const b = boxes[join(arg()).replace(/^\\/, '').trim()]; if (b) push(braces(b)); },
      setbox() { const b = within1(); let t; do t = next(); while (t === ' '); if (t !== '=') unread(t); t = next(); if (/^\\[hv](?:box|top)$/.test(t)) { if (word2(['to', 'spread'])) dimen(); boxes[b] = arg(); } }, box: () => useBox(), copy: () => useBox(), unhbox: () => useBox(), unhcopy: () => useBox(), unvbox: () => useBox(), unvcopy: () => useBox(),
      advance: () => arithmetic('advance'), multiply: () => arithmetic('multiply'), divide: () => arithmetic('divide'),
      newcounter: () => counter('newcounter'), setcounter: () => counter('setcounter'), addtocounter: () => counter('addtocounter'), stepcounter: () => counter('stepcounter'), refstepcounter: () => counter('refstepcounter'),
      setlength: () => length('setlength'), addtolength: () => length('addtolength'), settowidth: () => length('settowidth'), settoheight: () => length('settoheight'), settodepth: () => length('settodepth'),
      begingroup() { open('\\begingroup'); emit('\\begingroup'); }, endgroup() { push(close('\\begingroup')); emit('\\endgroup'); }, 'hx@open'() { open('\\hx'); }, 'hx@close'() { push(close('\\hx')); }, 'hx@endforeach'() {},
      breakforeach() { for (let t; (t = next()) !== undefined && t !== '\\hx@endforeach';) if (t === '\\hx@close') { close('\\hx'); } },
      aftergroup() { const t = next(); if (scopes.length) scopes[scopes.length - 1].after.push(t); else push([t]); }, afterassignment() { after = next(); },
      loop() {
        const body = [];
        for (let depth = 0, t; (t = next()) !== undefined;) { if (t === '\\loop') depth++; else if (t === '\\repeat' && depth-- === 0) break; body.push(t); }
        const it = '\\hx@loop' + loops++;
        macros[it.slice(1)] = { nargs: 0, dflt: null, body: '', toks: [...body.flatMap(t => (t === '#' ? ['#', '#'] : [t])), '\\relax', '\\expandafter', it, '\\fi'] };
        push([it]);
      },
      whiledo() { const t = arg(), b = arg(); if (holds(t)) push([...b, '\\whiledo', ...braces(t), ...braces(b)]); },
      '@whilenum'() { const t = upTo(['\\do']), b = arg(); if (within(t, () => condition('ifnum'))) push([...b, '\\@whilenum', ...t, '\\do', ...braces(b)]); },
      '@whilesw'() { const t = next(), u = next(), b = arg(); if (condition(t.slice(1))) push([...b, '\\@whilesw', t, u, ...braces(b)]); },
      forloop() { const o = optional(), c = words(arg()), v = arg(), t = arg(), b = arg(); push(['\\setcounter', ...braces([...c]), ...braces(v), '\\whiledo', ...braces(t), ...braces([...b, '\\addtocounter', ...braces([...c]), ...braces(o || ['1'])])]); },
      multido() { const v = arg(), n = value(int), b = arg(); const vars = commas(v).map(x => split(x, '=')).map(([k, r]) => [trim(k)[0], /^\s*(-?[\d.]+)\+?(-?[\d.]+)/.exec(join(r || []))]); const all = []; for (let k = 0; k < Math.min(n, 5000); k++) { all.push('\\hx@open'); for (const [k2, r] of vars) if (r) all.push('\\def', k2, ...braces([...places(+r[1] + k * +r[2], 5)])); all.push(...b, '\\hx@close'); } push(all); },
      foreach,
      '@for'() { const v = next(); upTo([':', '=']); const l = expandTop(upTo(['\\do'])), b = arg(); each(split(l, ',').map(trim).filter(x => x.length), x => ['\\def', v, ...braces(x), ...b]); },
      '@tfor'() { const v = next(); upTo([':', '=']); const l = upTo(['\\do']), b = arg(); each(l.filter(x => x !== ' '), x => ['\\def', v, ...braces([x]), ...b]); },
      docsvlist() { each(commas(expandTop(arg())), x => ['\\do', ...braces(x)]); }, forcsvlist() { const f = arg(); each(commas(expandTop(arg())), x => [...f, ...braces(x)]); },
      listadd: listAdd(false), listgadd: listAdd(false, true), listeadd: listAdd(true), listxadd: listAdd(true, true),
      dolistloop() { const d = macros[cs()]; if (d) each(d.items || [], x => ['\\do', ...braces(x)]); }, forlistloop() { const f = arg(), d = macros[cs()]; if (d) each(d.items || [], x => [...f, ...braces(x)]); },
      appto: change((a, b) => [...a, ...b]), gappto: change((a, b) => [...a, ...b], true), eappto: change((a, b) => [...a, ...expanded(b)]), xappto: change((a, b) => [...a, ...expanded(b)], true), preto: change((a, b) => [...b, ...a]), gpreto: change((a, b) => [...b, ...a], true),
      'g@addto@macro': change((a, b) => [...a, ...b], true), addto: change((a, b) => [...a, ...b]),
      apptocmd() { const k = cs(), g = arg(); arg(); arg(); const d = macros[k]; if (d && !d.reg && !d.prim) define(k, Object.assign({}, d, { toks: [...bodyOf(d), ...g], body: undefined, cs: null })); else emit('\\apptocmd', '{', '\\' + k, '}', ...braces(g), '{', '}', '{', '}'); },
      pretocmd() { const k = cs(), g = arg(); arg(); arg(); const d = macros[k]; if (d && !d.reg && !d.prim) define(k, Object.assign({}, d, { toks: [...g, ...bodyOf(d)], body: undefined, cs: null })); },
      patchcmd() { optional(); const k = cs(), a = arg(), b = arg(), yes = arg(), no = arg(), d = macros[k]; if (!d || d.reg || d.prim) { push(no); return; } const t = bodyOf(d), at = t.findIndex((x, i) => a.every((y, n) => t[i + n] === y)); if (at < 0) { push(no); return; } define(k, Object.assign({}, d, { toks: [...t.slice(0, at), ...b, ...t.slice(at + a.length)], body: undefined, cs: null })); push(yes); },
      newtoggle() { toggles[words(arg())] = false; }, providetoggle() { const k = words(arg()); if (!(k in toggles)) toggles[k] = false; }, toggletrue() { set(toggles, words(arg()), true); }, togglefalse() { set(toggles, words(arg()), false); }, settoggle() { const k = words(arg()); set(toggles, k, words(arg()) === 'true'); },
      newbool() { set(flags, words(arg()), false, true); }, providebool() { const k = words(arg()); if (!(k in flags)) set(flags, k, false, true); }, newboolean() { set(flags, words(arg()), false, true); }, provideboolean() { const k = words(arg()); if (!(k in flags)) set(flags, k, false, true); },
      booltrue() { set(flags, words(arg()), true); }, boolfalse() { set(flags, words(arg()), false); }, setbool() { const k = words(arg()); set(flags, k, words(arg()) === 'true'); }, setboolean() { const k = words(arg()); set(flags, k, words(arg()).toLowerCase() === 'true'); },
      '@ifnextchar': ifnext, 'kernel@ifnextchar': ifnext, '@ifnextchar@': ifnext, '@ifstar'() { const a = arg(), b = arg(); push(star() ? a : b); },
      '@testopt'() { const a = arg(), b = arg(); push(skipSpaces() === '[' ? a : [...a, '[', ...b, ']']); }, '@dblarg'() { const a = arg(); if (skipSpaces() === '[') push(a); else { const g = arg(); push([...a, '[', ...g, ']', ...braces(g)]); } },
      'define@key'() { const f = words(arg()), k = words(arg()), o = optional(), b = arg(); keys[f + '/' + k] = { dflt: o, body: b }; }, 'define@boolkey'() { const f = words(arg()), o = optional(), k = words(arg()); optional(); arg(); set(flags, (o ? join(o) : `KV@${f}@`) + k, false, true); },
      setkeys() { const f = words(arg()); optional(); each(commas(expandTop(arg())), kv => { const [k, ...v] = split(kv, '='), h = keys[f + '/' + words(k)]; if (!h) return []; const val = v.length ? bare(v.flatMap((y, n) => (n ? ['=', ...y] : y))) : h.dflt || []; return fill(h.body, [val]); }); },
      lowercase() { push(argx().map(t => (isCs(t) ? t : t.toLowerCase()))); }, uppercase() { push(argx().map(t => (isCs(t) ? t : t.toUpperCase()))); },
      pgfmathparse() { macros.pgfmathresult = { nargs: 0, dflt: null, body: maths(arg()), g: true }; memo.clear(); }, pgfmathsetmacro() { const k = name(); define(k, { nargs: 0, dflt: null, body: maths(arg()) }); }, pgfmathtruncatemacro() { const k = name(); define(k, { nargs: 0, dflt: null, body: String(Math.trunc(+maths(arg()))) }); }, pgfmathsetlengthmacro() { const k = name(); define(k, { nargs: 0, dflt: null, body: maths(arg()) + 'pt' }); },
      pgfmathprint() { push(tokens(maths(arg()))); }, pgfmathprintnumber() { optional(); const v = +words(arg()); push(['$', ...(Number.isNaN(v) ? '' : places(v, 2).replace(/\B(?=(\d{3})+(?!\d))/g, (m, a, at, s) => (s.slice(0, at).includes('.') ? '' : ','))).replace(/,/g, '{,}'), '$']); }, pgfmathsetcount() { const t = arg()[0], d = regOf(t); const v = Math.trunc(+maths(arg())); if (d) put(t.slice(1), d, v); },
      pgfmathsetlength() { const t = arg()[0], d = regOf(t); const v = +maths(arg()); if (d) put(t.slice(1), d, v); },
      StrLen: string2((a) => a.length), StrSubstitute: (() => { const f = string2((a, b, c) => a.split(b).join(c)); return () => { const o = optional(); if (o) { const n = num(o), a = words(arg()), b = words(arg()), c = words(arg()), q = optional(); let v = a; for (let k = 0, at = 0; k < n && (at = v.indexOf(b, at)) >= 0; k++) { v = v.slice(0, at) + c + v.slice(at + b.length); at += c.length; } if (q) define(q[0].slice(1), { nargs: 0, dflt: null, toks: tokens(v) }); else push(tokens(v)); } else f(); }; })(), StrDel: string2((a, b) => a.split(b).join('')),
      StrBefore: () => part((s, x, n) => { const at = nth(s, x, n); return at < 0 ? '' : s.slice(0, at); }), StrBehind: () => part((s, x, n) => { const at = nth(s, x, n); return at < 0 ? '' : s.slice(at + x.length); }), StrBetween: string2((s, a, b) => { const x = s.indexOf(a), y = s.indexOf(b, x + a.length); return x < 0 || y < 0 ? '' : s.slice(x + a.length, y); }),
      StrLeft: string2((s, n) => s.slice(0, +n)), StrRight: string2((s, n) => (+n ? s.slice(-n) : '')), StrMid: string2((s, a, b) => s.slice(+a - 1, +b)), StrChar: string2((s, n) => s[+n - 1] || ''), StrGobbleLeft: string2((s, n) => s.slice(+n)), StrGobbleRight: string2((s, n) => s.slice(0, s.length - n)), StrCount: string2((s, x) => s.split(x).length - 1), StrPosition: string2((s, x) => s.indexOf(x) + 1),
      ExplSyntaxOn() { letters = 'expl'; }, ExplSyntaxOff() { letters = false; }, ProvidesExplPackage: drop(4), ProvidesExplFile: drop(4),
      makeatletter() { letters = true; }, makeatother() { letters = false; }, catcode: codes, lccode: codes, uccode: codes, sfcode: codes, mathcode: codes, delcode: codes,
      message: drop(1), typeout: drop(1), PackageWarning: drop(2), PackageWarningNoLine: drop(2), PackageInfo: drop(2), ClassWarning: drop(2), PackageError: drop(3), ClassError: drop(3), errmessage: drop(1), immediate() {}, write() { int(); arg(); }, openout() { within1(); upTo([' ']); }, closeout() { within1(); }, wlog: drop(1), RequirePackageWithOptions: drop(1),
      ignorespaces() { if (skipSpaces() === undefined) emit('\\ignorespaces'); }, unskip() { while (out[out.length - 1] === ' ') out.pop(); if (!out.length) emit('\\unskip'); }, relax() {},
      xspace() { if (!math) emit('\\xspace'); },
      AtBeginDocument: () => push(arg()), AfterEndPreamble: () => push(arg()), AddToHook() { const h = words(arg()); optional(); const g = arg(); if (h === 'begindocument') push(g); },
      begin() { begin(); }, end() { end(); },
    };
    const maths = (toks) => { const { v, int: whole } = calc(join(expanded(toks)).replace(/\\(?:relax|space)/g, '')); return whole ? String(v) : decimal(v); };
    const part = (f) => { star(); const o = optional(), a = words(arg()), b = words(arg()), q = optional(), v = f(a, b, num(o)); if (q) define(q[0].slice(1), { nargs: 0, dflt: null, toks: tokens(v) }); else push(tokens(v)); };
    const useBox = () => { const b = boxes[within1()]; if (b) push(braces(b)); };
    // \list → what it holds, once
    const expandTop = (t) => { const a = trim(t); return a.length === 1 && isCs(a[0]) && macros[a[0].slice(1)] && !macros[a[0].slice(1)].reg ? bodyOf(macros[a[0].slice(1)]).slice() : t; };
    function codes() { int(); let t; do t = next(); while (t === ' '); if (t !== '=') unread(t); int(); }
    function ifnext() { const c = arg()[0], a = arg(), b = arg(), t = skipSpaces(); push(meaning(t) === meaning(c) ? a : b); }
    function commandx() { // xargs: [2][1=A, 2=B, usedefault]
      star();
      const key = name(), n = optional(), o = n && optional(), toks = arg(), opt = {};
      for (const x of o ? commas(o) : []) { const [k, ...v] = split(x, '='), i = parseInt(join(k), 10); if (i) opt[i] = join(v.flatMap((y, m) => (m ? ['=', ...y] : y))); }
      define(key, { list: Array.from({ length: n ? +join(n) || 0 : 0 }, (x, k) => (k + 1 in opt ? { t: 'o', open: '[', close: ']', dflt: opt[k + 1] } : { t: 'm' })), toks });
    }

    // ── Environments ── the paper's own run here; the rest is passed on
    const openEnvs = [];
    function begin() {
      const env = words(arg()), own = envs[env];
      if (!own) {
        emit('\\begin', ...braces([...env]));
        if (PICTURE.test(env) || VERBATIM.test(env)) { // as it is
          for (let depth = 1, t; (t = next()) !== undefined;) {
            if (t === '\\begin' || t === '\\end') { const g = arg(); emit(t, ...braces(g)); if (join(g) === env && (depth += t === '\\begin' ? 1 : -1) === 0) return; } else emit(t);
          }
          return;
        }
        if (MATH.test(env)) math++;
        if (env !== 'document') open(env);
        return;
      }
      open(env);
      const list = own.list || [];
      let body = null;
      const takesBody = own.environ || list.some(a => a.t === 'b');
      const args = own.list ? list.filter(a => a.t !== 'b').map(xarg) : argsFor(own);
      if (takesBody) {
        body = [];
        for (let depth = 1, t; (t = next()) !== undefined;) {
          if (t === '\\begin' || t === '\\end') { const g = arg(); if (join(g).trim() === env && (depth += t === '\\begin' ? 1 : -1) === 0) break; body.push(t, ...braces(g)); } else body.push(t);
        }
        body = trim(body);
        if (own.environ) set(macros, 'BODY', { nargs: 0, dflt: null, toks: body, body: join(body), g: true });
        else args.push(body);
        push(['\\end', ...braces([...env])]);
      }
      openEnvs.push({ env, args });
      push(fill(tokens(own.begin), args));
    }
    function end() {
      const env = words(arg()), own = envs[env];
      if (!own) {
        emit('\\end', ...braces([...env]));
        if (MATH.test(env)) math--;
        push(close(env));
        return;
      }
      const at = openEnvs.map(e => e.env).lastIndexOf(env), args = at < 0 ? [] : openEnvs.splice(at, 1)[0].args;
      push([...fill(tokens(own.end), args), '\\hx@endenv', ...braces([...env])]);
    }
    DO['hx@endenv'] = () => { push(close(join(arg()))); };

    // One token that isn't expandable: carried out, or passed on.
    function execute(t) {
      if (!isCs(t)) {
        if (t === '{') { open('{'); emit(t); } else if (t === '}') { const a = close('{'); emit(t); push(a); }
        else if (t === '$') { if (peek() === '$' && (!math || math === 2)) { next(); emit('$', '$'); math = math ? 0 : 2; } else { emit(t); math = math ? 0 : 1; } }
        else emit(t);
        return;
      }
      let k = t.slice(1);
      const d = macros[k];
      if (d) {
        if (d.reg) { const p = taken(); put(k, d, given(d), p.global); done(); return; }
        if (d.chr) { execute(d.chr); return; }
        if (d.prim) {
          k = d.prim;
          if (!(k in DO)) { emit(/^[a-zA-Z]+$/.test(k) ? '\\hxo' + k : '\\' + k); return; }
        } else { push(fill(bodyOf(d), argsFor(d))); return; }
      }
      if (k in DO) { if (DO[k]() !== 'prefix') prefix = {}; return; }
      const flag = /^(.+?)(true|false)$/.exec(k);
      if (flag && flag[1] in flags) { const p = taken(); set(flags, flag[1], flag[2] === 'true', p.global); return; }
      if (k === '(' || k === '[') math++; else if (k === ')' || k === ']') math = 0;
      if (k === '@') return;
      if ((/@/.test(k) && !/^hx/.test(k)) || /[a-zA-Z][_:]/.test(k)) return; // LaTeX's own business
      emit(t);
    }

    // Commands whose bodies tex.js writes out well by itself.
    const SIMPLE = new Set(['relax', 'begingroup', 'endgroup', 'ignorespaces', 'unskip', 'xspace', 'setcounter', 'addtocounter', 'stepcounter', 'refstepcounter', 'setlength', 'addtolength', 'begin', 'end', 'empty', 'usebox']);

    // `ready` lets tex.js know which commands to hand over by themselves.
    function exec(text, s, at, inMath, every) {
      const was = [stack, src, last, math, ifs, floor, out, prefix, after];
      stack = [{ t: typeof text === 'string' ? tokens(text) : text, i: 0 }];
      src = { s, i: at }; last = null; math = inMath ? 1 : 0; ifs = 0; floor = scopes.length; out = []; prefix = {}; after = null; frozen = false;
      const spent = budget, whole = /^\\(?:unless|if[a-z]+)$/.test(text); // up to its \fi
      budget = Math.min(budget, 1.5e6); // for one call; and 3 million for a paper
      const all = budget;
      try {
        for (;;) {
          while (stack.length && stack[stack.length - 1].i >= stack[stack.length - 1].t.length) stack.pop();
          if (!stack.length && !every && !prefix.global && !prefix.robust && !(whole && ifs)) break;
          const t = next();
          if (t === undefined) break;
          if (!isCs(t) || !expand1(t)) execute(t);
          frozen = false;
        }
        return { text: join(out), end: src.i };
      } finally {
        budget = spent - (all - budget);
        // Groups left open: the text that is passed on opens them again.
        while (scopes.length > floor) { const g = scopes.pop(); if (scopes.length) scopes[scopes.length - 1].saved.push(...g.saved); }
        [stack, src, last, math, ifs, floor, out, prefix, after] = was;
      }
    }
    function test(k, s, at) {
      const was = [stack, src, last, ifs];
      stack = []; src = { s, i: at }; last = null;
      try { const value = k === 'ifcase' ? int() : condition(k); let end = src.i; if (stack.length) { const left = stack.flatMap(f => f.t.slice(f.i)); if (left.length) return null; } return { value, end }; }
      finally { [stack, src, last, ifs] = was; }
    }

    return {
      exec, all: (s) => { letters = 'expl'; try { return exec([], s, 0, false, true); } finally { letters = false; } }, test, set, open, close: (kind) => (floor = 0, join(close(kind))), programs, xparse, isIf, counters, known,
      join, isOpen: (env) => openEnvs.some(e => e.env === env), xpattern: pattern,
      does: (k) => k in DO || k in EXPAND, simple: (k) => SIMPLE.has(k),
      get letters() { return letters; }, set letters(v) { letters = v; },
    };
  };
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
  const KEEP = /^(?:the[a-zA-Z]+|(?:sub)*(?:section|paragraph)|cite[a-z]*|(?:eq|auto|c|C|page)?ref|label|caption|footnote|includegraphics|item|begin|end|maketitle|title|author|date|and|thanks|(?:abstract|ref|bib|figure|table|contents|appendix|algorithm|proof|section|equation)name|arraystretch|baselinestretch|(?:top|bottom|text|floatpage|dbltop)fraction|(?:head|foot)rulewidth|qedsymbol|label(?:item|enum)[iv]+|input|include|bibliography|url|href|algorithmic[a-z]+|bibfont|topfraction|UrlFont|do|par|footnoterule|normalsize|small|footnotesize|\W)$/;
  // Commands the macro engine knows too, that the renderer reads itself.
  const NATIVE = /^(?:begin|end|relax|ignorespaces|unskip|begingroup|endgroup|empty|space)$/;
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

  // \setlength{\tabcolsep}{4pt}, as latex.js wants it: in units of 10pt text.
  const PT = { pt: 1, bp: 1.004, mm: 2.845, cm: 28.45, in: 72.27, em: 10, ex: 4.3, pc: 12, sp: 0 };
  // A length that spaces the list it stands in, for renderList.
  const listLength = (name, v) => (/^(?:itemsep|parsep|topsep|leftmargin)$/.test(name) ? `\\hxlist{${name}=${v.replace(/^[\s=]+/, '').replace(/\s*(?:plus|minus)[^]*$/, '').replace(/[{},]/g, '')}}` : '');
  function tabSep(v) {
    const m = /^\s*(-?[\d.]*)\s*(\\tabcolsep|[a-z]{2})/.exec(v);
    if (!m) return '';
    const n = m[1] === '' ? 1 : parseFloat(m[1]);
    return `\\hxtab{sep}{${Math.max(0, n * (m[2][0] === '\\' ? 6 : PT[m[2]] || 0)).toFixed(2)}}`;
  }

  // Where the formula opened by `mark` ends: \text{$x$} inside it doesn't.
  hx.mathEnd = (s, i, mark) => {
    let first = -1;
    for (let k = i, depth = 0; k < s.length; k++) {
      const c = s[k];
      if (c === '\\') { // and neither does the text column of a cases*
        const x = /^\\(begin|end)\{[dr]?cases\*\}/.exec(s.slice(k, k + 16));
        if (x) { depth += x[1] === 'begin' ? 1 : -1; k += x[0].length - 1; } else k++;
        continue;
      }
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
    const xmath = new Set(); // macros KaTeX doesn't have, or not as they are now
    let steps = 0, size = 0, afterTitle = '';
    const loads = (n) => new RegExp(`\\\\(?:usepackage|RequirePackage)\\s*(?:\\[[^\\]]*\\])?\\s*\\{[^}]*\\b${n.replace(/\W/g, '\\$&')}\\b`).test(src);
    // Conditions the class of the paper would set: not a draft.
    const guess = (k) => (/^if(?:[a-z]*submission|latexml|draft|review|CLASSOPTION[a-z]+|anonymous|arxiv)$/i.test(k) ? /arxiv/i.test(k) : null);
    // Macros that program TeX are run by src/gullet.js, over the same tables.
    const G = hx.gullet({
      macros, envs, flags, toggles, guess, loads,
      isClass: (n) => new RegExp(`\\\\documentclass\\s*(?:\\[[^\\]]*\\])?\\s*\\{${n.replace(/\W/g, '\\$&')}\\}`).test(src),
      keep: (k) => KEEP.test(k),
      defined: (k, d) => { if (d && d.g) xmath.add(k); },
      // Out of a group again: KaTeX may have seen the one that was in it.
      restored: (k) => { xmath.add(k); },
    });
    const broken = (name, error) => hx.report(hx.current, `\\${name}`, error);

    // Same number of lines as before; "%" keeps the break from being a space.
    const even = (made, was) => made + '%\n'.repeat(Math.max(0, lines(was) - lines(made)));

    // Notes a macro. Says whether KaTeX may read the definition too: it takes
    // the last one for the whole paper, so only a macro's first will do.
    function define(name, nargs, dflt, body, renew) {
      if (renew && KEEP.test(name)) return !/\\@startsection(?![a-zA-Z])/.test(body);
      const flatBody = flat(body), was = macros[name];
      if (was && !was.g && was.body === flatBody && was.nargs === nargs) return false;
      const made = { nargs, dflt, body: flatBody };
      const own = /^[a-zA-Z@]+$/.test(name) && new RegExp(`\\\\${name}(?![a-zA-Z@])`).test(flatBody);
      if (own && !/\\(?:if|expandafter|csname)/.test(flatBody)) return true; // it would never end
      const old = (flatBody.match(/\\[a-zA-Z@]+/g) || []).some(t => macros[t.slice(1)] && macros[t.slice(1)].prim);
      const again = seen.has(name) || old;
      seen.add(name);
      G.set(macros, name, made);
      if (again) xmath.add(name);
      return !again;
    }
    const seen = new Set();
    // \renewcommand\section{\@startsection{section}{1}{indent}{above}{below}{style}},
    // as classes write it: the same as titlesec's way of saying it.
    function heading(name, body) {
      const at = body.search(/\\@startsection/), g = [];
      if (at < 0 || !/^(?:sub)*(?:section|paragraph)$/.test(name)) return '';
      for (let e = at + 14, k = 0; k < 6; k++) { const a = argAt(body, e); if (!a) return ''; g.push(a.text.trim()); e = a.end; }
      const len = (t) => t.replace(/^\\z@.*/, '0pt').replace(/\s*\\?@?(?:plus|minus)[^]*$/, '').replace(/\\p@/, 'pt').replace(/^-/, '');
      return `\\titleformat*{\\${name}}{${flat(g[5])}}\\titlespacing*{\\${name}}{${len(g[2])}}{${len(g[3])}}{${/^-/.test(g[4]) ? '0pt' : len(g[4])}}`;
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

    // Those macros inside a formula; KaTeX expands all others itself.
    function formula(t) {
      if (!xmath.size && !Object.keys(flags).length && !programming) return t;
      const re = /\\([a-zA-Z@]+)/g;
      for (let x, n = 0; (x = re.exec(t)) && n < 5000;) {
        const k = x[1];
        const mine = k in macros ? xmath.has(k) || G.programs(k) : /^if/.test(k) && !/^iff$/.test(k) ? G.isIf(k) : k !== 'def' && k !== 'begin' && k !== 'end' && /^(?:foreach|expandafter|csname|number|the|numexpr|stepcounter)$/.test(k);
        if (!mine) continue;
        n++;
        let got;
        if (G.isIf(k) && !(k in macros)) got = conditional(t, x.index, k, re.lastIndex, (u) => u);
        else try { got = G.exec(x[0], t, re.lastIndex, true); } catch (error) { broken(k, error); }
        if (!got) continue;
        const text = got.text + (/\\[a-zA-Z]+$/.test(got.text) && /[a-zA-Z]/.test(t[got.end] || '') ? ' ' : '');
        if (text === x[0]) continue;
        t = t.slice(0, x.index) + (/^[a-zA-Z]/.test(text) && /\\[a-zA-Z]+$/.test(t.slice(0, x.index)) ? ' ' : '') + even(text, t.slice(x.index, got.end)) + t.slice(got.end);
        re.lastIndex = x.index;
      }
      return t;
    }
    // A picture is left to TeX, which gets the definitions the paper shows.
    // Macros made on the way (\edef, \let, \foreach, a second \renewcommand)
    // go into the picture that uses them.
    function picture(t) {
      const defs = [...new Set((t.match(/\\[a-zA-Z]+/g) || []).map(x => x.slice(1)))].filter(k => macros[k] && xmath.has(k) && !G.isIf(k)).map(k => {
        const d = macros[k], body = d.toks ? G.join(d.toks) : d.body;
        return d.prim ? `\\let\\${k}\\${d.prim} ` : d.list || d.params || d.reg || d.chr || d.dflt || /@/.test(body) ? '' : `\\def\\${k}${Array.from({ length: d.nargs || 0 }, (x, n) => '#' + (n + 1)).join('')}{${body}}`;
      }).join('');
      const head = defs && /^\\begin\s*\{tikzpicture\}\s*(?:\[(?:[^\[\]]|\[[^\]]*\])*\])?/.exec(t);
      return head ? head[0] + defs + t.slice(head[0].length) : t;
    }
    // \if… … \else … \fi from `from` on: what is kept of it.
    function conditional(s, from, name, at, inner) {
      let got;
      while (s[at] === ' ' || s[at] === '\t') at++;
      try { got = G.test(name, s, at); } catch (error) { broken(name, error); }
      const b = got && branches(s, got.end);
      if (!b) return null;
      const keep = got.value ? b.yes : b.no;
      return { text: keep ? inner(s.slice(keep[0], keep[1])) : '', keep, end: b.end };
    }
    const programming = /\\(?:numexpr|foreach|csname|loop)(?![a-zA-Z])/.test(src);
    const STOP = /[\\$%{}]/g;
    // An environment whose definition has to be run.
    const runs = (own) => own.list || own.environ || own.runs || (own.runs = ((own.begin + own.end).match(/\\[a-zA-Z@]+/g) || []).some(t => { const k = t.slice(1); return k in macros ? G.programs(k) : /@/.test(k) || G.isIf(k) || (G.does(k) && !G.simple(k)); }));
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
          out += formula(s.slice(i, k)); i = k;
          continue;
        }
        if (c !== '\\') {
          if (c === '{') G.open('{'); else if (c === '}') { const more = G.close('{'); if (more) s = s.slice(0, i + 1) + more + s.slice(i + 1); } // \aftergroup
          STOP.lastIndex = i + 1;
          const n = STOP.exec(s);
          const end = n ? n.index : s.length;
          out += s.slice(i, end); i = end;
          continue;
        }
        let x = /^\\([a-zA-Z@]+|[\s\S])/.exec(s.slice(i, i + 80));
        if (!x) { out += c; i++; continue; }
        // "@" is a letter after \makeatletter, and in names the paper made.
        if (!G.letters && x[1].length > 1 && x[1].includes('@') && !(x[1] in macros)) x = /^\\([a-zA-Z]+|@)/.exec(x[0]);
        const name = x[1], from = i;
        let at = i + x[0].length;
        const copy = (end) => { out += s.slice(from, end); i = end; };
        // A line with nothing left on it is not the blank line that ends a paragraph.
        const bare = (end) => /\n[ \t]*$/.test(out) && /^[ \t]*\n/.test(s.slice(end, end + 200));
        const put = (text, end) => { text = even(text, s.slice(from, end)); out += text; if (!/[^\s%]/.test(text) && (!text || /\n$/.test(text)) && bare(end)) out += '%'; if (/\\[a-zA-Z]+$/.test(out.slice(-40)) && /[a-zA-Z]/.test(s[end] || '')) out += ' '; i = end; };
        // A letter must not join the command before it: \selectfont\ours.
        const glue = (t) => (/^[a-zA-Z]/.test(t) && /\\[a-zA-Z]+$/.test(out) ? `{${t}}` : t);
        const again = (text, end) => put(glue(depth < 24 && steps++ < 50000 && (size += text.length) < 2e7 ? run(text, depth + 1) : text), end);
        // Carried out by the macro engine. What that leaves is gone through
        // once more: \ac, \subfloat and the like are written out here.
        const program = (text, end) => {
          let got;
          try { got = G.exec(text, s, end, false); } catch (error) { broken(name, error); return false; }
          again(got.text, got.end);
          return true;
        };
        if (name.startsWith('hxo')) { copy(at); continue; }
        if (name === 'ExplSyntaxOn') { // all of it is run
          const stop = /\\ExplSyntaxOff(?![a-zA-Z])/.exec(s.slice(at)), end = stop ? at + stop.index + 14 : s.length;
          try { put(G.all(s.slice(at, end)).text, end); } catch (error) { broken(name, error); put('', end); }
          G.letters = false;
          continue;
        }
        if (name === 'makeatletter' || name === 'makeatother') { G.letters = name === 'makeatletter'; put('', at); continue; }

        if (name === '(' || name === '[') {
          const end = s.indexOf(name === '(' ? '\\)' : '\\]', at);
          if (end < 0) copy(at); else put(formula(s.slice(from, end + 2)), end + 2);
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
            if (close >= 0) { const stop = close + env.length + 6; if (MATH.test(env)) put(formula(s.slice(from, stop)), stop); else if (PICTURE.test(env)) put(picture(s.slice(from, stop)), stop); else copy(stop); }
            else {
              const by = Object.keys(macros).find(k => /^[a-zA-Z]+$/.test(k) && macros[k].body && macros[k].body.includes(`\\end{${env}}`) && new RegExp(`\\\\${k}(?![a-zA-Z])`).test(s.slice(g.end)));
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
          if (own && (name === 'begin' ? runs(own) : G.isOpen(env)) && program(`\\${name}{${env}}`, g.end)) continue;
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
          if (env !== 'document') { if (name === 'begin') G.open(env); else G.close(env); }
          if (env === 'document' && name === 'end') { copy(s.length); continue; }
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
          if (name === 'providecommand' && G.known(id)) { put('', body.end); continue; }
          const both = /^[a-zA-Z]+$/.test(id) ? define(id, count ? parseInt(count.text, 10) || 0 : 0, dflt ? dflt.text : null, body.text, name === 'renewcommand' || name === 'providecommand') : !/@/.test(id) || (define(id, count ? parseInt(count.text, 10) || 0 : 0, dflt ? dflt.text : null, body.text), false);
          if (both) copy(body.end); else put(heading(id, body.text), body.end);
          continue;
        }
        if (/^(?:New|Renew|Provide|Declare)(?:Expandable)?DocumentCommand$/.test(name)) {
          const n = argAt(s, at), spec = n && groupAt(s, n.end), body = spec && groupAt(s, spec.end);
          if (!body) { copy(at); continue; }
          const id = n.text.trim().replace(/^\\/, ''), list = G.xparse(spec.text), text = flat(body.text);
          if (!/^[a-zA-Z@]+$/.test(id)) { put('', body.end); continue; }
          if (list.every((a, k) => !a.by && (a.t === 'm' || (!k && a.open === '['))) && !/\\If(?:NoValue|Value|Boolean|Blank)/.test(text)) {
            // the same as a \newcommand, which KaTeX understands
            const dflt = list[0] && list[0].t === 'o' ? list[0].dflt.replace('-NoValue-', '') : null;
            put(define(id, list.length, dflt, text, false) ? `\\newcommand{\\${id}}${list.length ? `[${list.length}]` : ''}${dflt !== null ? `[${dflt}]` : ''}{${text}}` : '', body.end);
          } else { G.set(macros, id, { list, body: text, g: true }); put('', body.end); }
          continue;
        }
        if (/^(?:New|Renew|Provide|Declare)DocumentEnvironment$/.test(name)) {
          const n = groupAt(s, at), spec = n && groupAt(s, n.end), b = spec && groupAt(s, spec.end), e = b && groupAt(s, b.end);
          if (!e) { copy(at); continue; }
          envs[n.text.trim()] = { list: G.xparse(spec.text), begin: flat(b.text), end: flat(e.text) };
          put('', e.end);
          continue;
        }
        // The theorems of thmtools, LLNCS and mdframed, as \newtheorem.
        if (name === 'declaretheorem') {
          const a = optAt(s, at), g = groupAt(s, a ? a.end : at), b = g && !a ? optAt(s, g.end) : null;
          if (!g) { copy(at); continue; }
          const o = (a || b || { text: '' }).text;
          const opt = (k) => { const h = new RegExp(`(?:^|,)\\s*(?:${k})\\s*=\\s*(\\{[^{}]*\\}|[^,]*)`).exec(o); return h ? h[1].replace(/^\{|\}$/g, '').trim() : ''; };
          const plain = /numbered\s*=\s*no|(?:^|,)\s*unnumbered/.test(o), shared = opt('sibling|numberlike|sharenumber|sharecounter'), within = opt('numberwithin|within|parent');
          put(g.text.split(',').map(n => n.trim()).filter(Boolean).map(n =>
            `\\newtheorem${plain ? '*' : ''}{${n}}${shared ? `[${shared}]` : ''}{${opt('name|title') || n[0].toUpperCase() + n.slice(1)}}${within && !shared ? `[${within}]` : ''}`).join(''), (b || g).end);
          continue;
        }
        if (name === 'spnewtheorem' || name === 'newmdtheoremenv') {
          const star = s[at] === '*' ? '*' : '';
          let e = at + star.length;
          const pre = name === 'newmdtheoremenv' ? optAt(s, e) : null;
          const n = groupAt(s, pre ? pre.end : e), shared = n && optAt(s, n.end), title = n && groupAt(s, (shared || n).end);
          if (!title) { copy(at); continue; }
          const within = optAt(s, title.end);
          e = (within || title).end;
          if (name === 'spnewtheorem') for (let k = 0; k < 2; k++) { const g = groupAt(s, e); if (g) e = g.end; }
          put(`\\newtheorem${star}{${n.text}}${shared ? `[${shared.text}]` : ''}{${title.text}}${within ? `[${within.text}]` : ''}`, e);
          continue;
        }
        if (name === 'def') { // the plain kind; others are run
          const h = /^\s*\\([a-zA-Z]+)((?:#\d)*)\s*(?=\{)/.exec(s.slice(at, at + 200));
          const body = h && groupAt(s, at + h[0].length);
          if (body && !(h[1] in macros && macros[h[1]].g)) {
            if (define(h[1], h[2].length / 2, null, body.text, true)) copy(body.end); else put(heading(h[1], body.text), body.end);
            continue;
          }
        }
        if (name === 'NewEnviron' || name === 'RenewEnviron') { // environ: \BODY
          const n = groupAt(s, at), count = n && optAt(s, n.end), dflt = count && optAt(s, count.end), b = n && groupAt(s, (dflt || count || n).end), e = b && optAt(s, b.end);
          if (!b) { copy(at); continue; }
          envs[n.text.trim()] = { nargs: count ? parseInt(count.text, 10) || 0 : 0, dflt: dflt ? dflt.text : null, begin: flat(b.text), end: e ? flat(e.text) : '', environ: true };
          put('', (e || b).end);
          continue;
        }
        if (name === 'newenvironment' || name === 'renewenvironment') {
          if (s[at] === '*') at++;
          const n = groupAt(s, at);
          const count = n && optAt(s, n.end), dflt = count && optAt(s, count.end);
          const b = n && groupAt(s, (dflt || count || n).end), e = b && groupAt(s, b.end);
          if (!e) { copy(at); continue; }
          // A proof of its own making is taken as it is, one on top of amsthm's is not.
          const plain = n.text === 'proof' && /^\s*\\(?:par|noindent)(?![a-zA-Z])/.test(b.text) && !/proof|@/.test(b.text + e.text);
          if (plain || !/^(?:abstract|thebibliography|figure|table|itemize|enumerate|proof)\*?$/.test(n.text)) {
            let begin = flat(b.text), end = flat(e.text);
            // \innerthm … \endinnerthm are \begin and \end of that environment.
            end = end.replace(/\\end([a-zA-Z]{3,})(?![a-zA-Z{])\s*/g, (m, env) => {
              const open = new RegExp(`\\\\${env}(?![a-zA-Z])\\s*`);
              if (!open.test(begin)) return m;
              begin = begin.replace(open, `\\begin{${env}}`);
              return `\\end{${env}}`;
            });
            if (/\\renewcommand\s*\{?\s*\\(?:the[a-zA-Z]+|[a-z]+name)(?![a-zA-Z])/.test(begin)) { begin = `\\begin{hxgroup}${begin}`; end += '\\end{hxgroup}'; }
            envs[n.text.trim()] = { nargs: count ? parseInt(count.text, 10) || 0 : 0, dflt: dflt ? dflt.text : null, begin, end };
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
        const flag = /^([a-zA-Z@]+)(true|false)$/.exec(name);
        if (flag && flag[1] in flags) { G.set(flags, flag[1], flag[2] === 'true'); put('', at); continue; }
        if (/^if/.test(name) && !(name in macros) && G.isIf(name)) {
          if (name === 'ifcase') { if (program('\\ifcase', at)) continue; copy(at); continue; }
          const b = conditional(s, from, name, at, (t) => run(t, depth + 1));
          if (!b) { copy(at); continue; }
          // The lines of what is left out stay, before and after what is kept.
          const blank = (t) => '%\n'.repeat(lines(t));
          out += b.keep ? blank(s.slice(from, b.keep[0])) + b.text + blank(s.slice(b.keep[1], b.end)) : blank(s.slice(from, b.end));
          if (bare(b.end)) out += '%';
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
        if (name === 'xspace') { out += XSPACE; i = at; continue; }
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
          let cap = null, body = null, wide = '';
          if (name === 'subcaptionbox') {
            if (s[at] === '*') at++;
            cap = groupAt(s, at);
            const w = cap && optAt(s, cap.end);
            body = cap && groupAt(s, (w || cap).end);
            if (w && /width/.test(w.text)) wide = w.text;
          } else {
            const a = optAt(s, at), b = a && optAt(s, a.end);
            cap = b || a;
            body = groupAt(s, cap ? cap.end : at);
          }
          if (!body) { copy(at); continue; }
          // A share of the line is the sub-figure's, so what is in it fills it.
          const box = /\\begin\s*\{minipage\}\s*(?:\[[^\]]*\]\s*)*\{\s*([\d.]+\s*\\(?:linewidth|textwidth|columnwidth|hsize))\s*\}/g;
          const boxes = [...body.text.matchAll(box)];
          if (!wide && boxes.length === 1) { wide = boxes[0][1]; body.text = body.text.replace(box, '\\begin{minipage}{\\linewidth}'); }
          const w = wide ? [0, wide] : /\\includegraphics\*?\s*\[[^\]]*?width\s*=\s*([\d.]*\s*\\(?:linewidth|textwidth|columnwidth|hsize))/.exec(body.text);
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
          again(`\\begin{${env}}${env === 'center' ? '' : '[!H!]'}${more}\\end{${env}}`, at);
          continue;
        }
        if (/^(?:acks?|acknowledge?ments?)$/.test(name) && !macros[name]) {
          const g = groupAt(s, at);
          again(`\\section*{Acknowledgments} ${g ? g.text : ''}`, g ? g.end : at);
          continue;
        }
        if (name === 'link') { // AAAI's \link{Code}{https://…}
          const a = groupAt(s, at), b = a && groupAt(s, a.end);
          if (b && /^\s*(?:https?:|www\.)/.test(b.text)) { put(`\\par\\textbf{${a.text}} --- \\url{${b.text.trim()}}\\par `, b.end); continue; }
        }
        if (/^(?:center|left|right)line$/.test(name)) {
          const g = groupAt(s, at), as = { centerline: 'center', leftline: 'flushleft', rightline: 'flushright' }[name];
          if (g) { again(`\\begin{${as}}${g.text}\\end{${as}}`, g.end); continue; }
        }
        // ── Plain TeX's boxes and tables ──
        if (/^(?:hbox|vbox|vtop|raise|lower)$/.test(name)) {
          const dim = /^\s*(to|spread)?\s*(-?[\d.]*\s*(?:true)?\s*(?:pt|in|cm|mm|em|ex|bp|pc|sp|\\[a-zA-Z]+))\s*/.exec(s.slice(at, at + 60));
          if (/box|vtop/.test(name)) {
            const g = dim && dim[1] ? groupAt(s, at + dim[0].length) : name === 'hbox' ? null : groupAt(s, at);
            if (g) {
              const l = /\\h(?:fil+|ss)(?![a-zA-Z])/.test(g.text.trim().slice(0, 8)), r = /\\h(?:fil+|ss)\s*$/.test(g.text);
              const text = g.text.replace(/^\s*\\h(?:fil+|ss)(?![a-zA-Z])|\\h(?:fil+|ss)\s*$/g, '');
              again(name === 'hbox' ? (dim[1] === 'to' ? `\\makebox[${dim[2]}][${l && r ? 'c' : l ? 'r' : 'l'}]{${text}}` : `\\mbox{${text}}`) : `{${g.text}}`, g.end);
              continue;
            }
          } else if (dim && !dim[1]) {
            const box = /^\\[hv]box\s*(?=\{)/.exec(s.slice(at + dim[0].length)), g = box && groupAt(s, at + dim[0].length + box[0].length);
            const by = name === 'raise' ? dim[2] : /^-/.test(dim[2]) ? dim[2].slice(1) : '-' + dim[2];
            if (g) { again(`\\raisebox{${by}}{${g.text}}`, g.end); continue; }
          }
        }
        if (name === 'halign') {
          const to = /^\s*to\s*[\d.]*\s*(?:[a-z]{2}|\\[a-zA-Z]+)\s*/.exec(s.slice(at, at + 60)), g = groupAt(s, at + (to ? to[0].length : 0));
          if (g) {
            const rows = g.text.split(/\\cr(?:cr)?(?![a-zA-Z])/), cols = rows.shift().split('&').map(c => { const [a, b] = c.split('#'); return /\\hfil/.test(a) ? (/\\hfil/.test(b || '') ? 'c' : 'r') : 'l'; });
            again(`\\begin{tabular}{${cols.join('')}}${rows.map(r => r.replace(/\\noalign\s*\{\s*\\hrule[^{}]*\}/g, '\\hline ')).join('\\\\')}\\end{tabular}`, g.end);
            continue;
          }
        }
        if (name === 'verb' || name === 'lstinline') {
          const h = /^\*?(?:\[[^\]]*\])?([^a-zA-Z\s])/.exec(s.slice(at));
          if (h) {
            const end = s.indexOf(h[1] === '{' ? '}' : h[1], at + h[0].length);
            if (end > 0) { copy(end + 1); continue; }
          }
        }
        // \fontsize{8}{10}: the size command next to it.
        if (name === 'fontsize') {
          const a = groupAt(s, at), b = a && groupAt(s, a.end), n = a && parseFloat(a.text);
          if (b && n > 0) {
            const by = n / 10, near = [['tiny', 0.5], ['scriptsize', 0.7], ['footnotesize', 0.8], ['small', 0.9], ['normalsize', 1], ['large', 1.2], ['Large', 1.44], ['LARGE', 1.73], ['huge', 2.07], ['Huge', 2.49]];
            put(`\\${near.reduce((x, y) => (Math.abs(y[1] - by) < Math.abs(x[1] - by) ? y : x))[0]} `, b.end);
            continue;
          }
        }
        // Lengths and page settings carry nothing to show.
        const len = /^(?:tracing[a-z]+|tabcolsep|arraycolsep|parindent|parskip|baselineskip|lineskip|topsep|itemsep|parsep|partopsep|leftmargin|floatsep|textfloatsep|intextsep|dblfloatsep|dbltextfloatsep|abovecaptionskip|belowcaptionskip|abovedisplayskip|belowdisplayskip|abovedisplayshortskip|belowdisplayshortskip|fboxsep|fboxrule|arrayrulewidth|aboverulesep|belowrulesep|cmidrulekern|heavyrulewidth|lightrulewidth|spaceskip|xspaceskip|columnsep|hsize|looseness|tolerance|emergencystretch|hbadness|vbadness|interfootnotelinepenalty|clubpenalty|widowpenalty|hskip|kern|penalty|vskip|jot|hangindent|hangafter|leftskip|rightskip|parfillskip|lineskiplimit|hfuzz|vfuzz|hoffset|voffset|textwidth|textheight|oddsidemargin|evensidemargin|topmargin|headheight|headsep|footskip|marginparwidth|marginparsep|doublerulesep|extrarowheight|belowcaptionskip)$/.test(name) &&
          /^\s*=?\s*(?:-?[\d.]+\s*\\?[a-zA-Z@]*(?:\s*(?:plus|minus)\s*-?[\d.]+\s*[a-z]+)*|\\[a-zA-Z]+)/.exec(s.slice(at));
        if (len) {
          const v = /^[ \t]*=?[ \t]*(?:-?[\d.]+[ \t]*(?:(?:pt|in|cm|mm|em|ex|bp|pc|sp)(?![a-zA-Z])|\\[a-zA-Z]*(?:width|height|skip|sep|size|indent|dimen)(?![a-zA-Z]))?(?:\s*(?:plus|minus)\s*-?[\d.]+\s*(?:pt|in|cm|mm|em|ex|bp|pc|sp|fil+))*|\\[a-zA-Z]*(?:width|height|skip|sep|size|indent|dimen)(?![a-zA-Z]))/.exec(s.slice(at));
          if (v) { put(name === 'hskip' ? ' ' : name === 'vskip' ? `\\vspace{${v[0].replace(/^[\s=]+/, '').replace(/\s*(?:plus|minus)[^]*$/, '')}}` : name === 'tabcolsep' ? tabSep(v[0].replace(/^\s*=?\s*/, '')) : listLength(name, v[0]), at + v[0].length); continue; }
        }
        if (/^(?:setlength|addtolength|settowidth)$/.test(name) && !/^\s*\{?\s*\\([a-zA-Z@]+)/.exec(s.slice(at, at + 80))?.slice(1).some(k => macros[k] && macros[k].reg)) {
          const h = /^\s*(?:\{\s*\\[a-zA-Z@]+\s*\}|\\[a-zA-Z@]+)\s*/.exec(s.slice(at));
          const v = h && groupAt(s, at + h[0].length);
          if (v) { put(name === 'setlength' && /\\tabcolsep(?![a-zA-Z])/.test(h[0]) ? tabSep(v.text) : name === 'setlength' ? listLength(h[0].replace(/[^a-zA-Z]/g, ''), v.text) : '', v.end); continue; }
        }

        if (restated[name]) { again(restated[name], s[at] === '*' ? at + 1 : at); continue; }
        if (name === 'urldef') {
          const h = /^\s*\\([a-zA-Z]+)\s*(?:%[^\n]*\n\s*)?\\url\s*(?:\{([^{}]*)\}|(\S)(.*?)\3)/.exec(s.slice(at, at + 600));
          if (h) { macros[h[1]] = { nargs: 0, dflt: null, body: `\\url{${h[2] || h[4]}}` }; put('', at + h[0].length); continue; }
        }
        if (name === 'includesvg') {
          const o = optAt(s, at), g = groupAt(s, o ? o.end : at);
          if (g) { put(`\\includegraphics${o ? `[${o.text}]` : ''}{${/\.\w{2,4}$/.test(g.text.trim()) ? g.text.trim() : g.text.trim() + '.svg'}}`, g.end); continue; }
        }
        // ── A macro of the paper ──
        const macro = macros[name];
        // TeX drops the spaces after a control word.
        const past = (k) => { const w = /^[ \t]*(?:\n(?![ \t]*(?:\n|$))[ \t]*)?/.exec(s.slice(k, k + 200))[0]; return k + w.length; };
        if (macro) {
          if (G.programs(name)) { if (program(x[0], past(at))) continue; copy(at); continue; }
          const [args, end] = argsOf(s, at, macro);
          again(fill(macro.body, args), end === at ? past(at) : end);
          continue;
        }
        // A command of TeX, LaTeX, etoolbox … that computes something.
        if (!NATIVE.test(name) && (G.does(name) || (/@/.test(name) && name !== '@')) && program(x[0], past(at))) continue;
        copy(at);
      }
      return out;
    }

    function argsOf(s, at, def) {
      const args = [];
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

    const made = run(src, 0);
    // \autoref's words, however they were set.
    const auto = Object.keys(macros).map(k => [/^([a-zA-Z]+)autorefname$/.exec(k), macros[k]]).filter(([k, d]) => k && d && !d.nargs)
      .map(([k, d]) => { const t = d.prim ? (macros[d.prim] || {}).body : d.body || (d.toks || []).join(''); return t && !/[{}]/.test(t) ? `\\hxauto{${k[1]}}{${t}}` : ''; }).join('');
    return settle(auto ? made.replace(/\\begin\s*\{document\}|$/, (m) => m + auto) : made);
  }

  const XSPACE = '\u0006';
  // \xspace: a space, unless punctuation or the end of a group follows.
  const settle = (t) => t.replace(/\u0006+(\s*)([^]?[a-zA-Z]*)/g, (m, sp, next) => (sp || !next || /^(?:[.,'/?;:!~)\]}{-]|\\(?:[ /]|(?:footnote|footnotemark|xspace|space)$))/.test(next) ? '' : ' ') + sp + next)
    .replace(/\\hxo(?!text(?:bf|it|sl|tt|sc|sf)(?![a-zA-Z])|emph(?![a-zA-Z])|underline(?![a-zA-Z]))([a-zA-Z]+)/g, '\\$1');

  hx.expand = (source, options) => {
    try { return expand(source); }
    catch (error) { hx.report(options, 'the macros are not expanded', error); return String(source || ''); }
  };
  hx.groupAt = groupAt;
})();

// ── src/packages.js ──
// What common packages compute before anything is set: colours (xcolor),
// numbers and units (siunitx), chemical formulas (mhchem) and counters.
// Used by the renderer in latex.js. Nothing here knows about HTML.
//
// hx.packages = { colour, modelColour, number, unit, chem, countAs, UNIT }
(function () {
  'use strict';

  // ── xcolor ──
  const BASE = {
    red: [255, 0, 0], green: [0, 255, 0], blue: [0, 0, 255], cyan: [0, 255, 255], magenta: [255, 0, 255], yellow: [255, 255, 0],
    black: [0, 0, 0], white: [255, 255, 255], gray: [128, 128, 128], darkgray: [64, 64, 64], lightgray: [191, 191, 191],
    brown: [191, 128, 64], lime: [191, 255, 0], olive: [128, 128, 0], orange: [255, 128, 0], pink: [255, 191, 191],
    purple: [191, 0, 64], teal: [0, 128, 128], violet: [128, 0, 128],
  };
  const DVIPS = Object.fromEntries(('Apricot FBB982 Aquamarine 00B5BE Bittersweet C04F17 Black 221E1F Blue 2D2F92 BlueGreen 00B3B8 BlueViolet 473992 ' +
    'BrickRed B6321C Brown 792500 BurntOrange F7921D CadetBlue 74729A CarnationPink F282B4 Cerulean 00A2E3 CornflowerBlue 41B0E4 Cyan 00AEEF ' +
    'Dandelion FDBC42 DarkOrchid A4538A Emerald 00A99D ForestGreen 009B55 Fuchsia 8C368C Goldenrod FFDF42 Gray 949698 Green 00A64F ' +
    'GreenYellow DFE674 JungleGreen 00A99A Lavender F49EC4 LimeGreen 8DC73E Magenta EC008C Mahogany A9341F Maroon AF3235 Melon F89E7B ' +
    'MidnightBlue 006795 Mulberry A93C93 NavyBlue 006EB8 OliveGreen 3C8031 Orange F58137 OrangeRed ED135A Orchid AF72B0 Peach F7965A ' +
    'Periwinkle 7977B8 PineGreen 008B72 Plum 92268F ProcessBlue 00B0F0 Purple 99479B RawSienna 974006 Red ED1B23 RedOrange F26035 ' +
    'RedViolet A1246B Rhodamine EF559F RoyalBlue 0071BC RoyalPurple 613F99 RubineRed ED017D Salmon F69289 SeaGreen 3FBC9D Sepia 671800 ' +
    'SkyBlue 46C5DD SpringGreen C6DC67 Tan DA9D76 TealBlue 00AEB3 Thistle D883B7 Turquoise 00B4CE Violet 58429B VioletRed EF58A0 White FFFFFF ' +
    'WildStrawberry EE2967 Yellow FFF200 YellowGreen 98CC70 YellowOrange FAA21A').split(' ').reduce((all, w, i, a) => (i % 2 ? all : [...all, [w, a[i + 1]]]), []));
  const hex = (rgb) => '#' + rgb.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const fromHex = (h) => [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));

  // {model}{value} → [r, g, b], or null.
  function rgbOf(model, value) {
    const text = String(value).trim().replace(/^#/, ''), v = text.split(/[\s,]+/).map(Number);
    if (model.trim() === 'HTML' || /^html$/i.test(model.trim())) return /^[0-9a-f]{6}$/i.test(text) ? fromHex(text) : null;
    if (v.some(Number.isNaN)) return null;
    switch (model.trim()) {
      case 'rgb': return v.length === 3 ? v.map(x => x * 255) : null;
      case 'RGB': return v.length === 3 ? v : null;
      case 'gray': return [v[0] * 255, v[0] * 255, v[0] * 255];
      case 'Gray': return [v[0] * 17, v[0] * 17, v[0] * 17];
      case 'cmy': return v.length === 3 ? v.map(x => (1 - x) * 255) : null;
      case 'cmyk': return v.length === 4 ? v.slice(0, 3).map(x => (1 - Math.min(1, x + v[3])) * 255) : null;
      case 'hsb': case 'HSB': {
        const [h, s, b] = model.trim() === 'HSB' ? v.map(x => x / 240) : v;
        const f = (n) => { const k = (n + h * 6) % 6; return (b - b * s * Math.max(0, Math.min(k, 4 - k, 1))) * 255; };
        return [f(5), f(3), f(1)];
      }
      default: return null;
    }
  }
  const modelColour = (model, value) => { const c = rgbOf(model, value); return c && hex(c); };

  // An xcolor expression, "red!60!black", as CSS. own: the paper's colours.
  function colour(text, model, own) {
    text = String(text || '').trim();
    if (model) return modelColour(model, text) || 'inherit';
    const known = (n) => {
      n = n.trim();
      if (own && own[n]) return /^#[0-9a-f]{6}$/i.test(own[n]) ? fromHex(own[n].slice(1)) : own[n];
      return BASE[n] || (DVIPS[n] && fromHex(DVIPS[n])) || (/^[a-zA-Z]+$/.test(n) ? n : null);
    };
    const parts = text.replace(/^-/, '').split('!');
    let now = known(parts[0]);
    if (!now) return 'inherit';
    for (let i = 1; i < parts.length; i += 2) {
      const share = parseFloat(parts[i]);
      if (Number.isNaN(share)) break;
      const other = parts[i + 1] ? known(parts[i + 1]) : BASE.white;
      if (!other) break;
      if (Array.isArray(now) && Array.isArray(other)) now = now.map((v, k) => (v * share + other[k] * (100 - share)) / 100);
      else now = `color-mix(in srgb, ${Array.isArray(now) ? hex(now) : now} ${share}%, ${Array.isArray(other) ? hex(other) : other})`;
    }
    return Array.isArray(now) ? hex(now) : now;
  }

  // ── siunitx ── as a formula: "3\,\mathrm{km}\,\mathrm{s}^{-1}"
  const PREFIX = { yocto: 'y', zepto: 'z', atto: 'a', femto: 'f', pico: 'p', nano: 'n', micro: 'µ', milli: 'm', centi: 'c', deci: 'd', deca: 'da', hecto: 'h',
    kilo: 'k', mega: 'M', giga: 'G', tera: 'T', peta: 'P', exa: 'E', zetta: 'Z', yotta: 'Y', kibi: 'Ki', mebi: 'Mi', gibi: 'Gi', tebi: 'Ti' };
  const UNIT = { metre: 'm', meter: 'm', gram: 'g', second: 's', ampere: 'A', kelvin: 'K', mole: 'mol', candela: 'cd', hertz: 'Hz', newton: 'N', pascal: 'Pa',
    joule: 'J', watt: 'W', coulomb: 'C', volt: 'V', farad: 'F', ohm: 'Ω', siemens: 'S', weber: 'Wb', tesla: 'T', henry: 'H', lumen: 'lm', lux: 'lx',
    becquerel: 'Bq', gray: 'Gy', sievert: 'Sv', radian: 'rad', steradian: 'sr', celsius: '°C', degreeCelsius: '°C', degree: '°', arcminute: '′', arcsecond: '″',
    percent: '%', minute: 'min', hour: 'h', day: 'd', litre: 'l', liter: 'L', tonne: 't', hectare: 'ha', electronvolt: 'eV', bit: 'bit', byte: 'B', decibel: 'dB',
    bel: 'B', neper: 'Np', dalton: 'Da', astronomicalunit: 'au', angstrom: 'Å', bar: 'bar', barn: 'b', knot: 'kn', kg: 'kg', g: 'g', mg: 'mg', ug: 'µg',
    m: 'm', km: 'km', cm: 'cm', mm: 'mm', um: 'µm', nm: 'nm', s: 's', ms: 'ms', us: 'µs', ns: 'ns', h: 'h', Hz: 'Hz', kHz: 'kHz', MHz: 'MHz', GHz: 'GHz',
    N: 'N', kN: 'kN', Pa: 'Pa', kPa: 'kPa', MPa: 'MPa', J: 'J', kJ: 'kJ', eV: 'eV', keV: 'keV', MeV: 'MeV', GeV: 'GeV', W: 'W', mW: 'mW', kW: 'kW', MW: 'MW',
    kWh: 'kWh', V: 'V', mV: 'mV', kV: 'kV', A: 'A', mA: 'mA', K: 'K', mol: 'mol', dB: 'dB', TB: 'TB', GB: 'GB', MB: 'MB', kB: 'kB', l: 'l', ml: 'ml', L: 'L', mL: 'mL' };
  function unit(text, own) {
    const out = [];
    let pre = '', per = false, power = 0;
    const re = /\\([a-zA-Z]+)\s*(?:\{([^{}]*)\})?|\^\s*(?:\{([^{}]*)\}|(-?\d))|([^\\^]+)|\\?./g;
    const add = (sym) => { out.push({ sym: pre + sym, n: (power || 1) * (per ? -1 : 1) }); pre = ''; power = 0; };
    for (let m; (m = re.exec(String(text)));) {
      const w = m[1], last = out[out.length - 1];
      if (w) {
        if (w === 'per') per = true;
        else if (w === 'square') power = 2;
        else if (w === 'cubic') power = 3;
        else if (/^(?:squared|cubed|tothe|raiseto)$/.test(w)) { if (last) last.n *= w === 'squared' ? 2 : w === 'cubed' ? 3 : parseFloat(m[2]) || 1; }
        else if (PREFIX[w]) pre += PREFIX[w];
        else if (own && own[w]) add(own[w]);
        else if (UNIT[w]) add(UNIT[w]);
        else if (w === 'text' || w === 'mathrm') add(m[2] || '');
        else if (w !== 'of' && w !== 'highlight' && w !== 'cancel') add(w);
        if (w !== 'per' && out[out.length - 1] !== last) per = false;
      } else if (m[3] !== undefined || m[4] !== undefined) { if (last) last.n = parseFloat(m[3] || m[4]) || last.n; }
      else if (m[5]) m[5].split(/([./~\s])/).forEach(part => { if (part === '/') per = true; else if (/[^./~\s,]/.test(part)) { add(part.replace(/[{}$]/g, '')); per = false; } });
    }
    return out.filter(u => u.sym).map(u => `\\mathrm{${u.sym.replace(/%/g, '\\%')}}${u.n !== 1 ? `^{${u.n}}` : ''}`).join('\\,');
  }
  function number(text, comma) {
    let t = String(text).replace(/\\,|[\s~{}]/g, '').replace(/,(?=\d{3}(?:\D|$))/g, '');
    const group = (n) => n.replace(/\d+/g, (d, at) => (d.length < 5 || n[at - 1] === '.' ? d : d.replace(/\B(?=(\d{3})+$)/g, comma ? '{,}' : '\\,')));
    const m = /^([^eEdDx]*)(?:[eEdD]([+-]?\d+))?$/.exec(t);
    if (!m) return t.replace(/x/g, '\\times ');
    const base = group(m[1]).replace(/\+-|\\pm/g, '\\pm ').replace(/^>=/, '\\geq ').replace(/^<=/, '\\leq ');
    return base + (m[2] ? `${base ? '\\times ' : ''}10^{${m[2].replace(/^\+/, '')}}` : '');
  }

  // ── mhchem ── \ce{SO4^2- + H2O -> …} as a formula
  function chem(text) {
    let out = '', after = false; // after: something an index can hang on
    const s = String(text).trim();
    for (let i = 0; i < s.length;) {
      const rest = s.slice(i);
      let m;
      if ((m = /^(<=>>|<<=>|<=>|<->|<-->|->|<-)(?:\[((?:[^[\]]|\[[^\]]*\])*)\])?(?:\[((?:[^[\]]|\[[^\]]*\])*)\])?/.exec(rest))) {
        const to = { '->': '\\xrightarrow', '<-': '\\xleftarrow', '<->': '\\xleftrightarrow', '<-->': '\\xleftrightarrow' }[m[1]] || '\\xrightleftharpoons';
        const over = (t) => (t ? (/^[$\\]/.test(t) ? t.replace(/\$/g, '') : `\\text{${t}}`) : '\\ \\ ');
        out += `\\;${to}${m[3] ? `[${over(m[3])}]` : ''}{${over(m[2])}}\\;`;
        after = false;
      } else if ((m = /^\^(?:\{([^{}]*)\}|(\d*[+-]|\d+|\.|\*))/.exec(rest))) out += `^{${(m[1] !== undefined ? m[1] : m[2]).replace(/\./g, '\\bullet')}}`;
      else if ((m = /^_(?:\{([^{}]*)\}|(\w))/.exec(rest))) out += `_{${m[1] !== undefined ? m[1] : m[2]}}`;
      else if (after && (m = /^\d+(?:\.\d+)?/.exec(rest))) out += `_{${m[0]}}`;
      else if (after && (m = /^[+-](?=\s|$|[)\]])/.exec(rest))) { out += `^{${m[0]}}`; after = false; }
      else if ((m = /^\$([^$]*)\$/.exec(rest))) out += m[1];
      else if ((m = /^\\[a-zA-Z]+\s*/.exec(rest))) out += m[0];
      else if ((m = /^[A-Za-z]+/.exec(rest))) { out += m[0] === 'v' && !after ? '\\downarrow ' : `\\mathrm{${m[0]}}`; after = true; }
      else if ((m = /^\s*\+\s*/.exec(rest)) && /\s/.test(m[0])) { out += ' + '; after = false; }
      else if ((m = /^\s+/.exec(rest))) { out += '\\,'; after = false; }
      else if ((m = /^\*|^\./.exec(rest))) { out += '\\cdot '; after = false; }
      else if ((m = /^[)\]]/.exec(rest))) { out += m[0]; after = true; }
      else if ((m = /^\d+\/\d+/.exec(rest))) { const [a, b] = m[0].split('/'); out += `\\tfrac{${a}}{${b}}`; }
      else if ((m = /^-/.exec(rest))) { out += '\\text{–}'; after = false; }
      else if ((m = /^=/.exec(rest))) { out += '{=}'; after = false; }
      else if ((m = /^#/.exec(rest))) { out += '{\\equiv}'; after = false; }
      else { m = [s[i]]; out += s[i]; if (s[i] === '(' || s[i] === '[') after = false; }
      i += m[0].length;
    }
    return out;
  }

  // ── Counters ── 4 as arabic, roman, Roman, alph, Alph, fnsymbol
  function countAs(how, n) {
    n = Math.trunc(n) || 0;
    if (how === 'alph' || how === 'Alph') return n > 0 ? String.fromCharCode((how === 'alph' ? 97 : 65) + ((n - 1) % 26)) : '';
    if (how === 'fnsymbol') return ['', '*', '†', '‡', '§', '¶', '‖', '**', '††', '‡‡'][n] || String(n);
    if (/^roman$/i.test(how)) {
      let t = '';
      for (const [v, r] of [[1000, 'm'], [900, 'cm'], [500, 'd'], [400, 'cd'], [100, 'c'], [90, 'xc'], [50, 'l'], [40, 'xl'], [10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i']]) while (n >= v) { t += r; n -= v; }
      return how === 'Roman' ? t.toUpperCase() : t;
    }
    return String(n);
  }

  hx.packages = { colour, modelColour, number, unit, chem, countAs, UNIT };
})();

// ── src/layout.js ──
// The page a document is printed on, as its class and style files set it:
// paper, text block, columns, type sizes, headings, the space around floats.
//
// hx.venueOf(source)   → 'cvpr', 'ieee', … or '' for LaTeX's own classes
// hx.pageSetup(source) → { name, width, height, columns, top, left, …, vars,
//                          classes } for a page of its text, in CSS pixels
//
// The numbers are measured from pdfLaTeX's own output, in TeX points:
// distances go from one baseline to the next, as TeX counts them, and are
// turned into the margins that give the same distances in a browser.
(function () {
  'use strict';

  const PT = 96 / 72.27; // CSS pixels in a TeX point
  const A4 = [597.5, 845.05], LETTER = [614.3, 794.97];

  // Fonts: the ones pdfLaTeX embeds, by the names they have elsewhere.
  const SERIF = '"Songti SC", "Noto Serif CJK SC", "Source Han Serif SC", "SimSun", serif';
  const FONTS = {
    times: `"HaTeX Times", "Times New Roman", "Nimbus Roman", "TeX Gyre Termes", "Liberation Serif", Times, ${SERIF}`,
    palatino: `"HaTeX Palatino", "Palatino Linotype", Palatino, "TeX Gyre Pagella", "P052", ${SERIF}`,
    libertine: `"HaTeX Libertine", "Linux Libertine O", "Libertinus Serif", "Times New Roman", ${SERIF}`,
    helvetica: '"HaTeX Helvetica", Helvetica, "Nimbus Sans", "TeX Gyre Heros", Arial, "Liberation Sans", sans-serif',
    biolinum: '"HaTeX Biolinum", "Linux Biolinum O", Helvetica, Arial, sans-serif',
    courier: '"HaTeX Courier", "Courier New", Courier, monospace',
    inconsolata: '"HaTeX Inconsolata", Inconsolata, monospace',
  };
  // Computer Modern has a drawing for each size.
  const nearest = (sizes, n) => sizes.reduce((a, b) => (Math.abs(b - n) < Math.abs(a - n) - 0.01 ? b : a));
  const DRAWN = {
    cm: (n) => `"HaTeX Roman ${n > 14.5 ? 17 : nearest([5, 6, 7, 8, 9, 10, 12], n)}", "Latin Modern Roman", KaTeX_Main, ${SERIF}`,
    cmss: (n) => `"HaTeX Sans ${n > 14.5 ? 17 : nearest([8, 9, 10, 12], n)}", "Latin Modern Sans", KaTeX_SansSerif, sans-serif`,
    cmtt: (n) => `"HaTeX Mono ${nearest([8, 9, 10], n)}", "Latin Modern Mono", KaTeX_Typewriter, monospace`,
  };
  const fontAt = (name, n) => (DRAWN[name] ? DRAWN[name](n) : FONTS[name]);

  // ── Classes and styles ──
  // Styles of type: b bold, i italic, c small capitals, u capitals, m centred,
  // l at the left, r run in with the text, s sans serif, n indented.
  //   size  [type, line]             title, author  [size, line, style]
  //   text  [width, height]          at   [left, top] of the text on the page
  //   head  title: from the top of the text to its baseline, to the authors,
  //         and from the last of them to the abstract
  //   box   the least distance from the top of the text to the abstract
  //   abs   [head size, line, style, → text, size, line, inset, text style]
  //   h1…h3 [size, line, style, from the text above, to the text below]
  //   par   [style, from the text above]
  //   list  [first item, between items, inset]
  //   cap   [size, line, from the picture, style, style of the label]
  //   bib   [size, line, between entries], note [size, line]
  //   rules [above the title, below it, from the first to the title, from it to
  //         the second]
  //   floats [to the text, between two, in the text]
  const article = (n) => ({
    10: { size: [10, 12], indent: 15, title: [17.28, 22, ''], author: [12, 14, ''], head: [52, 29, 33], abs: [9, 11, 'bm', 16, 9, 11, 25, 'n'], h1: [14.4, 18, 'b', 33.1, 21.9], h2: [12, 14, 'b', 28, 18.5], h3: [10, 12, 'b', 26, 18.5], par: ['b', 26], list: [20, 20, 25], cap: [10, 12, 22], bib: [10, 12, 20], note: [8, 9.5], tables: 17 },
    11: { size: [10.95, 13.6], indent: 17, title: [17.28, 22, ''], author: [12, 14, ''], head: [54.9, 30.4, 35], abs: [10, 12, 'bm', 17, 10, 12, 27.4, 'n'], h1: [14.4, 18, 'b', 34.5, 24.4], h2: [12, 14, 'b', 29.3, 20.7], h3: [10.95, 13.6, 'b', 28.9, 20.7], par: ['b', 28.9], list: [22.6, 22.6, 27.4], cap: [10.95, 13.6, 23.6], bib: [10.95, 13.6, 22.6], note: [9, 11], tables: 19.1 },
    12: { size: [12, 14.5], indent: 17.6, title: [20.74, 25, ''], author: [14.4, 18, ''], head: [60.5, 35.6, 40], abs: [10.95, 13.6, 'bm', 19, 10.95, 13.6, 29.4, 'n'], h1: [17.28, 22, 'b', 40.1, 26.4], h2: [14.4, 18, 'b', 34.8, 22.2], h3: [12, 14.5, 'b', 31.3, 22.2], par: ['b', 31.3], list: [24.5, 24.5, 29.4], cap: [12, 14.5, 24.5], bib: [12, 14.5, 24.5], note: [10, 12], tables: 20.5 },
  }[n]);
  // The text block of article, report and book.
  const TEXT = { 10: { w: 345, a4: [598, 126.3], letter: [550, 125.3] }, 11: { w: 360, a4: [595.8, 127.3], letter: [541.4, 130.3] }, 12: { w: 390, a4: [592, 129.3], letter: [548.5, 126.3] } };

  const CVPR = {
    page: LETTER, text: [496.9, 641.4], at: [58.7, 72.3], sep: 22.6, columns: 2, font: 'times', size: [10, 12], indent: 12, foot: 30,
    title: [14.4, 18, 'b'], author: [12, 14, ''], head: [45.1, 38, 40], abs: [12, 14, 'bm', 25, 10, 12, 0, 'i'],
    h1: [12, 14, 'b', 24, 19], h2: [10.95, 12, 'b', 20, 17], h3: [10, 12, 'b', 18, 15], par: ['b', 26.6], list: [12, 12, 10],
    cap: [9, 11, 18], bib: [9, 11, 12], note: [8, 9.5], subcap: [8, 9.5], tables: 17, compact: true,
  };
  const IEEE = {
    page: LETTER, text: [516, 672], at: [49.1, 50.4], topskip: 12, sep: 12, columns: 2, font: 'times', size: [10, 12], indent: 10, foot: 0,
    title: [24, 28, ''], author: [11, 13.4, ''], head: [21.1, 31.5, 39], abs: [9, 10, 'birn', 0, 9, 10, 0, 'b'],
    h1: [10, 12, 'cm', 18.7, 15.1], h2: [10, 12, 'i', 18.7, 15.1], h3: [10, 12, 'irn', 12, 0], par: ['in', 12], list: [14, 12, 20],
    cap: [8, 9, 18], bib: [8, 9, 9], note: [8, 9], floats: [18.6, 10.2, 12], tables: 14.2, tableSize: [8, 9], first: 10,
  };
  const NEURIPS = {
    page: LETTER, text: [397.5, 650.4], at: [108.4, 72.3], font: 'times', size: [10, 10.95], indent: 0, skip: 5.5, foot: 30,
    title: [17.28, 20, 'b'], author: [10, 10.95, 'B'], head: [41.2, 56, 40], rules: [4, 1, 31, 20], abs: [12, 14, 'bm', 25, 10, 10.95, 36, ''],
    h1: [12, 14, 'b', 28.5, 23.2], h2: [10, 10.95, 'b', 24.5, 20], h3: [10, 10.95, 'b', 23.2, 18.7], par: ['b', 23.2], list: [20.4, 14.9, 36],
    cap: [10, 10.95, 17.9], bib: [9, 10, 15.5], note: [9, 10], tables: 16,
  };
  const ICLR = {
    ...NEURIPS, at: [108.4, 82.2], size: [10, 11], skip: 6, title: [17.28, 20, 'cl'], author: [10, 11, 'Bl'], head: [11.7, 31.2, 41], rules: null,
    abs: [12, 14, 'cm', 25, 10, 11, 36, ''], h1: [12, 14, 'c', 29, 23.7], h2: [10, 11, 'c', 25.1, 20.6], h3: [10, 11, 'c', 23.7, 19.2],
    par: ['b', 23.7], list: [21, 15, 36], cap: [10, 11, 21], bib: [10, 11, 19],
  };
  const LLNCS = {
    page: LETTER, text: [347.1, 549.1], at: [135.3, 116.3], font: 'cm', size: [10, 12], indent: 15, foot: 0,
    title: [14.4, 17, 'b'], author: [10, 12, ''], affil: [9, 11, ''], head: [10, 38, 41], abs: [9, 11, 'br', 0, 9, 11, 28.5, ''],
    h1: [12, 14, 'b', 32, 24], h2: [10, 12, 'b', 30, 20], h3: [10, 12, 'br', 30, 0], par: ['i', 24], list: [20, 12, 17], dash: true,
    cap: [9, 11, 21, '', 'b'], bib: [9, 11, 11], note: [9, 11], floats: [22.1, 12, 22.8], tables: 16, tableSize: [9, 11], numbers: '.',
  };
  const ACL = {
    page: A4, text: [455.2, 704.6], at: [71.1, 71.1], sep: 17.1, columns: 2, font: 'times', size: [10.95, 13.6], indent: 11, foot: 30,
    title: [14.4, 16, 'b'], author: [12, 14, 'B'], box: 161, head: [19, 49, 40], abs: [12, 14, 'bm', 21, 10, 12, 17, ''],
    h1: [12, 14, 'b', 23.9, 21], h2: [10.95, 13.6, 'b', 22.5, 17.5], h3: [10.95, 13.6, 'b', 21, 16.1], par: ['b', 21], list: [22.6, 22.6, 21.9],
    cap: [10, 12, 18.4], bib: [10, 11, 15.5], note: [9, 10], tables: 19.1,
  };
  const AISTATS = {
    page: LETTER, text: [487.8, 668.5], at: [63.2, 72.3], sep: 18.1, columns: 2, font: 'cm', size: [10, 12], indent: 0, skip: 6, foot: 30,
    title: [14.4, 16.3, 'b'], author: [10, 12, 'B'], head: [32.5, 62, 37], rules: [4, 1, 27, 22], abs: [12, 14, 'bm', 27, 10, 12, 20, ''],
    h1: [12, 14, 'b', 28.6, 24.5], h2: [10, 12, 'b', 25.7, 21.4], h3: [10, 12, 'b', 24.5, 20.2], par: ['b', 24.5], list: [26, 20, 20],
    cap: [10, 12, 22], bib: [10, 12, 20], note: [9, 10], tables: 17,
  };
  const VENUES = {
    cvpr: CVPR,
    neurips: NEURIPS,
    corl: { ...NEURIPS, size: [10, 12], head: [24.6, 34, 47], rules: null, abs: [10, 12, 'br', 0, 10, 10.95, 36, ''], h1: [12, 14, 'b', 28.8, 24.2], h2: [10, 12, 'b', 24.5, 21.1], h3: [10, 12, 'b', 23.2, 19.7], par: ['b', 24.2], list: [21.5, 16, 36], cap: [9, 11, 17.9] },
    iclr: ICLR,
    colm: { ...ICLR, font: 'palatino', title: [14.4, 16, 'bl'], head: [10.3, 34.7, 40], abs: [12, 14, 'bm', 25, 10, 11, 36, ''], h1: [12, 14, 'b', 29.4, 24], h2: [10, 11, 'b', 25.4, 20.8], h3: [10, 11, 'bi', 24, 19.3], par: ['b', 24], list: [21, 15, 36] },
    tmlr: { ...ICLR, font: 'cm', sans: 'cmss', text: [469.8, 650.4], at: [72.3, 82.2], size: [10, 12], title: [17.28, 22, 'bls'], author: [10, 12, 'Bl'], head: [12, 39.7, 40], abs: [12, 14, 'bms', 25, 10, 12, 36, ''], h1: [12, 14, 'bs', 28.6, 24.5], h2: [10, 12, 'bs', 25.7, 21.4], h3: [10, 12, 'bs', 24.5, 20.2], par: ['b', 24.5], list: [26, 20, 36], cap: [10, 12, 22], bib: [10, 12, 20], note: [8, 9.5], tables: 17 },
    icml: { ...AISTATS, font: 'times', text: [487.8, 650.4], at: [55.6, 67.3], foot: 25, rules: [1, 1, 26, 19], head: [37, 50, 13], abs: [12, 14, 'bm', 19, 10, 12, 20, ''], h1: [12, 14, 'b', 28.7, 19.4], h2: [10, 12, 'b', 25.2, 18.7], h3: [10, 12, 'c', 23.8, 18.7], par: ['b', 24.7], cap: [9, 11, 21, '', 'i'] },
    aistats: AISTATS,
    uai: { ...AISTATS, font: 'times', at: [54.8, 63.2], head: [39, 56, 40], abs: [12, 14, 'bm', 36, 10, 12, 18, ''], h1: [12, 14, 'bu', 30, 24.5], h2: [10, 12, 'bu', 26.5, 22], h3: [10, 12, 'b', 24, 23.9], par: ['b', 23.9], list: [21.9, 15.9, 20], cap: [10, 12, 18.4] },
    acl: ACL,
    aaai: { ...ACL, page: LETTER, text: [505.9, 650.4], at: [54.2, 54.2], sep: 27.1, size: [10, 11], indent: 10, foot: 0, box: 172, head: [55.1, 33.3, 40], affil: [10, 12, ''], abs: [10, 11, 'bm', 17.5, 9, 10, 10, ''], h1: [12, 14, 'bm', 23, 14], h2: [10.95, 12, 'b', 21, 14], h3: [10, 11, 'br', 17, 0], par: ['b', 17], list: [15, 13.5, 13], cap: [10, 11, 21], bib: [9, 10, 12.5], tables: 16 },
    ijcai: { ...ACL, page: LETTER, text: [505.9, 650.4], at: [54.2, 54.2], sep: 18.1, size: [10, 11], indent: 10, foot: 0, box: 172, head: [46.1, 46.1, 40], abs: [12, 14, 'bm', 20, 10, 11, 20, ''], h1: [12, 14, 'b', 24, 15], h2: [10.95, 12, 'b', 20, 14], h3: [10, 11, 'b', 17, 12], par: ['b', 15], list: [15, 15, 20], cap: [10, 11, 21], bib: [9, 10, 12], floats: [16, 12, 12], tables: 16 },
    ieee: IEEE,
    ieeejournal: { ...IEEE, text: [516, 696], at: [49.1, 56], head: [21.1, 23.4, 47], h1: [10, 12, 'cm', 25.5, 15.1], h2: [10, 12, 'i', 27.7, 15.1] },
    ieeecs: { ...IEEE, font: 'palatino', sans: 'helvetica', text: [517.9, 706.6], at: [48.2, 44.1], topskip: 11.58, size: [9.54, 11.58], indent: 14.3, first: 0, title: [24.1, 28.1, 's'], author: [11, 13.5, 's'], head: [30.3, 28.9, 92], abs: [8, 9, 'brs', 0, 8, 9, 0, 's'], h1: [11, 13.5, 'bcs', 29.2, 14.7], h2: [9.54, 11.58, 'bs', 27.2, 14.7], h3: [9.54, 11.58, 'is', 22.8, 13.8], par: ['n', 11.6], list: [17.6, 11.6, 19.1], cap: [8, 9, 20.3, 's', 's'], bib: [8, 9, 9] },
    ieeeconf: { ...IEEE, text: [505.9, 684], at: [54.2, 50.3], sep: 14.5, title: [16, 20, ''], head: [35, 31.5, 40], floats: [20.4, 12, 12] },
    llncs: LLNCS,
    acm: {
      page: LETTER, text: [506.3, 626], at: [54, 84], sep: 24, columns: 2, font: 'libertine', sans: 'biolinum', size: [9, 11], indent: 10, foot: 0,
      title: [17.28, 20, 'bs'], author: [12, 14, ''], affil: [10, 12, ''], head: [12, 23.8, 20], abs: [10.95, 13, 'b', 13.8, 9, 11, 0, ''],
      h1: [10.95, 13, 'b', 21.2, 13.8], h2: [10.95, 13, 'b', 21.2, 13.8], h3: [9, 11, 'ir', 16.4, 0], par: ['in', 16.4], list: [12.9, 11, 28.7],
      topskip: 10, cap: [9, 11, 19.7, 'b', 'b'], bib: [7, 8, 8], note: [7, 8], floats: [15, 12, 12], tables: 15.5,
    },
    jmlr: { page: LETTER, text: [433.6, 614.3], at: [90.3, 91.2], font: 'cm', size: [10.95, 13.6], indent: 17, foot: 30, title: [14.4, 18, 'b'], author: [10.95, 13.6, 'Bl'], head: [22, 32.8, 38], abs: [12, 14, 'bm', 16, 10, 12, 20, ''], h1: [12, 14, 'b', 31.3, 20.8], h2: [10.95, 13.6, 'b', 28.1, 19.4], h3: [10.95, 13.6, 'c', 26.6, 19.4], par: ['b', 20.7], list: [22.6, 22.6, 27.4], cap: [10.95, 13.6, 23.6], bib: [10.95, 13.6, 22.6], note: [9, 11], tables: 19.1 },
    interspeech: { page: A4, text: [483.7, 668.6], at: [57.8, 74.3], sep: 28.5, columns: 2, font: 'times', size: [9, 11], indent: 15, foot: 0, title: [14.4, 18, 'b'], author: [12, 14, 'i'], affil: [10, 12, ''], head: [45.7, 26, 34], abs: [12, 14, 'bm', 18, 9, 11, 0, ''], h1: [12, 14, 'bm', 23.7, 15.7], h2: [9, 11, 'b', 20.9, 15.7], h3: [9, 11, 'i', 20.9, 15.7], par: ['i', 23.6], list: [12.4, 12.4, 9], topskip: 10, cap: [9, 10.4, 18, 'i', ''], bib: [8, 9.5, 11], note: [8, 9.5], tables: 15.5 },
    icassp: { page: LETTER, text: [505.9, 650.4], at: [54.2, 72.3], sep: 17.3, columns: 2, font: 'times', size: [9, 10.8], indent: 15, foot: 0, title: [14.4, 18, 'bmu'], author: [12, 14, 'im'], affil: [12, 14, ''], head: [40, 28, 40], abs: [9, 11, 'bmu', 16, 9, 10.8, 0, ''], h1: [9, 11, 'bmu', 27, 17], h2: [9, 11, 'b', 24, 15], h3: [9, 11, 'i', 22, 14], par: ['b', 22], list: [18, 18, 20], topskip: 10, cap: [9, 10.8, 19, '', 'b'], bib: [9, 10.8, 14], note: [8, 9.5], tables: 15 },
  };

  // How \\maketitle sets the authors. table: each is a tabular whose rows do
  // not break; row: from one row of authors to the next, less a line; side: how
  // those of one row stand; pad: the white at both sides of a tabular.
  const AUTHORS = {
    neurips: { row: 17.3, side: 'space-evenly', pad: 6 }, corl: { row: 17.3, side: 'space-evenly', pad: 6 },
    iclr: { row: 17.3, side: 'space-between', pad: 6, last: true }, colm: { row: 17.3, side: 'space-between', pad: 6, last: true },
    acl: { row: 19, side: 'space-evenly', pad: 0, points: true }, aistats: { row: 19, side: 'space-evenly', pad: 0, points: true },
    cvpr: { row: 7, side: 'center', pad: 6, between: 10 }, '': { row: 7, side: 'center', pad: 6, between: 10 },
    tmlr: { row: 8.3 }, jmlr: { row: 5.8 },
  };
  // \\vbox to \\titlebox: a title of a set height, whose white space gives.
  // From baseline to baseline [natural, stretch, shrink]: the title to the
  // authors, a row of them to the next, to the affiliations, to the addresses,
  // and under the last line to the end.
  const BOXES = {
    acl: { high: 149.6, top: 9, author: [28.05, 1, 7.2], and: [33, 1, 9], affil: [14, 0, 0], mail: [14, 0, 0], end: [22.9, 2, 7.2] },
    ijcai: { high: 162.6, grows: true, author: [28.4, 1, 7.2], and: [14, 0, 0], affil: [17.6, 0, 3.6], mail: [17.6, 0, 3.6], end: [22.9, 2, 7.2] },
    uai: { high: 186.6, author: [28, 1, 7.2], and: [14, 0, 0], affil: [24, 0, 0], mail: [14, 0, 0], end: [28, 2, 7.2] },
    interspeech: { high: 142.3, author: [28, 0, 0], and: [14, 0, 0], affil: [25, 0, 0], mail: [14.3, 0, 0], end: [0, 1, 0] },
  };

  // From the last line of the abstract to the first heading.
  const AFTER = { cvpr: 36, neurips: 33.5, iclr: 34, icml: 37.7, acl: 24, aaai: 28, ieee: 18.7, ieeejournal: 31.1, ieeecs: 34.8, ieeeconf: 18.7, ijcai: 29, llncs: 34, acm: 23.7, jmlr: 31.3, tmlr: 32, colm: 34.4, corl: 28.5, aistats: 37.6, uai: 37.6, interspeech: 34.2, icassp: 30 };
  // From a caption above a table to the table's first row.
  const ABOVE = { cvpr: 22.6, neurips: 18.7, iclr: 11.7, icml: 12.3, acl: 24.4, aaai: 11.7, ieee: 19.4, ieeejournal: 19.4, ieeecs: 23.6, ieeeconf: 20.9, ijcai: 11.7, llncs: 19.8, acm: 23.8, jmlr: 11.9, tmlr: 12.1, colm: 12.5, corl: 18.6, aistats: 12.1, uai: 22.8, interspeech: 21.2, icassp: 14 };

  // Classes that put \\abovecaptionskip above the caption of a table as well.
  const FIRST = /^(?:aaai|aistats|iclr|colm|icml|ijcai|jmlr|tmlr)$/;
  // The caption package starts and ends each caption with a strut.
  const STRUTS = /^(?:cvpr|acl|acm|uai|interspeech)$/;
  // The white above and below the center environment.
  const CENTER = { aaai: 5, ijcai: 5, acl: 5, acm: 2, aistats: 11, icml: 11, iclr: 11, colm: 11, tmlr: 11, corl: 10, neurips: 10, cvpr: 10, llncs: 10, ieee: 6, ieeejournal: 6, ieeeconf: 6, ieeecs: 5.8, interspeech: 9, icassp: 9, jmlr: 12.4, uai: 16 };

  // What TeX's paragraph builder goes by: tolerance, \\emergencystretch in ems,
  // \\hyphenpenalty, \\lineskip, widow and club penalty, and the white around a
  // displayed formula [above, below; after a short line: above, below].
  const TEX = { tolerance: 9999, emergency: 3, hyphen: 50, lineskip: 1, widow: 150, club: 150 };
  const TIGHT = [7, 7, 0, 4];
  const SETTING = {
    neurips: { widow: 1e4, club: 1e4, display: TIGHT }, corl: { widow: 1e4, club: 1e4, display: TIGHT }, iclr: { widow: 1e4, club: 1e4, display: TIGHT }, colm: { widow: 1e4, club: 1e4, display: TIGHT },
    tmlr: { widow: 1e4, club: 1e4 }, aaai: { display: TIGHT }, ijcai: { display: TIGHT }, interspeech: { display: [8.5, 8.5, 0, 4] },
    ieee: { hyphen: 750, lineskip: 0, widow: 1000, club: 1000, space: [0.35, 0.15, 0.12, 0.06], display: [6.75, 6.75, 0, 6.75] },
    ieeecs: { hyphen: 500, lineskip: 0, widow: 1000, club: 1000, space: [0.28, 0.19, 0.07, 0.06], display: [6.7, 6.7, 0, 6.7] },
    acm: { tolerance: 200, emergency: 0, widow: 1e4, club: 1e4, micro: true, display: [3.85, 3.85, 0, 1.92] },
    jmlr: { tolerance: 200, emergency: 0, widow: 1e4, club: 1e4 }, llncs: { tolerance: 200, emergency: 0, widow: 1e4, club: 1e4 }, uai: { micro: true },
  };
  SETTING.ieeejournal = SETTING.ieeeconf = SETTING.ieee;

  // \topsep and \partopsep as the venue's style leaves them.
  const TOPSEP = { cvpr: [8, 2], llncs: [8, 2], ieee: [6, 0], ieeeconf: [6, 0], ieeejournal: [6, 0], ieeecs: [6, 0], jmlr: [9, 3], acm: [5.5, 0], icassp: [8, 2] };
  // How far white space gives, [stretch, shrink] in points: above and below
  // the three levels of heading, above a run-in one, above a list, between its
  // items; and LaTeX's float rules: [\topfraction, \bottomfraction,
  // \textfraction, \floatpagefraction, \dbltopfraction, topnumber, totalnumber,
  // dbltopnumber, bottomnumber].
  const NONE = [0, 0], NIPS = [[2.25, 0.9], [1.35, 0.9], [2.25, 0.9], [0.9, 0], [2.25, 0.9], [0.9, 0], [2.25, 0.9], [1, 2], [2, 1]];
  const TRANS = [[6.75, 2.25], [4.5, 0], [6.75, 2.25], [2.25, 0], [0.45, 0.45], NONE, [0.45, 0.45], [1, 1], NONE];
  const GLUE = {
    cvpr: [[2, 2], NONE, [2, 2], NONE, [2, 2], NONE, [4.5, 0.9], [2, 4], [4, 2]],
    neurips: NIPS, corl: NIPS, iclr: NIPS, colm: NIPS, tmlr: NIPS, aistats: NIPS, acl: NIPS,
    aaai: [[2.25, 0.9], [2, 1], [2.25, 0.9], [2, 1], [2, 1], NONE, [2, 1], [1, 2], [2, 1]],
    ijcai: [[3, 2], [2, 1], [2, 2], [2, 1], [2, 1], [1, 1], [2, 1], [1, 2], [2, 1]],
    icml: [NONE, NONE, NONE, NONE, NONE, NONE, [2.25, 0.9], [1, 2], [2, 1]], jmlr: [NONE, NONE, NONE, NONE, NONE, NONE, [2.35, 0.9], [3, 5], [4, 2]],
    ieee: TRANS, ieeeconf: TRANS, ieeejournal: [[6.75, 6.75], [4.5, 0], [6.75, 6.75], [2.25, 0], [0.45, 0.45], NONE, [0.45, 0.45], [1, 1], NONE],
    ieeecs: [[8.6, 6.4], [4.3, 0], [6.4, 6.4], [2.1, 0], [4.3, 4.3], [2.1, 0], [0.45, 0.45], [1, 1], NONE],
    llncs: [[4, 4], [4, 4], [4, 4], [4, 4], [4, 4], NONE, [4, 4], [2, 4], [1, 1]], acm: [[2, 0.2], NONE, [2, 0.2], NONE, [2, 0.2], NONE, [2, 0.2], [1.9, 0], NONE],
    interspeech: [NONE, NONE, NONE, NONE, NONE, NONE, [4, 0.9], [2, 2], [2, 2]],
  };
  const FLOATS = { cvpr: [0.99, 0.99, 0.01, 0.99, 0.99, 99, 99, 2, 99], neurips: [0.85, 0.4, 0.1, 0.7, 0.7, 2, 3, 2, 1], corl: [0.85, 0.4, 0.1, 0.7, 0.7, 2, 3, 2, 1], iclr: [0.95, 0.3, 0.05, 0.5, 0.7, 2, 3, 2, 1], colm: [0.95, 0.3, 0.05, 0.5, 0.7, 2, 3, 2, 1], tmlr: [0.95, 0.3, 0.05, 0.5, 0.7, 2, 3, 2, 1], jmlr: [0.95, 0.3, 0.05, 0.5, 0.7, 2, 3, 2, 1], ieee: [0.9, 0.4, 0.1, 0.8, 0.8, 2, 4, 4, 2], ieeejournal: [0.9, 0.4, 0.1, 0.8, 0.8, 2, 4, 4, 2], ieeecs: [0.9, 0.4, 0.1, 0.8, 0.8, 2, 4, 4, 2], ieeeconf: [1, 0.4, 0.2, 0.8, 1, 2, 4, 4, 2], acm: [0.97, 0.97, 0.03, 0.9, 0.97, 4, 4, 4, 4] };

  // The line above the footnotes; LaTeX's own is 0.4\columnwidth.
  const NOTE_RULE = { neurips: 144, iclr: 144, colm: 144, corl: 144, tmlr: 144, aaai: 60, acl: 60, ijcai: 60, aistats: 60, uai: 60, icml: 57.8, acm: 48, llncs: 56.9, ieee: 0, ieeejournal: 0, ieeeconf: 0, ieeecs: 0 };

  // Which of them a source uses. The class is asked first, then its styles.
  const settled = new Map();
  const preamble = (source) => {
    const text = String(source || '');
    if (settled.has(text)) return settled.get(text);
    const m = hx.mask(text.replace(/\r\n?/g, '\n')), end = m.indexOf('\\begin{document}');
    let pre = end < 0 ? (/\\documentclass/.test(m) ? m : '') : m.slice(0, end);
    // A paper may choose its style by a toggle or a flag.
    if (/\\(?:if[a-zA-Z@]*|@ifundefined)(?![a-zA-Z])[^]*\\usepackage/.test(pre)) pre = hx.expand(pre, { onError() {} });
    if (settled.size > 20) settled.clear();
    settled.set(text, pre);
    return pre;
  };
  function classOf(pre) {
    const c = /\\documentclass\s*(?:\[([^\]]*)\])?\s*\{([^}]*)\}/.exec(pre);
    return { name: c ? c[2].trim() : '', options: c ? (c[1] || '').split(',').map(o => o.trim()).filter(Boolean) : [] };
  }
  const stylesOf = (pre) => [...pre.matchAll(/\\(?:usepackage|RequirePackage)\s*(?:\[([^\]]*)\])?\s*\{([^}]*)\}/g)]
    .flatMap(m => m[2].split(',').map(n => ({ name: n.trim().replace(/^.*\//, ''), options: m[1] || '' })));
  function venueOf(source) {
    const pre = preamble(source), { name, options } = classOf(pre);
    if (/^IEEEtran$/i.test(name)) return options.includes('compsoc') ? 'ieeecs' : options.some(o => /^(?:conference|technote)$/.test(o)) ? 'ieee' : 'ieeejournal';
    if (/^ieeeconf$/i.test(name)) return 'ieeeconf';
    if (/^(?:llncs|svproc)$/i.test(name)) return 'llncs';
    if (/^acmart$/i.test(name)) return 'acm';
    if (/^interspeech/i.test(name)) return 'interspeech';
    if (/^uai\d*/i.test(name)) return 'uai';
    if (/^jmlr/i.test(name)) return 'jmlr';
    for (const { name: s } of stylesOf(pre)) {
      const v = /^(cvpr|iccv|wacv|3dv|neurips|nips|iclr|icml|acl|emnlp|naacl|eacl|coling|aaai|ijcai|colm|corl|aistats|uai|jmlr|tmlr|spconf|interspeech)(?![a-z])/i.exec(s.replace(/^jmlr2e.*/, 'jmlr'));
      if (v) return { iccv: 'cvpr', wacv: 'cvpr', '3dv': 'cvpr', nips: 'neurips', emnlp: 'acl', naacl: 'acl', eacl: 'acl', coling: 'acl', spconf: 'icassp' }[v[1].toLowerCase()] || v[1].toLowerCase();
    }
    return '';
  }

  // "1.5in", "2\\baselineskip", ".9\\textwidth" → TeX points, or null.
  function length(text, at) {
    const m = /^\s*(-?[\d.]+|-?(?=\\))\s*(?:true\s*)?(pt|bp|in|cm|mm|pc|em|ex|px|sp|\\[a-zA-Z]+)/.exec(String(text || ''));
    if (!m) return /^\s*0+\.?0*\s*$/.test(text) ? 0 : null;
    const n = m[1] === '' ? 1 : m[1] === '-' ? -1 : parseFloat(m[1]);
    const one = { pt: 1, bp: 1.00375, in: 72.27, cm: 28.4528, mm: 2.84528, pc: 12, px: 1.00375, sp: 1 / 65536, em: at.size[0], ex: at.size[0] * 0.43, '\\baselineskip': at.size[1], '\\textwidth': at.text[0], '\\linewidth': at.text[0], '\\paperwidth': at.page[0], '\\paperheight': at.page[1], '\\textheight': at.text[1], '\\parindent': at.indent, '\\parskip': at.skip || 0 }[m[2]];
    return one === undefined || Number.isNaN(n) ? null : n * one;
  }
  const keysOf = (text) => {
    const out = {};
    for (const m of String(text || '').matchAll(/([a-zA-Z4-5]+)\s*(?:=\s*(\{[^{}]*\}|[^,]*))?(?:,|$)/g)) out[m[1]] = m[2] === undefined ? true : m[2].replace(/^\{|\}$/g, '').trim();
    return out;
  };

  // The geometry package: what is given decides, the rest is shared out.
  function geometry(at, text, whole) {
    const o = keysOf(text), L = (k) => (typeof o[k] === 'string' ? length(o[k], at) : null);
    if (o.a4paper || o.paper === 'a4paper') at.page = A4;
    if (o.letterpaper || o.paper === 'letterpaper') at.page = LETTER;
    for (const [k, i] of [['paperwidth', 0], ['paperheight', 1]]) if (L(k) > 0) at.page = at.page.map((v, j) => (j === i ? L(k) : v));
    const [pw, ph] = at.page;
    const pair = (k) => { const v = typeof o[k] === 'string' ? o[k].split(/[,:]/).map(x => length(x, at)) : []; return [v[0] ?? null, v[1] ?? v[0] ?? null]; };
    const first = (...v) => { for (const x of v) if (x != null) return x; return null; };
    const [ml, mr] = pair('hmargin'), [mt, mb] = pair('vmargin'), all = L('margin');
    const total = typeof (o.total || o.body || o.text) === 'string' ? (o.total || o.body || o.text).split(',').map(x => length(x, at)) : [];
    let left = first(L('left'), L('lmargin'), L('inner'), L('innermargin'), ml, all), right = first(L('right'), L('rmargin'), L('outer'), L('outermargin'), mr, all);
    let top = first(L('top'), L('tmargin'), mt, all), bottom = first(L('bottom'), L('bmargin'), mb, all);
    const scale = parseFloat(o.scale) || 0.7;
    let w = first(L('textwidth'), L('width'), total[0]), h = first(L('textheight'), L('height'), total[1]);
    if (typeof o.lines === 'string' && +o.lines) h = +o.lines * at.size[1];
    if (w == null && left != null && right == null) right = left; else if (w == null && left == null && right != null) left = right;
    if (w == null) w = left != null ? pw - left - right : (parseFloat(o.hscale) || scale) * pw;
    if (left == null) left = right != null ? pw - w - right : (pw - w) / 2;
    if (h == null) {
      if (top != null && bottom != null) h = ph - top - bottom;
      else if (top == null && bottom == null) h = (parseFloat(o.vscale) || scale) * ph;
      else { if (top == null) top = bottom * 2 / 3; else bottom = top * 3 / 2; h = ph - top - bottom; }
    }
    if (top == null) top = bottom != null ? ph - h - bottom : (ph - h) * 2 / 5;
    if (!(w > 60 && h > 60) || (whole && !Object.keys(o).length)) return;
    at.text = [w, h];
    at.at = [left, top];
    if (L('columnsep') != null) at.sep = L('columnsep');
    if (L('footskip') != null) at.foot = L('footskip');
    if (o.twocolumn) at.columns = 2;
  }

  // What \tiny … \Huge are, in points: as the class or the style defines them.
  const NAMES = ['tiny', 'scriptsize', 'footnotesize', 'small', 'normalsize', 'large', 'Large', 'LARGE', 'huge', 'Huge'];
  const SMALL9 = [6, 7, 9, 9, 10, 12, 14.4, 17.28, 20.74, 24.88], POINTS = {
    10: [5, 7, 8, 9, 10, 12, 14.4, 17.28, 20.74, 24.88], 11: [6, 8, 9, 10, 10.95, 12, 14.4, 17.28, 20.74, 24.88], 12: [6, 8, 10, 10.95, 12, 14.4, 17.28, 20.74, 24.88, 24.88],
    neurips: SMALL9, corl: SMALL9, iclr: SMALL9, colm: SMALL9, icml: SMALL9, aistats: SMALL9, acl: [6, 7, 9, 9, 10.95, 12, 14.4, 17.28, 20.74, 24.88],
    aaai: [6, 7, 9, 9, 10, 10.95, 12, 14.4, 17.28, 20.74], ijcai: [6, 7, 9, 9, 10, 10.95, 12, 14.4, 17.28, 20.74],
    ieee: [5, 7, 8, 9, 10, 12, 14, 17, 20, 24], ieeecs: [5.02, 7.03, 8.03, 9.03, 9.54, 11.04, 12.05, 14.05, 17.06, 20.08],
    acm: [5, 6, 7, 8, 9, 10, 10.95, 12, 14.4, 17.28], 'acm-10': [6, 7, 8, 9, 10, 10.95, 12, 14.4, 17.28, 20.74], icassp: [5, 7, 8, 9, 9, 12, 14.4, 17.28, 20.74, 24.88],
  };
  // { small: 0.9 … }: of the text's size.
  function sizesOf(source) {
    const pre = preamble(source), venue = venueOf(source), { options } = classOf(pre), at = venue && VENUES[venue], size = at ? at.size[0] : options.includes('12pt') ? 12 : options.includes('11pt') ? 11 : 10;
    const own = POINTS[venue === 'acm' && size > 9.5 ? 'acm-10' : /^ieee(?!cs)/.test(venue) ? 'ieee' : venue] || POINTS[Math.min(12, Math.round(size))] || POINTS[10];
    const all = Object.fromEntries(NAMES.map((n, i) => [n, +(own[i] / own[4]).toFixed(4)]));
    // Their \baselineskip, as a part of the size itself.
    const lead = own[2] === own[3] && own[0] === 6 ? [7 / 6, 8 / 7, 10 / 9, 10 / 9, 1.1] : /^ieee/.test(venue) ? [1.2, 8 / 7, 9 / 8, 10 / 9, 1.2] : venue === 'acm' ? [1.2, 7 / 6, 8 / 7, 1.25, 11 / 9] : size > 11.5 ? [7 / 6, 9.5 / 8, 1.2, 1.242, 1.21] : size > 10.5 ? [7 / 6, 9.5 / 8, 11 / 9, 1.2, 1.242] : [1.2, 8 / 7, 9.5 / 8, 11 / 9, 1.2];
    Object.defineProperty(all, 'lead', { value: (by) => { const i = own.findIndex(p => Math.abs(p / own[4] - by) < 0.001); return +(lead[i] || 1.2).toFixed(4); } });
    return all;
  }

  function pageSetup(source, options) {
    const pre = preamble(source), cls = classOf(pre), styles = stylesOf(pre), venue = venueOf(source);
    const has = (re) => styles.some(s => re.test(s.name));
    const zh = /^ctex/.test(cls.name) || has(/^ctex$/) || (options && options.zh);
    let at;
    if (venue) at = { columns: 1, skip: 0, sep: 10, ...VENUES[venue] };
    else {
      const o = cls.options.join(',');
      const n = /\b12pt\b/.test(o) ? 12 : /\b11pt\b/.test(o) ? 11 : 10;
      at = { ...article(n), font: 'cm', skip: 0, sep: 10, foot: 30, columns: cls.options.includes('twocolumn') ? 2 : 1, page: /letterpaper/.test(o) ? LETTER : A4 };
      const t = TEXT[n], [h, top] = at.page === A4 ? t.a4 : t.letter;
      const w = at.columns === 2 ? at.page[0] - 146 : t.w;
      at.text = [w, h];
      at.at = [(at.page[0] - w) / 2, top];
      if (at.columns === 2) Object.assign(at, { indent: n === 10 ? 10 : 11, list: [at.list[0], at.list[1], n === 10 ? 20 : 21.9], head: [42, at.head[1], at.head[2]], abs: [at.h1[0], at.h1[1], 'b', at.h1[4], ...at.size, 0, ''] });
      if (cls.name === 'elsarticle') Object.assign(at, { title: [17.28, 22, ''], numbers: '.' });
      if (/^ctex/.test(cls.name) && /\\section|\\begin/.test(source)) at.h1 = [at.h1[0], at.h1[1], 'bm', at.h1[3], at.h1[4]];
    }
    if (venue === 'acm' && !cls.options.some(o => /^(?:sigconf|sigplan|sigchi)$/.test(o))) Object.assign(at, { columns: 1, text: [395.8, 595.8], at: [109.2, 84], size: [10, 12] });
    // The class of 2025: \baselinestretch 0.95, the addresses as large as the names.
    if (venue === 'interspeech' && /^interspeech$/i.test(cls.name)) Object.assign(at, { size: [9, 10.45], title: [14.4, 16.6, 'b'], author: [12, 14, 'i'], affil: [12, 14.3, ''], head: [30.7, 26, 34], abs: [12, 14, 'bm', 17.4, 9, 10.45, 0, ''], after: 10.45, cap: [9, 9.9, 18, 'i', ''], bib: [8, 9, 10.5] });
    if (/\bonecolumn\b/.test(cls.options.join(','))) at.columns = 1;
    if (options && options.columns) at.columns = options.columns;
    if (venue === 'cvpr' && !styles.some(s => /^(?:cvpr|iccv|wacv|3dv)/i.test(s.name) && /pagenumbers|review/.test(s.options))) at.foot = 0;

    // ── What the document sets itself ──
    if (has(/^(?:times|mathptmx|newtxtext|txfonts|stix2?|tgtermes)$/)) at.font = 'times';
    else if (has(/^(?:mathpazo|palatino|newpxtext|pxfonts|tgpagella)$/)) at.font = 'palatino';
    else if (has(/^(?:libertine|libertinus|newlibertine)$/)) at.font = 'libertine';
    else if (has(/^(?:helvet|lmodern)$/) && !venue) at.font = 'cm';
    if (has(/^parskip$/)) Object.assign(at, { indent: 0, skip: at.size[1] / 2 });
    if (has(/^fullpage$/)) Object.assign(at, { text: at.page.map(v => v - 144.54), at: [72.27, 72.27] });
    const geo = styles.find(s => s.name === 'geometry');
    if (geo) geometry(at, [geo.options, at.page === LETTER ? '' : ''].filter(Boolean).join(','), !!venue);
    for (const m of pre.matchAll(/\\geometry\s*\{([^{}]*(?:\{[^{}]*\}[^{}]*)*)\}/g)) geometry(at, m[1], !!venue);
    const width = at.text[0], dbl = [...(at.floats || [20, 12])]; // floats across both columns have lengths of their own
    const set = { dbltextfloatsep: v => { dbl[0] = v; }, dblfloatsep: v => { dbl[1] = v; }, textwidth: v => { if (v > 60) at.text = [v, at.text[1]]; }, textheight: v => { if (v > 60) at.text = [at.text[0], v]; }, columnsep: v => { at.sep = v; }, parindent: v => { at.indent = v; at.first = at.first && v; }, parskip: v => { at.skip = v; }, oddsidemargin: v => { at.at = [72.27 + v, at.at[1]]; at.side = true; },
      textfloatsep: v => { at.floats = [v, ...(at.floats || [20, 12, 12]).slice(1)]; }, floatsep: v => { const f = at.floats || [20, 12, 12]; at.floats = [f[0], v, f[2]]; }, intextsep: v => { at.floats = [...(at.floats || [20, 12, 12]).slice(0, 2), v]; },
      abovecaptionskip: v => { at.cap = [at.cap[0], at.cap[1], at.cap[2] - 10 + v, ...at.cap.slice(3)]; } };
    for (const m of pre.matchAll(/\\(?:setlength\s*\{?\s*\\([a-zA-Z]+)\s*\}?\s*\{([^{}]*)\}|(textwidth|textheight|columnsep|parindent|parskip|oddsidemargin)\s*=?\s*(-?[\d.]+\s*(?:pt|in|cm|mm|em|ex|pc)))/g)) {
      const v = set[m[1] || m[3]] && length(m[2] || m[4], at);
      if (v != null && set[m[1] || m[3]]) set[m[1] || m[3]](v);
    }
    if (at.text[0] !== width && !at.side && !geo) at.at = [Math.max(20, at.at[0] - (venue ? 0 : (at.text[0] - width) / 2)), at.at[1]];
    const own = /\\setlength\s*\{?\s*\\titlebox\s*\}?\s*\{?\s*([^{}\n]+)/.exec(pre.replace(/(^|[^\\])%[^\n]*/g, '$1')), box = BOXES[venue] && !(venue === 'uai' && has(/^uai/)) ? { ...BOXES[venue] } : null;
    if (box && own && length(own[1], at) > 0) box.high = length(own[1], at);
    const people = venue in AUTHORS ? AUTHORS[venue] : !venue ? AUTHORS[''] : {};
    let stretch = 1;
    for (const m of pre.matchAll(/\\(?:linespread|setstretch)\s*\{([\d.]+)\}|\\renewcommand\s*\{?\\baselinestretch\}?\s*\{([\d.]+)\}|\\(onehalfspacing|doublespacing)/g)) stretch = m[3] ? (m[3][0] === 'o' ? 1.25 : 1.667) : parseFloat(m[1] || m[2]) || 1;
    if (zh) { stretch *= /^ctex/.test(cls.name) || has(/^ctex$/) ? 1.3 : 1.15; at.indent = at.first = 2 * at.size[0]; }
    // \captionsetup and the options of the caption package.
    const capKeys = [...styles.filter(s => s.name === 'caption').map(s => s.options), ...[...pre.matchAll(/\\captionsetup\s*\{((?:[^{}]|\{[^{}]*\})*)\}/g)].map(m => m[1])].map(keysOf);
    let [cs, cl, cd, cstyle = '', cname = ''] = at.cap;
    if (has(/^eccv$/)) cd -= 3.5;
    // The caption package sets captions its own way, whatever the class does:
    // in the type of the text, 10pt from the picture.
    if (plainCaptions(venue, styles)) [cs, cl, cd, cstyle, cname] = [at.size[0], at.size[1], 10 + 0.7 * at.size[1], '', ''];
    for (const k of capKeys) {
      for (const s of ['small', 'footnotesize', 'scriptsize', 'normalsize', 'large']) if (k[s] === true) k.font = s;
      const { tiny, scriptsize, footnotesize, small, normalsize, large } = sizesOf(source), sizes = { tiny, scriptsize, footnotesize, small, normalsize, large }, f = String(k.font || '');
      for (const s in sizes) if (new RegExp(`\\b${s}\\b`).test(f)) { cs = at.size[0] * sizes[s]; cl = cs * 1.2; }
      const kind = (t) => (/\b(?:bf|bold|bfseries)\b/.test(t) ? 'b' : '') + (/\bit/.test(t) ? 'i' : '') + (/\bsc\b/.test(t) ? 'c' : '');
      if (kind(f)) cname = cstyle = kind(f);
      if (k.labelfont !== undefined) cname = kind(String(k.labelfont));
      if (k.textfont !== undefined) cstyle = kind(String(k.textfont));
      const skip = k.skip && length(k.skip, at);
      if (skip != null && skip !== undefined && k.skip) cd += skip - 10;
    }

    // ── To CSS ──
    const [size, line] = [at.size[0], at.size[1] * stretch];
    const px = (v) => `${+(v * PT).toFixed(3)}px`;
    // From one baseline to the next, less what the two lines take themselves.
    const gap = (d, a, b) => d - (a[1] + b[1]) / 2 - 0.335 * (b[0] - a[0]);
    const body = [size, line], plain = [size, at.size[1]];
    const wide = (d) => d * (0.5 + 0.5 * stretch);
    const family = fontAt(at.font, size);
    const font = (s, l, style = '') => `${/i/.test(style) ? 'italic' : 'normal'} ${/c/.test(style) ? 'small-caps' : 'normal'} ${/b/.test(style) ? 700 : 400} ${px(s)}/${+(l / s).toFixed(4)} ${fontAt(/s/.test(style) ? at.sans || 'cmss' : at.font, s)}`;
    const align = (style, other = 'left') => (/m/.test(style) ? 'center' : /l/.test(style) ? 'left' : other);
    const rows = at.tableSize || plain, tableGap = plainCaptions(venue, styles) ? cl + 10.1 : venue ? ABOVE[venue] + (has(/^eccv$/) ? 3.3 : 0) : at.cap[1] + 0.1 + (has(/^(?:sub)?caption$/) ? 10 : 0);
    const rules = at.rules || [0, 0, 0, 0], below = at.title[1] / 2 - 0.335 * at.title[0];
    const disp = (SETTING[venue] || {}).display || [size, size, 0, size < 10.5 ? 6 : 6.5];
    // Where the baseline is in a line of CSS, over its middle; what is left
    // under a last line; and from a float to the first baseline (\topskip).
    const mid = at.font === 'cm' && size < 10.5 ? 0.375 : at.font === 'palatino' && !at.sans ? 0.2 : 0.335;
    const under = (f) => f[1] / 2 - mid * f[0], over = (f) => f[1] / 2 + mid * f[0];
    const floats = at.floats || [20, 12, size > 11.5 ? 14 : 12], skip0 = (at.topskip || Math.round(size)) - over(body), floatText = floats[0] + skip0;
    const pack = has(/^(?:sub)?caption$/), eccv = has(/^eccv$/), strut = pack || eccv || STRUTS.test(venue), first = /^ieee/.test(venue) ? 3.3 : !pack && (!venue || FIRST.test(venue)) ? cd - cl : 0;
    // The white around theorems. amsthm: \topsep above, and \parskip below too.
    // LaTeX's own: a trivlist, with \partopsep and \parskip on both sides.
    // amsthm's proof is one with a \topsep of 6pt.
    const ams = venue === 'acm' || has(/^(?:amsthm|ntheorem|thmtools|newtxthm)$/) || /^ams(?:art|book|proc)$/.test(cls.name) || /\\theoremstyle(?![a-zA-Z])/.test(source) || (!/^(?:jmlr|llncs)$/.test(venue) && /\\begin\s*\{proof\}/.test(source));
    const [topsep, partop] = TOPSEP[venue] || (venue ? [4, 1] : size > 11.5 ? [10, 3] : size > 10.5 ? [9, 3] : [8, 2]), skips = at.skip || 0;
    const thm = {
      'thm-above': px(ams ? topsep : topsep + partop + skips), 'thm-below': px(topsep + (ams ? 0 : partop) + skips),
      'rem-above': px(ams ? topsep / 2 : topsep + partop + skips), 'rem-below': px(ams ? topsep / 2 + skips : topsep + partop + skips), 'proof-gap': px(6 + partop + skips),
    };
    const vars = {
      'font': font(size, line), 'family': family, 'sans': fontAt(at.sans || 'cmss', size), 'mono': fontAt(has(/^(?:inconsolata|zi4)$/) ? 'inconsolata' : at.mono || (at.font === 'times' && has(/^(?:times|courier|aaai\d*|ijcai\d*|icml\d*|cvpr|iccv|wacv|acl)$/) ? 'courier' : 'cmtt'), size), 'size': px(size), 'line': px(line),
      'indent': px(at.indent), 'first': px(at.first || 0), 'skip': px(at.skip || 0),
      'title-font': font(...at.title), 'title-align': /l/.test(at.title[2]) ? 'justify' : align(at.title[2], 'center'), 'title-case': /u/.test(at.title[2]) ? 'uppercase' : 'none',
      // TeX puts a big first line higher than CSS does: above the text's top.
      'title-top': px(Math.max(0, at.head[0] - (at.rules ? rules[0] + rules[2] : at.title[1] / 2 + 0.335 * at.title[0]))),
      'title-rise': px(venue === 'tmlr' ? Math.min(0, at.head[0] - at.title[1] / 2 - 0.335 * at.title[0]) : 0),
      'title-gap': px(at.rules ? at.head[1] - rules[3] - rules[1] - at.author[1] / 2 - 0.335 * at.author[0] : gap(at.head[1], at.title, at.author)),
      'author-font': font(...at.author.slice(0, 2), at.author[2].toLowerCase()), 'author-align': align(at.author[2], 'center'),
      'affil-font': font(...(at.affil ? at.affil : [at.author[0], at.author[1], at.author[2].replace(/B/, '').toLowerCase()])),
      'abs-gap': px(box ? (at.box || box.high + 11.4) - (at.box ? BOXES[venue].high : box.high) - at.abs[1] / 2 - 0.335 * at.abs[0] : gap(at.head[2], at.affil || at.author, at.abs)),
      'author-row': px(people.row || 0.6 * at.author[0]), 'author-side': people.side || align(at.author[2], 'center'), 'author-pad': px(people.pad || 0), 'author-between': px(people.between || (people.side ? 0 : 2 * at.author[0])),
      'title-box': px(box ? 0 : at.box ? at.box - at.abs[1] / 2 - 0.335 * at.abs[0] - gap(at.head[2], at.affil || at.author, at.abs) : 0),
      'abs-head': font(...at.abs.slice(0, 3)), 'abs-align': align(at.abs[2]), 'abs-case': /u/.test(at.abs[2]) ? 'uppercase' : 'none',
      'abs-font': font(at.abs[4], at.abs[5] * stretch, at.abs[7]), 'abs-inset': px(at.abs[6]), 'abs-below': px(/r/.test(at.abs[2]) ? 0 : gap(at.abs[3], at.abs, at.abs.slice(4))),
      'abs-after': px(Math.max(0, gap(at.after || AFTER[venue] || at.h1[3], at.abs.slice(4), at.h1))),
      'abs-first': px(/n/.test(at.abs[7] + at.abs[2]) ? at.indent : 0),
      'par-gap': px(Math.max(0, gap(wide(at.par[1]), body, body))), 'par-font': `${/i/.test(at.par[0]) ? 'italic' : 'normal'} normal ${/b/.test(at.par[0]) ? 700 : 400} 1em/1 ${family}`, 'par-indent': px(/n/.test(at.par[0]) ? at.indent : 0),
      'list-gap': px(Math.max(0, gap(at.list[0], plain, plain))), 'item-gap': px(Math.max(0, gap(at.list[1], plain, plain))), 'list-inset': px(at.list[2]), 'bullet': at.dash ? '"–"' : at.font === 'times' ? '"•"' : '"\u2219"',
      ...thm,
      // \u2219 in KaTeX_Main is the bullet of Computer Modern, which most fonts leave as it is.
      'bullet-font': at.font === 'times' || at.dash ? '"Times New Roman", "Nimbus Roman", serif' : 'KaTeX_Main, serif',
      'cap-font': font(cs, cl, cstyle), 'cap-label': font(cs, cl, cname), 'cap-gap': px(cd - over([cs, cl])), 'cap-low': px((strut ? 0.3 * cl : 0.2 * cs) - under([cs, cl])), 'cap-first': px(first + (strut ? 0.7 * cl : 0.69 * cs) - over([cs, cl])), 'cap-below': px(tableGap - under([cs, cl]) - 0.75 - 0.7 * rows[1]), 'row-low': px(mid * rows[0] - 0.2 * rows[1]), 'row': +(rows[1] / rows[0]).toFixed(4),
      'center': px(venue ? CENTER[venue] : size > 11.5 ? 13.5 : size > 10.5 ? 12.4 : 10), 'subcap-font': font(...(at.subcap || [cs, cl])),
      'bib-font': font(at.bib[0], at.bib[1]), 'bib-gap': px(Math.max(0, at.bib[2] - at.bib[1])),
      'note-font': font(...at.note), 'note-rule': NOTE_RULE[venue] === undefined ? '40%' : px(NOTE_RULE[venue]), 'float-text': px(floatText), 'float-low': px(floats[0]), 'float-gap': px(floats[1]), 'wide-text': px((at.columns === 2 ? dbl[0] : floats[0]) + skip0), 'wide-gap': px(at.columns === 2 ? dbl[1] : floats[1]), 'float-in': px(floats[2]),
      'table-font': at.tableSize ? font(...at.tableSize) : 'inherit', 'eq-gap': px(disp[0]), 'eq-below': px(disp[1]), 'eq-short': px(disp[2]), 'eq-short-below': px(disp[3]),
      'rule-top': px(rules[0]), 'rule-low': px(rules[1]), 'rule-up': px(Math.max(0, rules[2] - at.title[1] / 2 - 0.335 * at.title[0])), 'rule-down': px(Math.max(0, rules[3] - below)),
    };
    for (const [k, h] of [['h1', at.h1], ['h2', at.h2], ['h3', at.h3]]) {
      const run = /r/.test(h[2]);
      Object.assign(vars, {
        [k + '-font']: font(...h), [k + '-align']: align(h[2]), [k + '-case']: /u/.test(h[2]) ? 'uppercase' : 'none',
        [k + '-above']: px(Math.max(0, gap(wide(h[3]), body, h))), [k + '-below']: px(run ? 0 : gap(wide(h[4]), h, body)), [k + '-indent']: px(/n/.test(h[2]) ? at.indent : 0),
      });
    }
    // \IEEEraisesectionheading: above the columns, a line and a half over the text.
    const raised = venue === 'ieeecs' && /(?:^|[^\\])\\IEEEraisesectionheading\s*\{/m.test(String(source).replace(/(^|[^\\])%[^\n]*/g, '$1')) ? 21.8 + (at.h1[1] - line) / 2 : 0;
    const classes = [`latex-look-${venue || 'article'}`, at.columns === 2 && 'two', at.rules && 'title-rules', /r/.test(at.abs[2]) && 'abs-run', /r/.test(at.h3[2]) && 'h3-run', at.compact && 'lists-flush', plainCaptions(venue, styles) && 'captions-plain', venue === 'jmlr' && !plainCaptions(venue, styles) && 'captions-list', !ams && !/^(?:llncs|ieee)/.test(venue) && 'theorems-plain', people.side && 'authors-tables', people.points && 'authors-points', people.last && 'authors-last', box && 'title-boxed', plainUrls(venue, pre) && 'urls-plain'].filter(Boolean);
    // ── For breaking paragraphs into lines ──
    const micro = styles.filter(s => s.name === 'microtype');
    const tex = {
      size: size * PT, pretolerance: 100, exhyphen: 50, line: 10, rel: 500, bin: 700,
      ...TEX, ...(venue || at.columns === 2 ? {} : { tolerance: 200, emergency: 0 }), ...SETTING[venue],
    };
    if (micro.length) tex.micro = !micro.some(m => /(?:expansion|protrusion|activate)\s*=\s*(?:false|\{?none)|\b(?:draft|disable)\b/.test(m.options));
    // \frenchspacing: no wider space after a full stop.
    tex.french = /^(?:llncs|ieee\w*|acm|uai)$/.test(venue) ? !/\\nonfrenchspacing/.test(pre) : /\\frenchspacing(?![a-zA-Z])/.test(pre);
    // \allowdisplaybreaks[1…4]: what it costs to end a page between two rows of
    // a formula (amsmath's \@getpen); without it none does.
    const between = /\\allowdisplaybreaks(?![a-zA-Z])\s*(?:\[\s*([0-4])\s*\])?/.exec(hx.mask(source));
    if (between) tex.rows = [10000, 9999, 6999, 2999, 0][between[1] === undefined ? 4 : between[1]];
    if (/\\sloppy(?![a-zA-Z])/.test(pre)) Object.assign(tex, { tolerance: 9999, emergency: 3 });
    for (const [re, k] of [[/\\tolerance\s*=?\s*(\d+)/, 'tolerance'], [/\\hyphenpenalty\s*=?\s*(\d+)/, 'hyphen'], [/\\exhyphenpenalty\s*=?\s*(\d+)/, 'exhyphen'], [/\\widowpenalty\s*=?\s*(\d+)/, 'widow'], [/\\clubpenalty\s*=?\s*(\d+)/, 'club']]) { const m = re.exec(pre); if (m) tex[k] = +m[1]; }
    const es = /\\(?:emergencystretch\s*=?|setlength\s*\{?\\emergencystretch\}?)\s*\{?\s*([\d.]+\s*[a-z]+)/.exec(pre);
    tex.emergency = (es ? length(es[1], at) : tex.emergency * size) * PT;
    tex.lineskip *= PT;
    tex.lineHeight = line * PT;
    tex.display = disp.map(v => v * PT);
    // What that white gives, [stretch, shrink]: above, after a short line, below, below that.
    const IEEEQ = [[3, 1], [3, 0], [3, 1], [3, 1]], give = /^ieee/.test(venue) ? IEEEQ : venue === 'acm' ? [[1.3, 1.3], [0, 0], [1.3, 1.3], [0.6, 0.6]] : size < 9.5 ? [[3, 4], [2, 0], [3, 4], [2, 2]]
      : size < 10.5 || disp[0] === 7 ? [[2, 5], [3, 0], [2, 5], [3, 3]] : [[3, size > 11.5 ? 7 : 6], [3, 0], [3, size > 11.5 ? 7 : 6], [3.5, 3]];
    tex.eq = give.map(g => g.map(v => v * PT));
    const ex = at.size[0] * 0.43, normal = [[ex, ex * 0.2], [ex * 0.2, 0], [ex, ex * 0.2], [ex * 0.2, 0], [ex, ex * 0.2], [ex * 0.2, 0], [ex, ex * 0.2], [at.size[0] > 11.5 ? 4 : at.size[0] > 10.5 ? 3 : 2, 4], [4, 2]];
    const scaled = (l) => l.map(g => g.map(v => v * PT));
    Object.assign(tex, {
      heads: scaled(GLUE[venue] || normal), parskip: at.skip ? 0 : (venue === 'acm' ? 0 : 1) * PT,
      // \flushbottom: all columns end at the same height.
      flush: at.columns === 2 || (!!venue && venue !== 'interspeech') ? !/\\raggedbottom/.test(pre) : /\\flushbottom/.test(pre) || cls.options.includes('twoside') || /^book$/.test(cls.name),
    });
    const frac = [...(FLOATS[venue] || [0.7, 0.3, 0.2, 0.5, 0.7, 2, 3, 2, 1])];
    ['topfraction', 'bottomfraction', 'textfraction', 'floatpagefraction', 'dbltopfraction'].forEach((k, i) => { const m = new RegExp('\\\\' + k + '\\}?\\s*\\{\\s*([\\d.]+)').exec(pre); if (m) frac[i] = +m[1]; });
    [['topnumber', 5], ['totalnumber', 6], ['dbltopnumber', 7], ['bottomnumber', 8]].forEach(([k, i]) => { const m = new RegExp('\\\\setcounter\\s*\\{' + k + '\\}\\s*\\{(\\d+)').exec(pre); if (m) frac[i] = +m[1]; });

    const face = (v) => /^(\S+) \S+ (\S+) \S+ ("[^"]+")/.exec(v);
    const fonts = [...new Set(Object.values(vars).map(face).filter(Boolean).map(m => `${m[1]} ${m[2]} 10px ${m[3]}`)
      .concat(['italic 400', 'normal 700', 'normal 400'].map(k => `${k} 10px ${family.split(',')[0]}`)))];
    const run = hx.runningOf(source, { venue, pre, options: cls.options, styles, zh: !!zh, at, style: options && options.style });
    const running = { ...run, y: run.y * PT, rule: run.rule && run.rule.map(v => v * PT), font: run.sans ? font(run.font[0], run.font[1], '').replace(/"[^]*$/, fontAt(run.sans, run.font[0])) : font(...run.font), low: run.low && { ...run.low, extra: run.low.extra * PT } };
    return {
      name: venue || 'article', columns: at.columns, running, zh: !!zh, tex, fonts,
      width: at.page[0] * PT, height: at.page[1] * PT,
      left: at.at[0] * PT, top: at.at[1] * PT, textWidth: at.text[0] * PT, textHeight: at.text[1] * PT,
      columnSep: at.sep * PT, columnWidth: (at.columns === 2 ? (at.text[0] - at.sep) / 2 : at.text[0]) * PT,
      foot: at.foot * PT, numbered: at.foot > 0 && !/\\pagestyle\s*\{empty\}/.test(pre),
      floatText: floatText * PT, floatLow: floats[0] * PT, floatGap: floats[1] * PT,
      topFraction: frac[0], floats: frac,
      titleBox: box && {
        high: box.high * PT, top: [0, 0, (box.top || 0) * PT], grows: box.grows, end: box.end.map((v, i) => (i === 1 ? v : v * PT)),
        ...Object.fromEntries([['author', at.title, at.author], ['and', at.author, at.author], ['affil', at.affil || at.author, at.affil || at.author], ['mail', at.affil || at.author, at.affil || at.author]].map(([k, a, b]) => [k, [gap(box[k][0], a, b) * PT, box[k][1], box[k][2] * PT]])),
      },
      title: /^ieee/.test(venue) && at.columns === 2 ? { line: line * PT, norm: (/journal|cs/.test(venue) ? 2.5 : 1) * line * PT, least: (/journal|cs/.test(venue) ? 2 : 0.75) * line * PT, topskip: at.topskip * PT, skip: 5.4 * PT, raised: raised * PT, first: (at.topskip - over(raised ? body : venue === 'ieeecs' ? at.h1 : at.abs)) * PT } : null,
      classes, vars: Object.fromEntries(Object.entries(vars).map(([k, v]) => ['--pg-' + k, v])),
    };
  }

  // ── What a class prints in place of LaTeX's own words and numbers ──
  // number: how the number of a heading is written in front of it.
  const dot = (n) => n + '.';
  const DIALECT = {
    cvpr: { number: dot, captions: { '': { sep: '.' } }, cref: { section: ['Sec.', 'Secs.'], table: ['Tab.', 'Tabs.'], figure: ['Fig.', 'Figs.'], equation: ['Eq.', 'Eqs.'] }, Cref: { section: ['Section', 'Sections'], table: ['Table', 'Tables'], figure: ['Figure', 'Figures'], equation: ['Equation', 'Equations'] } },
    icml: { number: dot, captions: { '': { sep: '.' } } },
    ieee: { captions: { figure: { name: 'Fig.', sep: '.' }, table: { name: 'TABLE', sep: '' } }, depth: 4 },
    llncs: { captions: { figure: { name: 'Fig.', sep: '.' }, table: { sep: '.' } }, depth: 2 },
    interspeech: { number: dot }, icassp: { number: dot, captions: { figure: { name: 'Fig.', sep: '.' }, table: { sep: '.' } } },
    ijcai: { depth: 2 }, aaai: { depth: 0 },
  };
  DIALECT.ieeecs = DIALECT.ieee;
  DIALECT.ieee = DIALECT.ieeejournal = DIALECT.ieeeconf = {
    ...DIALECT.ieee,
    formats: { section: '\\Roman{section}', subsection: '\\thesection-\\Alph{subsection}', subsubsection: '\\thesubsection\\arabic{subsubsection}', table: '\\Roman{table}' },
    number: (n, kind, count) => (kind === 'section' ? `${n}.` : kind === 'subsection' ? `${String.fromCharCode(64 + ((count - 1) % 26) + 1)}.` : kind === 'subsubsection' ? `${count})` : n),
  };
  const MEASURED = /^(?:|cvpr|acl|acm|uai|interspeech|aaai|ijcai)$/; // these load it themselves, or are measured with it
  // \url is set in typewriter, unless \urlstyle or the class says otherwise.
  const plainUrls = (venue, pre) => {
    const own = [...pre.matchAll(/\\urlstyle\s*\{(\w+)\}|\\UrlFont\}?\s*\{(?:[^{}]|\{[^{}]*\})*?\\(rm|sf)/g)].pop();
    return own ? (own[1] || own[2]) !== 'tt' : /^(?:aaai|acm|corl|ijcai)$/.test(venue);
  };
  const plainCaptions = (venue, styles) => !MEASURED.test(venue) && styles.some(s => /^(?:sub)?caption$/.test(s.name) && !/caption\s*=\s*false|compatibility\s*=\s*true/.test(s.options)) && !styles.some(s => s.name === 'eccv');
  function dialectOf(source) {
    const from = hx.printing || source, venue = venueOf(from), own = DIALECT[venue] || {}, styles = stylesOf(preamble(from));
    if (!own.captions || !(styles.some(s => s.name === 'eccv') || plainCaptions(venue, styles))) return own;
    return { ...own, captions: Object.fromEntries(Object.entries(own.captions).map(([k, v]) => [k, { ...v, sep: ':' }])) };
  }

  // How a document cites, by the packages, class and style it loads:
  //   mode   'numbers', 'authoryear' (natbib), 'named' (IJCAI), or '' when
  //          nothing says so and the bibliography itself has to
  //   open, close, sep, aysep, yysep   natbib's punctuation
  //   sort, compress, apart            how several numbers are set
  //   short  \cite means \citep
  const NAT = { neurips: {}, iclr: {}, icml: {}, tmlr: {}, colm: {}, jmlr: {}, acl: { short: true }, aaai: { short: true, aysep: '' }, corl: { mode: 'numbers' }, cvpr: { mode: 'numbers', sort: true, compress: true }, acm: { mode: 'numbers', sort: true, compress: true, yysep: ',' } };
  function citeStyle(source) {
    const pre = preamble(source), venue = venueOf(source), cls = classOf(pre), styles = stylesOf(pre), has = (n) => styles.find(s => s.name === n);
    const how = { mode: '', open: '(', close: ')', sep: ';', aysep: ',', yysep: ',', sort: false, compress: false, apart: /^(?:IEEEtran|ieeeconf)$/i.test(cls.name) || !!has('spconf'), short: false, nat: false };
    if (venue === 'ijcai' || has('named')) return { ...how, mode: 'named', open: '[', close: ']', short: true };
    const bl = has('biblatex');
    if (bl) return { ...how, mode: /style\s*=\s*(?:authoryear|apa|chicago|mla|bath|ext-authoryear)/.test(bl.options) ? 'authoryear' : 'numbers', apart: /style\s*=\s*ieee/.test(bl.options), nat: true, sort: /sortcites/.test(bl.options), open: /style\s*=\s*(?:authoryear|apa)/.test(bl.options) ? '(' : '[', close: /style\s*=\s*(?:authoryear|apa)/.test(bl.options) ? ')' : ']' };
    const own = NAT[venue] && !styles.some(s => /nonatbib/.test(s.options)), loaded = has('natbib');
    const passed = [...pre.matchAll(/\\PassOptionsToPackage\s*\{([^{}]*)\}\s*\{natbib\}/g)].map(m => m[1]).join(',');
    if (!own && !loaded) {
      const cite = !!has('cite') || venue === 'llncs', opt = has('cite') ? has('cite').options : '';
      return { ...how, open: '[', close: ']', mode: venue || cite ? 'numbers' : '', sort: cite && !/nosort/.test(opt), compress: cite && !/nocompress/.test(opt) };
    }
    Object.assign(how, { mode: 'authoryear', nat: true }, own ? NAT[venue] : null);
    if (how.mode === 'numbers') Object.assign(how, { open: '[', close: ']', sep: ',' });
    const options = (text) => {
      for (const o of text.split(/,(?![^{}]*\})/).map(x => x.trim())) {
        const v = /^(open|close|citesep|aysep|yysep)\s*=\s*\{?([^{}]*)\}?$/.exec(o);
        if (v) how[v[1] === 'citesep' ? 'sep' : v[1]] = v[2].trim();
        else if (/^(?:numbers|super)$/.test(o)) Object.assign(how, { mode: 'numbers', ...(how.set ? null : { open: '[', close: ']', sep: ',' }) });
        else if (o === 'authoryear') { if (how.mode !== 'authoryear') Object.assign(how, { mode: 'authoryear', sep: ';', open: '(', close: ')' }); }
        else if (o === 'round') Object.assign(how, { open: '(', close: ')', set: true });
        else if (o === 'square') Object.assign(how, { open: '[', close: ']', set: true });
        else if (o === 'comma') how.sep = ','; else if (o === 'semicolon' || o === 'colon') how.sep = ';';
        else if (o === 'sort') how.sort = true; else if (/^sort&compress$/.test(o)) how.sort = how.compress = true; else if (o === 'compress') how.compress = true;
      }
    };
    options(passed);
    if (loaded) options(loaded.options);
    for (const m of pre.matchAll(/\\setcitestyle\s*\{((?:[^{}]|\{[^{}]*\})*)\}|\\(?:bibpunct|setcitepunct)\s*(?:\[[^\]]*\])?\s*\{([^{}]*)\}\s*\{([^{}]*)\}\s*\{([^{}]*)\}\s*\{([^{}]*)\}\s*\{([^{}]*)\}\s*\{([^{}]*)\}|\\citestyle\s*\{(\w+)\}/g)) {
      if (m[1] !== undefined) options(m[1]);
      else if (m[8]) { if (/authoryear|nature|agsm|plainnat/.test(m[8])) options(/authoryear/.test(m[8]) ? 'authoryear' : ''); } else Object.assign(how, { open: m[2], close: m[3], sep: m[4], mode: /[ns]/.test(m[5]) ? 'numbers' : 'authoryear', aysep: m[6], yysep: m[7] });
    }
    // \let\cite\citep
    const alias = /\\(?:let\s*\\cite\s*=?\s*|renewcommand\s*\*?\s*\{?\\cite\}?\s*\{\s*)\\cite(p|t|alp)(?![a-z])/.exec(pre);
    if (alias) how.short = alias[1] !== 't';
    delete how.set;
    return how;
  }
  // Of those bibliography styles the entries have no author-year label, and
  // natbib falls back to numbers.
  const LABELLED = /nat|IEEEtranN|apalike|iclr|icml|aaai|acl|colm|tmlr|jmlr|harv|apa|named|chicago|agsm|neurips|ACM-Reference|ims|spbasic|sn-/i;
  const numbersOnly = (style) => !!style && !LABELLED.test(style);

  // \setlist[itemize,1]{nosep, …} of enumitem: [{ names, keys }].
  let asked, lists = [];
  function listSettings(source) {
    if (source === asked) return lists;
    asked = source;
    lists = [...preamble(source).matchAll(/\\set(list|itemize|enumerate|description)\*?\s*(?:\[([^\]]*)\])?\s*\{((?:[^{}]|\{[^{}]*\})*)\}/g)]
      .map(m => ({ names: [...(m[1] === 'list' ? [] : [m[1]]), ...(m[2] || '').split(',').map(n => n.trim()).filter(Boolean)], keys: m[3] }));
    return lists;
  }

  Object.assign(hx, { sizesOf, venueOf, pageSetup, dialectOf, listSettings, citeStyle, numbersOnly });
})();

// ── src/running.js ──
// What a class prints around the text: the running heads, the page numbers,
// and the notice of the conference on the first page.
//
// hx.runningOf(source, at) → {
//   y        the baseline of the heads, in TeX points from the top of the page
//   font     [size, line, style] of the heads
//   rule     [thickness, distance below the baseline] of the line under them
//   first, odd, even   { head: [left, middle, right], foot: [left, middle, right] },
//            as HTML; <i data-page></i> stands for the page number and
//            <i data-mark="1"></i>, "2" for the section and subsection
//   low      a notice at the foot of the first column, below its footnotes:
//            { html, rule: 'full' | 'short' | '', extra: how far below the text }
//   notes    notices among the footnotes of page 1
// }
// at: { venue, pre, options, styles, has, at, style(name) }, from pageSetup().
(function () {
  'use strict';

  const PAGE = '<i data-page></i>', NONE = ['', '', ''];
  const nth = (n) => n + (/1[1-3]$/.test(n) ? 'th' : { 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th');
  const TIMES = { neurips: 1986, icml: 1983, aistats: 1997, uai: 1984, corl: 2016 }; // the year before the first
  const WHERE = {
    neurips: {}, icml: { 2024: ['Vienna, Austria', 235], 2025: ['Vancouver, Canada', 267], 2026: ['Seoul, South Korea', 306] },
    aistats: { 2024: ['Valencia, Spain', 238], 2025: ['Mai Khao, Thailand', 258], 2026: ['Tangier, Morocco', 300] },
    corl: { 2023: ['Atlanta, USA'], 2024: ['Munich, Germany'], 2025: ['Seoul, Korea'] },
  };

  function runningOf(source, { venue, pre, options, styles, zh, at, style }) {
    const m = hx.mask(source);
    // The arguments of the last \name in the source: [optional, first, second, …].
    const args = (name, count = 1, text = source, masked = m) => {
      let got = null;
      for (const x of masked.matchAll(new RegExp('\\\\' + name + '(?![a-zA-Z@])\\s*\\*?', 'g'))) {
        if (/\\(?:def|let|newcommand|renewcommand|providecommand)\*?\s*\{?\s*$/.test(masked.slice(Math.max(0, x.index - 24), x.index))) continue;
        let i = x.index + x[0].length;
        const out = [null];
        const skip = () => { while (/\s/.test(masked[i] || '')) i++; };
        const take = (open, close) => {
          skip();
          if (masked[i] !== open) return null;
          for (let k = i, d = 0; k < masked.length; k++) {
            if (masked[k] === '\\') { k++; continue; }
            if (masked[k] === '{') d++; else if (masked[k] === '}') d--;
            if (masked[k] === close && d === 0) { const t = text.slice(i + 1, k); i = k + 1; return t; }
          }
          return null;
        };
        out[0] = take('[', ']');
        for (let k = 0; k < count; k++) { const g = take('{', '}'); if (g === null) break; out.push(g); }
        if (out.length > 1 || count === 0) got = out;
      }
      return got;
    };
    const defined = (name) => { const x = new RegExp('\\\\(?:def\\s*\\\\' + name + '|(?:re)?newcommand\\*?\\s*\\{?\\s*\\\\' + name + '\\s*\\}?)\\s*\\{([^{}]*(?:\\{[^{}]*\\}[^{}]*)*)\\}').exec(m); return x ? source.slice(x.index + x[0].length - 1 - x[1].length, x.index + x[0].length - 1) : null; };
    const defs = pre.replace(/\\documentclass[^{}]*\{[^{}]*\}|\\usepackage\s*(?:\[[^\]]*\])?\s*\{[^{}]*\}/g, '');
    const html = (tex) => {
      const t = String(tex || '').replace(/(^|[^\\])%[^\n]*\n?/g, '$1').replace(/\\(?:thanks|footnote|footnotemark|footnotetext)\s*(?:\[[^\]]*\])?\s*(?:\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\})?/g, '').replace(/\\\\(?:\s*\[[^\]]*\])?|\\(?:newline|linebreak)(?![a-zA-Z])/g, ' ').replace(/\s+/g, ' ').trim();
      if (!t) return '';
      if (!/[\\${}~`'"-]/.test(t)) return t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      try { return hx.inlineIn(defs, t.replace(/\\thepage(?![a-zA-Z])/g, 'HXPAGE').replace(/\\leftmark(?![a-zA-Z])/g, 'HXMARKA').replace(/\\rightmark(?![a-zA-Z])/g, 'HXMARKB')).replace(/HXPAGE/g, PAGE).replace(/HXMARKA/g, '<i data-mark="1"></i>').replace(/HXMARKB/g, '<i data-mark="2"></i>'); } catch { return ''; }
    };
    const name = (re) => (styles.find(s => re.test(s.name)) || { name: '', options: '' });
    const pkg = name({ neurips: /^(?:neurips|nips)/i, icml: /^icml/i, iclr: /^iclr/i, colm: /^colm/i, corl: /^corl/i, tmlr: /^tmlr/i, aistats: /^aistats/i, jmlr: /^jmlr/i }[venue] || /^$/);
    const opts = (pkg.options || '').split(',').map(o => o.trim()), on = (o) => opts.includes(o) || options.includes(o);
    const file = (pkg.name && style && style(pkg.name)) || '';
    const year = +(/20\d\d/.exec(pkg.name || '') || /\\@(?:neuripsyear|conferenceyear)\}\s*\{?(20\d\d)/.exec(file)?.slice(1) || [0])[0];
    // A string of the style file itself, when the paper brings one.
    const own = (re) => { const x = re.exec(file); return x && !/\\@|\\if/.test(x[1]) ? x[1].replace(/\s+/g, ' ').trim() : ''; };
    const [place, volume] = (WHERE[venue] || {})[year] || [];
    const count = year ? nth(year - TIMES[venue]) : '';

    const size = at.size[0], both = (head, foot) => ({ head, foot });
    const number = at.foot > 0 ? ['', PAGE, ''] : NONE;
    const out = { y: 0, font: [size, at.size[1], ''], rule: null, first: both(NONE, number), odd: both(NONE, number), even: both(NONE, number), low: null, notes: [], numberFont: [size, at.size[1], ''] };
    const all = (head, foot) => { out.odd = both(head, foot || out.odd.foot); out.even = both(head, foot || out.even.foot); };
    // From the baseline of the head to the first of the text.
    const above = (d) => { out.y = at.at[1] + Math.max(10, size) - d; };
    const title = () => { const t = args('title') || args('aistatstitle') || args('icmltitle'); return t ? html(t[0] && venue !== 'aistats' ? t[0] : t[1]) : ''; };
    const list = (names) => (names.length < 3 ? names.join(' and ') : `${names.slice(0, -1).join(', ')}, and ${names[names.length - 1]}`);
    let fancy = false;

    if (venue === 'iclr' || venue === 'colm') {
      const V = venue.toUpperCase(), done = venue === 'iclr' ? /\\iclrfinalcopy(?![a-zA-Z])/.test(m) : on('final');
      const t = venue === 'colm' && on('preprint') ? 'Preprint. Under review.' : `${done ? 'Published' : 'Under review'} as a conference paper at ${V} ${year || ''}`.trim();
      const heads = [...file.matchAll(/\\lhead\{([^{}]*)\}/g)].map(x => x[1]);
      const line = [html(heads.find(h => (/^Published|^Accepted|^To appear/i.test(h) ? 'done' : /^Preprint/i.test(h) ? 'pre' : 'review') === (/^Preprint/.test(t) ? 'pre' : done ? 'done' : 'review')) || t), '', ''];
      all(line);
      out.first = both(line, number);
      out.rule = [venue === 'colm' ? 1.5 : 0.4, 3.6];
      above(56.7);
      fancy = true;
    } else if (venue === 'tmlr') {
      const month = defined('month') || 'MM', when = `${month}/${defined('year') || 'YYYY'}`;
      const line = [on('preprint') ? '' : on('accepted') ? `Published in Transactions on Machine Learning Research (${when})` : 'Under review as submission to TMLR', '', ''];
      all(line);
      out.first = both(line, number);
      out.rule = [0.4, 3.6];
      above(56.7);
      fancy = true;
    } else if (venue === 'neurips' || venue === 'corl') {
      const N = venue === 'neurips', C = N ? 'Conference on Neural Information Processing Systems' : 'Conference on Robot Learning', ab = N ? 'NeurIPS' : 'CoRL';
      const final = on('final') || on('neuripsfinal');
      const shop = args('workshoptitle'), track = on('position') ? ' Position Paper Track' : on('dandb') || on('datasets') ? ' Track on Datasets and Benchmarks' : on('creativeai') ? ' Creative AI Track' : '';
      if (on('preprint')) out.low = N ? own(/\\if@preprint\s*\\newcommand\{\\@noticestring\}\{%?\s*([^\\{}%]*)/) || (year && year < 2025 ? 'Preprint. Under review.' : 'Preprint.') : '';
      else if (final) {
        const dot = /\(NeurIPS \\@neuripsyear\)(\.?) Workshop/.exec(file);
        out.low = N ? `${count} ${C} (${ab} ${year})${/workshop/.test(opts.join()) || shop ? `${dot ? dot[1] : ''} Workshop: ${html(shop ? shop[1] : '')}.` : track + '.'}` : `${count} ${C} (${ab} ${year})${place ? ', ' + place : ''}.`;
      } else if (year) out.low = `Submitted to ${N ? '' : 'the '}${count} ${C} (${ab} ${year}). Do not distribute.`;
      if (out.low) out.low = { html: out.low, rule: '', extra: 22 };
      out.first = both(NONE, NONE);
    } else if (venue === 'icml') {
      const t = args('icmltitlerunning'), line = ['', t ? html(t[1]) : title(), ''];
      const done = on('accepted');
      all(line);
      out.font = [9, 10, 'b'];
      out.rule = [1, 3];
      above(23);
      const said = own(/\\newcommand\{\\ICML@appearing\}\{((?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*)\}/);
      if (on('preprint')) out.notes.push(`<em>Preprint. ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}.</em>`);
      else out.notes.push(done ? (said && html(said.replace(/\$?\\mathit\s*\{(\d+)\}\s*\^\s*\{(\w+)\}\$?/, '$1\\textsuperscript{$2}'))) || `<em>Proceedings of the ${count.replace(/(\d+)(\w+)/, '$1<sup>$2</sup>')} International Conference on Machine Learning</em>, ${place ? place + '. ' : ''}${volume ? `PMLR ${volume}, ` : ''}${year}. Copyright ${year} by the author(s).`
        : own(/\\newcommand\{\\Notice@String\}\{((?:[^{}]|\{[^{}]*\})*)\}/).replace(/\\@/g, '') || 'Preliminary work. Under review by the International Conference on Machine Learning (ICML). Do not distribute.');
      fancy = true;
    } else if (venue === 'aistats') {
      const done = on('accepted'), t = args('runningtitle'), a = args('runningauthor'), who = args('aistatsauthor') || args('author');
      const names = () => html(((who || [])[1] || '').split(/\\(?:And|AND|and)(?![a-zA-Z])/).map(x => x.trim().replace(/\\textsuperscript\s*\{[^{}]*\}|\$[^$]*\$|\\\\[^]*$/g, '').trim()).filter(Boolean).join(', '));
      const review = `Manuscript under review by AISTATS ${year || ''}`.trim();
      out.even.head = ['', done ? (t ? html(t[1]) : title()) : review, ''];
      out.odd.head = ['', done ? (a ? html(a[1]) : names()) : review, ''];
      out.font = [9, 11, 'b'];
      out.rule = [0.5, 3];
      above(28);
      out.first.foot = out.odd.foot = out.even.foot = NONE;
      const extra = own(/\\newcommand\{\\AISTATS@appearing\}\{[^]*?by the author\(s\)\.\s*\\newline\s*((?:[^{}])*?)\}/);
      out.low = done ? `Proceedings of the ${count} International Conference on Artificial Intelligence and Statistics (AISTATS) ${year}${place ? ', ' + place : ''}. ${volume ? `PMLR: Volume ${volume}. ` : ''}Copyright ${year} by the author(s).${extra ? '<br>' + html(extra) : ''}` : `Preliminary work. Under review by AISTATS ${year || ''}. Do not distribute.`;
      out.low = { html: out.low, rule: 'short', extra: 0 };
      fancy = true;
    } else if (venue === 'uai') {
      if (!on('accepted') && year === 0) { const y = /uai(20\d\d)/i.exec(pre); if (y) out.notes.push(`<em>Submitted to the ${nth(+y[1] - TIMES.uai)} Conference on Uncertainty in Artificial Intelligence</em> (UAI ${y[1]}). <strong>To be used for reviewing only</strong>.`); }
    } else if (venue === 'aaai') {
      const y = /aaai(20)?(\d\d)/i.exec(pre), yr = y ? 2000 + +y[2] : 0;
      if (yr && !/\\nocopyright(?![a-zA-Z])/.test(m) && !/\\usepackage\s*\[[^\]]*submission[^\]]*\]\s*\{aaai/.test(pre)) out.notes.push(`Copyright © ${yr}, Association for the Advancement of Artificial Intelligence (www.aaai.org). All rights reserved.`);
    } else if (venue === 'jmlr') {
      const s = args('ShortHeadings', 2), h = args('jmlrheading', 7);
      out.odd.head = ['', s ? html(s[1]) : '', ''];
      out.even.head = ['', s && s[2] ? html(s[2]) : '', ''];
      out.font = [10, 12, 'c'];
      above(54);
      if (h && h.length > 7) {
        const pre_ = on('preprint'), lic = `© ${html(h[2])} ${html(h[7])}.<br>License: CC-BY 4.0, see https://creativecommons.org/licenses/by/4.0/.${pre_ ? '' : ` Attribution requirements are provided at http://jmlr.org/papers/v${html(h[1])}/${html(h[6])}.html.`}`;
        if (!/\\thispagestyle\s*\{plain\}/.test(m)) {
          out.first = both(pre_ ? NONE : [`Journal of Machine Learning Research ${html(h[1])} (${html(h[2])}) ${html(h[3])}`, '', `Submitted ${html(h[4])}; Published ${html(h[5])}`], [lic, '', '']);
          out.first.font = [8, 9.5, ''];
        }
      }
    } else if (venue === 'llncs') {
      out.first = both(NONE, NONE);
      out.odd = both(NONE, NONE);
      out.even = both(NONE, NONE);
      if (options.includes('runningheads') || /\\pagestyle\s*\{headings\}/.test(m)) {
        const t = args('titlerunning'), a = args('authorrunning');
        const names = ((args('author') || [])[1] || '').split(/\\and(?![a-zA-Z])|,/).map(n => html(n.replace(/\\(?:inst|orcidID|thanks|email)\s*\{[^{}]*\}/g, ''))).filter(Boolean);
        const short = (n) => { const w = n.replace(/<[^>]*>/g, '').trim().split(/\s+/); return w.length > 1 ? `${w.slice(0, -1).map(x => x[0] + '.').join(' ')} ${w[w.length - 1]}` : n; };
        const T = t ? html(t[1]) : title(), GAP = '<span style="display:inline-block;width:3em"></span>';
        out.even.head = [PAGE + GAP + (a ? html(a[1]) : names.length > 2 ? `${short(names[0])} et al.` : names.map(short).join(' and ')), '', ''];
        // A longer title does not fit into the line, and llncs says so.
        out.odd.head = ['', '', (T.replace(/<[^>]*>/g, '').length > 78 ? 'Title Suppressed Due to Excessive Length' : T) + GAP + PAGE];
        out.font = [9, 11, ''];
        above(26);
      }
    } else if (/^ieee(?:journal|cs)$/.test(venue)) {
      const k = args('markboth', 2), left = k ? html(k[1]) : '', right = k && k[2] ? html(k[2]) : '';
      const two = options.includes('twoside'), up = (t) => (t ? `<span style="text-transform:uppercase">${t}</span>` : '');
      out.first = both([up(left), '', PAGE], NONE);
      out.odd = both([up(two ? right : left), '', PAGE], NONE);
      out.even = two ? both([PAGE, '', up(left)], NONE) : out.odd;
      out.font = [7, 9, venue === 'ieeecs' ? 's' : ''];
      above(18.3);
    } else if (venue === 'acm') {
      const conf = args('acmConference', 3), plain = options.includes('nonacm');
      const journal = options.find(o => /^(?:acmsmall|acmlarge|acmtog|acmsmall-draft)$/.test(o)) || (!options.some(o => /^(?:sig|manuscript|acm)/.test(o)));
      const where = plain || journal ? '' : conf ? [conf[0] || conf[1], conf[2], conf[3]].map(html).filter(Boolean).join(', ') : 'Conference’17, July 2017, Washington, DC, USA';
      const people = [];
      for (const x of m.matchAll(/\\author(?![a-zA-Z])\s*(?:\[[^\]]*\])?\s*\{/g)) { const g = /^[^{}]*(?:\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}[^{}]*)*/.exec(m.slice(x.index + x[0].length)); if (g) people.push(html(source.substr(x.index + x[0].length, g[0].length))); }
      const short = defined('shortauthors'), who = short !== null ? html(short) : list(people), folio = /printfolios\s*=\s*true/.test(m);
      const T = title();
      out.odd = both([T, '', where], out.odd.foot);
      out.even = both([where, '', who], out.even.foot);
      if (folio) { out.first = both(NONE, ['', PAGE, '']); out.odd.foot = out.even.foot = out.first.foot; }
      out.font = [7, 8, 's'];
      out.sans = 'biolinum';
      above(26.4);
      const rights = (args('setcopyright') || [])[1] || 'acmlicensed';
      if (!plain && conf && !journal) {
        const cy = html((args('copyrightyear') || args('acmYear') || [])[1] || (/20\d\d/.exec(conf[2] || '') || [''])[0]), isbn = html((args('acmISBN') || [0, ''])[1]), doi = html((args('acmDOI') || [0, ''])[1]).trim();
        const holder = 'Copyright held by the owner/author(s).', lines = [];
        const permit = 'Permission to make digital or hard copies of all or part of this work for personal or classroom use is granted without fee provided that copies are not made or distributed for profit or commercial advantage and that copies bear this notice and the full citation on the first page. ';
        const end = 'To copy otherwise, or republish, to post on servers or to redistribute to lists, requires prior specific permission and/or a fee. Request permissions from permissions@acm.org.';
        if (/^(?:acmcopyright|acmlicensed)$/.test(rights)) lines.push(permit + `Copyrights for components of this work owned by others than ${rights === 'acmcopyright' ? 'ACM' : 'the author(s)'} must be honored. Abstracting with credit is permitted. ` + end);
        else if (rights === 'rightsretained') lines.push(permit + 'Copyrights for third-party components of this work must be honored. For all other uses, contact the owner/author(s).');
        else if (rights === 'cc') lines.push('This work is licensed under a Creative Commons Attribution 4.0 International License.');
        if (rights !== 'none') {
          lines.push(`<em>${[conf[0] || conf[1], conf[3]].map(html).filter(Boolean).join(', ')}</em>`);
          lines.push(`© ${cy} ${rights === 'acmcopyright' ? 'Association for Computing Machinery.' : holder}${rights === 'acmlicensed' ? ' Publication rights licensed to ACM.' : ''}`);
          if (isbn) lines.push(/^ACM/.test(isbn) || !/^97/.test(isbn) ? isbn : 'ACM ISBN ' + isbn);
          if (doi) lines.push(doi.startsWith('http') ? doi : 'https://doi.org/' + doi);
        }
        if (lines.length) out.low = { html: lines.join('<br>'), rule: 'full', extra: 0 };
      }
    } else if (!venue || venue === 'interspeech' || venue === 'icassp') {
      fancy = !venue;
      const kind = (/\\pagestyle\s*\{(\w+)\}/.exec(m) || [])[1];
      if (!venue && /^(?:my)?headings$/.test(kind || '')) {
        const k = args('markboth', 2), r = args('markright'), twoside = options.includes('twoside');
        const mark = (n, t) => (kind === 'myheadings' ? html(t || '') : `<i data-mark="${n}" data-case="upper"></i>`);
        const right = `<em>${mark(1, r ? r[1] : k ? k[2] : '')}</em>`;
        out.odd = both([right, '', PAGE], NONE);
        out.even = twoside ? both([PAGE, '', `<em>${mark(1, k && k[1])}</em>`], NONE) : out.odd;
        above(25 + size);
      }
    }

    // fancyhdr, by the paper itself or over what its class prints.
    const loaded = styles.some(s => s.name === 'fancyhdr') || fancy && venue;
    if (loaded && (venue ? fancy : /\\(?:this)?pagestyle\s*\{fancy\}/.test(m))) {
      const cells = { head: { O: [...out.odd.head], E: [...out.even.head] }, foot: { O: [...out.odd.foot], E: [...out.even.foot] } };
      if (!venue) {
        cells.head = { O: ['<em><i data-mark="2" data-case="upper"></i></em>', '', '<em><i data-mark="1" data-case="upper"></i></em>'], E: ['', '', ''] };
        cells.head.E = [...cells.head.O];
        out.rule = [0.4, 0.3 * at.size[1]];
        above(25 + size + 0.3 * at.size[1]);
      }
      let touched = false;
      const re = /\\(?:([lcr])(head|foot)|fancy(head|foot|hf)|headrulewidth\s*\}\s*\{\s*([\d.]+)\s*pt)(?![a-zA-Z])/g;
      for (const x of m.matchAll(re)) {
        if (x[4] !== undefined) { out.rule = +x[4] ? [+x[4], (out.rule || [0, 0.3 * at.size[1]])[1]] : null; touched = true; continue; }
        if (/\\(?:def|newcommand|renewcommand)\*?\s*\{?\s*$/.test(m.slice(Math.max(0, x.index - 20), x.index))) continue;
        const rest = source.slice(x.index + x[0].length), mr = m.slice(x.index + x[0].length);
        const o = /^\s*\[([^\]]*)\]/.exec(mr), g = /^\s*\{((?:[^{}\\]|\\[^]|\{(?:[^{}\\]|\\[^]|\{(?:[^{}\\]|\\[^]|\{[^{}]*\})*\})*\})*)\}/.exec(mr.slice(o ? o[0].length : 0));
        if (!g) continue;
        const from = (o ? o[0].length : 0) + g[0].length - 1 - g[1].length, value = html(rest.slice(from, from + g[1].length));
        const kinds = x[3] === 'hf' ? ['head', 'foot'] : [x[2] || x[3]];
        touched = true;
        for (const k of kinds) {
          if (x[1]) { const i = 'lcr'.indexOf(x[1]); cells[k].O[i] = value; cells[k].E[i] = o ? html(o[1]) : value; continue; }
          const spots = o ? o[1].toUpperCase().split(',') : [''];
          for (const s of spots) for (const side of 'OE') {
            if (/[OE]/.test(s) && !s.includes(side)) continue;
            [0, 1, 2].forEach(i => { if (!/[LCR]/.test(s) || s.includes('LCR'[i])) cells[k][side][i] = value; });
          }
        }
      }
      const two = options.includes('twoside') || venue === 'aistats';
      if (touched || !venue) {
        const same = out.first.head.join() === out.odd.head.join();
        out.odd = both(cells.head.O, cells.foot.O);
        out.even = both(two ? cells.head.E : cells.head.O, two ? cells.foot.E : cells.foot.O);
        // \maketitle makes the first page plain, unless told otherwise.
        if (venue ? same : /\\thispagestyle\s*\{fancy\}/.test(m) || !/\\maketitle/.test(m)) out.first = out.odd;
      }
    }

    // \pagestyle and \thispagestyle{empty}; plain takes the heads away.
    // acl.sty numbers the pages of a submission and of a preprint only.
    const acl = styles.find(s => s.name === 'acl'), bare = acl && !/review|preprint/.test(acl.options);
    const later = (/\\pagestyle\s*\{(\w+)\}/.exec(m) || [])[1] || (bare ? 'empty' : ''), here = (/\\thispagestyle\s*\{(\w+)\}/.exec(m) || [])[1];
    if (later === 'empty') { out.first = out.odd = out.even = both(NONE, NONE); }
    if (later === 'plain' && venue !== 'acm') { const f = ['', PAGE, '']; all(NONE, f); }
    if (here === 'empty') out.first = both(NONE, NONE);
    if (here === 'plain' && !/^(?:iclr|colm|tmlr)$/.test(venue)) out.first = both(NONE, ['', PAGE, '']);
    if (zh && !venue && !styles.some(s => s.name === 'fancyhdr')) { out.rule = null; }
    return out;
  }

  hx.runningOf = runningOf;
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
  const TABULAR_ENVS = ['tabular', 'tabular*', 'tabularx', 'tabulary', 'longtable', 'longtable*', 'xltabular', 'supertabular', 'supertabular*', 'mpsupertabular', 'xtabular',
    'NiceTabular', 'NiceTabular*', 'NiceTabularX', 'tblr', 'longtblr', 'talltblr', 'tabu', 'longtabu', 'tabularray'];
  const FLOAT_ENVS = {
    figure: 'figure', 'figure*': 'figure', wrapfigure: 'figure', teaserfigure: 'figure', sidewaysfigure: 'figure', SCfigure: 'figure',
    table: 'table', 'table*': 'table', wraptable: 'table', sidewaystable: 'table', 'sidewaystable*': 'table',
    listing: 'listing', 'listing*': 'listing', algorithm: 'algorithm', 'algorithm*': 'algorithm', algorithm2e: 'algorithm', 'algorithm2e*': 'algorithm',
  };
  const LIST_ENVS = { itemize: 'ul', enumerate: 'ol', description: 'dl', tablenotes: 'ul', compactitem: 'ul', compactenum: 'ol', compactdesc: 'dl', asparaitem: 'ul', asparaenum: 'ol', inparaitem: 'ul', inparaenum: 'ol', list: 'ul', 'enumerate*': 'ol', 'itemize*': 'ul' };
  const QUOTE_ENVS = ['quote', 'quotation', 'verse', 'displayquote', 'displayquote*'];

  const NAMES = {
    en: {
      figure: 'Figure', table: 'Table', abstract: 'Abstract', proof: 'Proof',
      theorem: 'Theorem', lemma: 'Lemma', corollary: 'Corollary', proposition: 'Proposition',
      definition: 'Definition', remark: 'Remark', example: 'Example', section: 'Section', equation: 'Equation',
      references: 'References', algorithm: 'Algorithm', appendix: 'Appendix', listing: 'Listing', above: 'above', contents: 'Contents', part: 'Part', chapter: 'Chapter', footnote: 'Footnote', item: 'Item', and: ' and ', to: ' to ',
    },
    zh: {
      figure: '图', table: '表', abstract: '摘要', proof: '证明',
      theorem: '定理', lemma: '引理', corollary: '推论', proposition: '命题',
      definition: '定义', remark: '注', example: '例', section: '节', equation: '式',
      references: '参考文献', algorithm: '算法', appendix: '附录', listing: '代码', above: '上文', contents: '目录', part: '部分', chapter: '章', footnote: '脚注', item: '条目', and: '和', to: '至',
    },
  };

  // Of the size of the text; for a printed page as its class has them.
  let SIZES = {
    tiny: 0.6, scriptsize: 0.7, footnotesize: 0.8, small: 0.9, normalsize: 1,
    smaller: 0.9, larger: 1.2, large: 1.2, Large: 1.44, LARGE: 1.73, huge: 2.07, Huge: 2.49,
  };
  const WEB_SIZES = SIZES;
  const ofPaper = () => /\\documentclass/.test(hx.printing || ''); // not a post
  let leadOf = () => 1.15; // the line of a size, of that size
  const DECLARATIONS = {
    bf: ['<strong>', '</strong>'], bfseries: ['<strong>', '</strong>'],
    it: ['<em>', '</em>'], itshape: ['<em>', '</em>'], em: ['<em>', '</em>'],
    sl: ['<em>', '</em>'], slshape: ['<em>', '</em>'],
    tt: ['<code class="latex-tt">', '</code>'], ttfamily: ['<code class="latex-tt">', '</code>'],
    sc: ['<span class="latex-sc">', '</span>'], scshape: ['<span class="latex-sc">', '</span>'],
    sf: ['<span class="latex-sf">', '</span>'], sffamily: ['<span class="latex-sf">', '</span>'],
    rm: ['<span class="latex-up latex-md">', '</span>'], rmfamily: ['', ''], upshape: ['<span class="latex-up">', '</span>'], mdseries: ['<span class="latex-md">', '</span>'], normalfont: ['<span class="latex-up latex-md">', '</span>'],
  };
  const WRAPPERS = {
    textbf: ['<strong>', '</strong>'], textit: ['<em>', '</em>'], emph: ['<em>', '</em>'],
    textsl: ['<em>', '</em>'], underline: ['<u>', '</u>'], underbar: ['<u>', '</u>'], ul: ['<u>', '</u>'], uline: ['<u>', '</u>'],
    texttt: ['<code class="latex-tt">', '</code>'], textsc: ['<span class="latex-sc">', '</span>'],
    textsf: ['<span class="latex-sf">', '</span>'], sout: ['<s>', '</s>'], st: ['<s>', '</s>'],
    hl: ['<mark>', '</mark>'], textsuperscript: ['<sup>', '</sup>'], textsubscript: ['<sub>', '</sub>'],
    natexlab: ['', ''], textrm: ['', ''], textup: ['<span class="latex-up">', '</span>'], textmd: ['<span class="latex-md">', '</span>'], textnormal: ['<span class="latex-up latex-md">', '</span>'],
    mbox: ['', ''], hbox: ['', ''], text: ['', ''], fbox: ['<span class="latex-fbox">', '</span>'],
    smash: ['', ''], makecell: ['<span class="latex-stack">', '</span>'], shortstack: ['<span class="latex-stack">', '</span>'],
    thead: ['<span class="latex-stack">', '</span>'], Centerstack: ['<span class="latex-stack">', '</span>'],
    textls: ['', ''], uppercase: ['', ''], MakeUppercase: ['<span style="text-transform:uppercase">', '</span>'], MakeLowercase: ['<span style="text-transform:lowercase">', '</span>'],
    IEEEmembership: ['<em>', '</em>'], inst: ['<sup>', '</sup>'], textnumero: ['', ''], uwave: ['<u>', '</u>'], dashuline: ['<u>', '</u>'],
    IEEEtitleabstractindextext: ['', ''], IEEEraisesectionheading: ['', ''], textquote: ['“', '”'], enquote: ['“', '”'], 'enquote*': ['‘', '’'], say: ['“', '”'], textoverline: ['<span style="text-decoration:overline">', '</span>'],
  };
  const SYMBOLS = {
    ldots: '…', dots: '…', textellipsis: '…', textbackslash: '\\', textasciitilde: '~',
    textasciicircum: '^', textbar: '|', textless: '&lt;', textgreater: '&gt;', textbullet: '•',
    textendash: '–', textemdash: '—', textquoteleft: '‘', textquoteright: '’',
    textquotedblleft: '“', textquotedblright: '”', copyright: '©', textcopyright: '©',
    textregistered: '®', texttrademark: '™', S: '§', P: '¶', dag: '†', ddag: '‡',
    pounds: '£', euro: '€', texteuro: '€', textdegree: '°', textperiodcentered: '·',
    quad: '&emsp;', enskip: '&ensp;', thinspace: '&thinsp;', negthinspace: '', qquad: '&emsp;&emsp;', enspace: '&ensp;', thinspace: '&thinsp;',
    newblock: ' ', newline: '<br>', par: ' ', hfill: ' <span class="latex-fill"></span>', hfil: ' <span class="latex-fill fil"></span>', indent: '',
    noindent: '', centering: '', raggedright: '', raggedleft: '', 
    maketitle: '', newpage: '', clearpage: '', cleardoublepage: '',
    bigskip: '', medskip: '', smallskip: '', protect: '', relax: '', null: '',
    checkmark: '✓', cmark: '✓', xmark: '✗', dagger: '†', ddagger: '‡', degree: '°', space: ' ', textdagger: '†', textdaggerdbl: '‡',
    textminus: '−', textrightarrow: '→', textleftarrow: '←', textuparrow: '↑', textdownarrow: '↓', textasteriskcentered: '*',
    textquotesingle: "'", textquotedbl: '"', textunderscore: '_', textbraceleft: '{', textbraceright: '}', textdollar: '$', textpercent: '%',
    textalpha: 'α', textbeta: 'β', textmu: 'µ', texttimes: '×', textpm: '±', textonehalf: '½', textordfeminine: 'ª', i: 'ı', j: 'ȷ', DH: 'Ð', dh: 'ð', TH: 'Þ', th: 'þ',
    XSolidBrush: '✗', Checkmark: '✓', CheckmarkBold: '✔', Letter: '✉', faGithub: '', faEnvelope: '✉', Envelope: '✉', bigstar: '★',
    begingroup: '', endgroup: '', bgroup: '', egroup: '', selectfont: '', boldmath: '', unboldmath: '', global: '', ignorespaces: '', unskip: '',
    hss: '', vfil: '', vfill: '', strut: '', break: ' ', allowbreak: '', sloppy: '', fussy: '', flushbottom: '', raggedbottom: '', xspace: '', hrulefill: '<span class="latex-fill rule"></span>',
    onecolumn: '', balance: '', IEEEpeerreviewmaketitle: '', IEEEdisplaynontitleabstractindextext: '', IEEEoverridecommandlockouts: '', makeatletter: '', makeatother: '',
    singlespacing: '', doublespacing: '', onehalfspacing: '', justifying: '', landscape: '', footnoterule: '', FloatBarrier: '', listoffigures: '', listoftables: '',
    guillemotleft: '«', guillemotright: '»', guillemetleft: '«', guillemetright: '»', guilsinglleft: '‹', guilsinglright: '›', og: '«&nbsp;', fg: '&nbsp;»', flqq: '«', frqq: '»', flq: '‹', frq: '›',
    glqq: '„', grqq: '“', glq: '‚', grq: '‘', quotedblbase: '„', quotesinglbase: '‚', textquestiondown: '¿', textexclamdown: '¡', texttildelow: '˷', textbardbl: '‖', textcelsius: '°C', textperthousand: '‰', textpertenthousand: '‱',
    textestimated: '℮', textfractionsolidus: '⁄', textonequarter: '¼', textthreequarters: '¾', textonesuperior: '¹', texttwosuperior: '²', textthreesuperior: '³', textyen: '¥', textcent: '¢', textsterling: '£', textcurrency: '¤', textwon: '₩', textlira: '₤', textnumero: '№',
    textbrokenbar: '¦', textsection: '§', textparagraph: '¶', textlnot: '¬', textdiv: '÷', textohm: 'Ω', textmho: '℧', textopenbullet: '◦', textcircledP: '℗', textservicemark: '℠', textreferencemark: '※', textinterrobang: '‽', textmusicalnote: '♪', textblank: '␢',
    textlangle: '⟨', textrangle: '⟩', textlbrackdbl: '⟦', textrbrackdbl: '⟧', textordmasculine: 'º', textmacron: '¯', textacutedbl: '˝', textasciiacute: '´', textasciigrave: '`', textasciidieresis: '¨', textasciimacron: '¯', textasciibreve: '˘', textasciicaron: 'ˇ',
    textgamma: 'γ', textdelta: 'δ', textepsilon: 'ε', textlambda: 'λ', textpi: 'π', textsigma: 'σ', textomega: 'ω', textOmega: 'Ω', textDelta: 'Δ', textinfty: '∞', textapprox: '≈', textleq: '≤', textgeq: '≥', textneq: '≠', textcommaabove: '',
    guillemets: '', lbrack: '[', rbrack: ']', lq: '‘', rq: '’', ng: 'ŋ', NG: 'Ŋ', dj: 'đ', DJ: 'Đ', IJ: 'Ĳ', ij: 'ĳ', SS: 'ẞ', nobreakspace: '&nbsp;', hxpages: '<span class="latex-pages">, <span data-pages>10&nbsp;pages</span></span>', textvisiblespace: '␣', dotfill: '<span class="latex-fill dots"></span>', arraybackslash: '', tabularnewline: '<br>',
    blacksquare: '■', square: '□', Box: '□', blacktriangleright: '▸', triangleright: '▷', diamond: '⋄', ast: '∗', star: '⋆', circ: '∘', bullet: '•', cdot: '·', times: '×', pm: '±', rightarrow: '→', leftarrow: '←', Rightarrow: '⇒', to: '→', fi: '', else: '', and: ' ', notag: '', nonumber: '', hline: '', midrule: '', toprule: '', bottomrule: '', columnbreak: '', newpage: '',
    markdownRendererWarning: '', slash: '/', leavevmode: '', qed: '<span class="latex-qed">∎</span>', unskip: '', pubidadjcol: '', BIBentryALTinterwordspacing: '', BIBentrySTDinterwordspacing: '', begingroup: '', endgroup: '', rlap: '', sep: ', ',
    appendix: '', frontmatter: '', mainmatter: '', backmatter: '', item: '',
    o: 'ø', O: 'Ø', aa: 'å', AA: 'Å', ae: 'æ', AE: 'Æ', oe: 'œ', OE: 'Œ', ss: 'ß', l: 'ł', L: 'Ł',
    TeX: '<span class="latex-logo">T<span class="e">e</span>X</span>',
    LaTeX: '<span class="latex-logo">L<span class="a">a</span>T<span class="e">e</span>X</span>',
    LaTeXe: '<span class="latex-logo">L<span class="a">a</span>T<span class="e">e</span>X&thinsp;2<sub>ε</sub></span>',
    XeTeX: '<span class="latex-logo">X<span class="e">Ǝ</span>T<span class="e">e</span>X</span>',
  };
  // Commands whose arguments are consumed and dropped (preamble / layout noise).
  const DROP_ARGS = {
    crefformat: 2, Crefformat: 2, crefrangeformat: 2, Crefrangeformat: 2, crefmultiformat: 4, Crefmultiformat: 4, crefalias: 2, pdfbookmark: 2, addvspace: 1,
    Description: 1, ead: 1, twemoji: 1, copyrightclause: 1, conference: 1, cormark: 0, authormark: 1, doparttoc: 0, faketableofcontents: 0, etocdepthtag: 1, etocsettagdepth: 2,
    title: 1, author: 1, date: 1, thanks: 1, vspace: 1, 'vspace*': 1, hspace: 1, 'hspace*': 1,
    pagestyle: 1, thispagestyle: 1, pagenumbering: 1, setlength: 2, addtolength: 2,
    bibliographystyle: 1, pagebreak: 0, nopagebreak: 0, nolinebreak: 0, declaretheoremstyle: 1, newtheoremstyle: 9, DeclareSIUnit: 2, DeclareSIPrefix: 3, DeclareCaptionLabelFormat: 2, DeclareCaptionFont: 2, DeclareCaptionStyle: 2, DeclareCaptionFormat: 2,
    faIcon: 1, setstretch: 1, selectlanguage: 1, mathversion: 1, newfloat: 4, DeclareFloatingEnvironment: 1, DeclareNewFloatType: 2, restylefloat: 1, floatstyle: 1, floatplacement: 2, floatsetup: 1, hangindent: 0, obeylines: 0,
    AddToShipoutPictureFG: 1, 'AddToShipoutPictureFG*': 1, AddToShipoutPictureBG: 1, 'AddToShipoutPictureBG*': 1, AddToShipoutPicture: 1, pubid: 1, IEEEpubid: 1, setmainfont: 1, setsansfont: 1, setmonofont: 1, setCJKmainfont: 1, setCJKsansfont: 1, setCJKmonofont: 1, setmathfont: 1,
    WarningFilter: 2, PassOptionsToPackage: 2, RequirePackage: 1, theoremheaderfont: 1, theorembodyfont: 1, thickhline: 0, definecolorset: 4, tablehead: 1, tabletail: 1, tablefirsthead: 1, tablelasttail: 1, bottomcaption: 1, qedhere: 0, ContinuedFloat: 0, NiceMatrixOptions: 1, SetTblrInner: 1, SetTblrOuter: 1, UseTblrLibrary: 1,
 bibliography: 1,
    graphicspath: 1, hypersetup: 1, geometry: 1, lstset: 1, setminted: 1,
    hxlist: 1, setitemize: 1, setenumerate: 1, setdescription: 1,
    usetikzlibrary: 1, addbibresource: 1, printbibliography: 0,
    vskip: 0, kern: 0, index: 1, nocite: 1, input: 1, include: 1, usepackage: 1,
    documentclass: 1, newenvironment: 3, renewenvironment: 3, linespread: 1,
    fontsize: 2, fontseries: 1, fontfamily: 1, fontshape: 1, fontencoding: 1, usefont: 4, vphantom: 1, markboth: 2, markright: 1,
    authorrunning: 1, titlerunning: 1, orcidlink: 1, orcidID: 1, orcid: 1, institute: 1, affil: 1, arrayrulecolor: 1,
    addtocontents: 2, etocsettocstyle: 4, phantomsection: 0, enlargethispage: 1, looseness: 0, noalign: 1, vadjust: 1,
    theoremstyle: 1, sisetup: 1, tcbset: 1, tcbuselibrary: 1, urlstyle: 1, algsetup: 1, setlist: 1,
    newlength: 1, DeclareGraphicsExtensions: 1, DeclareUnicodeCharacter: 2, hyphenation: 1, bibliographyunit: 0, minitoc: 0,
    printacronyms: 0, printglossary: 0, acresetall: 0, balance: 0, lstdefinestyle: 2, lstdefinelanguage: 3, setcitestyle: 1, bibpunct: 6, etoctocstyle: 2, tag: 1,
  };
  const ACCENTS = {
    "'": '́', '`': '̀', '^': '̂', '"': '̈', '~': '̃',
    '=': '̄', '.': '̇', u: '̆', v: '̌', H: '̋', c: '̧', r: '̊', d: '̣', b: '̱', k: '̨', t: '͡',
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
    // \citeauthoryear{Long}{Short}{Year} of named.bst and its kind.
    const c = /\\citeauthoryear\s*(?=\{)/.exec(l);
    if (c) {
      const parts = [];
      for (let g, at = c.index + c[0].length; (g = readGroup(l, at)); at = g.end) parts.push(g.content.trim());
      if (parts.length > 1) return { short: parts[parts.length - 2], year: parts[parts.length - 1] };
    }
    const m = /^([\s\S]*?)\(([^()]*)\)[\s\S]*$/.exec(l);
    // Without a year natbib still has the name: "GPT()".
    if (m && m[1].trim()) return { short: m[1].trim(), year: m[2].trim() };
    // apalike's "Rashid et al., 2018a"
    const a = /^([^]*\S)\s*,\s*(\d{4}[a-z]?|to appear|in press)$/i.exec(l);
    return a ? { short: a[1], year: a[2] } : null;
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
    for (; j < s.length; j++) {
      if (s[j] === '\u0005') j = s.indexOf('\u0005', j + 1);
      else if (!/[ \t\n]/.test(s[j])) break;
    }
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
      katexMacros: {},
      units: {},                       // \DeclareSIUnit
      formats: {},                     // \renewcommand{\thefigure}{…}, as TeX
      within: { chapter: 'part', subsection: 'section', subsubsection: 'subsection', paragraph: 'subsubsection' }, // what sets a counter back
      prefix: {},                      // what a counter's number starts with
      captions: {},                    // \captionsetup: { '' | type: { name, sep, bare } }
      citing: {},                      // how the numbers in one \cite are set
      dialect: {},                     // what the document class prints (src/layout.js)
      floats: {},                      // \newfloat
      colTypes: {},                    // \newcolumntype
      tab: { size: 1, sep: 6, stretch: 1 }, // font size, \tabcolsep in pt, \arraystretch
      tabs: [],
      crefNames: {},
      titles: {}, // section → { shape, format, label, sep, before, after, space }, from titlesec
      autoNames: {}, // \sectionautorefname and its kin
      toc: [],
      theorems: {
        theorem: { name: 'theorem', counter: 'theorem' }, lemma: { name: 'lemma', counter: 'lemma' },
        corollary: { name: 'corollary', counter: 'corollary' }, proposition: { name: 'proposition', counter: 'proposition' },
        definition: { name: 'definition', counter: 'definition' }, remark: { name: 'remark', counter: 'remark' },
        example: { name: 'example', counter: 'example' }, proof: { name: 'proof', counter: null },
      },
      counters: { part: 0, chapter: 0, section: 0, subsection: 0, subsubsection: 0, paragraph: 0, figure: 0, table: 0, equation: 0, algorithm: 0, listing: 0, footnote: 0, page: 1,
        enumi: 0, enumii: 0, enumiii: 0, enumiv: 0, secnumdepth: 3, tocdepth: 3 },
      bib: {},
      bibText: {}, // key → the label of \bibitem[label]{key}, where natbib isn't loaded
      bibNames: {}, // key → { short, year }, for \citet in numbered papers too
      quote: '&quot;',
      bibAY: {},  // key → { short, year } for natbib author-year entries
      inMath: [],
      tikzLibs: new Set(),
      tikzPreamble: [],
      tikzPgfplots: false,
      currentRef: null,
      listDepth: 0,
      subCounter: 0,
      names: NAMES.en,
      zh: false,
    };

    const sizes = ofPaper() && hx.sizesOf ? hx.sizesOf(hx.printing) : null;
    SIZES = sizes ? { ...WEB_SIZES, ...sizes } : WEB_SIZES;
    leadOf = sizes ? sizes.lead : () => 1.15;
    ctx.katexMacros = katexMacros(ctx, String(source || ''));
    const own = ctx.dialect = hx.dialectOf(source);
    if (own.captions) for (const k in own.captions) ctx.captions[k] = { ...own.captions[k] };
    if (own.formats) Object.assign(ctx.formats, own.formats);
    if (own.depth !== undefined) ctx.counters.secnumdepth = own.depth;
    for (const [how, set] of [['c', own.cref], ['C', own.Cref]]) for (const k in set) (ctx.crefNames[k] || (ctx.crefNames[k] = {}))[how] = set[k];
    let s = String(source || '').replace(/\r\n?/g, '\n');
    // Chinese words for "Figure" and the like when the text is Chinese, not
    // for a Chinese comment or an author's name in an English paper.
    const words = s.replace(/(^|[^\\])%[^\n]*/g, '$1');
    const cjk = (words.match(/[\u3400-\u9fff]/g) || []).length;
    if (cjk && cjk * 40 > (words.match(/[a-zA-Z]/g) || []).length) { ctx.names = NAMES.zh; ctx.zh = true; }
    s = s.split('\n').map((line, i) => line.trim() ? line.replace(/^[ \t]*/, (ws) => `${ws}\u0005${i + 1}\u0005`) : line).join('\n');

    // How large code is, of the text: \lstset{basicstyle=\scriptsize}, a style
    // of \lstdefinestyle, \setminted{fontsize=\small}, or its own option.
    const styles = {}, general = { listing: '', minted: '' };
    for (let m, re = /\\(lstdefinestyle|lstset|setminted|fvset)(?![a-zA-Z])\s*(?:\[[^\]]*\])?\s*(?=\{)/g; (m = re.exec(s));) {
      let g = readGroup(s, re.lastIndex);
      if (!g) continue;
      const said = (t) => stripMarks(t).replace(/(^|[^\\])%[^\n]*/g, '$1').replace(/\s*\n\s*/g, ' ');
      if (m[1] === 'lstdefinestyle') { const b = readGroup(s, g.end); if (b) styles[stripMarks(g.content).trim()] = said(b.content); }
      else general[m[1] === 'lstset' ? 'listing' : 'minted'] += ',' + said(g.content);
    }
    const codeSize = (env, opts) => {
      const listing = env === 'lstlisting', sizeIn = (t) => {
        let size = 0;
        for (const [, key, v] of t.matchAll(/(?:^|,)\s*(basicstyle|fontsize|style)\s*=\s*((?:\{(?:[^{}]|\{[^{}]*\})*\}|[^,{}]|\{[^{}]*\})*)/g)) {
          if (key === 'style') { const own = styles[v.replace(/[{}]/g, '').trim()]; size = own && sizeIn(own.replace(/(^|,)\s*style\s*=[^,]*/g, '$1')) || size; continue; }
          const w = /\\(tiny|scriptsize|footnotesize|small|normalsize|large)(?![a-zA-Z])/.exec(v);
          size = w ? (w[1] === 'tiny' && SIZES === WEB_SIZES ? 0.5 : SIZES[w[1]]) : key === 'basicstyle' ? 1 : size;
        }
        return size;
      };
      return sizeIn(stripMarks(opts)) || (/^verb/.test(env) ? 0 : sizeIn(general[listing ? 'listing' : 'minted']));
    };

    // \\tcbset{…}: for all boxes, and "name/.style={…}" for those that ask.
    ctx.boxStyles = { '': '' };
    for (let m, re = /\\tcbset\s*(?=\{)/g; (m = re.exec(s));) {
      const g = readGroup(s, re.lastIndex);
      if (!g) continue;
      for (const [k, v] of keysIn(stripMarks(g.content).replace(/(^|[^\\])%[^\n]*/g, '$1'))) {
        const own = /^(.*?)\/\.(?:append )?style(?: args| \d args| n args)?$/.exec(k);
        if (own) ctx.boxStyles[own[1].trim()] = v; else ctx.boxStyles[''] += `,${k}${v === null ? '' : `={${v}}`}`;
      }
    }

    const sizeName = (v) => { const w = /\\(tiny|scriptsize|footnotesize|small|normalsize|large)(?![a-zA-Z])/.exec(v); return w ? (w[1] === 'tiny' && SIZES === WEB_SIZES ? 0.5 : SIZES[w[1]]) : 0; };
    // What is around a listing and whether its lines break: backgroundcolor,
    // frame, breaklines and breakindent, from the same places.
    const codeLook = (env, opts) => {
      const flat = (t, deep = 0) => t.replace(/(^|,)\s*style\s*=\s*\{?([^,{}]*)\}?/g, (x, c, n) => (deep < 4 && styles[n.trim()] ? c + flat(styles[n.trim()], deep + 1) : c));
      const t = flat(general[env === 'lstlisting' ? 'listing' : 'minted']) + ',' + flat(stripMarks(opts)), last = (key) => { const all = [...t.matchAll(new RegExp(`(?:^|,)\\s*${key}\\s*(?:=\\s*((?:\\{(?:[^{}]|\\{[^{}]*\\})*\\}|[^,{}]|\\{[^{}]*\\})*))?(?=,|$)`, 'g'))]; return all.length ? (all[all.length - 1][1] === undefined ? 'true' : all[all.length - 1][1].trim()) : null; };
      const colour = (v) => { const c = /\\color\s*(?:\[([^\]]*)\]\s*)?\{([^{}]*)\}/.exec(v || ''); return c ? [c[2], c[1]] : v && !/\\/.test(v) ? [v.replace(/[{}]/g, '')] : null; };
      const frame = last('frame'), listing = env === 'lstlisting';
      if (/^verb/.test(env)) return { wrap: false };
      const kind = listing ? 'latex-lst' : env === 'minted' ? 'latex-minted' : '', bare = (v) => (v || '').replace(/^\{([^]*)\}$/, '$1').trim();
      const look = { kind, wrap: last('breaklines') === 'true', indent: listing ? last('breakindent') || '20pt' : '0pt', back: colour(last(listing ? 'backgroundcolor' : 'bgcolor')), frame: frame && frame !== 'none' ? frame.replace(/[{}]/g, '') : '', rule: colour(last('rulecolor')), sep: last('framesep') };
      const numbers = listing ? last('numbers') : last('linenos') === 'true' ? 'left' : last('numbers');
      if (numbers && /left|right/.test(numbers)) look.number = { side: bare(numbers), first: parseInt(last('firstnumber'), 10) || 1, step: parseInt(last('stepnumber') || last('stepnumber'), 10) || 1, sep: last('numbersep') || (listing ? '10pt' : '12pt'), size: sizeName(last('numberstyle') || '') || (listing ? 0 : SIZES.tiny), colour: colour(last('numberstyle')) };
      if (!listing) return look;
      Object.assign(look, { spaces: last('breakatwhitespace') === 'true', left: last('xleftmargin'), right: last('xrightmargin'), inLeft: last('framexleftmargin'), inRight: last('framexrightmargin') });
      const lang = /^\{?\s*(?:\[[^\]]*\])?\s*([\w+#-]+)/.exec(last('language') || '');
      if (lang) look.lang = lang[1];
      // Fixed columns: each letter stands in a box of basewidth.
      const columns = last('columns') || '', width = bare(last('basewidth')).split(',')[0];
      if (!/flexible/.test(columns) && last('flexiblecolumns') !== 'true') look.cell = /^[\d.]+(?:em|pt|ex)$/.test(width) ? width : '0.6em';
      look.styles = ['keywordstyle', 'commentstyle', 'stringstyle'].map(k => { const v = last(k); return v === null ? null : { colour: colour(v), bold: /\\(?:bfseries|textbf)/.test(v), italic: /\\(?:itshape|slshape|textit|em)(?![a-z])/.test(v) }; });
      // escapeinside, escapechar, mathescape: LaTeX within the code.
      const marks = last('escapeinside'), two = marks && /^\{(?:\{([^{}]+)\}\{([^{}]+)\}|([^{}]+)\}\{([^{}]+))\}$|^\{?([^{}\s])\s*([^{}\s])\}?$/.exec(marks), one = bare(last('escapechar') || '').replace(/^\\/, '');
      look.escapes = [...(two ? [[two[1] || two[3] || two[5], two[2] || two[4] || two[6]].map(x => x.replace(/\\([%#&_$\\])/g, '$1'))] : []), ...(one ? [[one, one]] : []), ...(last('mathescape') === 'true' ? [['$', '$', true]] : [])];
      return look;
    };

    // The colours a listing may ask for.
    userColors = {};
    for (const [, name, model, val] of s.matchAll(/\\(?:define|provide|xdefine)color\s*(?:\[[^\]]*\]\s*)?\{([^}]*)\}\s*\{([^}]*)\}\s*\{([^}]*)\}/g)) { const css = safeColor(val, model); if (css !== 'inherit') userColors[name.trim()] = css; }

    // 1. Verbatim-like content first, before comments or math touch it.
    s = s.replace(/\\begin\{([vV]erbatim\*?|lstlisting|minted)\}([\s\S]*?)\\end\{\1\}/g, (m, env, body) => {
      let lang = '', caption = '', label = '', place = '', size = codeSize(env, ''), look = codeLook(env, '');
      if (env === 'lstlisting') {
        const opt = readOptional(body, 0);
        if (opt) {
          body = body.slice(opt.end);
          opt.content = stripMarks(opt.content).replace(/\s*\n\s*/g, ' ');
          const l = /language\s*=\s*(?:\[[^\]]*\])?\s*\{?([\w+#-]+)/i.exec(opt.content);
          if (l) lang = l[1];
          size = codeSize(env, opt.content);
          look = codeLook(env, opt.content);
          caption = optionOf(opt.content, 'caption');
          label = optionOf(opt.content, 'label');
          const f = /(?:^|,)\s*float(\*)?\s*(?:=\s*\{?\s*(\*)?\s*([!htbpH]*)\s*\}?\s*)?(?=,|$)/.exec(opt.content);
          if (f) place = (f[1] || f[2] || '') + (f[3] || 'tbp');
        }
      } else if (/^V/.test(env)) body = body.replace(/^\s*\[([^\]]*)\]/, (o, x) => { size = codeSize(env, x); look = codeLook(env, x); return ''; });
      else if (env === 'minted') {
        const opt = /^\s*(\[[^\]]*\])?\s*\{([^}]*)\}/.exec(body);
        if (opt) { body = body.slice(opt[0].length); lang = opt[2]; size = codeSize(env, (opt[1] || '').slice(1, -1)); look = codeLook(env, (opt[1] || '').slice(1, -1)); }
      }
      body = stripMarks(body);
      const inner = [];
      for (const [from, to, maths] of look.escapes || []) {
        for (let at = 0, i, j; (i = body.indexOf(from, at)) >= 0 && (j = body.indexOf(to, i + from.length)) >= 0; at = i + 1) {
          const tex = body.slice(i + from.length, j);
          body = body.slice(0, i) + String.fromCharCode(0xE100 + inner.length) + body.slice(j + to.length);
          inner.push(maths ? `$${tex}$` : tex);
          if (inner.length > 3000) break;
        }
      }
      let code = slot(ctx, codeBlock(body.replace(/^[ \t]*\n/, '').replace(/\n[ \t]*$/, ''), lang || look.lang, size, look), true);
      if (inner.length) code = `\\begin{hxcode}${code}${inner.map(t => `{${t}}`).join('')}\\end{hxcode}`;
      if (!caption && !label && !place) return code;
      // A listing with a caption: numbered like a figure, once macros are known.
      return `\\begin{hxlisting}{${stripMarks(caption)}}{${stripMarks(label)}}{${place}}${code}\\end{hxlisting}`;
    });
    s = s.replace(/\\(?:verb\*?|lstinline)([^a-zA-Z\s{])([\s\S]*?)\1/g, (m, d, code) =>
      slot(ctx, '<code>' + esc(stripMarks(code)) + '</code>', false));
    s = s.replace(/\\mintinline\{[^}]*\}\{([^}]*)\}/g, (m, code) => slot(ctx, '<code>' + esc(code) + '</code>', false));

    // 2. Comments (this also removes the "% ---" front matter block).
    // TikZ code keeps its lines: saved pictures are found by its text.
    const bareLines = (m) => m.replace(/(^|[^\\])%.*$/gm, '$1');
    s = s.replace(/\\begin\{(tikzpicture|tikzcd)\}[\s\S]*?\\end\{\1\}/g, bareLines);
    for (let x, re = /\\(?:tikzset|pgfplotsset)\s*(?=\{)/g; (x = re.exec(s));) {
      const g = hx.groupAt(s, re.lastIndex);
      if (g) s = s.slice(0, x.index) + bareLines(s.slice(x.index, g.end)) + s.slice(g.end);
    }
    // A comment takes the end of its line along: "wo%\nrd" is one word.
    s = s.replace(/^[ \t]*\u0005\d+\u0005%[^\n]*\n/gm, '\u0006');
    s = s.replace(/(^|[^\\])((?:\\\\)*)%[^\n]*(?:\n[ \t]*(?=[^\s]))?/gm, '$1$2').replace(/\u0006/g, '');

    // A report or book: sections, figures and equations count per chapter.
    if (/\\chapter\s*(?:\[[^\]]*\])?\s*\{/.test(s)) {
      ctx.chapters = true;
      Object.assign(ctx.within, { chapter: '', section: 'chapter' });
      for (const c of ['figure', 'table', 'equation']) ctx.within[c] = ctx.prefix[c] = 'chapter';
    }
    for (const x of s.matchAll(/\\(?:newcounter|newtheorem)\*?\s*\{([^{}]+)\}/g)) if (!(x[1].trim() in ctx.counters)) ctx.counters[x[1].trim()] = 0;
    // \definecolor{name}{model}{value} and \colorlet{name}{red!40}.
    userColors = {};
    s = s.replace(/\\(?:(?:define|provide|xdefine)color\s*(?:\[[^\]]*\]\s*)?\{([^}]*)\}\s*\{([^}]*)\}\s*\{([^}]*)\}|colorlet\s*\{([^}]*)\}\s*(?:\[[^\]]*\]\s*)?\{([^}]*)\})/g, (m, name, model, val, alias, from) => {
      const css = alias === undefined ? safeColor(val, model) : safeColor(from);
      name = (alias === undefined ? name : alias).trim();
      if (css !== 'inherit') userColors[name] = css;
      ctx.tikzPreamble.push({ text: m, color: name });
      return '';
    });
    s = s.replace(/\\DeclareSIUnit\s*(?:\[[^\]]*\])?\s*\{?\s*\\([a-zA-Z]+)\s*\}?\s*\{([^{}]*(?:\{[^{}]*\}[^{}]*)*)\}/g, (m, name, text) => { ctx.units[name] = plainText(ctx, text); return ''; });
    // \newcolumntype{C}[1]{>{\centering}p{#1}}; "$" around a column's cells
    // is no formula of its own.
    for (let x, re = /\\newcolumntype(?![a-zA-Z])/g; (x = re.exec(s));) {
      const n = readArg(s, re.lastIndex), o = readOptional(s, n.end), b = readGroup(s, o ? o.end : n.end);
      if (!b) continue;
      ctx.colTypes[n.content.trim()] = { n: o ? +o.content || 0 : 0, body: stripMarks(b.content) };
      s = s.slice(0, x.index) + s.slice(b.end);
      re.lastIndex = x.index;
    }
    const cellMath = (x) => x.replace(/>\s*\{((?:[^{}$]|\{[^{}]*\})*)\$\s*\}/g, '>{$1\\hxmath}').replace(/<\s*\{\s*\$((?:[^{}$]|\{[^{}]*\})*)\}/g, '<{$1}');
    for (const k in ctx.colTypes) ctx.colTypes[k].body = cellMath(ctx.colTypes[k].body);
    s = cellMath(s);
    for (const x of s.matchAll(/\\([cC])refname\s*\{([^{}]*)\}\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g)) {
      for (const k of x[2].split(',')) (ctx.crefNames[k.trim()] || (ctx.crefNames[k.trim()] = {}))[x[1]] = [x[3], x[4]];
    }
    for (const x of s.matchAll(/\\(?:newfloat\s*\{([a-zA-Z]+)\}|DeclareFloatingEnvironment\s*(?:\[([^\]]*)\])?\s*\{([a-zA-Z]+)\}|DeclareNewFloatType\s*\{([a-zA-Z]+)\}\s*\{([^{}]*)\})/g)) {
      const n = x[1] || x[3] || x[4];
      if (FLOAT_ENVS[n] || LIST_ENVS[n]) continue;
      ctx.floats[n] = n;
      ctx.counters[n] = 0;
      ctx.names = { ...ctx.names, [n]: ((x[2] || x[5]) && optionOf(x[2] || x[5], 'name')) || ctx.names[n] || n[0].toUpperCase() + n.slice(1) };
    }
    s = s.replace(/\\[cC]refname\s*\{[^{}]*\}\s*\{[^{}]*\}\s*\{[^{}]*\}/g, '');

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
      if (ay) ctx.bibNames[key] = ay; else if (b[1]) ctx.bibText[key] = b[1];
    }
    // Author and year only if the document cites by them, and all entries can.
    ctx.citing = hx.citeStyle(hx.printing || s);
    if (ctx.citing.nat) ctx.bibText = {};
    // The " of plain TeX's fonts is a closing quote; T1's and other engines' is straight.
    if (/\\documentclass/.test(hx.printing || s) && !/\\documentclass[^{}]*\{acmart\}|\\usepackage\s*\[[^\]]*T1[^\]]*\]\s*\{fontenc\}|\\usepackage\s*(?:\[[^\]]*\])?\s*\{(?:[^{}]*,)?\s*(?:fontspec|ctex|xeCJK|CJKutf8)/.test((hx.printing || s).replace(/(^|[^\\])%.*/g, '$1'))) ctx.quote = '”';
    if (ctx.citing.mode !== 'numbers' && (ctx.citing.mode !== 'authoryear' || Object.keys(ctx.bibNames).length === Object.keys(ctx.bib).length)) { ctx.bibAY = ctx.bibNames; if (!ctx.citing.mode) Object.assign(ctx.citing, { open: '(', close: ')' }); }

    s = collectTitles(ctx, s);

    // 3. Preamble: keep only the document body when there is one.
    const docStart = s.indexOf('\\begin{document}');
    if (docStart >= 0) {
      const pre = collectDefinitions(ctx, s.slice(0, docStart));
      counterCommands(ctx, pre);
      for (const m of pre.matchAll(/\\hxtab\{(\w+)\}\{([^{}]*)\}/g)) setTab(ctx, m[1], m[2]);
      ctx.links = linkColours(pre);
      const cref = /\\usepackage\s*(?:\[([^\]]*)\])?\s*\{(?:[^{}]*,)?\s*cleveref\s*(?:,[^{}]*)?\}/.exec(s.slice(0, docStart));
      if (cref) ctx.cleveref = { capital: /capitali[sz]e(?!\s*=\s*false)/i.test(cref[1] || ''), full: /noabbrev/.test(cref[1] || '') };
      const bodyStart = docStart + '\\begin{document}'.length;
      const docEnd = s.indexOf('\\end{document}', bodyStart);
      s = s.slice(bodyStart, docEnd < 0 ? s.length : docEnd);
    }
    s = s.replace(/\\hxauto\{(\w+)\}\{([^{}]*)\}/g, (m, k, v) => { ctx.autoNames[k] = v; return ''; });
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
      const mark = (fn, n) => (fn.mark === String(n + 1) ? '' : /^\d+$/.test(fn.mark) ? ` value="${fn.mark}"` : ' class="latex-fn-own"');
      html += '<div class="latex-footnotes"><ol>' + ctx.footnotes.map((fn, n) =>
        `<li id="${ctx.uid}-fn${n + 1}"${mark(fn, n)}>${/^\d+$/.test(fn.mark) || !fn.mark ? '' : `<span class="latex-fn-mark">${esc(fn.mark)}</span> `}${fn.html} <a href="#${ctx.uid}-fnref${n + 1}" class="latex-fn-back">↩</a></li>`
      ).join('') + '</ol></div>';
    }

    // Resolve slots (they may nest) then cross-references.
    for (let pass = 0; pass < 4 && html.includes(SLOT); pass++) {
      html = html.replace(/\u0001(\d+)\u0001/g, (m, n) => ctx.slots[+n].html);
    }
    html = html.replace(IN_MATH, (m, n) => ctx.inMath[inMathIndex(n)] || m);
    html = html.replace(/\u0002([^\u0002]*)\u0002/g, (m, key) => {
      if (key.startsWith('@')) {
        const [, how, rest] = /^@(\w+):([^]*)$/.exec(key);
        if (how === 'toc') return contents(ctx);
        if (how === 'fn') { const n = ctx.footnotes.findIndex(f => f.mark === rest); return n < 0 ? '' : String(n + 1); }
        if (how === 'name' || how === 'sub') { const l = ctx.labels[rest]; return l ? (how === 'name' ? l.title : l.sub) || esc(l.num || ctx.names.above) : '??'; }
        return refer(ctx, how, rest);
      }
      const l = ctx.labels[key];
      return l ? esc(l.num || ctx.names.above) : '??';
    });
    if (ctx.links) {
      const { cite, link, url } = ctx.links, ink = (c) => `style="--author-color:${c}"`;
      html = html.replace(/<a class="latex-cite-link"/g, `$& ${ink(cite)}`);
      if (link) html = html.replace(/<a class="latex-ref"/g, `<a class="latex-ref latex-color" ${ink(link)}`);
      if (url) html = html.replace(/<a href="(?!#)([^"]*)"( class="latex-url)?"?/g, (m, u, c) => `<a href="${u}" class="${c ? 'latex-url ' : ''}latex-color" ${ink(url)}`);
    }
    return html;
  }

  // The colours hyperref is told to give to links, or null when it isn't:
  // \usepackage[colorlinks,citecolor=blue]{hyperref}, \hypersetup{…}.
  function linkColours(pre) {
    const re = /\\(?:(?:usepackage|RequirePackage)\s*\[((?:[^\[\]{}]|\{[^{}]*\})*)\]\s*\{[^{}]*\bhyperref\b[^{}]*\}|PassOptionsToPackage\s*\{((?:[^{}]|\{[^{}]*\})*)\}\s*\{hyperref\}|hypersetup\s*\{((?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*)\})/g;
    const set = {};
    let told = false;
    for (const m of stripMarks(pre).matchAll(re)) {
      const opts = m[1] || m[2] || m[3] || '';
      for (const o of opts.matchAll(/(?:^|,)\s*(colorlinks|hidelinks|allcolors|citecolor|linkcolor|urlcolor)\s*(?:=\s*(?:\{([^{}]*)\}|([^,{}]*)))?/g)) {
        const v = (o[2] !== undefined ? o[2] : o[3] || '').trim();
        if (o[1] === 'colorlinks' || o[1] === 'hidelinks') { told = true; set.on = o[1] === 'colorlinks' && !/^false$/i.test(v); }
        else if (o[1] === 'allcolors') set.citecolor = set.linkcolor = set.urlcolor = v;
        else set[o[1]] = v;
      }
    }
    if (!told) return null;
    if (!set.on) return { cite: 'currentColor' };
    const css = (c, dflt) => { const x = inkColor(c || dflt); return x === 'inherit' ? 'currentColor' : x; };
    return { cite: css(set.citecolor, 'green'), link: css(set.linkcolor, 'red'), url: css(set.urlcolor, 'magenta') };
  }

  // \hxtab{sep}{4}, \hxtab{stretch}{1.2}: how the next tables are set.
  function setTab(ctx, what, value) {
    const v = parseFloat(value);
    if (v >= 0) ctx.tab = { ...ctx.tab, [what]: what === 'stretch' ? Math.min(4, v || 1) : Math.min(60, v) };
  }
  // Text that TeX would keep on one line but a page had better not.
  const isLong = (t) => stripMarks(t).replace(/\\[a-zA-Z]+|[{}$\\]/g, '').replace(/[\u2e80-\u9fff\uff00-\uffef]/g, 'xx').length > 60;

  // \autoref, \cref and \Cref: the word that belongs to a label, and its
  // number. Several labels of one kind share the word: "Figures 1 and 2".
  function refer(ctx, how, list) {
    const keys = list.split(',').map(k => k.trim()).filter(Boolean);
    const link = (k, t) => `<a class="latex-ref" href="#${esc(ctx.uid + '-' + k)}">${t}</a>`;
    const kindOf = (l) => (l.type === 'equation' && l.appendix ? 'equation' : l.type);
    const word = (l, many) => {
      const own = ctx.crefNames[kindOf(l)];
      const set = own && how !== 'auto' && (own[how === 'Cref' ? 'C' : 'c'] || own.c || own.C);
      if (set) { const w = plainText(ctx, set[many ? 1 : 0]); return how === 'Cref' && !own.C ? w[0].toUpperCase() + w.slice(1) : w; }
      const def = ctx.theorems[l.type];
      let one = (def && def.title) || ctx.names[l.type];
      if (one && how !== 'auto' && ctx.cleveref && !ctx.zh) { // the words of the cleveref package
        const cut = how === 'cref' && !ctx.cleveref.full && { figure: 'fig.', equation: 'eq.' }[l.type];
        if (cut) { const w = many ? cut.replace('.', 's.') : cut; return ctx.cleveref.capital ? w[0].toUpperCase() + w.slice(1) : w; }
        if (how === 'cref' && !ctx.cleveref.capital) one = one[0].toLowerCase() + one.slice(1);
      }
      if (how === 'auto' && !ctx.zh) { // hyperref's words, or what \sectionautorefname says
        const given = ctx.autoNames[l.type];
        if (given !== undefined) return plainText(ctx, given);
        if (/^(?:sub)*section$|^(?:sub)?paragraph$|^item$|^footnote$|^part$/.test(l.type) && one) return one.toLowerCase();
      }
      if (!one || !many || ctx.zh) return one || '';
      return /y$/.test(one) ? one.slice(0, -1) + 'ies' : /ma$|x$/.test(one) ? one + (/x$/.test(one) ? 'es' : 's') : one + 's';
    };
    const num = (k, l) => link(k, l ? (how !== 'auto' && l.type === 'equation' && !/^\(/.test(l.num) && l.num ? `(${esc(l.num)})` : esc(l.num || ctx.names.above)) : '??');
    const groups = [];
    for (const k of keys) {
      const l = ctx.labels[k], type = l ? kindOf(l) : null, g = groups.find(x => x.type === type);
      if (g && type) g.keys.push(k); else groups.push({ type, l, keys: [k] });
    }
    const join = (parts) => (parts.length < 2 ? parts.join('') : (parts.length > 2 ? parts.slice(0, -1).join(', ') + (ctx.zh ? '' : ',') : parts[0]) + ctx.names.and + parts[parts.length - 1]);
    return join(groups.map(g => {
      const w = g.l ? word(g.l, g.keys.length > 1) : '';
      return (w ? esc(w) + '&nbsp;' : '') + join(g.keys.map(k => num(k, ctx.labels[k])));
    }));
  }

  // \tableofcontents
  function contents(ctx) {
    const list = ctx.toc.filter(e => e.level <= ctx.counters.tocdepth);
    if (!list.length) return '';
    const least = Math.min(...list.map(e => e.level));
    // On pages the title is a heading of the paper, and each entry ends with
    // dots and the number of its page, which the pages fill in.
    const title = ofPaper() ? `<h${ctx.chapters ? 3 : 2} class="latex-toc-title">${esc(ctx.names.contents)}</h${ctx.chapters ? 3 : 2}>` : `<p class="latex-toc-title">${esc(ctx.names.contents)}</p>`;
    const end = (e) => (ofPaper() ? `<span class="latex-fill latex-toc-dots"></span><span class="latex-toc-page" data-page-of="${esc(e.id)}"></span>` : '');
    return `<div class="latex-toc" role="navigation">${title}` + list.map(e =>
      `<p class="latex-toc-entry latex-toc-${Math.min(4, e.level - least + 1)}"><a href="#${esc(e.id)}">${e.num ? `<span class="latex-toc-num">${esc(e.num)}</span>` : ''}${e.html}</a>${end(e)}</p>`).join('') + '</div>';
  }

  // ── Counters ──
  // ctx.counters holds the values, ctx.formats what a paper made of \the…,
  // ctx.within which counter sets another one back, and ctx.prefix whose
  // number a number starts with ("2.3").
  const counterName = (n) => { n = n.trim(); return n === 'lstlisting' ? 'listing' : n; };
  function step(ctx, name, by) {
    ctx.counters[name] = (ctx.counters[name] || 0) + (by === undefined ? 1 : by);
    const back = (of, depth) => {
      for (const k in ctx.within) if (ctx.within[k] === of && k !== of) { ctx.counters[k] = 0; if (depth < 8) back(k, depth + 1); }
    };
    back(name, 0);
  }
  // Counters in a piece of TeX, as their numbers: \Alph{section}.\arabic{figure}
  function withNumbers(ctx, tex, depth) {
    return tex.replace(/\\the([a-zA-Z]+)\s*/g, (m, c) => (c === 'parentequation' ? ctx.parentEquation || '' : counterName(c) in ctx.counters ? theOf(ctx, c, (depth || 0) + 1) : m))
      .replace(/\\(arabic|alph|Alph|roman|Roman|fnsymbol)\s*(?:\{\s*(?:\\value\s*\{)?([a-zA-Z@]+)\}?\s*\}|\\value\s*\{([a-zA-Z@]+)\})/g, (m, how, a, b) => hx.packages.countAs(how, ctx.counters[counterName(a || b)]))
      .replace(/\\value\s*\{([a-zA-Z@]+)\}/g, (m, c) => String(ctx.counters[counterName(c)] || 0));
  }
  function theOf(ctx, name, depth) {
    name = counterName(name);
    const own = ctx.formats[name], n = ctx.counters[name] || 0;
    if (own !== undefined && !(depth > 8)) return plainText(ctx, withNumbers(ctx, own, depth).replace(/\$/g, ''));
    if (name === 'part') return hx.packages.countAs('Roman', n);
    if (name === (ctx.chapters ? 'chapter' : 'section') && ctx.appendix) return hx.packages.countAs('Alph', n || 1);
    if (name === 'section' && ctx.chapters) return `${theOf(ctx, 'chapter', depth)}.${n}`;
    if (name === 'subsection' || name === 'subsubsection' || name === 'paragraph') return `${theOf(ctx, ctx.within[name], depth)}.${n}`;
    if (/^enumi+v?$/.test(name)) return hx.packages.countAs({ enumi: 'arabic', enumii: 'alph', enumiii: 'roman', enumiv: 'Alph' }[name] || 'arabic', n);
    // Before the first section, a number has no "0." in front of it.
    if (ctx.prefix[name] && ctx.counters[ctx.prefix[name]]) return `${theOf(ctx, ctx.prefix[name], depth)}.${n}`;
    return String(n);
  }
  const COUNTER_CMD = 'hxthe|setcounter|addtocounter|stepcounter|refstepcounter|newcounter|numberwithin|counterwithin|counterwithout|hxreset|hxname';
  // Carries out the command that starts at `end` of s; where it stops.
  function counterCommand(ctx, name, s, end) {
    const star = s[end] === '*';
    if (star) end++;
    const a = readArg(s, end);
    if (!a || !a.content) return end;
    const c = counterName(a.content);
    if (name === 'stepcounter' || name === 'refstepcounter') {
      step(ctx, c);
      if (name === 'refstepcounter') ctx.currentRef = { num: theOf(ctx, c), type: c };
      return a.end;
    }
    if (name === 'newcounter') {
      const o = readOptional(s, a.end);
      if (!ctx.counters[c]) ctx.counters[c] = 0;
      if (o) ctx.within[c] = counterName(o.content);
      return o ? o.end : a.end;
    }
    const o = name.startsWith('number') || name.startsWith('counter') ? readOptional(s, a.end) : null;
    const b = readGroup(s, (o || a).end);
    if (!b) return a.end;
    if (name === 'hxname') rename(ctx, c, b.content);
    else if (name === 'hxthe') ctx.formats[c] = b.content;
    else if (name === 'counterwithout') { delete ctx.within[c]; delete ctx.prefix[c]; delete ctx.formats[c]; }
    else if (name === 'hxreset') ctx.within[c] = counterName(b.content);
    else if (name === 'numberwithin' || name === 'counterwithin') {
      ctx.within[c] = counterName(b.content);
      if (!star) { ctx.prefix[c] = ctx.within[c]; delete ctx.formats[c]; }
    } else {
      const v = withNumbers(ctx, stripMarks(b.content)).replace(/\s+/g, '').match(/[-+]?\d+/g);
      const sum = v ? v.reduce((x, y) => x + +y, 0) : 0;
      ctx.counters[c] = name === 'setcounter' ? sum : (ctx.counters[c] || 0) + sum;
    }
    return b.end;
  }
  // Carries out all of them in s, and leaves them out.
  function counterCommands(ctx, s) {
    const re = new RegExp(`\\\\(${COUNTER_CMD})(?![a-zA-Z])`, 'g');
    let out = '', last = 0;
    for (let m; (m = re.exec(s));) {
      out += s.slice(last, m.index);
      last = re.lastIndex = Math.max(re.lastIndex, counterCommand(ctx, m[1], s, re.lastIndex));
    }
    return out + s.slice(last);
  }
  const HEAD_LEVEL = { part: 0, chapter: 0, section: 1, subsection: 2, subsubsection: 3, paragraph: 4 };
  // The number of the next heading of this kind, or ''.
  function stepHeading(ctx, kind) {
    if (HEAD_LEVEL[kind] > ctx.counters.secnumdepth) return '';
    if (kind === 'chapter' && !ctx.chapters) return '';
    step(ctx, kind);
    return theOf(ctx, kind);
  }
  function startAppendix(ctx) {
    ctx.appendix = true;
    ctx.counters[ctx.chapters ? 'chapter' : 'section'] = 0;
    ctx.counters.subsection = ctx.counters.subsubsection = 0;
    delete ctx.formats[ctx.chapters ? 'chapter' : 'section'];
  }

  // \captionsetup[figure]{name=Fig., labelsep=period, labelformat=empty}
  function captionSetup(ctx, type, opts) {
    const at = ctx.captions[type] = { ...ctx.captions[type] };
    const name = optionOf(opts, 'name'), sep = optionOf(opts, 'labelsep'), fmt = optionOf(opts, 'labelformat');
    if (name) at.name = name;
    if (sep) at.sep = { period: '.', colon: ':', endash: ' –', none: '', space: '', quad: '', newline: '' }[sep];
    if (fmt) at.bare = fmt === 'empty';
    const just = optionOf(opts, 'justification'), single = optionOf(opts, 'singlelinecheck') || optionOf(opts, 'slc');
    if (just) at.just = /^cent(?:ering|erfirst)$/i.test(just) ? 'center' : /^raggedright$/i.test(just) ? 'left' : /^raggedleft$/i.test(just) ? 'right' : '';
    if (single) at.flush = /^(?:false|off|no|0)$/i.test(single);
  }

  // How a caption is set. As in LaTeX one that fits on a line is centred and a
  // longer one is a justified block (hatex.css); these are the exceptions.
  function capClasses(ctx, kind, tex) {
    const own = { ...ctx.captions[''], ...ctx.captions[kind] };
    const said = /^\s*(?:\u0005\d+\u0005\s*)?\{?\s*\\(centering|raggedright)(?![a-zA-Z])/.exec(tex);
    const just = said ? (said[1] === 'centering' ? 'center' : 'left') : own.just;
    return (just ? ` latex-cap-${just}` : '') + (own.flush ? ' latex-cap-flush' : '');
  }
  const capAttr = (ctx, kind, tex) => { const c = capClasses(ctx, kind, tex).trim(); return c ? ` class="${c}"` : ''; };

  // What a scaling comes to, for a printed page: w=0.9 of the line, m=1 at
  // most the line, s=0.8 times, p=291 or h=113 pixels wide or high.
  function scaleOf(name, said, other) {
    const line = (v) => { const x = /^\s*([\d.]*)\s*\\(?:line|text|column|h)(?:width|size)\s*$/.exec(v); return x && +(x[1] || 1); };
    const px = (v) => { const x = /^\s*([\d.]+)\s*(pt|bp|in|cm|mm|pc)\s*$/.exec(v); return x && +(x[1] * { pt: 1.3284, bp: 1.3333, in: 96, cm: 37.795, mm: 3.7795, pc: 15.94 }[x[2]]).toFixed(2); };
    if (name === 'scalebox') return parseFloat(said) > 0 ? `s=${parseFloat(said)}` : '';
    if (name !== 'adjustbox') return line(said) ? `w=${line(said)}` : px(said) ? `p=${px(said)}` : px(other) ? `h=${px(other)}` : '';
    const key = (k) => (new RegExp(`(?:^|,)\\s*${k}\\s*=\\s*([^,]*)`).exec(said) || [])[1] || '';
    const w = key('width'), most = key('max\\s+width'), by = key('scale');
    return line(w) ? `w=${line(w)}` : px(w) ? `p=${px(w)}` : line(most) ? `m=${line(most)}` : parseFloat(by) > 0 ? `s=${parseFloat(by)}` : px(key('height')) ? `h=${px(key('height'))}` : '';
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
      if (/^(?:rotatebox|scalebox)$/.test(m[1]) && !/\\(?:includegraphics|begin|input|item)(?![a-zA-Z])/.test(body.content)) continue; // words: renderCommand
      const fit = m[1].startsWith('resizebox') || m[1] === 'adjustbox';
      // What the scaling comes to, for a printed page: w=0.9 of the line, s=0.8.
      const arg = readGroup(s, m.index + m[0].length), other = m[1].startsWith('resizebox') && arg && readGroup(s, arg.end);
      const by = m[1] !== 'scalebox' || /\\begin\s*\{(?:tabular|tabu|array)/.test(body.content) ? scaleOf(m[1], arg ? arg.content : '', other ? other.content : '') : '';
      s = s.slice(0, m.index) +
        (fit || by ? `\\begin{latexfit}[${by}]` + body.content + '\\end{latexfit}' : body.content) + s.slice(body.end);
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
      let m = stripMarks(whole).replace(/\\hxtab\{\w+\}\{[^{}]*\}/g, '');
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

  function codeBlock(code, lang, size, look = {}) {
    lang = String(lang || '').toLowerCase();
    const P = window.Prism;
    const grammar = P && P.languages[lang];
    // breakatwhitespace: no line ends at the hyphen of a word.
    const body = grammar ? P.highlight(code, grammar, lang) : look.spaces ? esc(code).replace(/[^\s<>&;]{1,30}-[^\s<>&;]{1,30}/g, '<span class="latex-code-word">$&</span>') : esc(code);
    const cls = 'language-' + (grammar ? lang : 'plaintext');
    const css = [], paint = (c) => { const v = c && safeColor(c[0], c[1]); return v && v !== 'inherit' ? v : ''; }, dim = (v, or) => (/^-?[\d.]+(?:pt|em|ex|cm|mm|in)$/.test(v || '') ? v : or);
    if (size && size !== 1) css.push(`--hx-code:${size}`, `--hx-code-line:${leadOf(size)}`);
    if (look.wrap && look.indent && dim(look.indent, '')) css.push(`--hx-hang:${dim(look.indent, '0pt')}`);
    if (paint(look.back)) css.push(`--hx-code-back:${paint(look.back)}`);
    if (look.frame) css.push(`--hx-code-rule:${paint(look.rule) || 'currentColor'}`);
    if (look.sep || look.frame || look.back) css.push(`--hx-code-sep:${dim(look.sep, '3pt')}`);
    const sides = /^(?:single|shadowbox|TRBL|trbl)$/.test(look.frame) ? 'box' : /^(?:lines|tb|bt)$/.test(look.frame) ? 'lines' : look.frame === 'leftline' || look.frame === 'l' ? 'left' : look.frame ? 'box' : '';
    for (const [k, v] of [['left', look.left], ['right', look.right], ['in-left', look.inLeft], ['in-right', look.inRight]]) if (dim(v, '')) css.push(`--hx-code-${k}:${v}`);
    if (look.cell) css.push(`--hx-cell:${look.cell}`);
    ['key', 'note', 'text'].forEach((k, i) => {
      const how = look.styles && look.styles[i];
      if (how) css.push(`--hx-${k}:${paint(how.colour) || 'inherit'}`, `--hx-${k}-w:${how.bold ? 700 : 400}`, `--hx-${k}-s:${how.italic ? 'italic' : 'normal'}`);
    });
    const n = look.number, right = n && n.side === 'right';
    if (n) css.push(`--hx-num-sep:${dim(n.sep, '10pt')}`, ...(n.size ? [`--hx-num-size:${+(n.size / (size || 1)).toFixed(3)}em`, `--hx-num-top:${+(0.87 * ((size || 1) / n.size - 1)).toFixed(3)}em`] : []), ...(paint(n.colour) ? [`--hx-num-ink:${paint(n.colour)}`] : []));
    const kinds = [look.kind, look.wrap === false ? 'latex-code-long' : '', sides && `latex-code-${sides}`, paint(look.back) && 'latex-code-back', look.cell && 'latex-code-fixed', n && 'latex-code-num', right && 'right'].filter(Boolean).join(' ');
    return `<pre class="${cls}${kinds ? ' ' + kinds : ''}"${css.length ? ` style="${css.join(';')}"` : ''}><code class="${cls}"${n ? ` data-first="${n.first}" data-step="${n.step}"` : ''}>${body}</code></pre>`;
  }

  const joined = (tokens) => tokens.map(t => (/^\\[a-zA-Z]+$/.test(t.text) ? t.text + ' ' : t.text)).join('');
  // What a KaTeX macro reads: opt() a [bracket], arg() a {group}, star(), more()
  // whether another {group} follows, and paired() a "( … )" with its mates.
  function reader(c) {
    const next = () => { c.consumeSpaces(); return c.future().text; };
    const MATE = { '(': ')', '[': ']', '|': '|', '\\{': '\\}' };
    return {
      opt(dflt) {
        if (next() !== '[') return dflt;
        c.popToken();
        return joined(c.consumeArg([']']).tokens.slice().reverse());
      },
      arg: () => { next(); return joined(c.consumeArg().tokens.slice().reverse()); },
      star: () => next() === '*' && !!c.popToken(),
      more: () => next() === '{',
      paired() {
        const open = next(), close = MATE[open];
        if (!close) return null;
        c.popToken();
        const got = [];
        for (let depth = 1, braces = 0; ;) {
          const t = c.future();
          if (t.text === 'EOF' || (t.text === '}' && !braces)) break;
          c.popToken();
          if (t.text === '{') braces++;
          else if (t.text === '}') braces--;
          else if (!braces && t.text === close && --depth === 0) break;
          else if (!braces && t.text === open && open !== close) depth++;
          got.push(t);
        }
        return { open, text: joined(got), close };
      },
    };
  }
  const macro = (fn) => (c) => fn(reader(c));
  // A KaTeX macro whose first argument is optional.
  function withDefault(body, dflt) {
    // The rest are KaTeX's to read: #2 is its #1.
    return macro((r) => { const first = r.opt(dflt); return body.replace(/#(\d)/g, (m, n) => (n === '1' ? first : '#' + (n - 1))); });
  }
  // \DeclarePairedDelimiter: \abs{x}, \abs*{x} grows, \abs[\big]{x}.
  function delimiter(left, right, nargs, body) {
    return macro((r) => {
      const star = r.star(), size = r.opt('').trim(), args = [];
      for (let k = 0; k < nargs; k++) args.push(r.arg());
      const big = /^\\([bB]igg?)[lr]?$/.exec(size);
      const [a, b, mid] = star ? ['\\left', '\\right', '\\middle'] : big ? [`\\${big[1]}l`, `\\${big[1]}r`, `\\${big[1]}`] : ['\\mathopen{', '\\mathclose{', ''];
      const inner = body.replace(/#(\d)/g, (m, n) => args[n - 1] || '').replace(/\\delimsize(?![a-zA-Z])/g, mid);
      return star || big ? `${a}${left || '.'}${inner}${b}${right || '.'}` : `${a}${left}}${inner}${b}${right}}`;
    });
  }
  const around = (l, r2) => macro((r) => {
    const star = r.star(), size = r.opt('').trim(), x = r.arg();
    return star && !size ? `${l}${x}${r2}` : /^\\[bB]igg?$/.test(size) ? `${size}l${l}${x}${size}r${r2}` : `\\left${l}${x}\\right${r2}`;
  });
  const D = '\\mathrm{d}';
  const derivative = (d) => macro((r) => {
    r.star();
    const n = r.opt(''), f = r.arg();
    const p = n ? `^{${n}}` : '';
    if (!r.more()) return `\\frac{${d}${p}}{${d} ${f}${p}}`;
    const x = r.arg();
    if (d !== D && r.more()) { const y = r.arg(); return `\\frac{${d}^{2} ${f}}{${d} ${x}\\,${d} ${y}}`; }
    return `\\frac{${d}${p} ${f}}{${d} ${x}${p}}`;
  });
  const pair = (l, m, r2) => macro((r) => { r.star(); const a = r.arg(), b = r.more() ? r.arg() : a; return `\\left${l} ${a}${m}${b}\\right${r2}`; });
  const units = (t, own) => hx.packages.unit(t, own);
  const num = (t) => hx.packages.number(t);
  // number and unit; "%" and "°" of an angle stand right behind.
  const quantity = (n, u, own) => `${num(n)}${/^\s*\\(?:degree|arcminute|arcsecond)\s*$/.test(u) ? '' : '\\,'}${units(u, own)}`;
  const series = (list, u, own) => {
    const all = list.split(';').map(x => num(x.trim()) + (u ? '\\,' + units(u, own) : ''));
    return all.length < 2 ? all.join('') : `${all.slice(0, -1).join(',\\ ')}\\text{ and }${all[all.length - 1]}`;
  };
  // siunitx and mhchem, in a formula or in running text: name → fn(reader).
  const SI = (own) => ({
    num: (r) => { r.opt(''); return num(r.arg()); },
    SI: (r) => { r.opt(''); const n = r.arg(), pre = r.opt(''); return (pre ? units(pre, own) : '') + quantity(n, r.arg(), own); },
    qty: (r) => { r.opt(''); const n = r.arg(); return quantity(n, r.arg(), own); },
    si: (r) => { r.opt(''); return units(r.arg(), own); },
    unit: (r) => { r.opt(''); return units(r.arg(), own); },
    ang: (r) => { r.opt(''); return r.arg().split(';').map((x, k) => (x.trim() ? num(x) + ['^{\\circ}', "'", "''"][k] : '')).join(''); },
    numrange: (r) => { r.opt(''); const a = r.arg(); return `${num(a)}\\text{–}${num(r.arg())}`; },
    SIrange: (r) => { r.opt(''); const a = r.arg(), b = r.arg(); return `${num(a)}\\text{–}${quantity(b, r.arg(), own)}`; },
    qtyrange: (r) => { r.opt(''); const a = r.arg(), b = r.arg(); return `${num(a)}\\text{–}${quantity(b, r.arg(), own)}`; },
    numlist: (r) => { r.opt(''); return series(r.arg(), '', own); },
    SIlist: (r) => { r.opt(''); const a = r.arg(); return series(a, r.arg(), own); },
    qtylist: (r) => { r.opt(''); const a = r.arg(); return series(a, r.arg(), own); },
    numproduct: (r) => { r.opt(''); return r.arg().split('x').map(num).join('\\times '); },
    qtyproduct: (r) => { r.opt(''); const a = r.arg(); return a.split('x').map(num).join('\\times ') + '\\,' + units(r.arg(), own); },
    ce: (r) => hx.packages.chem(r.arg()),
    pu: (r) => { const m = /^\s*([-+\d.eE]*)\s*([^]*)$/.exec(r.arg()); return (m[1] ? num(m[1]) + '\\,' : '') + units(m[2], own); },
  });

  // Commands of common packages that KaTeX lacks.
  const MATH_MACROS = {
    '\\mbox': '\\text{#1}', '\\emph': '\\textit{#1}', '\\mathlarger': '#1', '\\larger': '', '\\smaller': '', '\\textglotstop': 'ʔ', '\\Bar': '\\bar',
'\\Hat': '\\hat', '\\Tilde': '\\tilde', '\\Vec': '\\vec', '\\Dot': '\\dot', '\\Ddot': '\\ddot', '\\Check': '\\check',
    '\\ensuremath': '#1', '\\xspace': '', '\\mathds': '\\mathbb{#1}', '\\mathbbm': '\\mathbb{#1}', '\\mathbbmss': '\\mathbb{#1}',
    '\\nicefrac': '{#1}/{#2}', '\\sfrac': '{#1}/{#2}', '\\textsc': '\\text{#1}', '\\textsl': '\\textit{#1}', '\\boldmath': '', '\\unboldmath': '',
    '\\mathpzc': '\\mathcal{#1}', '\\mathbold': '\\boldsymbol{#1}',
    '\\intertext': '\\text{#1}', '\\eqdef': '\\stackrel{\\text{def}}{=}', '\\triangleq': '\\mathrel{\\stackrel{\\tiny\\triangle}{=}}',
    '\\protect': '', '\\relax': '', '\\displaylimits': '', '\\hfill': '\\quad', '\\allowdisplaybreaks': '', '\\linebreak': '', '\\medspace': '\\:', '\\checkmark': '✓', '\\mathsmaller': '#1',
    '\\scaleobj': '#2', '\\hdots': '\\ldots',
    // amsmath, mathtools and their neighbours
    '\\cancelto': '{\\cancel{#2}}^{#1}', '\\sideset': '\\mathop{\\vphantom{#3}#1#3\\nolimits#2}\\limits', '\\shoveright': '#1', '\\shoveleft': '#1', '\\shortintertext': '\\text{#1}',
    '\\hdotsfor': macro((r) => { r.opt(''); return Array(Math.min(40, Math.max(1, parseInt(r.arg(), 10) || 1))).fill('\\cdots').join('&'); }),
    '\\strut': '\\vphantom{(}', '\\prescript': '{\\vphantom{#3}}^{#1}_{#2}#3', '\\adjustlimits': '', '\\splitfrac': '{\\genfrac{}{}{0pt}{}{#1\\hfill}{\\hfill #2}}', '\\splitdfrac': '{\\genfrac{}{}{0pt}{0}{#1}{#2}}',
    '\\tensor': macro((r) => { r.star(); return `{${r.arg()}}${staggered(r.arg())}`; }), '\\indices': macro((r) => staggered(r.arg())),
    '\\shortleftarrow': '\\leftarrow', '\\shortrightarrow': '\\rightarrow', '\\widebar': '\\overline{#1}', '\\dddot': '\\overset{\\textstyle ...}{#1}', '\\ddddot': '\\overset{\\textstyle ....}{#1}', '\\vv': '\\overrightarrow{#1}',
    '\\centernot': '\\not', '\\notiff': '\\not\\iff', '\\bordermatrix': '\\begin{pmatrix}#1\\end{pmatrix}', '\\bigtimes': '\\mathop{\\vcenter{\\Large\\times}}', '\\bigast': '\\mathop{\\vcenter{\\Large\\ast}}',
    '\\indep': '\\mathrel{\\perp\\!\\!\\!\\perp}', '\\given': '\\mid ', '\\defeq': '\\coloneqq', '\\eqdefU': '\\coloneqq', '\\coloneq': '\\coloneqq', '\\lcm': '\\operatorname{lcm}', '\\textnumero': '№', '\\mathbbold': '\\mathbb{#1}', '\\bbmone': '\\mathbb{1}',
    '\\underbracket': '\\underbrace{#1}', '\\overbracket': '\\overbrace{#1}', '\\stackunder': '\\underset{#2}{#1}', '\\stackon': '\\overset{#2}{#1}', '\\underaccent': '\\underset{#1{}}{#2}', '\\accentset': '\\overset{#1}{#2}', '\\overunderset': '\\overset{#1}{\\underset{#2}{#3}}', '\\underoverset': '\\underset{#1}{\\overset{#2}{#3}}',
    '\\idotsint': '\\int\\cdots\\int', '\\mathversion': macro((r) => { r.arg(); return ''; }), '\\ooalign': macro((r) => { const p = r.arg().replace(/\\(?:hidewidth|hfil|hss)\s*/g, '').split(/\\(?:crcr|cr)\s*/).filter(x => x.trim()); return p.map((x, k) => (k < p.length - 1 ? `\\mathrlap{${x.replace(/\$/g, '')}}` : x.replace(/\$/g, ''))).join(''); }),
    '\\mathup': '\\mathrm{#1}', '\\symbf': '\\mathbf{#1}', '\\symbfit': '\\boldsymbol{#1}', '\\symbb': '\\mathbb{#1}', '\\symcal': '\\mathcal{#1}', '\\symscr': '\\mathscr{#1}', '\\symfrak': '\\mathfrak{#1}', '\\symup': '\\mathrm{#1}', '\\symrm': '\\mathrm{#1}', '\\symit': '\\mathit{#1}', '\\symsf': '\\mathsf{#1}', '\\symtt': '\\mathtt{#1}',
    '\\textsuperscript': '^{\\text{#1}}', '\\textsubscript': '_{\\text{#1}}', '\\textmd': '\\text{#1}', '\\textup': '\\text{#1}', '\\enquote': '\\text{“#1”}', '\\texorpdfstring': '#1', '\\uline': '\\underline{#1}', '\\ding': '', '\\nobreak': '', '\\nolinebreak': '', '\\allowbreak': '', '\\noindent': '', '\\centering': '', '\\par': '', '\\xmark': '✗', '\\cmark': '✓', '\\textdegree': '^{\\circ}', '\\E': '\\operatorname{E}', '\\Var': '\\operatorname{Var}', '\\Cov': '\\operatorname{Cov}',
    ...Object.fromEntries('alpha beta gamma delta epsilon zeta eta theta iota kappa lambda mu nu xi pi rho sigma tau upsilon phi chi psi omega'.split(' ').map((n, k) => ['\\up' + n, `\\text{${'αβγδεζηθικλμνξπρστυφχψω'[k]}}`])),
    '\\hxotextbf': '{\\bf\\text{#1}}', '\\hxotextit': '{\\it\\text{#1}}', '\\hxotextsl': '{\\it\\text{#1}}', '\\hxoemph': '{\\it\\text{#1}}', '\\hxotexttt': '{\\tt\\text{#1}}', '\\hxotextsc': '\\text{#1}', '\\hxotextsf': '{\\sf\\text{#1}}', '\\hxounderline': '\\underline{#1}',
    // physics
    '\\dv': derivative(D), '\\derivative': derivative(D), '\\odv': derivative(D), '\\pdv': derivative('\\partial'), '\\partialderivative': derivative('\\partial'), '\\fdv': derivative('\\delta'),
    '\\dd': macro((r) => { const n = r.opt(''); const p = n ? `^{${n}}` : ''; if (r.more()) return `\\,${D}${p}${r.arg()}`; const g = r.paired(); return `\\,${D}${p}${g ? `\\left${g.open}${g.text}\\right${g.close}` : ''}`; }),
    '\\abs': around('|', '|'), '\\norm': around('\\|', '\\|'), '\\eval': macro((r) => { r.star(); const g = r.more() ? null : r.paired(); return `\\left.${g ? g.text : r.arg()}\\right|`; }), '\\order': '\\mathcal{O}\\left(#1\\right)',
    '\\comm': pair('[', ',', ']'), '\\commutator': pair('[', ',', ']'), '\\acomm': pair('\\{', ',', '\\}'), '\\anticommutator': pair('\\{', ',', '\\}'), '\\pb': pair('\\{', ',', '\\}'), '\\poissonbracket': pair('\\{', ',', '\\}'),
    '\\ip': pair('\\langle', '\\middle|', '\\rangle'), '\\innerproduct': pair('\\langle', '\\middle|', '\\rangle'), '\\op': macro((r) => ketbra(r)), '\\dyad': macro((r) => ketbra(r)), '\\ketbra': macro((r) => ketbra(r)), '\\outerproduct': macro((r) => ketbra(r)),
    '\\expval': macro((r) => expval(r)), '\\ev': macro((r) => expval(r)), '\\expectationvalue': macro((r) => expval(r)), '\\mel': macro((r) => mel(r)), '\\matrixel': macro((r) => mel(r)), '\\matrixelement': macro((r) => mel(r)),
    '\\vb': macro((r) => `${r.star() ? '\\boldsymbol' : '\\mathbf'}{${r.arg()}}`), '\\va': macro((r) => { r.star(); return `\\vec{\\mathbf{${r.arg()}}}`; }), '\\vu': macro((r) => { r.star(); return `\\hat{\\mathbf{${r.arg()}}}`; }), '\\vdot': '\\cdot', '\\cross': '\\times',
    '\\grad': '\\nabla ', '\\curl': '\\nabla\\times ', '\\laplacian': '\\nabla^{2}', '\\divergence': '\\nabla\\cdot ', '\\flatfrac': '\\left.#1\\middle/#2\\right.', '\\qq': macro((r) => { r.star(); return `\\quad\\text{${r.arg()}}\\quad`; }), '\\qand': '\\quad\\text{and}\\quad', '\\qif': '\\quad\\text{if}\\quad',
    '\\tr': '\\operatorname{tr}', '\\Tr': '\\operatorname{Tr}', '\\rank': '\\operatorname{rank}', '\\Res': '\\operatorname{Res}', '\\erf': '\\operatorname{erf}',
  };
  for (const [name, sign] of Object.entries(hx.packages.UNIT)) { // \second in a formula, outside \si
    if (name.length > 3 && !/^(?:degree|gray|barn|knot|percent)$/.test(name)) MATH_MACROS['\\' + name] = `\\mathrm{${sign === '°C' ? '^{\\circ}C' : sign}}`;
  }
  function ketbra(r) { r.star(); const a = r.arg(), b = r.more() ? r.arg() : a; return `\\left|${a}\\right\\rangle\\!\\left\\langle ${b}\\right|`; }
  function expval(r) { r.star(); const a = r.arg(); return r.more() ? ((p) => `\\left\\langle ${p}\\middle|${a}\\middle|${p}\\right\\rangle`)(r.arg()) : `\\left\\langle ${a}\\right\\rangle`; }
  function mel(r) { r.star(); const a = r.arg(), b = r.arg(), c = r.arg(); return `\\left\\langle ${a}\\middle|${b}\\middle|${c}\\right\\rangle`; }
  // ^a_b, each index after the other
  const staggered = (t) => t.replace(/([_^])\s*(\{(?:[^{}]|\{[^{}]*\})*\}|\\[a-zA-Z]+\s*|[^\s_^{}])/g, '{}$1{$2}');
  function katexMacros(ctx, source) {
    const all = Object.assign({}, MATH_MACROS), si = SI(ctx.units);
    for (const k in si) all['\\' + k] = macro(si[k]);
    // physics' \qty(x) against siunitx's \qty{1}{\metre}
    all['\\qty'] = macro((r) => { const star = r.star(), g = star ? null : r.paired(); return g ? `\\left${g.open}${g.text}\\right${g.close}` : si.qty(r); });
    all['\\quantity'] = all['\\qty'];
    if (/\\usepackage\s*(?:\[[^\]]*\])?\s*\{[^}]*\bphysics\b/.test(source)) {
      all['\\div'] = '\\nabla\\cdot ';
      all['\\braket'] = pair('\\langle', '\\middle|', '\\rangle');
    }
    return all;
  }

  // The value of `name` in "a=1, name={x, y}".
  // [key, value] of each "key=value"; null for a key alone.
  function keysIn(text) {
    const out = [];
    let depth = 0, at = 0;
    for (let i = 0; i <= text.length; i++) {
      const c = text[i];
      if (c === '\\') { i++; continue; }
      if (c === '{') depth++; else if (c === '}') depth--;
      if (i < text.length && (c !== ',' || depth > 0)) continue;
      const part = text.slice(at, i).trim(), eq = part.indexOf('=');
      at = i + 1;
      if (!part) continue;
      let v = eq < 0 ? null : part.slice(eq + 1).trim();
      if (v && v[0] === '{') { const g = readGroup(v, 0); if (g && g.end === v.length) v = g.content; }
      out.push([(eq < 0 ? part : part.slice(0, eq)).trim().replace(/\s+/g, ' '), v]);
    }
    return out;
  }
  function optionOf(opts, name) {
    const h = new RegExp(`(?:^|,)\\s*${name}\\s*=\\s*`).exec(opts);
    if (!h) return '';
    const rest = opts.slice(h.index + h[0].length);
    const g = rest[0] === '{' ? readGroup(rest, 0) : null;
    return (g ? g.content : rest.split(',')[0]).trim();
  }

  function rename(ctx, what, tex) {
    const text = plainText(ctx, stripMarks(tex).replace(/\$?\\(?:black)?square\$?/, (m) => (/black/.test(m) ? '■' : '□')).replace(/\$/g, ''));
    ctx.names = { ...ctx.names, [what]: text };
  }

  // \newcommand / \def / \DeclareMathOperator / \newtheorem → registries.
  function collectDefinitions(ctx, s) {
    const re = /\\(theoremstyle|newcommand|renewcommand|providecommand|DeclareMathOperator|DeclarePairedDelimiterXPP|DeclarePairedDelimiterX|DeclarePairedDelimiter|DeclareRobustCommand|def|newtheorem|@addtoreset|floatname)(?![a-zA-Z])(\*?)/g;
    let out = '', last = 0, m;
    while ((m = re.exec(s))) {
      let i = m.index + m[0].length;
      const kind = m[1];
      if (kind === 'theoremstyle') {
        const g = readGroup(s, i); if (!g) continue;
        ctx.theoremStyle = g.content.trim();
        i = g.end;
      } else if (kind === 'newtheorem') {
        const env = readGroup(s, i); if (!env) continue;
        i = env.end;
        const shared = readOptional(s, i); if (shared) i = shared.end;
        const title = readGroup(s, i); if (!title) continue;
        i = title.end;
        const within = readOptional(s, i); if (within) i = within.end;
        ctx.theorems[env.content.trim()] = {
          title: title.content.trim(),
          style: ctx.theoremStyle || 'plain',
          counter: m[2] ? null : counterName(shared ? shared.content : env.content),
        };
        if (within && !m[2]) { const c = env.content.trim(); ctx.within[c] = ctx.prefix[c] = counterName(within.content); }
        if (!shared && !m[2]) ctx.counters[env.content.trim()] = 0;
      } else if (kind === '@addtoreset' || kind === 'floatname') {
        const a = readGroup(s, i), b = a && readGroup(s, a.end); if (!b) continue;
        out += s.slice(last, m.index) + `\\hx${kind === 'floatname' ? 'name' : 'reset'}{${a.content}}{${b.content}}`;
        last = re.lastIndex = b.end;
        continue;
      } else if (kind.startsWith('DeclarePaired')) {
        const n = readArg(s, i), o = kind === 'DeclarePairedDelimiter' ? null : readOptional(s, n.end);
        const g = [];
        for (let e = (o || n).end, k = kind.endsWith('XPP') ? 5 : kind.endsWith('X') ? 3 : 2; k > 0; k--) { const a = readArg(s, e); g.push(a); e = a.end; }
        const own = kind.endsWith('XPP') ? g.slice(1, 3).concat(g[4]) : g;
        const main = delimiter(stripMarks(own[0].content).trim(), stripMarks(own[1].content).trim(), o ? +o.content || 1 : 1, own[2] ? stripMarks(own[2].content) : '#1');
        ctx.katexMacros[n.content.trim()] = kind.endsWith('XPP') ? (c) => `${stripMarks(g[0].content)}${main(c)}${stripMarks(g[3].content)}` : main;
        i = g[g.length - 1].end;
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
        // How a number or a word like "Figure" is written, from here on.
        const the = /^(?:the([a-zA-Z]+)|(labelenumi{1,3}v?|labelitemi{1,3}v?))$/.exec(name);
        if (the && (the[2] || counterName(the[1]) in ctx.counters || /^(?:lstlisting|sub(?:figure|table)|tcbcounter|ALG@line)$/.test(the[1]))) {
          out += s.slice(last, m.index) + (/\\(?:if|csname|ifnum)/.test(body.content) ? '' : `\\hxthe{${the[2] || the[1]}}{${body.content}}`);
          last = re.lastIndex = i;
          continue;
        }
        if (name === 'arraystretch') {
          out += s.slice(last, m.index) + (/^\s*[\d.]+\s*$/.test(body.content) ? `\\hxtab{stretch}{${body.content.trim()}}` : '');
          last = re.lastIndex = i;
          continue;
        }
        const word = /^(figure|table|abstract|proof|contents|ref|bib|appendix|part|chapter|algorithm|lstlisting)name$/.exec(name) || (name === 'qedsymbol' ? [0, 'qed'] : null);
        if (word) {
          out += s.slice(last, m.index) + `\\hxname{${{ ref: 'references', bib: 'references', lstlisting: 'listing' }[word[1]] || word[1]}}{${body.content}}`;
          last = re.lastIndex = i;
          continue;
        }
        const expansion = stripMarks(kind === 'DeclareMathOperator'
          ? `\\operatorname${m[2] ? '*' : ''}{${body.content}}` : body.content);
        // The usual "independent of" sign is drawn with \mathpalette.
        if (/\\mathpalette/.test(body.content)) { ctx.katexMacros['\\' + name] = /\\perp|\\bot/.test(body.content) ? '\\mathrel{\\perp\\!\\!\\!\\perp}' : ''; out += s.slice(last, m.index); last = i; re.lastIndex = i; continue; }
        // Redefining a sectioning or reference command must not undo it here.
        if (kind === 'newcommand' || kind === 'DeclareMathOperator' || !/^(?:the[a-zA-Z]+|arraystretch|baselinestretch|(?:sub)*(?:section|paragraph)|cite[a-z]*|ref|label|caption|footnote)$/.test(name)) ctx.macros[name] = { nargs, body: expansion };
        // \let\old\x \renewcommand{\x}{…\x…} would never end.
        // In a formula \textbf stays KaTeX's own: \oldtextbf isn't known there.
        if (!new RegExp(`\\\\${name}(?![a-zA-Z])`).test(expansion) && !/^(?:text(?:bf|it|sl|tt|sc|sf)|emph|underline)$/.test(name)) ctx.katexMacros['\\' + name] = dflt ? withDefault(expansion, stripMarks(dflt.content)) : expansion;
        if (kind !== 'DeclareMathOperator') ctx.tikzPreamble.push({ text: stripMarks(s.slice(m.index, i)), macro: name });
      }
      out += s.slice(last, m.index);
      if (/[a-zA-Z]/.test(s[i] || '') && /\\[a-zA-Z]+$/.test(out)) out += ' '; // \begingroup\def\a{…}text
      last = i;
      re.lastIndex = i;
    }
    s = out + s.slice(last);
    return s;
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
    tex = tex.replace(/\\(?:eq|auto|c|C|page|name|sub|v|labelc)?ref\*?\s*\{[^{}]*\}|\\includegraphics\*?\s*(?:\[[^\]]*\])?\s*\{[^{}]*\}|\\[cC]ite[a-z]*\*?\s*(?:\[[^\]]*\]\s*){0,2}\{[^{}]*\}/g, (m) => {
      ctx.inMath.push(renderInline(ctx, m));
      return `\\text{${inMathMark(ctx.inMath.length - 1)}}`;
    });
    const under = display ? skipsIn(tex) : [];
    // What only matters on paper, and boxes around a formula.
    tex = tex.replace(/\\hxtab\{(\w+)\}\{([^{}]*)\}/g, (m, k, v) => (k === 'stretch' ? `\\def\\arraystretch{${v}}` : ''));
    tex = tex.replace(/\\(?:setlength|addtolength)\s*(?:\{[^{}]*\}|\\[a-zA-Z]+)\s*\{[^{}]*\}|\\(?:vspace|vskip|label|MoveEqLeft(?:\[[^\]]*\])?|belowdisplayskip|abovedisplayskip)\*?(?:\s*\{[^{}]*\})?(?![a-zA-Z])/g, (m) => (m.startsWith('\\MoveEqLeft') ? '&' : ''));
    for (let k = 0, x; k < 20 && (x = /\\(resizebox|scalebox)\*?(?![a-zA-Z])/.exec(tex)); k++) {
      let at = x.index + x[0].length;
      for (let n = x[1] === 'resizebox' ? 2 : 1; n > 0; n--) { const g = readGroup(tex, at); if (g) at = g.end; }
      const g = readGroup(tex, at);
      tex = tex.slice(0, x.index) + (g ? g.content.replace(/^\s*\$+|\$+\s*$/g, '').replace(/^\s*\\displaystyle/, '') + tex.slice(g.end) : tex.slice(at));
    }
    tex = plainTeX(tex);
    tex = tex.replace(/\\(begin|end)\{flalign(\*?)\}/g, '\\$1{align$2}').replace(/\\qedhere(?![a-zA-Z])/g, '');
    tex = tex.replace(/\\(begin|end)\{([pbBvV])smallmatrix\*?\}(?:\[[^\]]*\])?/g, (m, be, k) => {
      const [l, r] = { p: '()', b: '[]', B: ['\\{', '\\}'], v: '||', V: ['\\|', '\\|'] }[k];
      return be === 'begin' ? `\\left${l}\\begin{smallmatrix}` : `\\end{smallmatrix}\\right${r}`;
    });
    tex = tex.replace(/\\(begin|end)\{([pbBvV]?)NiceMatrix\}(?:\[[^\]]*\])?/g, '\\$1{$2matrix}').replace(/\\(begin|end)\{NiceArray\}/g, '\\$1{array}')
      .replace(/\\(?:raise|lower)\s*-?[\d.]+\s*[a-z]{2}\s*/g, '')
      .replace(/\\l?eqno\s*(?:\{\s*(?:\\(?:rm|hbox|mbox|text)\s*)?\{?\(?([^{}()]*)\)?\}?\s*\}|\(([^()]*)\))/g, (m, a, b) => `\\tag{${a || b}}`);
    for (let x, k = 0; k < 50 && (x = /\\begin\{([dr]?cases)\*\}/.exec(tex)); k++) { // the second column is text
      const end = tex.indexOf(`\\end{${x[1]}*}`, x.index);
      if (end < 0) break;
      const rows = splitRows(tex.slice(x.index + x[0].length, end)).map(r => { const c = splitTopLevel(r, (s, k) => (s[k] === '&' ? 1 : 0)); return c.length > 1 ? `${c[0]}&\\text{${c.slice(1).join(' ').trim()}}` : r; });
      tex = tex.slice(0, x.index) + `\\begin{${x[1]}}${rows.join('\\\\')}\\end{${x[1]}}` + tex.slice(end + x[1].length + 7);
    }
    if (/\\begin\{array\}/.test(tex)) tex = plainArrays(ctx, tex);
    if (/\\char(?![a-zA-Z])/.test(tex)) tex = tex.replace(/\\char\s*("[0-9A-F]+|'[0-7]+|`\\?.|\d+)/g, (m, c) => `\\text{${charOf(c)}}`);
    // KaTeX knows CSS colours, not the paper's own.
    tex = tex.replace(/\\(textcolor|mathcolor|color|colorbox|fcolorbox|cellcolor|rowcolor|columncolor)\s*(\[[^\]]*\])?\s*\{([^{}]*)\}(?:(\s*)\{([^{}]*)\}(?=\s*\{))?/g, (m, cmd, model, col, sp, second) => {
      if (/^(?:cell|row|column)color$/.test(cmd)) return second === undefined ? '' : `{${second}}`;
      if (cmd === 'mathcolor') cmd = 'textcolor';
      const css = safeColor(col, model && model.slice(1, -1));
      const rgb = /^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/.exec(css);
      const tail = second === undefined ? '' : cmd === 'fcolorbox' ? `{${/^(?:#[0-9a-f]{3,8}|[a-z]+)$/i.test(safeColor(second)) ? safeColor(second) : 'white'}}` : `{${second}}`;
      return `\\${cmd}{${rgb ? '#' + rgb.slice(1).map(n => (+n).toString(16).padStart(2, '0')).join('') : /^(?:#[0-9a-f]{3,8}|[a-z]+)$/i.test(css) ? css : 'black'}}${tail}`;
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
      return under.reduce((h, v) => skipAt(h, 'below', v), html).replace('<span class="katex">', () => `<span class="katex" role="math" aria-label="${label}">`);
    } catch (e) {
      return '<code>' + esc(tex) + '</code>';
    }
  }

  // \pmatrix{a&b\cr c&d\cr} and \cases{…} of plain TeX.
  function plainTeX(tex) {
    if (!/\\(?:cr|cases|p?matrix|eqalign(?:no)?|displaylines)(?![a-zA-Z])/.test(tex)) return tex;
    const ENV = { cases: 'cases', matrix: 'matrix', pmatrix: 'pmatrix', eqalign: 'aligned', eqalignno: 'aligned', displaylines: 'gathered' };
    for (let x, k = 0, re = /\\(cases|p?matrix|eqalign(?:no)?|displaylines)\s*(?=\{)/g; k < 200 && (x = re.exec(tex)); k++) {
      const g = readGroup(tex, x.index + x[0].length);
      if (!g) break;
      const rows = splitTopLevel(g.content, (s, i) => (/^\\cr(?![a-zA-Z])/.test(s.slice(i, i + 4)) ? 3 : 0)).map(r => r.trim());
      if (!rows[rows.length - 1]) rows.pop();
      const at = x[1] === 'eqalignno' ? rows.map(r => { const c = r.split('&'); return c.length > 2 ? `${c.slice(0, 2).join('&')}\\quad ${c.slice(2).join('')}` : r; }) : rows;
      tex = `${tex.slice(0, x.index)}\\begin{${ENV[x[1]]}}${at.join('\\\\ ')}\\end{${ENV[x[1]]}}${tex.slice(g.end)}`;
      re.lastIndex = x.index;
    }
    return tex.replace(/\\cr(?![a-zA-Z])/g, '\\\\ ');
  }

  // KaTeX's array knows l, c, r and rules: the hooks of the array package go,
  // and \multicolumn becomes a cell and empty ones.
  function plainArrays(ctx, tex) {
    for (let x, re = /\\begin\{array\}\s*(?:\[[^\]]*\])?\s*(?=\{)/g; (x = re.exec(tex));) {
      const g = readGroup(tex, re.lastIndex);
      const cols = parseColumnSpec(g.content, ctx);
      if (!/[@!<>*pmbXSwW]/.test(g.content) && !/[A-Z]/.test(g.content)) continue;
      const spec = cols.map(c => (c.left ? '|' : '') + c.align[0] + (c.right ? '|' : '')).join('') || 'c';
      tex = tex.slice(0, re.lastIndex) + `{${spec}}` + tex.slice(g.end);
    }
    for (let x, k = 0; k < 200 && (x = /\\multicolumn\s*\{(\d+)\}\s*(?=\{)/.exec(tex)); k++) {
      const a = readGroup(tex, x.index + x[0].length), b = a && readGroup(tex, a.end);
      if (!b) break;
      tex = tex.slice(0, x.index) + `{${b.content}}` + '&'.repeat(Math.max(0, x[1] - 1)) + tex.slice(b.end);
    }
    return tex.replace(/\\multirow\s*\{[^{}]*\}\s*(?:\{[^{}]*\}|\*)/g, '').replace(/\\(?:top|mid|bottom)rule(?![a-zA-Z])/g, '\\hline').replace(/\\(?:cline|cmidrule(?:\([lr]*\))?)\s*\{[^{}]*\}/g, '');
  }
  // \char65, \char"41, \char'101, \char`A
  const charOf = (c) => { const n = c[0] === '"' ? parseInt(c.slice(1), 16) : c[0] === "'" ? parseInt(c.slice(1), 8) : c[0] === '`' ? c.slice(-1).codePointAt(0) : +c; return n > 31 && n < 0x10ffff ? String.fromCodePoint(n) : ''; };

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

  // One display environment, numbered; its labels are noted.
  function display(ctx, env, body) {
    const plain = env.replace('*', '');
    // \intertext between the rows is a paragraph of its own.
    if (/^(?:align|alignat|gather|flalign|eqnarray)$/.test(plain) && /\\(?:short)?intertext(?![a-zA-Z])/.test(body)) {
      const lead = plain === 'alignat' ? readGroup(body, 0) : null, arg = lead ? `{${lead.content}}` : '';
      const re = /\\(?:short)?intertext(?![a-zA-Z])\s*/g;
      let out = '', last = lead ? lead.end : 0;
      const piece = (t) => { t = t.replace(/^\s*(?:\\\\(?:\[[^\]]*\])?\s*)?/, '').replace(/\\\\(?:\[[^\]]*\])?\s*$/, ''); return t.trim() ? display(ctx, env, arg + t) : ''; };
      for (let x; (x = re.exec(body));) {
        const g = readGroup(body, re.lastIndex);
        if (!g) continue;
        out += piece(body.slice(last, x.index)) + `\n\n${g.content}\n\n`;
        last = re.lastIndex = g.end;
      }
      return out + piece(body.slice(last));
    }
    const name = (key, num) => {
      ctx.labels[key] = { num, type: 'equation' };
      anchors += `<span class="latex-anchor" id="${esc(ctx.uid + '-' + key)}"></span>`;
    };
    const TAG = /\\tag(\*?)\s*\{((?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*)\}/;
    const numbered = !env.endsWith('*') && env !== 'displaymath' && env !== 'math';
    body = body.replace(/\\IEEE(?:eqnarray)?nonumber(?![a-zA-Z])/g, '\\nonumber');
    const rows = /^(multline|equation|equation\*|displaymath)$/.test(env) ? [body] : splitRows(body);
    let anchors = '', latest = '';
    const waiting = [];
    const numbers = rows.map(row => {
      const tag = TAG.exec(row);
      const own = tag ? plainText(ctx, tag[2].replace(/\$/g, '')) : null;
      if (!tag && !((numbered || /\\IEEEyesnumber/.test(row)) && row.trim() && !/\\(nonumber|notag)\b/.test(row))) { // its label goes to the next number there is
        for (const l of row.matchAll(/\\label\{([^}]*)\}/g)) waiting.push(l[1].trim());
        return null;
      }
      if (!tag) step(ctx, 'equation');
      latest = tag ? own : theOf(ctx, 'equation');
      for (const l of row.matchAll(/\\label\{([^}]*)\}/g)) name(l[1].trim(), latest);
      for (const key of waiting.splice(0)) name(key, latest);
      return tag ? null : latest;
    });
    for (const key of waiting) name(key, latest);
    // Show the number the way LaTeX does; KaTeX takes \tag per row.
    body = rows.map((row, i) => (numbers[i] ? `${row}\\tag{${numbers[i]}}` : row)).join('\\\\').replace(/\\label\{[^}]*\}|\\IEEEyesnumber(?:sub)?\*?/g, '');
    let tex;
    // Three columns, the middle one a relation: aligned at it.
    const relation = (t) => splitRows(t).map(r => { const c = splitTopLevel(r, (s, k) => (s[k] === '&' ? 1 : 0)); return c.length > 2 ? `${c[0]}&${c[1]}{}${c.slice(2).join('')}` : r; }).join('\\\\');
    if (/^multline/.test(env)) {
      const n = TAG.exec(body);
      const parts = splitRows(n ? body.replace(n[0], '') : body);
      return slot(ctx, anchors + renderMath(ctx, `\\begin{aligned}${parts.map((p, k) => (k ? '&\\qquad ' : '&') + p).join('\\\\')}\\end{aligned}${n ? n[0] : ''}`, true), false);
    }
    if (env === 'math') return slot(ctx, renderMath(ctx, body, false), false);
    if (env === 'displaymath') tex = body;
    else if (env.startsWith('IEEEeqnarray')) {
      const g = readGroup(body, 0);
      const plain3 = !g || /^\s*(?:[rlcRLC]\s*){3}$/.test(g.content.replace(/[{}'"?!.:;,/\\\s]/g, ''));
      tex = `\\begin{align*}${plain3 ? relation(g ? body.slice(g.end) : body) : g ? body.slice(g.end) : body}\\end{align*}`;
    } else if (env.startsWith('eqnarray')) tex = `\\begin{align*}${relation(body)}\\end{align*}`;
    else tex = `\\begin{${env}}${body}\\end{${env}}`;
    return slot(ctx, anchors + renderMath(ctx, tex, true), false);
  }

  function extractMath(ctx, s) {
    // Another way to write the same.
    s = s.replace(/\\(begin|end)\{dmath(\*?)\}/g, '\\$1{equation$2}')
      .replace(/\\begin\{(?:sub)?numcases\}/g, '\\begin{hxnumcases}').replace(/\\end\{(?:sub)?numcases\}/g, '\\end{cases}\\end{equation}');
    for (let x, re = /\\begin\{hxnumcases\}/g; (x = re.exec(s));) {
      const g = readGroup(s, re.lastIndex);
      s = s.slice(0, x.index) + `\\begin{equation}${g ? g.content : ''}\\begin{cases}` + s.slice(g ? g.end : re.lastIndex);
      re.lastIndex = x.index;
    }
    for (let x, re = /\\begin\{empheq\}/g; (x = re.exec(s));) {
      const o = readOptional(s, re.lastIndex), g = readGroup(s, o ? o.end : re.lastIndex), end = s.indexOf('\\end{empheq}', re.lastIndex);
      if (!g || end < 0) continue;
      const env = g.content.replace(/=.*$/, '').trim(), left = o ? optionOf(o.content, 'left') : '';
      let body = s.slice(g.end, end);
      if (left) {
        const inner = /^(align|gather)/.test(env) ? RegExp.$1 + 'ed' : 'aligned';
        const label = /\\label\{[^}]*\}/.exec(body);
        body = `\\begin{equation${env.endsWith('*') ? '*' : ''}}${label ? label[0] : ''}${left.replace(/\\empheqlbrace/g, '\\left\\{').replace(/\\empheqlbrack/g, '\\left[')}${/empheql/.test(left) ? '' : '\\left.'}\\begin{${inner}}${body.replace(/\\label\{[^}]*\}/g, '')}\\end{${inner}}\\right.\\end{equation${env.endsWith('*') ? '*' : ''}}`;
      } else body = `\\begin{${env}}${body}\\end{${env}}`;
      s = s.slice(0, x.index) + body + s.slice(end + 12);
      re.lastIndex = x.index;
    }

    // Numbered display environments, in order with what their numbers depend
    // on: sections, \setcounter, \appendix, theorems that count along.
    const before = { counters: { ...ctx.counters }, formats: { ...ctx.formats }, within: { ...ctx.within }, prefix: { ...ctx.prefix }, appendix: ctx.appendix, currentRef: ctx.currentRef, names: ctx.names };
    const along = (env) => { const d = ctx.theorems[env]; return d && d.counter === 'equation'; };
    const subs = [];
    const walk = new RegExp(`\\\\begin\\{([^{}]+)\\}|\\\\end\\{(subequations|appendices)\\}|\\\\(part|chapter|section|subsection|subsubsection)(\\*?)(?=\\s*[\\[{])|\\\\appendix(?![a-zA-Z])|\\\\(${COUNTER_CMD})(?![a-zA-Z])`, 'g');
    let done = '', from = 0;
    for (let m; (m = walk.exec(s));) {
      const env = m[1];
      if (env && MATH_ENVS.includes(env)) {
        const close = s.indexOf(`\\end{${env}}`, walk.lastIndex);
        if (close < 0) continue;
        done += s.slice(from, m.index) + display(ctx, env, stripMarks(s.slice(walk.lastIndex, close)));
        from = walk.lastIndex = close + env.length + 6;
      } else if (env === 'subequations') {
        step(ctx, 'equation');
        const parent = theOf(ctx, 'equation');
        subs.push({ n: ctx.counters.equation, format: ctx.formats.equation });
        ctx.parentEquation = parent;
        ctx.formats.equation = '\\theparentequation\\alph{equation}';
        ctx.counters.equation = 0;
        const l = /^\s*(?:\u0005\d+\u0005)?\s*\\label\{([^}]*)\}/.exec(s.slice(walk.lastIndex, walk.lastIndex + 300));
        if (l) ctx.labels[l[1].trim()] = { num: parent, type: 'equation' };
      } else if (m[2] === 'subequations') {
        const was = subs.pop();
        if (was) { ctx.counters.equation = was.n; if (was.format === undefined) delete ctx.formats.equation; else ctx.formats.equation = was.format; }
      } else if (env === 'appendices' || m[0] === '\\appendix') startAppendix(ctx);
      else if (env && along(env)) {
        step(ctx, 'equation');
        done += s.slice(from, walk.lastIndex) + `\\hxnum{${theOf(ctx, 'equation')}}`;
        from = walk.lastIndex;
      } else if (m[3] && !m[4]) stepHeading(ctx, m[3]);
      else if (m[5]) counterCommand(ctx, m[5], s, walk.lastIndex);
    }
    s = done + s.slice(from);
    Object.assign(ctx, before);

    return inlineMath(ctx, s);
  }

  // \[..\], \(..\), $$..$$, $..$ — scanned so that \$ is left alone.
  function inlineMath(ctx, s) {
    let out = '';
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (c === '\\' && (s[i + 1] === '[' || s[i + 1] === '(')) {
        const close = s[i + 1] === '[' ? '\\]' : '\\)';
        const j = s.indexOf(close, i + 2);
        if (j >= 0) {
          const tex = stripMarks(s.slice(i + 2, j)), big = s[i + 1] === '[';
          out += big && /\\label\s*\{/.test(tex) ? display(ctx, 'displaymath', tex) : slot(ctx, renderMath(ctx, tex.replace(/\\label\{[^}]*\}/g, ''), big), false);
          i = j + 1;
          continue;
        }
      }
      if (c === '\\') { out += c + (s[i + 1] || ''); i++; continue; }
      if (c === '$') {
        const both = s[i + 1] === '$';
        const open = both ? 2 : 1;
        const j = hx.mathEnd(s, i + open, both ? '$$' : '$');
        if (j >= 0) {
          const tex = stripMarks(s.slice(i + open, j));
          out += both && /\\label\s*\{/.test(tex) ? display(ctx, 'displaymath', tex) : slot(ctx, renderMath(ctx, tex, both), false);
          i = j + open - 1;
          continue;
        }
      }
      out += c;
    }
    return out;
  }

  // ── Block level ──

  const BLOCK_RE = /\\begin\{([^}]+)\}|\\(part|chapter|section|subsection|subsubsection|paragraph|subparagraph)(\*?)|\n[ \t]*\n|\\par\b|\\hxcolumns\{[12]\}|\\vspace\*?\s*\{[^{}]*\}|\\(?:small|med|big)skip(?![a-zA-Z])|\\appendix(?![a-zA-Z])|\\pagenumbering\s*\{[^{}]*\}|\\setcounter\s*\{page\}\s*\{\d+\}|\\(?:hrule|noindent|maketitle|tableofcontents|newpage|clearpage|cleardoublepage|pagebreak(?!\s*\[))\b|\\(?:hxthe|setcounter|addtocounter|stepcounter|refstepcounter|numberwithin|counterwithin|counterwithout|hxreset|hxname)(?![a-zA-Z])|\\rule\s*(?:\[[^\]]*\])?\s*\{[^}]*\}\s*\{[^}]*\}/g;

  // \vspace{-2mm}: nothing on a web page, some room on a printed one.
  function vspaceOf(tex) {
    const own = { smallskip: 3, medskip: 6, bigskip: 12 }[tex.slice(1)];
    const m = own ? [0, own, 'pt'] : /\{\s*(-?[\d.]*)\s*(pt|bp|in|cm|mm|em|ex|pc|\\baselineskip|\\parskip)/.exec(tex);
    const n = m && (m[1] === '' ? 1 : m[1] === '-' ? -1 : parseFloat(m[1]));
    if (!n || !isFinite(n) || m[2] === '\\parskip') return '';
    return +n.toFixed(3) + ({ bp: 'pt', '\\baselineskip': 'lh' }[m[2]] || m[2]);
  }
  function vskip(tex) {
    const v = vspaceOf(tex);
    return v && `<div class="latex-vskip latex-vskip-${v[0] === '-' ? 'up' : 'down'}" style="--v:${v}"></div>`;
  }
  // In a paragraph \vspace is a \vadjust: it goes under the line it stands in,
  // above a formula that follows, or under the formula it stands in (tex.web
  // §1205). Within an alignment it does nothing.
  const skipAt = (html, side, v) => html.replace(/<span class="katex-display"(?: style="([^"]*)")?/, (m, css = '') => {
    const at = `--v-${side}:calc(`;
    return `<span class="katex-display" style="${css.includes(at) ? css.replace(at, () => `${at}${v} + `) : `${css}${at}${v});`}"`;
  });
  const isShown = (ctx, n) => /katex-display/.test((ctx.slots[+n] || {}).html || '');
  function skipsIn(tex) {
    const out = [], re = /\\(begin|end)\s*\{(?!(?:equation|displaymath)\*?\})[^{}]*\}|\\(?:begin|end)\s*\{[^{}]*\}|\\vspace\*?\s*\{[^{}]*\}|\\[^]|[{}]/g;
    for (let m, deep = 0; (m = re.exec(tex));) {
      if (m[1]) deep += m[1] === 'begin' ? 1 : -1;
      else if (m[0] === '{') deep++;
      else if (m[0] === '}') deep--;
      else if (!deep && /^\\vspace/.test(m[0])) out.push(vspaceOf(m[0]));
    }
    return out.filter(Boolean);
  }

  const LAYOUT_GLUE = /\\(?:hfill|hfil|quad|qquad|centering|par|medskip|bigskip|smallskip|vfill|noindent)(?![a-zA-Z])|\\[hv]space\*?\s*\{[^}]*\}|~|\\\\/g;

  // Boxes that stand side by side: minipages, subfigures. TeX sets them like
  // words: on one line while they fit, \hfill taking what is left of it.
  const BOX = /^<(?:div|figure)[^>]* class="latex-(?:minipage|subfloat|table-wrap)/;
  // A tabular (or a scaled one) is a box in the line as well: with another
  // before or after it, and no paragraph between them, they stand side by side.
  const LINE_BOX = /^(?:tabular|NiceTabular|latexfit)$/, BEFORE_BOX = /^(?:[ \t]|\n(?![ \t]*\n)|\\(?:hfill|hfil|quad|qquad|[;, ])(?![a-zA-Z])|\\hspace\*?\s*\{[^}]*\}|~)*\\begin\{(tabular|NiceTabular|latexfit|minipage|subfigure|subtable)\}/;
  function besideBox(ctx, para, s, end) {
    const before = /(?:^|\s|\u0001)\u0001(\d+)\u0001$/.exec(stripMarks(para).replace(BOX_TAIL, ''));
    if (before && ctx.slots[+before[1]].block && BOX.test(ctx.slots[+before[1]].html)) return true;
    return BEFORE_BOX.test(stripMarks(s.slice(end, end + 300)));
  }
  const BOX_TAIL = /(?:\s|~|\\(?:hfill|hfil|quad|qquad|[;, ])(?![a-zA-Z])|\\hspace\*?\s*\{[^}]*\})*$/;
  const BOX_GLUE = /\\(?:hfill|hfil|quad|qquad|centering|noindent)(?![a-zA-Z])|\\hspace\*?\s*\{[^}]*\}|~|\\\\(?:\s*\[[^\]]*\])?|\u0005\d+\u0005|\u0001\d+\u0001|\s+/y;
  // The boxes at the start of a paragraph, and where the rest of it begins.
  function boxRows(ctx, text) {
    let at = 0, end = 0, html = '', line = '', row = [], glue = { gap: 0, fill: false };
    const close = () => {
      if (!row.length) return;
      const inner = row.slice(1).some(b => b.fill), ends = row[0].fill && glue.fill, gap = Math.max(0, ...row.slice(1).map(b => (b.fill ? 0 : b.gap)));
      const cls = inner ? (ends ? ' even' : ' spread') : row[0].fill && !ends ? ' right' : glue.fill && !ends ? ' left' : '';
      html += `<div class="latex-row${cls}"${gap ? ` style="column-gap:${+gap.toFixed(2)}em"` : ''}>${row.map(b => b.html).join('')}</div>`;
      row = [];
    };
    for (let m; (BOX_GLUE.lastIndex = at, m = BOX_GLUE.exec(text)); at = BOX_GLUE.lastIndex) {
      const t = m[0];
      if (t[0] === '\u0005') line = t.slice(1, -1);
      else if (t[0] === '\u0001') {
        const box = ctx.slots[+t.slice(1, -1)];
        if (!box.block || !BOX.test(box.html)) break;
        row.push({ ...glue, html: line && !/^<[^>]* data-line=/.test(box.html) ? box.html.replace(/^<\w+/, x => `${x} data-line="${line}"`) : box.html });
        glue = { gap: 0, fill: false }; line = '';
        end = BOX_GLUE.lastIndex;
      } else if (/^\\\\/.test(t)) { close(); glue = { gap: 0, fill: false }; }
      else if (/^\\hfil|\\(?:fill|stretch)(?![a-zA-Z])/.test(t)) glue.fill = true;
      else if (/^\\hspace/.test(t)) {
        const w = /\{\s*(-?[\d.]+)\s*(pt|em|ex|cm|mm|in)/.exec(t);
        if (w) glue.gap += w[1] * { pt: 0.1, em: 1, ex: 0.45, cm: 2.85, mm: 0.285, in: 7.2 }[w[2]];
      } else if (/^(?:\s|~)/.test(t)) glue.gap += 0.17; // a space, shrunk as far as TeX does
      else if (/quad$/.test(t)) glue.gap += t === '\\qquad' ? 2 : 1;
    }
    if (!end) return null;
    close();
    return { html, rest: text.slice(end) };
  }

  // What sets nothing yet: a \vspace after it is still above the text.
  const BEFORE_TEXT = /\\(?:centering|raggedright|raggedleft|noindent|tiny|scriptsize|footnotesize|small|normalsize|large)(?![a-zA-Z])/g;
  const FULL_PICTURE = /\\includegraphics\s*\[(?:[^\]]*,)?\s*width\s*=\s*(?:1(?:\.0*)?)?\s*\\(?:linewidth|textwidth|columnwidth|hsize)\s*(?:,[^\]]*)?\]\s*\{[^{}]*\}\s+$/;
  const FULL_BOX = /^\s*(?:\[w=1(?:\.0*)?\]|\{\s*width\s*=\s*(?:1(?:\.0*)?)?\s*\\(?:linewidth|textwidth|columnwidth)\s*\})/;

  // text {\small \begin{equation} … \end{equation}} text: TeX breaks the lines
  // so far when the formula begins, with the \baselineskip of \small.
  function tightened(ctx, line, cls, html) {
    const GAP = '(?:\\s|<span class="latex-line"[^>]*><\\/span>)*';
    const x = ofPaper() && new RegExp(`<span style="font-size:(0?\\.\\d+)em">${GAP}\u0001(\\d+)\u0001`).exec(html);
    const shown = (n) => isShown(ctx, n);
    if (!x || !shown(x[2])) return '';
    const end = x.index + x[0].length, before = [...html.slice(0, x.index).matchAll(/\u0001(\d+)\u0001/g)].filter(m => shown(m[1])).pop();
    // What stands before an earlier formula was broken with that one.
    const from = before ? before.index + before[0].length : 0, text = (h) => h.replace(/<[^>]*>/g, '').trim();
    if (!text(html.slice(from, x.index))) return '';
    const tight = ` style="--tight:${+(x[1] * leadOf(+x[1]) / leadOf(1)).toFixed(3)}"`, closed = new RegExp(`^${GAP}<\\/span>`), rest = html.slice(end);
    const more = closed.test(rest) ? rest.replace(closed, '') : `<span style="font-size:${x[1]}em">` + rest, own = (/class="([^"]*)"/.exec(cls) || [])[1];
    return (before ? `<p${line}${cls}>${html.slice(0, from)}</p><p class="latex-noindent latex-goes-on latex-tight"${tight}>` : `<p${line} class="latex-tight${own ? ' ' + own : ''}"${tight}>`)
      + html.slice(from, end) + '</span></p>' + (text(more) ? `<p class="latex-noindent latex-goes-on">${more.trim()}</p>` : '');
  }

  function renderBlocks(ctx, s) {
    const shown = (n) => isShown(ctx, n);
    // joined: what follows goes on in the same paragraph, so it has no indent
    // of its own ('first': it is the one under a heading).
    let out = '', para = '', joined = '', later = '', wide = 0; // wide: where such a picture ended in out
    // A picture as wide as the line, a space, \vspace, and the paragraph ends:
    // TeX has begun another line for the space, and it stays empty.
    const emptyLine = (before, after) => {
      const t = stripMarks(before), own = /\u0001(\d+)\u0001\s*$/.exec(t);
      // So it has under a formula, where the \\vspace is all that is left.
      if (!(own && shown(own[1])) && (!/\s$/.test(t) || !(t.trim() ? FULL_PICTURE.test(t) : wide && wide === out.length))) return false;
      wide = 0;
      return /^(?:[ \t]*\n?[ \t]*\\vspace\*?\s*\{[^{}]*\})*\s*(?:\n[ \t]*\n|\\par(?![a-zA-Z])|$)/.test(stripMarks(after));
    };
    const flush = () => { paragraph(); out += later; later = ''; };
    const paragraph = () => {
      let text = para.trim();
      para = '';
      if (!text) return;
      // \\ at the end of a paragraph: TeX has begun another line, and it stays
      // empty (not where text is centred: \@centercr; the style sheet knows).
      const over = /\\\\\*?\s*(?:\[\s*([^\]\n]*)\])?((?:\s|\u0005\d+\u0005)*)$/.exec(text);
      if (over && text[over.index - 1] !== '\\' && stripMarks(text.slice(0, over.index)).trim()) {
        text = text.slice(0, over.index) + over[2];
        later = '<div class="latex-vskip latex-vskip-down latex-emptyline" style="--v:1lh"></div>' + (over[1] ? vskip(`\\vspace{${over[1]}}`) : '') + later;
      }
      const boxes = boxRows(ctx, text);
      if (boxes) {
        out += boxes.html;
        joined = 'noindent';
        text = boxes.rest.trim();
        if (!text) return;
      }
      let cls = joined ? ` class="latex-${joined}"` : '';
      // A paragraph made only of block-level slots is emitted bare.
      // Layout glue between them (\hfill, \quad, ...) is dropped, as on paper.
      const glueless = text.replace(LAYOUT_GLUE, '');
      const bare = stripMarks(glueless).trim();
      const onlySlots = /^(\u0001\d+\u0001\s*)+$/.test(bare) &&
        bare.match(/\u0001(\d+)\u0001/g).every(t => ctx.slots[+t.slice(1, -1)].block);
      if (onlySlots) { joined = joined || 'noindent'; out += glueless.replace(MARK_RE, (x, n) => lineAnchor(n)).trim(); return; }
      const first = /^\s*\u0005(\d+)\u0005/.exec(text);
      const html = renderInline(ctx, first ? text.slice(first[0].length) : text).trim();
      if (html.startsWith('<span class="latex-drop')) cls = ' class="latex-noindent"';
      if (html.replace(/<(?!img|hr|br|\u0001|span class="latex-fill (?:rule|dots))[^>]*>/g, '').trim()) {
        out += tightened(ctx, `${first ? ` data-line="${first[1]}"` : ''}`, cls, html) || `<p${first ? ` data-line="${first[1]}"` : ''}${cls}>` + html + '</p>';
        joined = '';
      } else if (/ id="[^"]*-fnref/.test(html)) out += html; // \footnotetext by itself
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
      const command = /^\\(hxthe|setcounter|addtocounter|stepcounter|refstepcounter|numberwithin|counterwithin|counterwithout|hxreset|hxname)$/.exec(tok);
      if (command) { // between paragraphs: now. In a sentence: when it is set.
        if (stripMarks(para).trim()) para += tok;
        else last = re.lastIndex = counterCommand(ctx, command[1], s, re.lastIndex);
        continue;
      }
      const line = /^\\/.test(tok) ? takeLine() : null;
      if (m[1]) {
        const env = m[1].trim();
        const { bodyEnd, end } = findEnd(s, env, re.lastIndex);
        const body = s.slice(re.lastIndex, bodyEnd);
        if (SUBFLOAT_ENVS.includes(env) || (LINE_BOX.test(env) && besideBox(ctx, para, s, end))) {
          if (stripMarks(para).replace(LAYOUT_GLUE, '').replace(/\u0001(\d+)\u0001/g, (x, n) => (ctx.slots[n].block ? '' : x)).trim()) flush();
          // \resizebox{0.48\linewidth}{!}{…}: a box of that width, which it fills.
          const part = env === 'latexfit' && /^\s*\[w=(0?\.\d+)\]/.exec(body);
          const box = part ? `<div class="latex-minipage" style="width:${+(part[1] * 100).toFixed(2)}%">${renderEnvironment(ctx, env, body.replace(part[1], '1'))}</div>` : renderEnvironment(ctx, env, body);
          para += slot(ctx, tagLine(box, line), true);
          last = re.lastIndex = end;
          continue;
        }
        const inText = para.trim(), was = joined;
        flush();
        const made = renderEnvironment(ctx, env, body), floats = /^<(?:div class="hatex-span"><)?figure class="latex-float latex-float-box/.test(made);
        out += tagLine(made, line);
        wide = (env === 'latexfit' || env === 'adjustbox') && FULL_BOX.test(stripMarks(body)) ? out.length : 0;
        // A float only interrupts the text around it.
        joined = floats || FLOAT_ENVS[env.replace(/\*$/, '')] || ctx.floats[env.replace(/\*$/, '')] ? (inText ? 'noindent' : was) : 'noindent';
        last = end;
        re.lastIndex = end;
      } else if (m[2]) {
        let i = re.lastIndex;
        const short = readOptional(s, i); if (short) i = short.end;
        const title = readGroup(s, i);
        if (!title) continue;
        last = re.lastIndex = title.end;
        if (m[2] === 'paragraph' || m[2] === 'subparagraph') {
          flush();
          joined = 'runin';
          if (line) para += `\u0005${line}\u0005`;
          const own = ctx.titles[m[2]];
          para += slot(ctx, own && own.format !== undefined ? `<span class="latex-paragraph" style="font-weight:inherit">${titled(ctx, m[2], '', title.content).html}</span> `
            : '<strong class="latex-paragraph">' + renderInline(ctx, title.content) + '</strong> ', false);
          continue;
        }
        flush();
        out += tagLine(renderHeading(ctx, m[2], !!m[3], title.content, s.slice(last)), line);
        joined = 'first';
      } else if (/^\\(?:pagenumbering|setcounter\s*\{page)/.test(tok)) {
        // The number of this page, and how the pages are numbered from here.
        flush();
        const n = /(\d+)\}$/.exec(tok), how = /^\\pagenumbering\s*\{\s*(\w+)/.exec(tok);
        out += `<div class="latex-break" data-break="number" data-page="${n ? n[1] : 1}"${how ? ` data-style="${esc(how[1])}"` : ''}></div>`;
      } else if (/^\\hxcolumns/.test(tok)) {
        // \onecolumn, \twocolumn (extend.js): a new page, set in so many columns.
        flush();
        out += `<div class="latex-break" data-break="page" data-columns="${tok.slice(-2, -1)}"></div>`;
      } else if (/^\\(?:new|clear|cleardouble)page|^\\pagebreak/.test(tok)) {
        // For an app that shows pages; nothing in the normal view.
        flush();
        out += `<div class="latex-break" data-break="${tok[1] === 'c' ? 'page' : 'column'}"></div>`;
      } else if (/^\\(hrule|rule)/.test(tok)) {
        // A tall one is a box of ink, as in the place of a picture.
        const box = /\{\s*([\d.]+)\s*(pt|cm|mm|in|em|ex|\\(?:line|text|column)width)\s*\}\s*\{\s*([\d.]+)\s*(pt|cm|mm|in|em|ex)\s*\}$/.exec(tok);
        if (box && +box[1] && +box[3] * { pt: 1, cm: 28, mm: 2.8, in: 72, em: 10, ex: 4 }[box[4]] > 4) {
          para += slot(ctx, `<span class="latex-ink" style="width:${/width/.test(box[2]) ? +box[1] * 100 + '%' : box[1] + box[2]};height:${box[3]}${box[4]}"></span>`, false);
          continue;
        }
        flush();
        out += tagLine('<hr class="latex-rule">', line);
      } else if (tok === '\\tableofcontents') {
        flush();
        ctx.wantsContents = true;
        out += `${REF}@toc:${REF}`;
      } else if (tok === '\\appendix') {
        flush();
        startAppendix(ctx);
      } else if (/^\n|^\\par/.test(tok)) {
        flush();
        if (joined === 'noindent') joined = '';
      } else if (/^\\(?:vspace|(?:small|med|big)skip)/.test(tok)) {
        const text = stripMarks(para).replace(BEFORE_TEXT, '').trim(), v = (!/1lh/.test(later) && emptyLine(para, s.slice(re.lastIndex)) ? '<div class="latex-vskip latex-vskip-down" style="--v:1lh"></div>' : '') + vskip(tok);
        const next = v && text && /^\s*\u0001(\d+)\u0001/.exec(stripMarks(s.slice(re.lastIndex)).replace(/^(?:\s*\\vspace\*?\s*\{[^{}]*\})+/, ''));
        if (next && shown(next[1])) { const at = ctx.slots[+next[1]]; at.html = skipAt(at.html, 'above', vspaceOf(tok)); }
        else if (v && text) later += v; // under the line it stands in
        else out += v;
        if (line) para += `\u0005${line}\u0005`;
      } else if (tok === '\\noindent' && !stripMarks(para).trim()) {
        if (line) para += `\u0005${line}\u0005`;
        joined = joined || 'noindent';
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

  // ── titlesec ──
  // \titleformat{\section}[block]{format}{label}{sep}{before}[after],
  // \titleformat*, \titlespacing, \titlelabel; sectsty's \sectionfont.
  const TITLE_FONT = { part: '\\huge\\bfseries', chapter: '\\huge\\bfseries', section: '\\Large\\bfseries', subsection: '\\large\\bfseries' };
  function collectTitles(ctx, s) {
    if (!/\\(?:title(?:format|spacing|label)|(?:(?:sub)*section|allsections|paragraph|chapter)font)(?![a-zA-Z])/.test(s)) return s;
    const re = /\\(titleformat|titlespacing|titlelabel|((?:sub)*section|allsections|paragraph|chapter)font)(?![a-zA-Z])\s*(\*?)/g, clean = (g) => stripMarks(g.content).trim();
    let out = '', last = 0;
    for (let m; (m = re.exec(s));) {
      let i = m.index + m[0].length;
      const need = m[1] === 'titleformat' ? (m[3] ? 2 : 5) : m[1] === 'titlespacing' ? 4 : 1, args = [], opts = {};
      while (args.length <= need) { // an optional argument may stand before each, and after the last
        const o = readOptional(s, i);
        if (o && args.length) { opts[args.length] = clean(o); i = o.end; }
        if (args.length === need) break;
        const g = readArg(s, i);
        if (!g || g.end <= i) break;
        args.push(clean(g)); i = g.end;
      }
      if (args.length < need) continue;
      const kinds = m[2] ? [m[2]] : [args[0].replace(/^\\/, '')], at = (k) => ctx.titles[k] || (ctx.titles[k] = {});
      if (m[1] === 'titlelabel') ctx.titles.label = args[0];
      else if (m[2]) for (const k of m[2] === 'allsections' ? ['part', 'chapter', 'section', 'subsection', 'subsubsection', 'paragraph'] : kinds) at(k).format = (TITLE_FONT[k] || '\\bfseries') + args[0];
      else if (m[1] === 'titlespacing') at(kinds[0]).space = args.slice(1);
      else if (m[3]) at(kinds[0]).format = args[1];
      else Object.assign(at(kinds[0].split(/[,\s]/)[0]), { shape: opts[1] || 'hang', format: args[1], label: args[2], sep: args[3], before: args[4], after: opts[5] || '' });
      out += s.slice(last, m.index);
      last = re.lastIndex = i;
    }
    return out + s.slice(last);
  }
  // A heading (or the title of a paragraph) in the format it was given.
  function titled(ctx, kind, num, title) {
    const t = ctx.titles[kind], RULE = /\\titlerule\*?(?:\s*\[[^\]]*\])?/g;
    const label = t.label !== undefined ? t.label : ctx.titles.label !== undefined ? ctx.titles.label : '\\thetitle';
    const before = t.before || '', after = t.after || '', format = t.format || '';
    const align = /\\(?:centering|filcenter|center)(?![a-zA-Z])/.test(format) ? 'center' : /\\(?:raggedleft|filleft)(?![a-zA-Z])/.test(format) ? 'right' : 'left';
    const bare = (x) => x.replace(RULE, '').replace(/\\(?:centering|raggedright|raggedleft|fil(?:center|left|right|last|inner)|vspace\*?\s*\{[^{}]*\})(?![a-zA-Z])/g, '');
    const sep = t.sep === undefined ? (ctx.titles.label !== undefined ? '0pt' : '1em') : cssWidth(t.sep.replace(/\s*(?:plus|minus)[^]*/, '')) || '0pt';
    const own = t.shape === 'display';
    const words = /#1/.test(before) ? bare(before).replace(/#1/g, () => title) : `${bare(before)}{${title}}`;
    const mark = num && t.label === undefined && ctx.titles.label === undefined ? numberAs(ctx, kind, num) : num && label.trim() ? renderInline(ctx, bare(label).replace(/\\thetitle(?![a-zA-Z])/g, `\\the${kind}`)) : '';
    const inner = (mark ? `<span class="latex-secnum" style="${own ? `display:block;margin:0 0 ${sep}` : `margin-right:${sep}`}">${mark}</span>` : '') + renderInline(ctx, words) + (bare(after).trim() ? renderInline(ctx, bare(after)) : '');
    const rule = (x) => ((x.match(RULE) || []).length ? '<span class="latex-title-rule"></span>' : '');
    const html = rule(format) + rule(before + label) + renderInline(ctx, `${bare(format)}\uE000`).replace('\uE000', () => inner) + rule(after);
    let style = t.format === undefined ? '' : `font:inherit;line-height:1.25;text-transform:none;text-align:${align}`;
    if (t.space && kind !== 'paragraph') {
      const len = (x) => { const star = /^\*\s*([\d.]+)/.exec(x || ''); return star ? `${star[1]}ex` : signedWidth((x || '').replace(/\s*(?:plus|minus|\\@?plus|\\@?minus)[^]*/, '')); };
      const [left, above, below] = t.space.map(len);
      if (above) style += `;margin-top:${above}`;
      if (below) style += `;margin-bottom:${below}`;
      if (left && parseFloat(left)) style += `;margin-left:${left}`;
    }
    return { html, style: style.replace(/^;/, '') };
  }

  // The number of a heading as the paper's class writes it.
  const numberAs = (ctx, kind, num) => (ctx.dialect.number && !(ctx.appendix && ctx.dialect.formats && kind === 'section') ? ctx.dialect.number(num, kind, ctx.counters[kind]) : num);
  function renderHeading(ctx, kind, starred, title, rest) {
    const deep = ctx.chapters ? 1 : 0;
    const level = { part: 2, chapter: 2, section: 2 + deep, subsection: 3 + deep, subsubsection: 4 + deep }[kind];
    const num = starred ? '' : stepHeading(ctx, kind);
    const type = ctx.appendix && kind === (ctx.chapters ? 'chapter' : 'section') ? 'appendix' : /section/.test(kind) ? 'section' : kind;
    // A \label right after the heading names it.
    const lbl = /^\s*\\label\{([^}]*)\}/.exec(rest);
    const id = lbl ? `${ctx.uid}-${lbl[1].trim()}` : ctx.wantsContents || /\\tableofcontents/.test(rest) ? `${ctx.uid}-toc-${ctx.toc.length + 1}` : '';
    const words = renderInline(ctx, title);
    if (!starred) ctx.toc.push({ level: HEAD_LEVEL[kind], num, id, html: words.replace(/<sup class="latex-fn-ref"[^]*?<\/sup>/g, '').replace(/ id="[^"]*"/g, '').replace(/<\/?a\b[^>]*>/g, '') });
    // The heading carries the id itself, so the same \label must not also
    // render its own anchor further down — that would be a duplicate id.
    if (lbl) (ctx.headingLabels || (ctx.headingLabels = new Set())).add(lbl[1].trim());
    // Without a number, a reference to it shows its title.
    if (lbl) ctx.labels[lbl[1].trim()] = num ? { num, type, title: words } : { num: plainText(ctx, title), type: 'title', title: words };
    ctx.currentRef = num ? { num, type, title: words } : null;
    let space = '';
    if (ctx.titles[kind] || (ctx.titles.label !== undefined && num)) {
      if (!ctx.titles[kind]) ctx.titles[kind] = { format: TITLE_FONT[kind] || '\\bfseries' };
      const t = titled(ctx, kind, num, title);
      if (ctx.titles[kind].format !== undefined) return `<h${level}${id ? ` id="${esc(id)}"` : ''} class="latex-titled" style="${t.style}">${t.html}</h${level}>`;
      space = t.style ? ` style="${t.style}"` : '';
    }
    return `<h${level}${id ? ` id="${esc(id)}"` : ''}${space}>` +
      (num ? `<span class="latex-secnum">${numberAs(ctx, kind, num)}</span>` : '') +
      words + `</h${level}>`;
  }

  // The keys of a tcolorbox (and of mdframed): its colours, rules and room, as
  // a style that printed pages use. The numbers are those of the packages.
  const BOX_SIZES = {
    normal: 'boxrule=0.5mm,boxsep=1mm,left=4mm,right=4mm,top=2mm,bottom=2mm,toptitle=0pt,bottomtitle=0pt,arc=1mm',
    title: 'boxrule=0.4mm,boxsep=1mm,left=2mm,right=2mm,top=0.25mm,bottom=0.25mm,toptitle=0pt,bottomtitle=0pt,arc=0.75mm',
    small: 'boxrule=0.3mm,boxsep=1mm,left=1mm,right=1mm,top=0pt,bottom=0pt,toptitle=0pt,bottomtitle=0pt,arc=0.5mm',
    fbox: 'boxrule=0.4pt,boxsep=3pt,left=0pt,right=0pt,top=0pt,bottom=0pt,toptitle=0pt,bottomtitle=0pt,arc=1pt',
    tight: 'boxrule=0.4pt,boxsep=0pt,left=0pt,right=0pt,top=0pt,bottom=0pt,toptitle=0pt,bottomtitle=0pt,arc=0pt',
    minimal: 'boxrule=0pt,boxsep=0pt,left=0pt,right=0pt,top=0pt,bottom=0pt,toptitle=0pt,bottomtitle=0pt,arc=0pt',
  };
  function boxLook(ctx, env, opts) {
    const set = new Map(), styles = ctx.boxStyles || {}, tcb = env === 'tcolorbox' || env === 'mybox';
    const read = (text, deep) => keysIn(text).forEach(([k, v]) => {
      if (k === 'size' && BOX_SIZES[v]) read(BOX_SIZES[v], deep);
      else if (deep < 6 && k && styles[k]) read(styles[k].replace(/#1/g, v || ''), deep + 1);
      else if (/^(?:sharp|sharpish) corners$/.test(k)) set.set('arc', '0pt');
      else if (/^(?:top|bottom|left|right)rule$/.test(k)) set.set(k, v);
      else if (k === 'boxrule') { ['toprule', 'bottomrule', 'leftrule', 'rightrule'].forEach(r => set.delete(r)); set.set(k, v); }
      else if (k === 'frame hidden') set.set('hidden', true);
      else if (k === 'center title') set.set('center title', true);
      else set.set(k, v === null ? true : v);
    });
    if (tcb) read(`size=normal,colback=black!5!white,colframe=black!75!white,coltitle=white${styles[''] || ''}`, 0);
    read(opts, 0);
    const get = (...names) => { for (const n of names) if (typeof set.get(n) === 'string') return set.get(n).trim(); return ''; };
    const css = [], ink = (v) => { const c = v && safeColor(v); return c && c !== 'inherit' ? c : ''; };
    const size = (v) => { const m = /^(-?[\d.]+)\s*(pt|bp|mm|cm|in|em|ex|pc|\\baselineskip)$/.exec(v || ''); return m ? (m[2] === '\\baselineskip' ? `calc(${m[1]} * var(--pg-line))` : m[1] + ({ bp: 'px', pc: 'pc' }[m[2]] === 'px' ? 'pt' : m[2])) : /^0+$/.test(v || '') ? '0pt' : ''; };
    const put = (name, v) => { if (v) css.push(`--bx-${name}:${v}`); };
    if (tcb) {
      const sep = size(get('boxsep')), hidden = set.get('hidden') || set.get('frame empty');
      put('back', set.get('interior hidden') || set.get('interior empty') ? 'transparent' : ink(get('colback', 'colbackback')));
      put('frame', ink(get('colframe')));
      put('ink', ink(get('coltext', 'colupper')));
      put('title-ink', ink(get('coltitle')));
      put('title-back', ink(get('colbacktitle')));
      for (const side of ['top', 'right', 'bottom', 'left']) put('rule-' + side, hidden ? '0pt' : size(get(side + 'rule', 'boxrule')));
      put('arc', size(get('arc')));
      put('sep', sep);
      for (const side of ['left', 'right', 'top', 'bottom', 'toptitle', 'bottomtitle']) put(side, size(get(side)));
      put('above', size(get('before skip', 'beforeafter skip', 'beforeafter skip balanced')));
      put('below', size(get('after skip', 'beforeafter skip', 'beforeafter skip balanced')));
      const wide = cssWidth(get('width'));
      if (wide && wide !== '100%') css.push(`width:${wide}`);
    } else if (env === 'mdframed') {
      put('back', ink(get('backgroundcolor')));
      put('frame', ink(get('linecolor')) || 'currentColor');
      for (const side of ['top', 'right', 'bottom', 'left']) put('rule-' + side, set.get('hidealllines') === 'true' || get(side + 'line') === 'false' ? '0pt' : size(get('linewidth')) || '0.4pt');
      put('arc', size(get('roundcorner')));
      for (const [side, or] of [['left', '10pt'], ['right', '10pt'], ['top', '5pt'], ['bottom', '5pt']]) put(side, size(get(`inner${side}margin`)) || or);
      put('above', size(get('skipabove')));
      put('below', size(get('skipbelow')));
    } else if (env === 'framed') css.push('--bx-frame:currentColor;--bx-rule-top:0.8pt;--bx-rule-right:0.8pt;--bx-rule-bottom:0.8pt;--bx-rule-left:0.8pt;--bx-top:9pt;--bx-bottom:9pt;--bx-left:9pt;--bx-right:9pt');
    else { css.push('--bx-top:3pt;--bx-bottom:3pt;--bx-left:3pt;--bx-right:3pt'); put('back', ink('shadecolor')); }
    const breaks = env !== 'tcolorbox' && env !== 'mybox' ? true : set.has('breakable') && set.get('breakable') !== 'false';
    return {
      style: css.join(';').replace(/"/g, "'"), kind: get('hxbox'), label: get('label'), title: get('title', 'adjusted title', 'frametitle'), fontTitle: get('fonttitle', 'frametitlefont'),
      // float=htb: \begin{tcolorbox} is a float of its own kind.
      float: ['float', 'float*'].filter(k => tcb && set.has(k)).map(k => [k === 'float*', (/^[htbpH!]+$/.exec(set.get(k) || '') || ['htb'])[0]]).pop(),
      fontUpper: get('fontupper') ? get('fontupper') + ' ' : '',
      classes: `${tcb ? ' tcb' : ''}${breaks ? '' : ' whole'}${set.has('enhanced') || set.has('enhanced jigsaw') ? ' open' : ''}${set.get('center title') || /center/.test(get('halign title')) ? ' mid' : ''}${/center/.test(get('halign', 'halign upper')) || set.has('center upper') ? ' latex-centered' : ''}`,
    };
  }
  function fitBox(ctx, by, body) {
    const x = /^([wsmph])=([\d.]+)$/.exec(by), name = x && { w: 'width', s: 'scale', m: 'most', p: 'wide', h: 'high' }[x[1]];
    return `<div class="latex-fit"${x ? ` data-${name}="${x[2]}"` : ''}><div>` + renderBlocks(ctx, body) + '</div></div>';
  }

  // One environment that can't be rendered must not take the page with it:
  // its words are shown instead.
  function renderEnvironment(ctx, env, body) {
    const tab = ctx.tab, tabs = ctx.tabs;
    ctx.tabs = [];
    try { return environment(ctx, env, body); }
    catch (error) {
      hx.report(hx.current, `the environment ${env}`, error);
      return `<p>${esc(stripMarks(body).replace(/\u0001\d+\u0001/g, ' ').replace(/\\[a-zA-Z]+\*?|[{}]/g, ' ').replace(/\s+/g, ' ').trim())}</p>`;
    } finally { ctx.tab = tab; ctx.tabs = tabs; }
  }

  function environment(ctx, env, body) {
    const base = env.replace(/\*$/, '');
    if (LIST_ENVS[env]) return renderList(ctx, env, body);
    if (env === 'tabbing') return renderTabbing(ctx, body);
    if (env === 'hxgroup') { // what is renamed in an environment ends with it
      const was = { names: ctx.names, formats: ctx.formats };
      ctx.formats = { ...ctx.formats };
      const html = renderBlocks(ctx, body);
      Object.assign(ctx, was);
      return html;
    }
    if (DECLARATIONS[env] || SIZES[env]) { // \begin{small}
      const css = SIZES[env] ? `font-size:${SIZES[env]}em` : /^bf/.test(env) ? 'font-weight:600' : /^(?:em|it|sl)/.test(env) ? 'font-style:italic' : /^sc/.test(env) ? 'font-variant:small-caps' : /^tt/.test(env) ? 'font-family:var(--hx-font-mono)' : '';
      return `<div${css ? ` style="${css}"` : ''}>${renderBlocks(ctx, body)}</div>`;
    }
    if (TABULAR_ENVS.includes(env)) return renderTabular(ctx, env, body);
    const float = FLOAT_ENVS[env] || ctx.floats[base];
    if (float) return renderFloat(ctx, float, env, body);
    if (env === 'subfigure' || env === 'subtable') {
      return renderSubfloat(ctx, env === 'subtable' ? 'table' : 'figure', String(ctx.counters[env === 'subtable' ? 'table' : 'figure'] + 1), body);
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
      const c = readGroup(body, 0), l = readGroup(body, c.end), p = readGroup(body, l.end), key = l.content.trim(), place = p.content.trim();
      if (c.content.trim() || key) step(ctx, 'listing');
      const num = theOf(ctx, 'listing');
      if (key) ctx.labels[key] = { num, type: 'listing' };
      return `<figure class="latex-float latex-listing"${place[0] === '*' ? ' data-wide=""' : ''}${place ? ` data-place="${esc(place.replace('*', ''))}"` : ''}${key ? ` id="${esc(ctx.uid + '-' + key)}"` : ''}>` +
        (c.content.trim() ? `<figcaption><span class="latex-cap-label">${ctx.names.listing} ${num}${ctx.zh ? '' : ':'}</span> ${renderInline(ctx, c.content)}</figcaption>` : '') +
        `${/\\begin\{hxcode\}/.test(body) ? renderBlocks(ctx, body.slice(p.end).trim()) : body.slice(p.end).trim()}</figure>`;
    }
    if (env === 'hxcode') { // the LaTeX in a listing, once the macros are known
      const at = /\u0001(\d+)\u0001/.exec(body), inner = [];
      for (let g, k = at.index + at[0].length; (g = readGroup(body, k)); k = g.end) inner.push(g.content);
      const code = ctx.slots[+at[1]];
      code.html = code.html.replace(/[\ue100-\uf000]/g, (c) => { const t = inner[c.charCodeAt(0) - 0xE100]; return t === undefined ? c : `<span class="latex-code-tex">${renderInline(ctx, t)}</span>`; });
      return at[0];
    }
    if (env === 'appendices') return renderBlocks(ctx, '\\appendix ' + body);
    if (/^(?:acks?|acknowledg(?:e)?ments?)$/i.test(env)) return `<h2>${esc(ctx.zh ? '致谢' : 'Acknowledgments')}</h2>` + renderBlocks(ctx, body);
    if (env === 'IEEEkeywords') return `<div class="latex-indexterms">${renderBlocks(ctx, `\\textbf{\\textit{Index Terms}}---${body.trim()}`)}</div>`;
    if (/^(?:keywords?|CCSdesc)$/i.test(env)) return `<div class="latex-keywords">` + renderBlocks(ctx, `\\textbf{${ctx.zh ? '关键词：' : 'Keywords:'}} ` + body.trim().replace(/\s*\\(?:sep|and|quad|qquad)(?![a-zA-Z])\s*/g, ', ')) + '</div>';
    if (env === 'tcolorbox' || env === 'mdframed' || env === 'framed' || env === 'shaded' || env === 'mybox') {
      const o = readOptional(body, 0), look = boxLook(ctx, env, o ? stripMarks(o.content).replace(/\s*\n\s*/g, ' ') : '');
      let { title, label } = look;
      if (look.kind && (label || /\\thetcbcounter/.test(title))) {
        const num = ctx.counters['box-' + look.kind] = (ctx.counters['box-' + look.kind] || 0) + 1;
        title = title.replace(/\\thetcbcounter(?![a-zA-Z])/g, () => String(num));
        if (label) ctx.labels[label] = { num: String(num), type: 'box' };
      }
      // The size of fontupper holds to the end of the box, so its lines are as close.
      let small = '';
      const upper = look.fontUpper.replace(/\\(tiny|scriptsize|footnotesize|small|large)(?![a-zA-Z])\s*/, (x, n) => { small = ` style="font-size:${SIZES[n]}em;line-height:${leadOf(SIZES[n])}"`; return ''; });
      const bare = title.trim() && look.fontTitle ? `{${look.fontTitle} ${title}}` : title;
      const boxed = `<div class="latex-box${look.classes}"${label ? ` id="${esc(ctx.uid + '-' + label)}"` : ''}${look.style ? ` style="${look.style}"` : ''}>${title.trim() ? `<div class="latex-box-title">${renderInline(ctx, bare)}</div>` : ''}<div class="latex-box-body"${small}>${renderBlocks(ctx, upper + (o ? body.slice(o.end) : body))}</div></div>`;
      if (!look.float || !ofPaper()) return boxed;
      const float = `<figure class="latex-float latex-float-box" data-place="${look.float[1]}">${boxed}</figure>`;
      return look.float[0] ? `<div class="hatex-span">${float}</div>` : float;
    }
    if (env === 'overpic') return renderOverpic(ctx, body);
    if (ENV_ARGS[base]) { // lengths, before the text
      let i = 0;
      const o = readOptional(body, i); if (o) i = o.end;
      for (let k = 0; k < ENV_ARGS[base]; k++) { const g = readGroup(body, i); if (g) i = g.end; }
      return renderBlocks(ctx, body.slice(i));
    }
    if (env === 'thebibliography') return renderBibliography(ctx, body);
    if (env === 'algorithmic' || env === 'algorithmic*') {
      const opt = readOptional(body, 0);
      return renderAlgorithmic(ctx, opt ? body.slice(opt.end) : body, !!opt);
    }
    if (env === 'adjustbox') {
      const g = readGroup(body, 0);
      return fitBox(ctx, scaleOf('adjustbox', g ? g.content : ''), g ? body.slice(g.end) : body);
    }
    if (env === 'latexfit') {
      const o = readOptional(body, 0);
      return fitBox(ctx, o ? o.content.trim() : '', o ? body.slice(o.end) : body);
    }
    if (env === 'minipage') {
      const w = readGroup(body, afterOptions(body, 0));
      const width = w ? cssWidth(w.content) : '';
      return `<div class="latex-minipage${boxAt(body)}${/\\(?:centering|centerline)(?![a-zA-Z])/.test(body) ? ' latex-centered' : ''}"${width ? ` style="width:${width}"` : ''}>` +
        renderBlocks(ctx, w ? body.slice(w.end) : body) + '</div>';
    }
    if (ctx.theorems[env] || ctx.theorems[base]) return renderTheorem(ctx, ctx.theorems[env] || ctx.theorems[base], env, body);
    // document, unknown environments, ...: just their content.
    return renderBlocks(ctx, body);
  }

  const ENV_ARGS = { otherlanguage: 1, adjustwidth: 2, changemargin: 2, addmargin: 1, spacing: 1 };
  const afterOptions = (s, i) => { for (let o; (o = readOptional(s, i));) i = o.end; return i; };

  // \= sets a tab stop and \> moves to the next: rows of cells.
  function renderTabbing(ctx, body) {
    const rows = splitTopLevel(body, (s, k) => (s.startsWith('\\\\', k) ? 2 : s.startsWith('\\kill', k) ? 5 : 0));
    const kept = [];
    let at = 0;
    for (const r of rows) { at += r.length; if (body.startsWith('\\kill', at)) at += 5; else { at += 2; kept.push(r); } }
    const html = kept.filter(r => stripMarks(r).trim()).map(r => {
      const cells = stripMarks(r).split(/\\[=>]/).map(c => c.replace(/\\[+\-<']/g, ''));
      return `<tr>${cells.map(c => `<td>${renderInline(ctx, c.trim())}</td>`).join('')}</tr>`;
    }).join('');
    return `<div class="latex-table-wrap latex-tabbing"><table class="latex-table"><tbody>${html}</tbody></table></div>`;
  }

  // A picture with words on it; \put counts in hundredths of its width.
  function renderOverpic(ctx, body) {
    const o = readOptional(body, 0), p = readGroup(body, o ? o.end : 0);
    if (!p) return renderBlocks(ctx, body);
    const opts = o ? o.content : '', unit = /permil/.test(opts) ? 10 : 1, labels = [];
    for (let x, re = /\\put\s*\(\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*\)\s*(?=\{)/g; (x = re.exec(body));) {
      const g = readGroup(body, re.lastIndex);
      if (g) labels.push(`<span style="left:${x[1] / unit}%;bottom:${x[2] / unit}cqw">${renderInline(ctx, stripMarks(g.content))}</span>`);
    }
    const img = imageTag(stripMarks(p.content).trim(), opts), width = /style="([^"]*width:[^;"]+)/.exec(img);
    return `<span class="latex-overpic"${width ? ` style="${width[1]}"` : ''}>${img.replace(/ style="[^"]*"/, '')}${labels.join('')}</span>`;
  }

  // How a list is spaced on a page, from the options of enumitem ("nosep",
  // "leftmargin=*", …) and lengths set inside it: a style attribute, which only
  // printed pages use.
  function listStyle(env, depth, opts, inside, label) {
    const kind = { compactitem: 'itemize', compactenum: 'enumerate', compactdesc: 'description' }[env] || env;
    const all = hx.listSettings ? hx.listSettings(hx.printing).filter(d => !d.names.length || (d.names.some(n => n === kind || (/^\d$/.test(n) && +n === depth && d.names.length === 1)) && d.names.every(n => !/^\d$/.test(n) || +n === depth))).map(d => d.keys) : [];
    if (env.startsWith('compact')) all.push('nosep');
    const text = [...all, opts, inside].filter(Boolean).join(',');
    if (!text) return '';
    const css = (v) => {
      const m = /^\s*([-+]?[\d.]*)\s*(pt|bp|in|cm|mm|pc|em|ex|\\[a-zA-Z]+)/.exec(v);
      if (!m) return /^\s*-?0*\.?0*\s*$/.test(v) && v.trim() ? '0px' : null;
      const n = m[1] === '' || m[1] === '+' ? 1 : m[1] === '-' ? -1 : parseFloat(m[1]);
      if (Number.isNaN(n)) return null;
      if (m[2] === 'em') return `${n}em`;
      if (m[2] === 'ex') return `${+(n * 0.44).toFixed(3)}em`;
      const one = { pt: 1.3284, bp: 1.3333, in: 96, cm: 37.795, mm: 3.7795, pc: 15.94 }[m[2]];
      if (one) return `${+(n * one).toFixed(2)}px`;
      const own = { '\\parindent': '--pg-indent', '\\baselineskip': '--pg-line', '\\parskip': '--pg-skip', '\\leftmargini': '--pg-list-inset', '\\labelsep': '' }[m[2]];
      return own === undefined ? null : own ? `calc(${n} * var(${own}, 0px))` : `${n * 0.5}em`;
    };
    const HALF = 'calc(var(--pg-item-gap) / 2)';
    const set = {};
    for (const m of text.matchAll(/(?:^|,)\s*([a-zA-Z]+\*?)\s*(?:=\s*(\{[^{}]*\}|(?:\{[^{}]*\}|[^,{])*))?/g)) {
      const k = m[1], v = (m[2] || '').replace(/^\{|\}\s*$/g, '').trim();
      if (k === 'nosep') Object.assign(set, { top: '0px', item: '0px', par: '0px' });
      else if (k === 'noitemsep') Object.assign(set, { item: '0px', par: '0px' });
      else if (k === 'topsep' || k === 'itemsep' || k === 'parsep' || k === 'labelsep') { const c = css(v); if (c) set[k.slice(0, -3).replace('label', 'sep')] = c; }
      else if (k === 'leftmargin' || k === 'left') {
        if (v === '*' || k === 'left' || v === '!') set.in = `${k === 'left' ? css(v.split('..')[0]) || '0px' : '0px'}|*`;
        else { const c = css(v); if (c) set.in = c; }
        if (k === 'left' && / *\.\. */.test(v)) { const c = css(v.split('..')[1]); if (c) set.in = c; }
      } else if (k === 'wide') set.wide = true;
    }
    const out = [];
    if (set.top !== undefined) out.push(`--li-top:${set.top}`);
    if (set.item !== undefined || set.par !== undefined) out.push(`--li-gap:${set.item === '0px' && set.par === '0px' ? '0px' : `calc(${set.item || HALF} + ${set.par || HALF})`}`);
    if (set.wide) out.push('--li-in:0px');
    else if (set.in) {
      const [a, star] = set.in.split('|');
      let w = 0;
      for (const c of label) w += /[.,:;']/.test(c) ? 0.25 : /[ijlt]/.test(c) ? 0.28 : /[()[\]rfI]/.test(c) ? 0.333 : /[A-Zm]/.test(c) ? 0.7 : 0.5;
      out.push(`--li-in:${star ? `calc(${a} + ${+w.toFixed(3)}em + ${set.sep || '0.5em'})` : a}`);
    }
    return out.length ? ` style="${out.join(';')}"${set.wide ? ' data-wide' : ''}` : '';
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
    let head = stripMarks(chunks[0]).trim();
    const lead = env === 'list' ? null : readOptional(head, 0);
    const opts = lead ? lead.content : '';
    if (lead) head = head.slice(lead.end);
    let pattern = optionOf(opts, 'label');
    if (env === 'list') { // \begin{list}{label}{settings}
      const g = readGroup(head, 0), set = g && readGroup(head, g.end);
      pattern = g ? g.content.trim() : '';
      const own = set && /\\usecounter\s*\{([^{}]*)\}/.exec(set.content);
      if (own) ctx.counters[own[1].trim()] = 0;
      const inside = [...(set ? set.content : '').matchAll(/\\hxlist\{([^{}]*)\}/g)].map(m => m[1]).join(',');
      return `<ul class="latex-list"${listStyle('list', 0, '', inside, '')}>${items.map((raw, n) => {
        const o = readOptional(raw, 0);
        if (own) step(ctx, own[1].trim());
        return listItem(ctx, o ? raw.slice(o.end) : raw, lines[n], o ? o.content : withNumbers(ctx, pattern));
      }).join('')}</ul>`;
    }
    const inline = env.endsWith('*') || env.startsWith('inpara');
    if (!inline) ctx.listDepth++;
    const kind = tag === 'ol' ? 'enum' : 'item';
    const depth = Math.min(4, Math.max(1, (ctx.depths = ctx.depths || { enum: 0, item: 0 })[kind] += 1));
    const counter = 'enum' + ['i', 'ii', 'iii', 'iv'][depth - 1];
    if (!pattern && tag === 'ol' && opts && !/=|(?:^|,)\s*(?:wide|no(?:item)?sep|resume\*?|inline|unboxed|compact|sepanswers)\s*(?:,|$)/.test(opts)) {
      pattern = opts.replace(/(?<![a-zA-Z\\])[1aAiI](?![a-zA-Z])/, (c) => ({ 1: '\\arabic*', a: '\\alph*', A: '\\Alph*', i: '\\roman*', I: '\\Roman*' })[c]);
    }
    const fromFormat = !pattern && tag !== 'dl' && ctx.formats[`label${kind}${['i', 'ii', 'iii', 'iv'][depth - 1]}`] !== undefined;
    if (!pattern && tag !== 'dl') pattern = ctx.formats[`label${kind}${['i', 'ii', 'iii', 'iv'][depth - 1]}`] || (tag === 'ol' && ctx.formats[counter] !== undefined ? `\\the${counter}.` : '');
    const saved = ctx.savedLists || (ctx.savedLists = {});
    const again = /(?:^|,)\s*resume(\*?)(?:\s*=\s*([^,]*))?/.exec(opts), key = again && again[2] ? again[2].trim() : counter;
    const series = optionOf(opts, 'series');
    if (again && again[1] && !pattern && saved[key]) pattern = saved[key].pattern;
    if (tag === 'dl' || /^\\arabic\*\.?$/.test(pattern)) pattern = '';
    const numbered = tag === 'ol' || /\\(?:arabic|[aA]lph|[rR]oman)\s*\*/.test(pattern);
    if (numbered) {
      ctx.counters[counter] = again && saved[key] ? saved[key].n : optionOf(opts, 'start') ? (parseInt(withNumbers(ctx, optionOf(opts, 'start')), 10) || 1) - 1 : 0;
      if (depth < 4) ctx.counters['enum' + ['i', 'ii', 'iii', 'iv'][depth]] = 0;
    }
    counterCommands(ctx, head);
    const labelOf = () => withNumbers(ctx, pattern.replace(/\\(arabic|alph|Alph|roman|Roman|fnsymbol)\s*\*/g, `\\$1{${counter}}`));
    // What \ref to a \label in this item shows: 2, (ii), or 2a one level down.
    const nameIt = (label) => {
      const own = ctx.formats[counter] !== undefined || !pattern ? theOf(ctx, counter) : plainText(ctx, optionOf(opts, 'ref') ? withNumbers(ctx, optionOf(opts, 'ref').replace(/\\(arabic|alph|Alph|roman|Roman)\s*\*/g, `\\$1{${counter}}`)) : label).replace(/\.$/, '');
      if (fromFormat) ctx.currentRef = { num: theOf(ctx, counter), type: 'item' };
      else ctx.currentRef = { num: (!pattern && depth > 1 ? theOf(ctx, 'enum' + ['i', 'ii', 'iii'][depth - 2]) : '') + own, type: 'item' };
    };
    const before = ctx.currentRef;
    let html;
    if (inline) { // inside the sentence
      html = items.map((raw) => {
        const own = readOptional(raw, 0);
        if (!own && numbered) step(ctx, counter);
        const label = own ? own.content : pattern ? labelOf() : tag === 'ol' ? `(${ctx.counters[counter]})` : '•';
        if (numbered) nameIt(label);
        return `${renderInline(ctx, label)} ${renderInline(ctx, own ? raw.slice(own.end) : raw).trim()}`;
      }).join(' ');
    } else {
      const types = ['1', 'a', 'i', 'A'];
      let first = 1, next = 1;
      const inner = items.map((raw, n) => {
        const own = readOptional(raw, 0);
        let label = own ? own.content : null, value = '';
        if (own) { raw = raw.slice(own.end); next++; } // the browser counts it, LaTeX does not
        else if (numbered) {
          step(ctx, counter);
          const at = ctx.counters[counter];
          if (!n) first = next = at;
          if (pattern) label = labelOf(); else if (at !== next) value = ` value="${at}"`;
          next = at + 1;
          nameIt(label);
        } else if (pattern) label = pattern;
        return listItem(ctx, raw, lines[n], label, tag, value);
      }).join('');
      const type = tag === 'ol' ? ` type="${types[depth - 1]}" data-level="${depth}"` : '';
      const inside = [...(chunks[0] + (items[0] || '').split('\\begin')[0]).matchAll(/\\hxlist\{([^{}]*)\}/g)].map(m => m[1]).join(',');
      const widest = tag === 'dl' ? '' : pattern ? plainText(ctx, numbered ? labelOf() : pattern) || '•' : tag === 'ol' ? `${numbered ? ctx.counters[counter] : 1}.` : '•';
      html = `<${tag} class="latex-list"${listStyle(env, ctx.listDepth, opts, inside, widest)}${type}${tag === 'ol' && first !== 1 && !pattern ? ` start="${first}"` : ''}>${inner}</${tag}>`;
      ctx.listDepth--;
    }
    ctx.depths[kind]--;
    if (numbered) for (const k of [counter, series].filter(Boolean)) saved[k] = { n: ctx.counters[counter], pattern };
    ctx.currentRef = before;
    return html;
  }
  function listItem(ctx, raw, line, label, tag, value) {
    const dl = line ? ` data-line="${line}"` : '';
    let html = renderBlocks(ctx, raw);
    // A single paragraph stays tight inside its list item.
    if (/^<p[ >][\s\S]*<\/p>$/.test(html) && html.indexOf('<p', 1) < 0) html = html.replace(/^<p[^>]*>/, '').slice(0, -4);
    if (tag === 'dl') return `<dt${dl}>${label != null ? renderInline(ctx, label) : ''}</dt><dd>${html}</dd>`;
    if (label != null) return `<li${dl} class="latex-custom-label"><span class="latex-item-label">${renderInline(ctx, label)}</span>${html}</li>`;
    return `<li${dl}${value || ''}>${html}</li>`;
  }

  const SUBFLOAT_ENVS = ['subfigure', 'subtable', 'minipage'];

  // [t], [b]: the first or the last lines of the boxes in a row are level.
  const boxAt = (body, or = 'c') => { const o = /^\s*\[\s*([tbcTB])\s*\]/.exec(body), at = (o ? o[1] : or).toLowerCase(); return at === 'c' ? '' : ` at-${at}`; };

  // \caption{...} → a block slot rendered in place (above or below the content).
  function replaceCaptions(ctx, body, label, kind) {
    const bare = []; // \caption*{…} has no number
    let seen = 0, done = 0;
    body = body.replace(/\\caption(of\*?\s*\{[^}]*\}|\*)?\s*(?:\[(?:[^\[\]]|\[[^\]]*\])*\])?\s*(?=\{)/g, (m, x) => { if (x && x.includes('*')) bare.push(seen); seen++; return '\\caption'; });
    let out = '', i = 0, k;
    while ((k = body.indexOf('\\caption', i)) >= 0) {
      const g = readGroup(body, k + 8);
      if (!g) break;
      out += body.slice(i, k);
      // The caption's own source line goes on the <figcaption>.
      const t = /\u0005(\d+)\u0005[ \t]*$/.exec(out);
      if (t) out = out.slice(0, t.index);
      const tab = ctx.tab;
      const words = renderInline(ctx, g.content);
      ctx.tab = tab;
      if (ctx.currentRef) ctx.currentRef.title = words;
      const cap = `<figcaption${capAttr(ctx, kind, g.content)}${t ? ` data-line="${t[1]}"` : ''}>${label && !bare.includes(done++) ? `<span class="latex-cap-label">${label}</span> ` : ''}` +
        words + '</figcaption>';
      out += '\n\n' + slot(ctx, cap, true) + '\n\n';
      i = g.end;
    }
    return out + body.slice(i);
  }

  function takeLabels(ctx, body, num, type) {
    let id = '';
    body = body.replace(/\\label\{([^}]*)\}/g, (m, key) => {
      key = key.trim();
      if (num) ctx.labels[key] = { num, type, title: ctx.currentRef && ctx.currentRef.title, sub: ctx.currentRef && ctx.currentRef.sub };
      if (!id) id = `${ctx.uid}-${key}`;
      return '';
    });
    return { body, id };
  }

  function capLabel(ctx, kind, num) {
    const own = { ...ctx.captions[''], ...ctx.captions[kind] };
    if (own.bare) return '';
    return `${own.name ? plainText(ctx, own.name) : ctx.names[kind]} ${num}${own.sep !== undefined ? own.sep : ctx.zh ? '' : ':'}`;
  }

  // Like LaTeX, a float is numbered by its own \caption; sub-figures inside it
  // are rendered first so their captions and labels stay theirs.
  function renderFloat(ctx, kind, env, body) {
    const prev = ctx.currentRef;
    // What is set in a float ends with it.
    const state = { captions: ctx.captions, rowColors: ctx.rowColors, tab: ctx.tab, formats: ctx.formats, names: ctx.names };
    ctx.formats = { ...ctx.formats };
    let wrap = '', wide = '', place = '';
    if (env === 'wrapfigure' || env === 'wraptable') { // [lines]{r}[overhang]{width}
      let j = afterOptions(body, 0);
      const side = readGroup(body, j); if (side) j = afterOptions(body, side.end);
      const w = side && readGroup(body, j); if (w) j = w.end;
      body = body.slice(j);
      const width = w ? cssWidth(w.content) : '';
      // \\textwidth and \\columnwidth are still the page's in there.
      if (/%$/.test(width) && parseFloat(width) > 0) body = body.replace(/(?<=(?:width\s*=|\\resizebox\s*\{|\\begin\{(?:minipage|subfigure|subtable)\}(?:\s*\[[^\]]*\])*\s*\{)\s*)([\d.]*)\s*\\(?:textwidth|columnwidth)(?![a-zA-Z])/g, (m, x) => `${+Math.min(1, parseFloat(x || '1') * 100 / parseFloat(width)).toFixed(4)}\\linewidth`);
      wrap = side ? ` latex-wrap latex-wrap-${/^[lLiI]/.test(side.content.trim()) ? 'l' : 'r'}` : '';
      wide = parseFloat(width) > 0 ? ` style="width:${width}"` : '';
    } else if (env === 'SCfigure') body = body.slice(afterOptions(body, 0));
    else {
      const o = readOptional(body, 0); // placement like [htbp]
      if (o && /^[!htbpHtLRl]*$/.test(o.content.trim())) { body = body.slice(o.end); place = o.content.trim(); }
    }
    body = body.replace(/\\captionsetup\s*(?:\[([^\]]*)\])?\s*\{((?:[^{}]|\{[^{}]*\})*)\}/g, (m, type, opts) => {
      ctx.captions = { ...ctx.captions };
      captionSetup(ctx, type || '', opts);
      return '';
    });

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

    const hasCaption = /\\caption(?!\*|setup|of\*)/.test(top), of = /\\caption(?!\*|setup)(?:of\s*\{\s*(figure|table|algorithm)\s*\})?/.exec(top), kind0 = kind;
    if (of && of[1]) kind = of[1];
    if (/\\ContinuedFloat(?![a-zA-Z])/.test(top)) ctx.counters[kind] = Math.max(0, ctx.counters[kind] - 1);
    else ctx.subCounter = 0;
    if (/\\(?:hxthe|setcounter|addtocounter|stepcounter)(?![a-zA-Z])/.test(top.split('\\caption')[0])) top = counterCommands(ctx, top.split('\\caption')[0]) + top.slice(top.split('\\caption')[0].length);
    if (hasCaption) step(ctx, kind);
    const n = hasCaption ? theOf(ctx, kind) : null;
    ctx.currentRef = n ? { num: n, type: kind } : prev;
    const upcoming = () => { ctx.counters[kind]++; const x = theOf(ctx, kind); ctx.counters[kind]--; return x; };

    top = top.replace(/\u0003(\d+)\u0003/g, (x, idx) => {
      const { env: e, body: b } = nested[+idx];
      if (e === 'minipage' && !/\\caption/.test(b)) return slot(ctx, renderEnvironment(ctx, e, b), true);
      if (e === 'minipage') return slot(ctx, renderMinipageFloat(ctx, kind, b), true);
      return slot(ctx, renderSubfloat(ctx, e === 'subtable' ? 'table' : kind, n || upcoming(), b), true);
    });

    // More than one \caption: each has its number, and the \label after it.
    const more = [...top.matchAll(/\\caption(?!\*|setup|of\*)(?:of\s*\{\s*(\w+)\s*\})?(?![a-zA-Z])/g)].slice(1);
    let rest = '';
    if (n && more.length) {
      const first = ctx.currentRef, state = { ...ctx.captions };
      const parts = more.map((m, k) => {
        return { own: ctx.names[m[1]] && ctx.counters[m[1]] !== undefined ? m[1] : kind0, from: m.index, end: more[k + 1] ? more[k + 1].index : top.length };
      });
      const whole = top;
      top = whole.slice(0, more[0].index);
      const head = parts.map(p => () => {
        step(ctx, p.own);
        const num = theOf(ctx, p.own);
        ctx.currentRef = { num, type: p.own };
        const l = takeLabels(ctx, replaceCaptions(ctx, whole.slice(p.from, p.end), capLabel(ctx, p.own, num), p.own), num, p.own);
        return (l.id ? `\n\n${slot(ctx, `<span id="${esc(l.id)}"></span>`, true)}` : '') + l.body;
      });
      rest = () => { const x = head.map(f => f()).join(''); ctx.currentRef = first; ctx.captions = state; return x; };
    }

    const lab = takeLabels(ctx, n || /\\caption(?:of)?\*/.test(top) ? replaceCaptions(ctx, top, n ? capLabel(ctx, kind, n) : '', kind) : top, n, kind);
    if (rest) lab.body += rest();
    const html = kind === 'algorithm' && ALG2E.test(lab.body) && !/\\begin\{algorithmic/.test(lab.body)
      ? renderAlgorithm2e(ctx, lab.body) : renderBlocks(ctx, lab.body);
    ctx.currentRef = prev;
    Object.assign(ctx, state);
    return `<figure class="latex-float latex-float-${kind}${wrap}"${wide}${place ? ` data-place="${place}"` : ''}${lab.id ? ` id="${esc(lab.id)}"` : ''}>${html}</figure>`;
  }

  // A captioned minipage inside a float is a float of its own (side-by-side figures).
  function renderMinipageFloat(ctx, kind, body) {
    const w = readGroup(body, afterOptions(body, 0));
    const width = w ? cssWidth(w.content) : '';
    const of = /\\captionof\s*\{\s*(figure|table|algorithm)\s*\}/.exec(body);
    if (of) kind = of[1];
    const inner = renderFloat(ctx, kind, 'minipage', w ? body.slice(w.end) : body);
    return inner.replace('<figure class="latex-float', `<figure${width ? ` style="width:${width}"` : ''} class="latex-subfloat${boxAt(body)} latex-float`);
  }

  // subfigure / subtable: "(a) caption", referenced as "1a".
  function renderSubfloat(ctx, kind, parentNum, body) {
    const w = readGroup(body, afterOptions(body, 0));
    const width = w ? cssWidth(w.content) : '';
    const at = boxAt(body, 'b');
    body = w ? body.slice(w.end) : body;
    const n = ++ctx.subCounter, own = ctx.formats['sub' + kind];
    ctx.counters['sub' + kind] = n;
    const letter = own !== undefined ? plainText(ctx, withNumbers(ctx, own).replace(/\$/g, '')).replace(/^\((.*)\)$/, '$1') : String.fromCharCode(97 + ((n - 1) % 26));
    const prev = ctx.currentRef;
    ctx.currentRef = { num: parentNum + letter, type: kind, sub: `(${letter})` };
    body = replaceCaptions(ctx, body, `(${letter})`, 'sub' + kind);
    const lab = takeLabels(ctx, body, parentNum + letter, kind);
    const html = renderBlocks(ctx, lab.body);
    ctx.currentRef = prev;
    return `<figure class="latex-subfloat${at}"${width ? ` style="width:${width}"` : ''}${lab.id ? ` id="${esc(lab.id)}"` : ''}>${html}</figure>`;
  }

  // "0.45\linewidth" → "45%", "5cm" → "5cm"
  function cssWidth(w) {
    const rel = /^\s*([\d.]*)\s*\\(linewidth|textwidth|columnwidth|hsize)/.exec(w);
    if (rel) return Math.floor(parseFloat(rel[1] || '1') * 1000 + 1e-6) / 10 + '%';
    const abs = /^\s*([\d.]+)\s*(cm|mm|in|pt|em|ex|pc|px)\s*$/.exec(w);
    return abs ? abs[1] + abs[2] : '';
  }

  // \hspace{0.5\parindent}, \hspace{-2pt}: what it is in CSS, or ''.
  function skipOf(w) {
    const x = /^\s*(-?)\s*([\d.]*)\s*\\(parindent|tabcolsep|columnsep|labelsep|baselineskip)\s*$/.exec(w);
    if (!x) { const v = /^\s*-/.test(w) ? '-' + cssWidth(w.replace(/^\s*-/, '')) : cssWidth(w); return parseFloat(v) ? v : ''; }
    const of = { parindent: 'var(--pg-indent, 1.5em)', tabcolsep: '6pt', columnsep: '10pt', labelsep: '0.5em', baselineskip: 'var(--pg-line, 1.2em)' }[x[3]], by = (x[1] ? -1 : 1) * (x[2] ? +x[2] : 1);
    return by === 1 ? of : by < 0 ? `-${of}`.replace(/^-var.*/, `calc(${by} * ${of})`) : `calc(${by} * ${of})`;
  }
  const signedWidth = (w) => { const m = /^\s*-/.test(w), v = cssWidth(w.replace(/^\s*[-+]/, '')); return v && !/%/.test(v) ? (m ? '-' : '') + v : ''; };
  // \makebox[w][l]{…} and its kin around words.
  function boxed(name, dim, opts, inner) {
    const span = (cls, style, x) => `<span class="${cls}"${style ? ` style="${style}"` : ''}>${x}</span>`;
    if (name === 'raisebox') { const up = signedWidth(dim); return up && parseFloat(up) ? span('latex-raise', `bottom:${up}`, inner) : inner; }
    if (name === 'reflectbox') return span('latex-reflect', '', inner);
    if (name === 'scalebox') { const by = parseFloat(dim); return by > 0 && by !== 1 ? span('latex-scale', `font-size:${by}em`, inner) : inner; }
    if (name === 'rotatebox') {
      const by = ((Math.round(parseFloat(dim)) || 0) % 360 + 360) % 360;
      return by === 90 ? span('latex-turn latex-turn-up', '', inner) : by === 270 ? span('latex-turn', '', inner) : by ? span('latex-reflect', `transform:rotate(${-by}deg)`, inner) : inner;
    }
    if (name === 'parbox') return inner;
    const w = opts[0] ? cssWidth(opts[0]) : '', cls = name === 'framebox' ? 'latex-fbox' : '';
    if (!w) return cls ? span(cls, '', inner) : inner;
    return span(`latex-mbox${{ l: ' latex-mbox-l', r: ' latex-mbox-r' }[opts[1]] || ''}${cls && ' ' + cls}`, `width:${w}`, inner);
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
      const num = ctx.bibAY[k] ? (ctx.citing.mode === 'named' ? `[${renderInline(ctx, ctx.bibAY[k].short)}, ${renderInline(ctx, ctx.bibAY[k].year)}] ` : '') : `<span class="latex-bib-num">[${ctx.bibText[k] ? renderInline(ctx, ctx.bibText[k]) : ctx.bib[k]}]</span>`;
      return `<li id="${esc(ctx.uid + '-bib-' + k)}"${lines[n] ? ` data-line="${lines[n]}"` : ''}>${num}` +
        renderInline(ctx, raw.slice(key.end).trim()) + '</li>';
    }).join('');
    const ay = Object.keys(ctx.bibAY).length === Object.keys(ctx.bib).length && Object.keys(ctx.bib).length > 0;
    return `<div class="latex-bib${ay ? ' latex-bib-ay' : ''}"><h2>${ctx.names.references}</h2><ol>${lis}</ol></div>`;
  }

  function renderTheorem(ctx, def, env, body) {
    const key = env.replace(/\*$/, '');
    const isProof = key === 'proof', before = ctx.currentRef;
    let title = esc(def.title ? plainText(ctx, def.title) : ctx.names[def.name || key] || key);
    let num = '';
    const given = /^\s*\\hxnum\{([^{}]*)\}/.exec(body); // counted with the equations
    if (given) body = body.slice(given[0].length);
    if (def.counter && !env.endsWith('*')) {
      if (!given) step(ctx, def.counter);
      num = given ? given[1] : ctx.formats[key] !== undefined ? theOf(ctx, key) : theOf(ctx, def.counter);
      ctx.currentRef = { num, type: key };
    }
    let note = '';
    const opt = readOptional(stripMarks(body.slice(0, 40)).trim()[0] === '[' ? body.replace(/^\s*\u0005\d+\u0005/, '') : body, 0);
    if (opt) {
      note = renderInline(ctx, opt.content);
      body = body.replace(/^\s*\u0005\d+\u0005(?=\s*\[)/, '').slice(opt.end);
      if (isProof) { title = note.replace(/[.:]\s*$/, ''); note = ''; } // \begin{proof}[Proof of Theorem 1]
    }
    let id = '';
    body = body.replace(/\\label\{([^}]*)\}/, (m, k) => {
      k = k.trim();
      if (num) ctx.labels[k] = { num, type: key, title: note || undefined };
      id = `${ctx.uid}-${k}`;
      return '';
    });
    const head = `<span class="latex-thm-head">${title}${num ? ' ' + num : ''}` +
      (note ? ` <span class="latex-thm-note">(${note})</span>` : '') +
      (isProof ? '.' : ctx.zh ? '' : ofPaper() ? '<span class="latex-thm-dot">.</span>' : '.') + '</span> ';
    // \emph in italic text is upright.
    const slanted = ctx.italic;
    ctx.italic = !isProof && !/^(?:definition|remark)$/.test(def.style || '');
    let html = renderBlocks(ctx, body);
    ctx.italic = slanted;
    ctx.currentRef = before;
    if (/^<p[ >]/.test(html)) html = html.replace(/^(<p[^>]*>)/, (m) => m + head);
    else html = '<p>' + head + '</p>' + html;
    if (isProof) {
      const qed = `<span class="latex-qed">${esc(ctx.names.qed || '□')}</span>`;
      // After a formula it stands on a line of its own, as amsthm's \qed does.
      const end = /\u0001(\d+)\u0001(?:\s|<[^>]*>)*$/.exec(html), shown = end && /katex-display/.test((ctx.slots[+end[1]] || {}).html || '');
      html = shown && ofPaper() ? html + `<p class="latex-noindent latex-goes-on latex-qed-line">${qed}</p>` : html.endsWith('</p>') ? html.slice(0, -4) + qed + '</p>' : html + qed;
    }
    const look = isProof ? 'proof' : `thm${/^(?:definition|remark)$/.test(def.style || '') ? ` latex-thm-${def.style}` : ''}`;
    return `<div class="latex-theorem latex-${look}"${id ? ` id="${esc(id)}"` : ''}>${html}</div>`;
  }

  // ── Tables ──

  // "l|>{\bfseries}c@{ ± }p{3cm}" → { align, left, right (rules), pre, post,
  // lead, tail (what @{} and !{} set beside it), tightL, tightR, width }
  function parseColumnSpec(spec, ctx) {
    const cols = [], types = (ctx && ctx.colTypes) || {};
    let rule = false, pre = '', lead = '', tight = false, steps = 0;
    for (let i = 0; i < spec.length && steps < 2000; i++) {
      const c = spec[i], last = cols[cols.length - 1];
      const arg = () => { const g = readArg(spec, i + 1); i = g.end - 1; return g.content; };
      if (/\s/.test(c)) continue;
      steps++;
      if (types[c]) { // \newcolumntype
        const args = [];
        let end = i + 1;
        for (let k = 0; k < types[c].n; k++) { const g = readArg(spec, end); args.push(g.content); end = g.end; }
        spec = spec.slice(0, i) + types[c].body.replace(/#(\d)/g, (m, n) => args[n - 1] || '') + spec.slice(end);
        i--;
        continue;
      }
      if (c === '|' || c === ':') { if (last && !rule) last.right = true; else rule = true; continue; }
      if (c === 'V') { arg(); if (last && !rule) last.right = true; else rule = true; continue; }
      if (c === '@' || c === '!') {
        const t = arg();
        const text = t.replace(/\\(?:hspace|hskip|kern)\*?\s*(?:\{[^{}]*\}|-?[\d.]+\s*[a-z]{2})|\\extracolsep\s*\{(?:[^{}]|\{[^{}]*\})*\}|\\(?:[,;:! ]|quad|qquad|enspace|enskip|hfill|fill|space)(?![a-zA-Z])|~/g, '');
        if (/\\vrule|\\vline/.test(text)) { if (last) last.right = true; else rule = true; continue; }
        if (text.trim()) lead += text;
        if (c === '@' && !/\\(?:hspace|hskip|quad|qquad|extracolsep)/.test(t)) { tight = true; if (last) last.tightR = true; }
        continue;
      }
      if (c === '>') { pre = arg() + pre; continue; }
      if (c === '<') { const t = arg(); if (last) last.post = t + (last.post || ''); continue; }
      if (c === '*') {
        const n = readGroup(spec, i + 1), sub = n && readArg(spec, n.end);
        if (!sub) continue;
        spec = spec.slice(0, i) + sub.content.repeat(Math.min(200, Math.max(0, parseInt(n.content, 10) || 0))) + spec.slice(sub.end);
        i--;
        continue;
      }
      let align = { l: 'left', L: 'left', c: 'center', C: 'center', r: 'right', R: 'right', S: 'right', s: 'left', X: 'left', J: 'left', P: 'left', M: 'left', Q: 'left' }[c] || null, width = '';
      if (c === 'D') { arg(); arg(); arg(); align = 'right'; }
      else if (/[pmbPM]/.test(c)) { align = 'left'; width = cssWidth(arg()); }
      else if (c === 'w' || c === 'W') { align = { c: 'center', r: 'right' }[arg().trim()] || 'left'; width = cssWidth(arg()); }
      else if (/[SsXQ]/.test(c)) {
        const o = readOptional(spec, i + 1);
        if (o) {
          i = o.end - 1;
          const a = /(?:^|[,\s])([lcrj])(?=[,\s]|$)/.exec(o.content), w = /wd\s*=\s*([^,]+)/.exec(o.content);
          if (/[XQ]/.test(c) && a) align = { l: 'left', c: 'center', r: 'right', j: 'left' }[a[1]];
          if (w) width = cssWidth(w[1]);
        }
      }
      if (!align) continue;
      if (/\\centering(?![a-zA-Z])|\\Centering/.test(pre)) align = 'center';
      else if (/\\raggedleft(?![a-zA-Z])|\\RaggedLeft/.test(pre)) align = 'right';
      else if (/\\raggedright(?![a-zA-Z])|\\RaggedRight/.test(pre)) align = 'left';
      const color = /\\columncolor\s*(?:\[([^\]]*)\])?\s*\{([^{}]*)\}(?:\s*\[[^\]]*\]){0,2}/.exec(pre);
      if (color) pre = pre.replace(color[0], '');
      pre = pre.replace(/\\(?:centering|raggedleft|raggedright|arraybackslash|Centering|RaggedLeft|RaggedRight|collectcell\s*\S*|hspace\*?\s*\{[^}]*\})(?![a-zA-Z])/g, '').trim();
      cols.push({ align, left: rule, right: false, pre, post: '', lead, tail: '', tightL: tight, tightR: false, width, wrap: /[pmbPMXQJ]/.test(c), mid: /[mM]/.test(c), bg: color ? safeColor(color[2], color[1]) : null });
      rule = tight = false; pre = lead = '';
    }
    if (lead && cols.length) cols[cols.length - 1].tail = lead;
    return cols;
  }

  const RULE_RE = /^\s*\\(hline|toprule|midrule|bottomrule|cline|cmidrule|specialrule|addlinespace|morecmidrules|hhline|Xcline|thickhline|Hline|Cline|RowStyle|endhead|endfirsthead|endfoot|endlastfoot|Xhline|hlineB|hdashline|cdashline|firsthline|lasthline|noalign|arrayrulecolor|pagebreak|nopagebreak)\b/;

  function renderTabular(ctx, env, body) {
    let i = 0, captionHtml = null;
    const line = () => { const m = /^\s*(?:\u0005\d+\u0005\s*)*/.exec(body.slice(i)); return i + m[0].length; };
    if (/^(?:tabular\*|tabularx|tabulary|xltabular|supertabular\*|NiceTabular\*|NiceTabularX)$/.test(env)) {
      const pos = readOptional(body, i); if (pos && env === 'xltabular') i = pos.end;
      const w = readGroup(body, i); if (w) i = w.end;
    }
    const to = /^\s*(?:to|spread)\s*[\d.]*\s*(?:\\[a-zA-Z]+|[a-z]{2})\s*/.exec(body.slice(i)); // tabu
    if (/tabu$/.test(env) && to) i += to[0].length;
    for (let pos; (pos = readOptional(body, i));) i = pos.end;
    const specG = readGroup(body, i);
    let spec = specG ? specG.content : '', grid = {};
    body = specG ? body.slice(specG.end) : body.slice(i);
    if (/tblr$|^tabularray$/.test(env)) {
      if (/=|(?:^|,)\s*[hv]lines/.test(spec)) {
        const o = stripMarks(spec);
        grid = { h: /(?:^|,)\s*hlines/.test(o), v: /(?:^|,)\s*vlines/.test(o), opts: o };
        spec = optionOf(o, 'colspec') || '';
        if (!spec) {
          const n = Math.max(1, ...splitTopLevel(body, (s, k) => (s.startsWith('\\\\', k) ? 2 : 0)).map(r => splitTopLevel(r, (s, k) => (s[k] === '&' ? 1 : 0)).length));
          const all = /(?:^|,)\s*c(?:ells|olumns)\s*=\s*\{([^{}]*)\}/.exec(o);
          spec = ((all && (/(?:^|,)\s*([lcr])\s*(?:,|$)/.exec(all[1]) || [])[1]) || 'l').repeat(n);
        }
      }
    }
    if (/^Nice/.test(env)) {
      const o = readOptional(body, 0); if (o) { grid.v = grid.h = /hvlines/.test(o.content); body = body.slice(o.end); }
      body = body.replace(/\\CodeBefore[\s\S]*?\\Body(?![a-zA-Z])/, '').replace(/\\CodeAfter[\s\S]*$/, '');
    }
    const cols = parseColumnSpec(stripMarks(spec), ctx);

    // longtable: the head and foot of its pages, once each.
    if (/\\end(?:first)?(?:head|foot)|\\endlastfoot/.test(body)) {
      const part = {};
      let last = 0;
      for (const x of body.matchAll(/\\(endfirsthead|endhead|endfoot|endlastfoot)(?![a-zA-Z])/g)) { part[x[1]] = body.slice(last, x.index); last = x.index + x[0].length; }
      const row = (t) => (t && stripMarks(t).trim() ? t : '');
      let rest = body.slice(last);
      const foot = part.endlastfoot !== undefined ? part.endlastfoot : part.endfoot;
      if (row(foot) && !/\\\\\s*(?:\[[^\]]*\]\s*)?(?:\\(?:hline|bottomrule|midrule|addlinespace)\s*)*$/.test(stripMarks(rest))) rest += '\\\\';
      body = row(part.endfirsthead !== undefined ? part.endfirsthead : part.endhead) + rest + row(foot);
    }
    // It may carry its own caption.
    const capAt = /\\caption(\*?)\s*(?:\[[^\]]*\])?\s*(?=\{)/.exec(body);
    const capText = capAt && readGroup(body, capAt.index + capAt[0].length);
    if (capText) {
      const cap = capText.content;
      const before = ctx.currentRef;
      if (!capAt[1]) { step(ctx, 'table'); ctx.currentRef = { num: theOf(ctx, 'table'), type: 'table' }; }
      const label = capAt[1] ? '' : capLabel(ctx, 'table', ctx.currentRef.num);
      captionHtml = `<figcaption${capAttr(ctx, 'table', cap)}>${label ? `<span class="latex-cap-label">${label}</span> ` : ''}${renderInline(ctx, cap)}`;
      const lab = takeLabels(ctx, body.slice(0, capAt.index) + body.slice(capText.end).replace(/^\s*((?:\\label\{[^}]*\})?)\s*\\\\/, '$1'), capAt[1] ? null : ctx.currentRef.num, 'table');
      body = lab.body;
      captionHtml = [captionHtml + '</figcaption>', lab.id];
      if (capAt[1]) ctx.currentRef = before;
    }

    const rawRows = splitTopLevel(body, (s, k) => {
      if (s.startsWith('\\\\', k)) {
        const opt = /^\\\\\*?\s*(\[[^\]]*\])?/.exec(s.slice(k));
        return opt[0].length;
      }
      if (s.startsWith('\\tabularnewline', k)) return 15;
      return 0;
    });

    const rows = [], colors = ctx.rowColors;
    let pending = [], ruleColor = null, booktabs = false; // \arrayrulecolor{…}: from here on
    rawRows.forEach(raw => {
      const lm = /\u0005(\d+)\u0005/.exec(raw);
      let rest = stripMarks(raw).replace(/^\s*(?:\\par(?![a-zA-Z])\s*)+/, '');
      let m;
      while ((m = RULE_RE.exec(rest))) {
        let j = m[0].length;
        const kind = { Xhline: 'toprule', hlineB: 'toprule', thickhline: 'toprule', Hline: 'hline', Cline: 'cline', Xcline: 'cline', hhline: 'hline', hdashline: 'hline', cdashline: 'cline', firsthline: 'hline', lasthline: 'hline' }[m[1]] || m[1];
        if (m[1] === 'arrayrulecolor') {
          const o = readOptional(rest, j), g = readGroup(rest, o ? o.end : j);
          if (g) { ruleColor = /^\s*black\s*$/.test(g.content) ? null : safeColor(g.content.trim(), o && o.content); rest = rest.slice(g.end); continue; }
        }
        if (/^(?:Xhline|hlineB|noalign|RowStyle)$/.test(m[1])) { while (m[1] === 'RowStyle' && readOptional(rest, j)) j = readOptional(rest, j).end; const g = readGroup(rest, j); if (g) j = g.end; }
        if (/^(?:hdashline|cdashline|toprule|midrule|bottomrule|cmidrule|arrayrulecolor)$/.test(m[1])) { const o = readOptional(rest, j); if (o) j = o.end; }
        if (/^(?:toprule|midrule|bottomrule|cmidrule)$/.test(m[1])) booktabs = true; // white at the rules
        let trim = '';
        if (kind === 'cmidrule') {
          const t = /^\s*\(([^)]*)\)/.exec(rest.slice(j));
          if (t) { j += t[0].length; trim = t[1]; }
        }
        let range = null;
        if (kind === 'cline' || kind === 'cmidrule') {
          const g = readGroup(rest, j);
          if (g) { j = g.end; const r = /(\d+)\s*-\s*(\d+)/.exec(g.content); if (r) range = [+r[1], +r[2]]; }
          if (m[1] === 'Xcline') { const w = readGroup(rest, j); if (w) j = w.end; }
          if (/^c/.test(m[1])) { const o = readOptional(rest, j); if (o) j = o.end; }
        }
        if (m[1] === 'hhline') { // "|-|~|=": a line, none, or two, for each column
          const g = readGroup(rest, j);
          if (g) {
            j = g.end;
            const cell = g.content.replace(/\*\s*\{?(\d+)\}?\s*\{?([-~=])\}?/g, (x, n, c) => c.repeat(+n)).replace(/>\s*\{(?:[^{}]|\{[^{}]*\})*\}|[^-~=]/g, '');
            if (cell.includes('~')) { for (const r of cell.matchAll(/[-=]+/g)) pending.push({ kind: 'cline', range: [r.index + 1, r.index + r[0].length], trim: '' }); rest = rest.slice(j); continue; }
            if (cell.includes('=')) pending.push({ kind: 'hline', range: null, trim: '' });
          }
        }
        if (kind === 'specialrule') { for (let a = 0; a < 3; a++) { const g = readGroup(rest, j); if (g) j = g.end; } }
        if (kind === 'addlinespace') { const o = readOptional(rest, j); if (o) j = o.end; }
        if (!/^(addlinespace|endhead|endfirsthead|endfoot|endlastfoot|morecmidrules|noalign|arrayrulecolor|RowStyle|pagebreak|nopagebreak)$/.test(kind)) pending.push({ kind, range, trim, color: ruleColor });
        rest = rest.slice(j);
      }
      // \rowcolor must open the row.
      let bg = null;
      const rc = /^\s*\\rowcolor\s*(?:\[([^\]]*)\])?\s*\{([^}]*)\}(?:\s*\[[^\]]*\]){0,2}/.exec(rest) || /^\s*\\SetRow\s*\{[^{}]*?(?:bg|back)\s*=\s*(){0}([^,{}]*)[^{}]*\}/.exec(rest);
      if (rc) { bg = safeColor(rc[2], rc[1]); rest = rest.slice(rc[0].length); }
      rest = rest.replace(/^\s*\\(?:SetRow|SetHline)\s*\{[^{}]*\}/, '');
      if (!bg && colors && rest.trim() && rows.length + 1 >= colors.from) bg = (rows.length + 1) % 2 ? colors.odd : colors.even;
      if (rest.trim()) {
        if (grid.h) pending.push({ kind: 'hline', range: null, trim: '' });
        rows.push({ cells: splitTopLevel(rest, (s, k) => (s[k] === '&' ? 1 : 0)), rules: pending, bg, line: lm && lm[1] });
        pending = [];
      }
    });
    if (grid.h) pending.push({ kind: 'hline', range: null, trim: '' });
    const bottomRules = pending;
    if (grid.v) cols.forEach((c, k) => { c.right = true; if (!k) c.left = true; });
    // \Block{2-1}{…}, \SetCell[r=2,c=1]{c} … as \multirow and \multicolumn.
    rows.forEach(row => {
      row.cells = row.cells.map(cell => {
        const x = /^\s*\\(Block|SetCell)(?![a-zA-Z])\s*(\[[^\]]*\])?\s*/.exec(cell);
        const g = x && readGroup(cell, x[0].length);
        if (!g) return cell;
        const o = x[2] || '', block = x[1] === 'Block';
        const [r, c] = block ? g.content.split('-').map(n => parseInt(n, 10) || 1) : ['r', 'c'].map(k => +((new RegExp(`${k}\\s*=\\s*(\\d+)`).exec(o) || [])[1] || 1));
        const own = block ? readGroup(cell, afterOptions(cell, g.end).valueOf()) : null;
        let text = block ? (own ? own.content : '') : cell.slice(g.end);
        const align = (block ? /[\[,\s]([lcr])[\],\s]/.exec(o) : /(?:^|,)\s*([lcr])\s*(?:,|$)/.exec(g.content)) || [0, 'c'];
        const bg = !block && /bg\s*=\s*([^,]+)/.exec(g.content);
        text = r > 1 ? `\\multirow{${r}}{*}{${text.trim()}}` : text.trim();
        return (bg ? `\\cellcolor{${bg[1]}}` : '') + `\\multicolumn{${c}}{${align[1]}}{${text}}`;
      });
    });
    // \multirow{-2}{*}{…}, as colortbl wants it, stands in the last of its rows.
    const startOf = (row) => { let at = 0; return row.cells.map(c => { const x = /^\s*(?:\\cellcolor\s*(?:\[[^\]]*\])?\{[^}]*\}\s*)?\\multicolumn\s*\{(\d+)\}/.exec(c), was = at; at += x ? +x[1] : 1; return was; }); };
    rows.forEach((row, r) => row.cells.forEach((cell, k) => {
      const x = /\\multirow\s*(?:\[[^\]]*\])?\s*\{\s*-(\d+)\s*\}/.exec(cell);
      if (!x) return;
      const n = Math.min(+x[1], r + 1), top = rows[r - n + 1], at = startOf(row)[k], up = startOf(top).indexOf(at);
      const straight = cell.replace(x[0], x[0].replace(/-\d+/, String(n)));
      if (n < 2 || up < 0 || top.cells[up].replace(/\\cellcolor\s*(?:\[[^\]]*\])?\{[^}]*\}/, '').trim()) { row.cells[k] = straight; return; }
      top.cells[up] = straight + ' ';
      row.cells[k] = ' ';
    }));

    // Header rows: everything before the first \midrule, or the first row
    // when the table opens with a rule and has one right after row 1.
    let headerCount = 0;
    const mid = rows.findIndex((r, k) => k > 0 && r.rules.some(x => x.kind === 'midrule'));
    if (mid > 0) headerCount = mid;
    else if (rows.length > 1 && rows[0].rules.length && rows[1].rules.some(x => x.kind === 'hline' || x.kind === 'midrule')) headerCount = 1;

    // The size of the text is on the table already, for one inside a cell.
    const tab = ctx.tab;
    ctx.tab = { ...tab, size: 1 };
    const rowspanLeft = [];
    const lastRules = ruleClass(bottomRules).replace(/rule-top/g, 'rule-bottom');
    const bare = (rules) => rules.length > 0 && rules.every(x => x.kind === 'hline' || x.kind === 'cline'); // no white at them
    const covered = (raw) => !raw.replace(/\\cellcolor\s*(?:\[[^\]]*\])?\s*\{[^}]*\}/g, '').trim();
    const tint = (rules) => (rules.find(x => !x.range && x.color) || {}).color;
    const styled = (row, r) => {
      const all = [row.bg && `background-color:${row.bg}`, tint(row.rules) && `--hx-rule:${tint(row.rules)}`, r === rows.length - 1 && tint(bottomRules) && `--hx-rule-low:${tint(bottomRules)}`].filter(Boolean);
      return all.length ? ` style="${all.join(';')}"` : '';
    };
    const trHtml = rows.map((row, r) => {
      const isHead = r < headerCount;
      const tag = isHead ? 'th' : 'td';
      const topClass = ruleClass(row.rules);
      const partial = row.rules.filter(x => x.range);
      let col = 0;
      const cells = [];
      row.cells.forEach(raw => {
        const blank = /^\s*\\multicolumn\s*\{(\d+)\}\s*\{(?:[^{}]|\{[^{}]*\})*\}\s*\{\s*\}\s*$/.exec(raw);
        if (blank && rowspanLeft[col] > 0) { // \multicolumn{2}{c}{} under a \multirow
          let free = 0;
          for (let k = 0; k < +blank[1]; k++, col++) { if (rowspanLeft[col] > 0) rowspanLeft[col]--; else free++; }
          if (free) cells.push(`<${tag}${free > 1 ? ` colspan="${free}"` : ''}></${tag}>`);
          return;
        }
        if (rowspanLeft[col] > 0 && covered(raw)) { rowspanLeft[col]--; col++; return; }
        let span = 1, rowspan = 1, align = cols[col] ? cols[col].align : 'left', content = raw.trim();
        let colSpec = cols[col];
        let cellBg = null, wraps = false;
        const takeBg = () => {
          content = content.replace(/\\cellcolor\s*(?:\[([^\]]*)\])?\s*\{([^}]*)\}(?:\s*\[[^\]]*\]){0,2}/, (m, model, c) => {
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
            const c = parseColumnSpec(spec.content, ctx)[0];
            if (c) { align = c.align; colSpec = c; }
          }
          content = inner ? inner.content.trim() : '';
          takeBg();
        }
        const mr = /^\\multirow\s*(?:\[[^\]]*\])?\s*(?:\{\s*(-?[\d.]+)\s*\}|(\d))\s*/.exec(content);
        if (mr) {
          // A negative count (with colortbl) is written in the last row.
          rowspan = Math.max(1, Math.min(rows.length - r, Math.floor(+(mr[1] || mr[2])) || 1));
          const w = readArg(content, mr[0].length);
          if (/\d/.test(w.content)) wraps = true;
          const o = readOptional(content, w.end);
          const inner = readGroup(content, o ? o.end : w.end);
          content = inner ? inner.content : '';
          for (let k = 0; k < span; k++) rowspanLeft[col + k] = rowspan - 1;
        }
        takeBg();
        if (!cellBg && !row.bg && !mc && colSpec && colSpec.bg) cellBg = colSpec.bg;
        // What the column puts around its cells: >{\bfseries}, @{ ± }.
        if (colSpec && !/^\s*$/.test(content) && !isBraced(content, colSpec)) {
          const math = /\\hxmath(?![a-zA-Z])/.test(colSpec.pre);
          const pre = colSpec.pre.replace(/\\hxmath(?![a-zA-Z])/g, '');
          if (math) content = slot(ctx, renderMath(ctx, content.replace(/\u0001(\d+)\u0001/g, ''), false), false);
          if (pre || colSpec.post) content = `${pre} ${content}${colSpec.post}`;
        }
        if (colSpec && colSpec.lead) content = `${inlineMath(ctx, colSpec.lead)}${content}`;
        if (colSpec && colSpec.tail) content += inlineMath(ctx, colSpec.tail);
        const cls = [];
        if (lastRules && rowspan > 1 && r + rowspan >= rows.length) cls.push(lastRules);
        if (colSpec && colSpec.tightL) cls.push('np-l');
        if (colSpec && colSpec.tightR) cls.push('np-r');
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
        const text = renderInline(ctx, content);
        if (rowspan > 1 || (colSpec && colSpec.mid) || /latex-minipage/.test(text)) cls.push('mid');
        if (wraps || (colSpec && colSpec.wrap) || isLong(content) || /<(?:p|div|ul|ol|dl|figure)\b/.test(text)) cls.push('wraps');
        cells.push(`<${tag}${span > 1 ? ` colspan="${span}"` : ''}${rowspan > 1 ? ` rowspan="${rowspan}"` : ''}` +
          `${cls.length ? ` class="${cls.join(' ')}"` : ''}${cellBg ? ` style="background-color:${cellBg}"` : ''}>` +
          `${text}</${tag}>`);
        col += span;
      });
      // class stays first: the bottom-rule pass below merges into it.
      const next = r === rows.length - 1 ? bottomRules : rows[r + 1].rules;
      const near = [topClass, rows[r + 1] && next.length && 'rule-next', booktabs && bare(row.rules) && 'top-line', booktabs && bare(next) && 'low-line'].filter(Boolean).join(' ');
      return `<tr${near ? ` class="${near}"` : ''}${row.line ? ` data-line="${row.line}"` : ''}${styled(row, r)}>${cells.join('')}</tr>`;
    });

    ctx.tab = tab;
    const own = [tab.size !== 1 && `font-size:${tab.size}em`, tab.size !== 1 && ofPaper() && `--pg-row:${leadOf(tab.size)}`, (tab.sep !== 6 || tab.size !== 1) && `--hx-tabcolsep:${+(tab.sep / 10 / tab.size).toFixed(3)}em`, tab.stretch !== 1 && `--hx-arraystretch:${tab.stretch}`].filter(Boolean).join(';');
    const bottom = lastRules;
    const head = trHtml.slice(0, headerCount).join('');
    const bodyRows = trHtml.slice(headerCount);
    if (bottom && bodyRows.length) bodyRows[bodyRows.length - 1] = bodyRows[bodyRows.length - 1].replace(/^<tr( class="([^"]*)")?/, (m, a, c) => `<tr class="${c ? c + ' ' : ''}${bottom}"`);
    const sized = cols.some(c => c.width) ? `<colgroup>${cols.map(c => `<col${c.width ? ` style="width:${c.width}"` : ''}>`).join('')}</colgroup>` : '';
    const table = `<div class="latex-table-wrap"${own ? ` style="${own}"` : ''}><table class="latex-table${booktabs ? ' booktabs' : ''}">` + sized +
      (head ? '<thead>' + head + '</thead>' : '') + '<tbody>' + bodyRows.join('') + '</tbody></table></div>';
    return captionHtml ? `<figure class="latex-float latex-table-float"${captionHtml[1] ? ` id="${esc(captionHtml[1])}"` : ''}>${captionHtml[0]}${table}</figure>` : table;
  }

  // {Name} in an S column is a word, not a number.
  const isBraced = (t, col) => /\\hxmath/.test(col.pre) && /^\{[^]*\}$/.test(t);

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
        if (j < 0) continue;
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
        const tab = ctx.tab, r = renderCommand(ctx, s, i);
        if (r.rest == null && !r.sets) ctx.tab = tab;
        if (r.rest != null) return out + r.html + renderInline(ctx, r.rest) + r.close;
        out += r.html;
        i = r.end - 1;
        continue;
      }
      if (c === '{') {
        const g = readGroup(s, i), colors = ctx.rowColors, tab = ctx.tab;
        out += renderInline(ctx, g.content);
        if (g.end >= s.length && g.content.length === s.length - s.indexOf('{', i) - 1) ctx.tabs.push(tab); // closed after a table
        else { ctx.rowColors = colors; ctx.tab = tab; }
        i = g.end - 1;
        continue;
      }
      if (c === '}') { if (ctx.tabs.length) ctx.tab = ctx.tabs.pop(); continue; }
      if (c === '~') { out += '&nbsp;'; continue; }
      if (c === '-' && s[i + 1] === '-') {
        if (s[i + 2] === '-') { out += '—'; i += 2; } else { out += '–'; i += 1; }
        continue;
      }
      if ((c === '?' || c === '!') && s[i + 1] === '`') { out += c === '?' ? '¿' : '¡'; i++; continue; }
      if (c === '`') { if (s[i + 1] === '`') { out += '“'; i++; } else out += '‘'; continue; }
      if (c === "'") { if (s[i + 1] === "'") { out += '”'; i++; } else out += '’'; continue; }
      if (c === '\n') { out += ' '; continue; }
      if (c === '&') { out += '&amp;'; continue; }
      if (c === '<') { out += '&lt;'; continue; }
      if (c === '>') { out += '&gt;'; continue; }
      if (c === '"') { out += ctx.quote; continue; }
      out += c;
    }
    return out;
  }

  // The first letter gets the mark; a dotless i has its dot back below it.
  function accent(ctx, tex, name) {
    const t = renderInline(ctx, stripMarks(tex)), under = /[cdbk]/.test(name);
    const m = /^(&\w+;|[^])([^]*)$/u.exec(t);
    if (!m || m[1] === SLOT || m[1] === '<') return t;
    const letter = under ? m[1] : ({ 'ı': 'i', 'ȷ': 'j' })[m[1]] || m[1];
    return (letter + ACCENTS[name]).normalize('NFC') + m[2];
  }
  const inkColor = (c, model) => { const css = safeColor(c, model); return css === '#000000' ? 'currentColor' : css; };
  // The arguments of a siunitx or mhchem command in running text.
  function siReader(s, end) {
    const r = {
      end,
      opt: (dflt) => { const o = readOptional(s, r.end); if (o) r.end = o.end; return o ? o.content : dflt; },
      arg: () => { const a = readArg(s, r.end); r.end = a.end; return stripMarks(a.content); },
      star: () => false, paired: () => null, more: () => /^\s*\{/.test(s.slice(r.end)),
    };
    return r;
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
      if (ACCENTS[name]) { const a = readArg(s, end); return { html: accent(ctx, a.content, name), end: a.end }; }
      const map = { ',': '&thinsp;', ';': '&ensp;', ':': '&ensp;', '!': '', ' ': ' ', '\n': ' ', '-': '', '/': '', '@': '', '&': '&amp;', '%': '%', '$': '$', '#': '#', '_': '_', '{': '{', '}': '}' };
      return { html: map[name] != null ? map[name] : esc(name), end };
    }

    // Letter accents like \c{c}, \v{s}.
    if (ACCENTS[name] && name.length === 1) { const a = readArg(s, end); return { html: accent(ctx, a.content, name), end: a.end }; }

    if (DECLARATIONS[name]) {
      const [open, close] = name === 'em' && ctx.italic ? ['<em class="latex-up">', '</em>'] : DECLARATIONS[name];
      return { html: open, rest: s.slice(end), close };
    }
    if (name.startsWith('hxo') && WRAPPERS[name.slice(3)]) { // \let\oldtextbf\textbf, from tex.js
      const g = readArg(s, end), [open, close] = WRAPPERS[name.slice(3)];
      return { html: open + renderInline(ctx, g.content) + close, end: g.end };
    }
    if (name === 'fontseries') {
      const g = readGroup(s, end);
      if (g && /^(?:[sue]?bx?|sb|bf)$/.test(g.content.trim())) return { html: '<strong>', rest: s.slice(g.end), close: '</strong>' };
    }
    if (SIZES[name] != null) {
      ctx.tab = { ...ctx.tab, size: SIZES[name] };
      return { html: `<span style="font-size:${SIZES[name]}em">`, rest: s.slice(end), close: '</span>' };
    }
    if (name === 'color') {
      const o = readOptional(s, end), g = readGroup(s, o ? o.end : end);
      if (g) return { html: `<span class="latex-color" style="--author-color:${inkColor(g.content, o && o.content)}">`, rest: s.slice(g.end), close: '</span>' };
    }

    if (WRAPPERS[name]) {
      if (/^(?:makecell|shortstack|thead|Centerstack)$/.test(name)) { if (s[end] === '*') end++; const o = readOptional(s, end); if (o) end = o.end; }
      const a = readArg(s, end);
      const [open, close] = name === 'emph' && ctx.italic ? ['<em class="latex-up">', '</em>'] : WRAPPERS[name];
      const body = renderInline(ctx, a.content);
      return { html: open + (name === 'texttt' ? body.replace(/”/g, '&quot;') : body) + close, end: a.end };
    }
    if (SYMBOLS[name] != null) {
      // TeX drops the spaces after a control word: "\textbackslash hline" → "\hline".
      if (/[a-zA-Z]$/.test(name)) while (s[end] === ' ' || s[end] === '\t') end++;
      return { html: SYMBOLS[name], end };
    }
    if (name === 'today') {
      return { html: esc(new Date().toLocaleDateString(ctx.zh ? 'zh-CN' : 'en-US', { year: 'numeric', month: 'long', day: 'numeric' })), end };
    }

    if (new RegExp(`^(?:${COUNTER_CMD})$`).test(name.replace('*', ''))) {
      return { html: '', end: counterCommand(ctx, name.replace('*', ''), s, end) };
    }
    const si = SI(ctx.units)[name];
    if (si && !ctx.macros[name]) {
      const r = siReader(s, end), tex = si(r);
      return { html: window.katex ? slot(ctx, renderMath(ctx, tex, false), false) : esc(tex.replace(/\\,/g, ' ').replace(/\\(?:text|mathrm)\{([^{}]*)\}/g, '$1').replace(/\\times /g, '×').replace(/\^\{\\circ\}/g, '°').replace(/\\%/g, '%')), end: r.end };
    }
    if (/^the[a-zA-Z]+$/.test(name) && !ctx.macros[name] && counterName(name.slice(3)) in ctx.counters) return { html: name === 'thepage' ? '' : esc(theOf(ctx, name.slice(3))), end };

    switch (name) {
      case 'arabic': case 'alph': case 'Alph': case 'roman': case 'Roman': case 'fnsymbol': case 'value': {
        const g = readGroup(s, end); if (!g) break;
        return { html: esc(withNumbers(ctx, `\\${name}{${g.content}}`)), end: g.end };
      }
      case 'char': {
        const c = /^\s*("[0-9A-F]+|'[0-7]+|`\\?.|\d+)\s?/.exec(s.slice(end)); if (!c) break;
        return { html: esc(charOf(c[1])), end: end + c[0].length };
      }
      case 'symbol': {
        const g = readGroup(s, end); if (!g) break;
        return { html: esc(charOf(g.content.trim())), end: g.end };
      }
      case 'foreignlanguage': case 'textlang': {
        const o = readOptional(s, end), a = readGroup(s, o ? o.end : end), b = a && readGroup(s, a.end); if (!b) break;
        return { html: renderInline(ctx, b.content), end: b.end };
      }
      case 'number': case 'romannumeral': case 'the': {
        const x = /^\s*(?:(\d+)\s?|\\(year|month|day)(?![a-zA-Z])\s*|\\value\s*\{([a-zA-Z@]+)\}|\\[a-zA-Z@]+)/.exec(s.slice(end)); if (!x) break;
        const d = new Date(), n = x[1] ? +x[1] : x[2] ? { year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate() }[x[2]] : x[3] ? ctx.counters[counterName(x[3])] || 0 : null;
        return { html: n === null ? '' : hx.packages.countAs(name === 'romannumeral' ? 'roman' : 'arabic', n), end: end + x[0].length };
      }
      case 'linebreak': case 'nolinebreak': case 'pagebreak': case 'nopagebreak': {
        const o = readOptional(s, end);
        return { html: name === 'linebreak' ? '<br>' : '', end: o ? o.end : end };
      }
      case 'hypertarget': case 'hyperlink': {
        const a = readGroup(s, end), b = a && readGroup(s, a.end); if (!b) break;
        const id = esc(`${ctx.uid}-to-${a.content.trim()}`), text = renderInline(ctx, b.content);
        return { html: name === 'hypertarget' ? `<span id="${id}">${text}</span>` : `<a class="latex-ref" href="#${id}">${text}</a>`, end: b.end };
      }
      case 'hyperref': {
        const o = readOptional(s, end), g = readGroup(s, o ? o.end : end); if (!g) break;
        const text = renderInline(ctx, g.content);
        return { html: o ? `<a class="latex-ref" href="#${esc(ctx.uid + '-' + o.content.trim())}">${text}</a>` : text, end: g.end };
      }
      case 'rowcolors': case 'rowcolors*': {
        const o = readOptional(s, end), a = readGroup(s, o ? o.end : end), b = a && readGroup(s, a.end), c = b && readGroup(s, b.end); if (!c) break;
        const css = (t) => { const v = t.trim() ? safeColor(t) : 'inherit'; return v === 'inherit' || v === '#ffffff' ? null : v; };
        ctx.rowColors = { from: parseInt(a.content, 10) || 1, odd: css(b.content), even: css(c.content) };
        return { html: '', end: c.end };
      }
      case 'hxtab': {
        const a = readGroup(s, end), b = a && readGroup(s, a.end); if (!b) break;
        setTab(ctx, a.content, b.content);
        return { html: '', end: b.end, sets: true };
      }
      case 'phantom': case 'hphantom': { // \phantom{0} before a digit, to align it
        const g = readGroup(s, end); if (!g) break;
        const t = plainText(ctx, g.content);
        return { html: t ? `<span class="latex-phantom" data-text="${t.replace(/"/g, '&quot;')}"></span>` : '', end: g.end };
      }
      case 'captionsetup': case 'captionsetup*': {
        const o = readOptional(s, end), g = readGroup(s, o ? o.end : end); if (!g) break;
        ctx.captions = { ...ctx.captions };
        captionSetup(ctx, o ? o.content.trim() : '', g.content);
        return { html: '', end: g.end };
      }
      case 'addcontentsline': {
        const a = readGroup(s, end), b = a && readGroup(s, a.end), c = b && readGroup(s, b.end); if (!c) break;
        const id = `${ctx.uid}-toc-${ctx.toc.length + 1}`;
        if (a.content.trim() !== 'toc') return { html: '', end: c.end };
        ctx.toc.push({ level: HEAD_LEVEL[b.content.trim()] || 1, num: '', id, html: renderInline(ctx, c.content) });
        return { html: ctx.wantsContents ? `<span id="${id}"></span>` : '', end: c.end };
      }
      case 'fcolorbox': {
        const o = readOptional(s, end), a = readGroup(s, o ? o.end : end), o2 = a && readOptional(s, a.end), b = a && readGroup(s, o2 ? o2.end : a.end), c = b && readArg(s, b.end); if (!c) break;
        return { html: `<span class="latex-colorbox" style="background:${safeColor(b.content, (o2 || o) && (o2 || o).content)};border:1px solid ${safeColor(a.content, o && o.content)}">${renderInline(ctx, c.content)}</span>`, end: c.end };
      }
      case 'multirow': case 'multicolumn': { // not where a table expects it
        const a = readArg(s, end), b = readArg(s, a.end), o = readOptional(s, b.end), c = readGroup(s, o ? o.end : b.end); if (!c) break;
        return { html: renderInline(ctx, c.content), end: c.end };
      }
      case 'cellcolor': case 'rowcolor': case 'columncolor': case 'cline': case 'cdashline': {
        const o = readOptional(s, end), g = readGroup(s, o ? o.end : end); if (!g) break;
        const o2 = readOptional(s, g.end);
        return { html: '', end: o2 ? o2.end : g.end };
      }
      case 'tnote': {
        const g = readGroup(s, end); if (!g) break;
        return { html: `<sup>${renderInline(ctx, g.content)}</sup>`, end: g.end };
      }
      case 'textcolor': {
        const o = readOptional(s, end); if (o) end = o.end;
        const col = readGroup(s, end); const txt = col && readArg(s, col.end);
        if (!txt) break;
        // The colour travels as a variable so the page can adapt it to a dark
        // theme without losing what the author wrote.
        return { html: `<span class="latex-color" style="--author-color:${inkColor(col.content, o && o.content)}">${renderInline(ctx, txt.content)}</span>`, end: txt.end };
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
        const w = cssWidth(a.content), h = cssWidth(b.content), up = o ? signedWidth(o.content) : '';
        if (!parseFloat(w) || !parseFloat(h) || /%/.test(h)) return { html: '', end: b.end }; // a strut
        return { html: `<span class="latex-rulebox" style="width:${w};height:${h}${up ? `;vertical-align:${up}` : ''}"></span>`, end: b.end };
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
      case 'raisebox': case 'parbox': case 'makebox': case 'framebox': case 'rotatebox': case 'scalebox': case 'reflectbox': {
        const opts = [];
        const options = () => { for (let o; (o = readOptional(s, end));) { opts.push(o.content.trim()); end = o.end; } };
        options();
        let dim = '';
        if (/^(?:raise|par|rotate|scale)box$/.test(name)) { const g = readGroup(s, end); if (!g) break; dim = g.content.trim(); end = g.end; }
        options();
        const g = readGroup(s, end); if (!g) return { html: '', end };
        const inner = renderInline(ctx, g.content);
        return { html: boxed(name, dim, opts, inner), end: g.end };
      }
      case 'marginpar': case 'marginnote': {
        const o = readOptional(s, end), g = readGroup(s, o ? o.end : end); if (!g) break;
        return { html: `<span class="latex-marginpar">${renderInline(ctx, g.content)}</span>`, end: g.end };
      }
      case 'footnotemark': {
        const o = readOptional(s, end);
        const mark = footMark(ctx, o ? o.content : null, true);
        return { html: `<sup class="latex-fn-ref"><a href="#${ctx.uid}-fn${REF}@fn:${mark}${REF}">${esc(mark)}</a></sup>`, end: o ? o.end : end };
      }
      case 'footnotetext': case 'blfootnote': {
        const o = readOptional(s, end);
        const a = readGroup(s, o ? o.end : end); if (!a) break;
        ctx.footnotes.push({ html: renderInline(ctx, a.content), mark: name === 'blfootnote' ? '' : footMark(ctx, o ? o.content : null, false) });
        return { html: `<span id="${ctx.uid}-fnref${ctx.footnotes.length}"></span>`, end: a.end };
      }
      case 'IEEEPARstart': case 'lettrine': {
        const o = readOptional(s, end);
        const a = readGroup(s, o ? o.end : end), b = a && readGroup(s, a.end); if (!b) break;
        // A large letter, two lines deep. IEEE's hangs 1.1 lines down and is
        // bold with capitals behind it; compsoc and lettrine have small caps.
        const ieee = name === 'IEEEPARstart', soc = !ieee || /\\documentclass\s*\[[^\]]*compsoc/.test(hx.printing || '');
        const n = ieee ? 2 : Math.max(1, Math.min(9, +(/lines\s*=\s*(\d+)/.exec(o ? o.content : '') || [0, 2])[1]));
        const word = b.content.trim() ? `<span ${soc ? 'class="latex-sc"' : 'style="text-transform:uppercase"'}>${renderInline(ctx, b.content)}</span>` : '';
        return { html: `<span class="latex-drop${soc ? '' : ' bold'}${ieee ? '' : ' lettrine'}" style="--n:${n};--d:${ieee ? 1.1 : n - 1}"><span>${renderInline(ctx, a.content)}</span></span>${word}`, end: b.end };
      }
      case 'texorpdfstring': {
        const a = readGroup(s, end), b = a && readGroup(s, a.end); if (!b) break;
        return { html: renderInline(ctx, a.content), end: b.end };
      }
      case 'captionof': {
        const t = readGroup(s, end), o = t && readOptional(s, t.end), c = t && readGroup(s, o ? o.end : t.end); if (!c) break;
        const kind = ctx.counters[t.content.trim()] != null ? t.content.trim() : 'figure';
        step(ctx, kind);
        const n = theOf(ctx, kind);
        ctx.currentRef = { num: n, type: kind };
        return { html: `<span class="latex-caption${capClasses(ctx, kind, c.content)}"><span class="latex-cap-label">${capLabel(ctx, kind, n)}</span> ${renderInline(ctx, c.content)}</span>`, end: c.end };
      }
      case 'colorbox': {
        const o = readOptional(s, end), col = readGroup(s, o ? o.end : end); const txt = col && readArg(s, col.end);
        if (!txt) break;
        return { html: `<span class="latex-colorbox" style="background:${safeColor(col.content, o && o.content)}">${renderInline(ctx, txt.content)}</span>`, end: txt.end };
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
        const mark = footMark(ctx, o ? o.content : null, true);
        const was = ctx.currentRef;
        ctx.currentRef = { num: mark, type: 'footnote' };
        const words = renderInline(ctx, a.content);
        ctx.currentRef = was;
        ctx.footnotes.push({ html: words, mark });
        const n = ctx.footnotes.length;
        return { html: `<sup class="latex-fn-ref" id="${ctx.uid}-fnref${n}"><a href="#${ctx.uid}-fn${n}">${esc(mark)}</a></sup>`, end: a.end };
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
      case 'ref': case 'eqref': case 'autoref': case 'cref': case 'Cref': case 'pageref': case 'nameref': case 'footref': case 'labelcref': case 'vref': case 'Autoref': case 'thref': case 'subref': case 'ref*': case 'subref*': case 'autoref*': case 'cref*': case 'Cref*': case 'nameref*': case 'pageref*': case 'vref*': case 'namecref': case 'nameCref': case 'labelcref*': case 'fullref': {
        const a = readGroup(s, end); if (!a) break;
        if (/^(?:autoref|cref|Cref|vref|Autoref|thref)\*?$/.test(name)) return { html: `${REF}@${/^[aA]uto|^thref|^vref/.test(name) ? 'auto' : name.replace('*', '')}:${a.content.trim()}${REF}`, end: a.end };
        const keys = a.content.split(',').map(k => k.trim()).filter(Boolean);
        const html = keys.map(key => {
          const link = `<a class="latex-ref" href="#${esc(ctx.uid + '-' + key)}">${REF}${key}${REF}</a>`;
          if (name === 'eqref') return `(${link})`;
          if (/^(?:nameref|subref)/.test(name)) return `<a class="latex-ref" href="#${esc(ctx.uid + '-' + key)}">${REF}@${name.startsWith('n') ? 'name' : 'sub'}:${key}${REF}</a>`;
          return link;
        }).join(', ');
        return { html, end: a.end };
      }
      case 'yrcite': case 'citeyear*': case 'citeauthoryear': case 'smartcite': case 'cites': case 'onlinecite': case 'cite': case 'citep': case 'citet': case 'parencite': case 'textcite': case 'autocite':
      case 'citealp': case 'citealt': case 'citeauthor': case 'citeyear': case 'citeyearpar':
      case 'Citet': case 'Citep': case 'Citealp': case 'Citealt': case 'Citeauthor':
      case 'citealp*': case 'citealt*': case 'citeauthor*': case 'citenum': case 'supercite': case 'footcite': case 'fullcite': case 'shortcite': case 'citeA': case 'Cite': case 'cite*': case 'citep*': case 'citet*': case 'Citet*': case 'Citep*': {
        const o = readOptional(s, end); if (o) end = o.end;
        const o2 = readOptional(s, end); if (o2) end = o2.end;
        const a = readGroup(s, end); if (!a) break;
        const keys = a.content.split(',').map(k => k.trim()).filter(Boolean);
        const href = (k) => esc(ctx.uid + '-bib-' + k);
        const post = (o2 || o) && (o2 || o).content.trim() ? renderInline(ctx, (o2 || o).content) : '';
        const star = name.endsWith('*'), base = name.replace(/\*$/, '').toLowerCase(), how = ctx.citing;
        const kind = { yrcite: 'citeyear', citea: 'citep', smartcite: 'citep', cites: 'citep', parencite: 'citep', autocite: 'citep', footcite: 'citep', textcite: 'citet', shortcite: 'citeyearpar', cite: how.short ? 'citep' : 'citet' }[base] || base;
        const names = (k) => renderInline(ctx, star && ctx.bibNames[k].long || ctx.bibNames[k].short), yearOf = (k) => renderInline(ctx, ctx.bibNames[k].year);
        // natbib author-year, when every key has a label like Vaswani et~al.(2017).
        if (keys.length && keys.every(k => ctx.bibAY[k])) {
          const pre = o2 && o.content.trim() ? renderInline(ctx, o.content) + ' ' : '', { open, close } = how;
          const L = (k, inner) => `<a class="latex-cite-link" href="#${href(k)}">${inner}</a>`;
          const N = post ? ', ' + post : '', sep = how.sep + ' ', ay = how.aysep + ' ';
          if (how.sort) keys.sort((x, y) => ctx.bib[x] - ctx.bib[y]);
          // Works of the same authors in a row share the names: 2020a,b; 2020, 2021.
          const groups = [];
          for (const k of keys) {
            const g = groups[groups.length - 1];
            if (g && ctx.bibNames[g[0]].short === ctx.bibNames[k].short && how.mode !== 'named') g.push(k); else groups.push([k]);
          }
          const years = (g) => g.map((k, n) => {
            const plain = (x) => ctx.bibNames[x].year.replace(/\\natexlab|[{}\s]/g, ''), y = plain(k), was = n ? plain(g[n - 1]) : '', same = n && /^\d{4}[a-z]$/.test(y) && was.slice(0, 4) === y.slice(0, 4);
            return (n ? how.yysep + (same ? '' : ' ') : '') + L(k, same ? y.slice(4) : yearOf(k));
          }).join('');
          const both = (g, between) => (g.length > 1 ? `${L(g[0], names(g[0]))}${between}${years(g)}` : L(g[0], `${names(g[0])}${between}${yearOf(g[0])}`));
          const last = groups.length - 1;
          let html;
          if (kind === 'citet') html = groups.map((g, n) => (g.length > 1 ? `${L(g[0], names(g[0]))} ${open}${years(g)}${n === last ? N : ''}${close}` : L(g[0], `${names(g[0])} ${open}${n === last && pre}${yearOf(g[0])}${n === last ? N : ''}${close}`.replace('false', '')))).join(sep);
          else if (kind === 'citep') html = `${open}${pre}${groups.map(g => both(g, ay)).join(sep)}${N}${close}`;
          else if (kind === 'citealp') html = `${pre}${groups.map(g => both(g, ay)).join(sep)}${N}`;
          else if (kind === 'citealt') html = `${pre}${groups.map(g => both(g, ' ')).join(sep)}${N}`;
          else if (kind === 'citeauthor') html = keys.map(k => L(k, names(k))).join(sep);
          else if (kind === 'citeyear') html = keys.map(k => L(k, yearOf(k))).join(sep);
          else html = `${open}${pre}${keys.map(k => L(k, yearOf(k))).join(sep)}${N}${close}`; // citeyearpar
          return { html: `<span class="latex-cite latex-cite-ay">${html}</span>`, end: a.end };
        }
        const link = (k) => `<a class="latex-cite-link" href="#${href(k)}">${ctx.bibText[k] ? renderInline(ctx, ctx.bibText[k]) : ctx.bib[k] || esc(k)}</a>`;
        const note = post ? ', ' + post : '', before = o2 && how.nat && o.content.trim() ? renderInline(ctx, o.content) + ' ' : '';
        const known = how.sort ? keys.filter(k => ctx.bib[k]).sort((x, y) => ctx.bib[x] - ctx.bib[y]).concat(keys.filter(k => !ctx.bib[k])) : keys;
        // Three numbers in a row or more are a range.
        const parts = [];
        for (let i = 0; i < known.length;) {
          let j = i;
          while (how.compress && !ctx.bibText[known[j]] && ctx.bib[known[j + 1]] === ctx.bib[known[j]] + 1) j++;
          if (j - i > 1) { parts.push([link(known[i]), link(known[j])]); i = j + 1; } else parts.push([link(known[i++])]);
        }
        // \citet and its kind name the authors in numbered papers too.
        const named = keys.length && keys.every(k => ctx.bibNames[k]), number = (k) => `${how.open}${link(k)}${how.close}`;
        if (named && (base === 'citet' || base === 'textcite')) return { html: `<span class="latex-cite">${keys.map((k, n) => `${names(k)} ${n === keys.length - 1 && note ? number(k).replace(/([^>])$/, `${note}$1`) : number(k)}`).join(', ')}</span>`, end: a.end };
        if (named && /^citeauthor$/.test(base)) return { html: `<span class="latex-cite">${keys.map(names).join(', ')}</span>`, end: a.end };
        if (named && /^citeyear(?:par)?$/.test(base)) return { html: `<span class="latex-cite">${base === 'citeyear' ? '' : how.open}${keys.map(yearOf).join(', ')}${base === 'citeyear' ? '' : how.close}</span>`, end: a.end };
        if (/^cite(?:alp|alt|num)$/.test(base)) return { html: `<span class="latex-cite">${parts.map(p => p.join('–')).join(', ')}${note}</span>`, end: a.end };
        const html = how.apart ? parts.map((p, i) => p.map((x, k) => `[${x}${note && i === parts.length - 1 && k === p.length - 1 ? note : ''}]`).join('–')).join(', ')
          : `${how.mode === 'numbers' ? how.open : '['}${before}${parts.map(p => p.join('–')).join(', ')}${note}${how.mode === 'numbers' ? how.close : ']'}`;
        return { html: `<span class="latex-cite">${html}</span>`, end: a.end };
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
        if (body.length + a.content.length < 1e5) body = body.split('#' + k).join(a.content);
        end = a.end;
      }
      if (ctx.nested > 60 || (ctx.ran = (ctx.ran || 0) + 1) > 20000) return { html: '', end }; // it calls itself
      ctx.nested = (ctx.nested || 0) + 1;
      try { return { html: renderInline(ctx, body), end }; } finally { ctx.nested--; }
    }

    if (/^hspace\*?$/.test(name)) { const a = readGroup(s, end); if (a && /^\s*\\(?:fill|stretch)(?![a-zA-Z])/.test(a.content)) return { html: ' '+SYMBOLS.hfill.trim(), end: a.end };
      const w = a && skipOf(a.content);
      if (w) return { html: `<span class="latex-skip" style="${/^(?:calc\()?-/.test(w) ? `margin-left:${w}` : `width:${w}`}"></span>`, end: a.end };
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

  // The mark of a footnote: the next one, or the one asked for by number.
  function footMark(ctx, given, next) {
    if (given && /^\s*\d+\s*$/.test(given)) {
      const was = ctx.counters.footnote;
      ctx.counters.footnote = +given;
      const mark = theOf(ctx, 'footnote');
      ctx.counters.footnote = was;
      return mark;
    }
    if (given) return plainText(ctx, given);
    if (next) step(ctx, 'footnote');
    return theOf(ctx, 'footnote');
  }

  function unescapeUrl(u) {
    return u.trim().replace(/\\([#%&_~$])/g, '$1');
  }

  let userColors = {};
  const safeColor = (c, model) => hx.packages.colour(c, model, userColors);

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
      const own = part && width && /keepaspectratio(?!\s*=\s*false)/.test(opts); // at most so high, and so wide
      if (part) style.push(`${own ? 'max-' : ''}height:${Math.round(parseFloat(part[1] || '1') * { textheight: 9, textwidth: 6.5 }[part[2]] * 100 || parseFloat(part[1] || '1') * 330) / 100}in`);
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

  const MONTHS = ' January February March April May June July August September October November December'.split(' ');
  const JOURNALS = { TOG: 'ACM Trans. Graph.', TOIS: 'ACM Trans. Inf. Syst.', TKDD: 'ACM Trans. Knowl. Discov. Data.', TIST: 'ACM Trans. Intell. Syst. Technol.', TOMM: 'ACM Trans. Multimedia Comput. Commun. Appl.', TOCHI: 'ACM Trans. Comput.-Hum. Interact.', CSUR: 'ACM Comput. Surv.', JACM: 'J. ACM', TODS: 'ACM Trans. Datab. Syst.', TOSEM: 'ACM Trans. Softw. Eng. Methodol.', TOPLAS: 'ACM Trans. Program. Lang. Syst.', TOCS: 'ACM Trans. Comput. Syst.', TALLIP: 'ACM Trans. Asian Low-Resour. Lang. Inf. Process.', TWEB: 'ACM Trans. Web', TORS: 'ACM Trans. Recomm. Syst.', TELO: 'ACM Trans. Evol. Learn. Optim.', PACMHCI: 'Proc. ACM Hum.-Comput. Interact.', IMWUT: 'Proc. ACM Interact. Mob. Wearable Ubiquitous Technol.', PACMMOD: 'Proc. ACM Manag. Data', PACMPL: 'Proc. ACM Program. Lang.', PACMSE: 'Proc. ACM Softw. Eng.' };
  // A title or a name without its notes.
  const bare = (t) => t.replace(/\\(?:footnote|thanks|titlenote|authornote|authornotemark|footnotemark|orcidlink|textsuperscript|vspace|includegraphics)(?![a-zA-Z])\*?\s*(?:\[[^\]]*\])?\s*(?:\{(?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*\})?/g, '').replace(/\\\\\s*(?:\[[^\]]*\])?/g, ' ').replace(/\s+/g, ' ').trim();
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
    // \onecolumn and \twocolumn: before any text they say how the paper is
    // set; later on they start a new page that is set in the other way.
    const body = Math.max(0, m.indexOf('\\begin{document}')), TEXT = /\\(?:maketitle|(?:sub)*section|chapter|title)(?![a-zA-Z])|\\begin\s*\{(?!document)|[a-z]{3,} [a-z]{3,} [a-z]{3,}/;
    let started = false;
    const switches = []; // [where, two columns from here on]
    each(/\\(twocolumn|onecolumn)(?![a-zA-Z])/g, (x) => {
      const to = x[1] === 'twocolumn' && !info.beamer;
      let turn = '';
      started = started || (x.index > body && TEXT.test(m.slice(body, x.index)));
      if (started && !info.beamer) {
        turn = `\\hxcolumns{${to ? 2 : 1}} `;
        // One column so far, and now two: the start has to say so.
        if (to && !info.twocolumn) { const at = body && m.indexOf('}', body) + 1; edit(at, at, '\\hxcolumns{1} '); switches.unshift([0, false]); }
        switches.push([x.index, to]);
      }
      info.twocolumn = started ? info.twocolumn || to : to;
      // \twocolumn[…] sets its argument across both columns: keep what is in
      // it, drop the brackets.
      const b = bracket(m, src, x.index + x[0].length, '[', ']');
      if (b) {
        const open = src.indexOf('[', x.index + x[0].length);
        // One-column papers have no columns to span.
        const span = info.twocolumn && x[1] === 'twocolumn';
        edit(x.index, open + 1, turn + (span ? mark('SPAN') + ' ' : ''));
        edit(b.end - 1, b.end, span ? ' ' + mark('SPANEND') : '');
      } else edit(x.index, x.index + x[0].length, turn);
    });
    const inOne = (at) => { const s = switches.filter(([from]) => from <= at).pop(); return !!s && !s[1]; };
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
    each(/\\vskip\s*(-?[\d.]+\s*(?:pt|in|cm|mm|em|ex|bp|pc|sp))(?:\s*(?:plus|minus)\s*-?[\d.]+\s*(?:pt|in|cm|mm|em|ex|fil+))*/g,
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
        if (inOne(x.index)) return;
        const from = x.index + x[0].indexOf(x[2], x[1].length + 8);
        // Inside a minipage or subfigure \textwidth is that box's own width.
        const inner = [];
        const boxes = /\\(begin|end)\{(?:minipage|subfigure|subtable)\}(?:\s*\[[^\]]*\])*(?:\s*\{[^{}]*\})?/g;
        for (let b, depth = 0, at = 0; (b = boxes.exec(x[2]));) {
          if (b[1] === 'begin') { if (!depth++) at = b.index + b[0].length; }
          else if (depth && !--depth) inner.push([at, b.index]);
        }
        const widths = /(\bwidth\s*=\s*|\\resizebox\*?\s*\{\s*|\\begin\{(?:minipage|subfigure|subtable)\}(?:\s*\[[^\]]*\])*\s*\{\s*)([\d.]*)\s*\\textwidth/g;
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

    // An edit inside of another one is void: what it would change is gone.
    edits.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
    let from = -1, to = -1;
    for (let i = 0; i < edits.length; i++) {
      const [a, b] = edits[i];
      if (a < to && b <= to && (a > from || a < b)) edits.splice(i--, 1); else if (b > to) [from, to] = [a, b];
    }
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
    const affil = [], marks = []; // marks: acmart's notes to the title and the authors
    each(/\\(aistatstitle|aistatsauthor|aistatsaddress|runningtitle|runningauthor|cortext|titlenote|authornote|authornotemark|subtitle)(?![a-zA-Z])/g, (x) => {
      const o = bracket(m, src, x.index + x[0].length, '[', ']');
      const g = group(m, src, o ? o.end : x.index + x[0].length);
      if (g && /^aistats/.test(x[1])) {
        if (x[1] === 'aistatstitle') { if (!p.title) { p.title = g.text; p.at = x.index; } }
        else if (x[1] === 'aistatsauthor') p.author = p.author || g.text;
        else p.address = p.address || g.text;
      }
      if (/note/.test(x[1])) marks.push({ at: x.index, kind: x[1], text: g ? g.text : '', n: o ? +o.text || 1 : 1 });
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
    const speech = /\\documentclass[^\n{]*\{interspeech\}/i.test(m) && /\\author\s*(?:\[[^\]]*\])?\s*\{[^{}]*\}\s*\{/.test(m);
    if (speech) {
      const names = [], mails = [], args = (x) => { const o = bracket(m, src, x.index + x[0].length, '[', ']'), got = []; for (let i = o ? o.end : x.index + x[0].length, g; got.length < 3 && /^\s*\{/.test(m.slice(i, i + 40)) && (g = group(m, src, i)); i = got.end) { got.push(g.text.trim()); got.end = g.end; } got.o = o ? o.text : ''; return got; };
      each(/\\(author|affiliation|email|keywords)(?![a-zA-Z])/g, (x) => {
        const g = args(x); if (!g.length) return;
        const n = /affiliation\s*=\s*\{?([^{}]*)\}?/.exec(g.o);
        if (x[1] === 'author') names.push(`${g.join(' ')}${n ? `\\textsuperscript{${n[1]}}` : ''}`);
        else if (x[1] === 'affiliation') affil.push((/nocounter/.test(g.o) ? '' : `\\textsuperscript{${affil.length + 1}}`) + g.filter(Boolean).join(', '));
        else if (x[1] === 'email') mails.push(g[0]);
        else p.index = g[0];
        edit(x.index, g.end, '');
      });
      p.author = names.join(', ');
      if (mails.length) p.mail = mails.join(', ');
      if (p.index) each(/\\end\s*\{abstract\}/g, (x) => edit(x.index, x.index + x[0].length, `${x[0]}\\par\\noindent\\textbf{Index Terms}: ${p.index.replace(/\s*\n\s*/g, ' ')}\\par `));
    }
    p.affil = affil;
    const authors = []; // every \author, for ACM's one-per-author style
    const acm = p.acm = /\\documentclass[^\n{]*\{(?:acmart|sig-alternate)/.test(m);
    each(/\\(title|author|date|affiliations)(?![a-zA-Z])/g, (x) => {
      if (speech && x[1] === 'author') return;
      const g = arg(x); if (!g) return;
      const o = x[1] === 'author' && bracket(m, src, x.index + x[0].length, '[', ']');
      const mark = o && /^[\s\d,*†‡a-z]{1,12}$/.test(o.text) && /\\affil(?![a-zA-Z])/.test(m) ? `\\textsuperscript{${o.text.trim()}}` : '';
      const text = g.text.replace(/(^|[^\\])%[^\n]*(?:\n[ \t]*)?/g, '$1');
      p[x[1]] = text + mark;
      if (x[1] === 'author') authors.push({ at: x.index, name: text + mark, lines: [] });
      edit(x.index, g.end, '');
    });
    // ACM: \email, \affiliation{\institution{…}\city{…}…} and \orcid follow
    // the \author they belong to.
    if (!speech) each(/\\(email|affiliation|additionalaffiliation|orcid)(?![a-zA-Z])/g, (x) => {
      // Inside an \author or \institute it belongs to that text.
      if (edits.some(e => x.index >= e[0] && x.index < e[1])) return;
      const g = group(m, src, x.index + x[0].length); if (!g) return;
      const owner = authors.filter(a => a.at < x.index).pop();
      if (owner && x[1] !== 'orcid') {
        if (x[1] !== 'email') owner.placed = true;
        // acmart: the institution and the department on lines of their own,
        // then city, state and country together.
        const text = g.text.replace(/(^|[^\\])%[^\n]*/g, '$1'), own = [], place = [];
        text.replace(/\\(institution|department|city|state|country)\s*(?:\[[^\]]*\]\s*)?\{([^{}]*(?:\{[^{}]*\}[^{}]*)*)\}/g, (all, k, v) => { if (v.trim()) (/^[id]/.test(k) ? own : place).push(...(/^[id]/.test(k) ? v.split(/\\\\/) : [v]).map(t => t.trim()).filter(Boolean)); return ''; });
        if (x[1] === 'email') owner.lines.push(acm ? text.trim().replace(/(^|[^\\])_/g, '$1\\_') : `\\texttt{${text.trim()}}`);
        else if (own.length || place.length) owner.lines.push(...own, ...(place.length ? [place.join(', ')] : []));
        else owner.lines.push(text.trim());
      }
      edit(x.index, g.end, '');
    });
    if (acm) {
      const plainly = (t) => t.replace(/\\(?:titlenote|authornote|authornotemark)(?![a-zA-Z])\s*(?:\[[^\]]*\])?\s*(?:\{(?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*\})?/g, '').trim();
      if (p.title) p.title = plainly(p.title);
      authors.forEach(a => { a.name = plainly(a.name); });
      for (const { at, kind, text, n } of marks) {
        const owner = authors.filter(a => a.at < at).pop();
        if (kind === 'titlenote') { if (p.title) p.title += `\\thanks{${text}}`; } else if (owner) owner.name += kind === 'authornote' ? `\\thanks{${text}}` : `\\textsuperscript{${SYM[(n - 1) % SYM.length]}}`;
      }
      if (authors.length === 1) p.author = authors[0].name;
    }
    if (authors.length > 1 || authors.some(a => a.lines.length)) p.authors = authors;
    each(/\\begin\{CCSXML\}[\s\S]*?\\end\{CCSXML\}/g, (x) => edit(x.index, x.index + x[0].length, ''));
    // acmart prints the concepts under a heading: 500 bold, 300 italic.
    const concepts = [];
    each(/\\ccsdesc(?![a-zA-Z])/g, (x) => {
      const o = bracket(m, src, x.index + x[0].length, '[', ']'), g = group(m, src, o ? o.end : x.index + x[0].length); if (!g) return;
      const [area, ...rest] = g.text.replace(/\s*\n\s*/g, ' ').split('~'), weight = o ? +o.text : 100;
      const set = (t) => (weight >= 500 ? `\\textbf{${t}}` : weight >= 300 ? `\\textit{${t}}` : t), last = concepts[concepts.length - 1];
      const topic = rest.map(set).join(' $\\rightarrow$ ');
      if (last && last.area === area) last.topics.push(topic); else concepts.push({ area, topics: [topic], at: x.index, name: set(area) });
      if (concepts.length > 1 || concepts[0].topics.length > 1) edit(x.index, g.end, ''); else concepts.end = g.end;
    });
    if (concepts.length) edit(concepts[0].at, concepts.end, acm ? `\\section*{CCS Concepts}\\noindent ${concepts.map(c => `• ${c.name}${c.topics[0] ? ` $\\rightarrow$ ${c.topics.join('; ')}` : ''}`).join('; ')}.\\par` : '');
    each(/\\(acmBooktitle|acmConference|acmDOI|acmISBN|acmPrice|acmYear|copyrightyear|setcopyright|received|settopmatter|shortauthors)(?![a-zA-Z])\*?/g, (x) => {
      let i = x.index + x[0].length;
      for (let n = 0; n < 4; n++) {
        const o = bracket(m, src, i, '[', ']'); if (o) { i = o.end; continue; }
        const g = /^\s*\{/.test(m.slice(i, i + 40)) ? group(m, src, i) : null; if (g) { i = g.end; continue; }
        break;
      }
      edit(x.index, i, '');
    });
    if (!speech) each(/\\keywords(?![a-zA-Z])/g, (x) => {
      const g = group(m, src, x.index + x[0].length); if (!g) return;
      if (acm) { edit(x.index, g.end, `\\section*{Keywords}\\noindent ${g.text.replace(/\s*\n\s*/g, ' ')}\\par`); return; }
      edit(x.index, g.end, `\\par\\noindent\\textbf{Keywords:} ${g.text.replace(/\s*\n\s*/g, ' ')}\\par`);
    });
    if (acm) reference();
    // ACM Reference Format, under what stands before the text (\\@mkbibcitation).
    function reference() {
      const all = [...m.matchAll(/\\(?:documentclass|settopmatter)(?![a-zA-Z])[^{}]*(?:\{[^{}]*\})?/g)].map(x => x[0]).join(' ');
      const said = [...all.matchAll(/printacmref\s*(?:=\s*(\w+))?/g)].pop(), nonacm = /[[,]\s*nonacm\s*(?:=\s*true\s*)?[,\]]/.test(all);
      if (!/\{acmart\}/.test(all) || (said ? said[1] === 'false' : nonacm)) return;
      const get = (name) => {
        let last = null;
        each(new RegExp(`\\\\${name}(?![a-zA-Z])`, 'g'), (x) => {
          const o = bracket(m, src, x.index + x[0].length, '[', ']'), got = [o ? o.text : ''];
          for (let i = o ? o.end : x.index + x[0].length, g; got.length < 5 && /^\s*\{/.test(m.slice(i, i + 40)) && (g = group(m, src, i)); i = g.end) got.push(g.text.trim());
          last = got;
        });
        return last || [''];
      };
      const one = (name, or) => { const g = get(name); return g.length > 1 ? g[1] : or; };
      const conf = get('acmConference'), year = one('acmYear', String(new Date().getFullYear()));
      const [C, short, date, venue] = conf.length > 3 ? [conf[1], conf[0] || conf[1], conf[2], conf[3]] : ['ACM Conference', "Conference'17", 'July 2017', 'Washington, DC, USA'];
      const options = (/\\documentclass\s*\[([^\]]*)\]/.exec(m) || [0, ''])[1].split(',').map(o => o.trim());
      const journal = !options.some(o => /^(?:sig|acmengage)/.test(o)) && !(options.includes('manuscript') && conf.length > 3);
      const doi = one('acmDOI', '10.1145/nnnnnnn.nnnnnnn').replace(/^https?:\/\/(?:dx\.)?doi\.org\//, '').trim(), article = one('acmArticle', ''), pages = '\\hxpages ';
      const names = (authors.length ? authors.map(a => a.name) : [p.author || '']).map(n => bare(n)).filter(Boolean), sub = one('subtitle', '');
      const list = names.length < 3 ? names.join(' and ') : `${names.slice(0, -1).join(', ')}, and ${names[names.length - 1]}`;
      const title = bare(p.title || '') + (sub ? ': ' + bare(sub) : '');
      const where = nonacm ? '' : journal
        ? `\\textit{${JOURNALS[one('acmJournal', '').toUpperCase()] || one('acmJournal', '')}} ${one('acmVolume', '1')}, ${one('acmNumber', '1')}${article ? `, Article~${article}` : ''} (${MONTHS[+one('acmMonth', '1')] || 'January'} ${year})${pages}.`
        : `In \\textit{${one('acmBooktitle', `Proceedings of ${C}${short === C ? '' : ` (${short})`}, ${date}, ${venue}`)}}${/\.\s*$/.test(one('acmBooktitle', '')) ? '' : '.'} ACM, New York, NY, USA${article ? `, Article~${article}` : ''}${pages}.`;
      const text = `\\par\\vspace{9pt}\\noindent{\\small\\textbf{ACM Reference Format:}}\\par\\noindent{\\small ${list}. ${year}. ${title}. ${where}${doi ? ` \\url{https://doi.org/${doi}}` : ''}}\\par `.replace(/\s*\n\s*/g, ' ');
      // After the last of the abstract, the concepts and the keywords.
      let at = -1;
      each(/\\end\s*\{abstract\}|\\ccsdesc(?![a-zA-Z])|\\keywords(?![a-zA-Z])/g, (x) => {
        const o = /ccsdesc/.test(x[0]) ? bracket(m, src, x.index + x[0].length, '[', ']') : null, g = /end/.test(x[0]) ? null : group(m, src, o ? o.end : x.index + x[0].length);
        at = Math.max(at, g ? g.end : x.index + x[0].length);
      });
      if (at < 0) { const x = /\\maketitle(?![a-zA-Z])/.exec(m); if (!x) return; at = x.index + x[0].length; }
      const e = edits.find(e => e[1] === at && e[2].trim());
      if (e) e[2] = e[2].replace(/\n*$/, nl => text + nl); else edits.push([at, at, text]);
    }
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
      icml.corr.push(`${a.text.trim()} \\textless{}${b.text.trim()}\\textgreater{}`);
      edit(x.index, b.end, '');
    });
    // The rest of ICML's title-block commands carry nothing to show.
    each(/\\(icmltitlerunning|icmlkeywords|printAffiliationsAndNotice)(?![a-zA-Z])/g, (x) => {
      const g = group(m, src, x.index + x[0].length);
      edit(x.index, g ? g.end : x.index + x[0].length, '');
    });
    each(/\\(begin|end)\{icmlauthorlist\}/g, (x) => edit(x.index, x.index + x[0].length, ''));
    if (icml.authors.length) p.icml = icml;
    // IEEE's Computer Society: the abstract and the index terms belong to the
    // title, as wide as the page, with a line and a diamond under them.
    if (/\\documentclass[^\n{]*compsoc[^\n{]*\{IEEEtran/i.test(m)) each(/\\IEEEtitleabstractindextext(?=\s*\{)/g, (x) => {
      const g = group(m, src, x.index + x[0].length); if (!g || p.at >= 0) return;
      p.at = x.index;
      p.abstract = true;
      edit(x.index, src.indexOf('{', x.index) + 1, mark('SPAN'));
      edit(g.end - 1, g.end, `${mark('DIAMOND')}${mark('SPANEND')}`);
    });
    each(/\\maketitle(?![a-zA-Z])/g, (x) => {
      if (p.at < 0) {
        // ACM writes the abstract before \maketitle; the title still comes first.
        const doc = m.indexOf('\\begin{document}');
        const abs = m.indexOf('\\begin{abstract}', doc < 0 ? 0 : doc);
        p.at = abs >= 0 && abs < x.index ? abs : x.index;
        // Inside \twocolumn[…] TeX loses the notes of \thanks.
        p.boxed = /\\twocolumn\s*\[(?:(?!\\begin\{document\}|\][^{}]*\n)[^])*$/.test(m.slice(Math.max(0, x.index - 300), x.index));
      }
      edit(x.index, x.index + x[0].length, '');
    });
    each(/\\maketitlesupplementary(?![a-zA-Z])/g, (x) => edit(x.index, x.index + x[0].length,
      `\\newpage ${mark('SPAN')} \\begin{center}\\Large\\textbf{${(p.title || '').replace(/\\thanks\s*\{[^{}]*\}/g, '').replace(/\s*\n\s*/g, ' ')}}\\\\[0.5em]Supplementary Material\\\\[1em]\\end{center} ${mark('SPANEND')} `));
    if (/\\usepackage\s*\[[^\]]*\baccepted\b[^\]]*\]\s*\{tmlr\}/.test(m) && !/\\usepackage\s*\[[^\]]*\bpreprint\b[^\]]*\]\s*\{tmlr\}/.test(m)) { const r = /\\(?:def\s*\\openreview|(?:re)?newcommand\s*\*?\s*\{?\\openreview\}?)\s*(?=\{)/.exec(m), g = r && group(m, src, r.index + r[0].length); p.review = g ? g.text : ' '; }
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

  // The rows of a tabular: at each \\ of its own, with the space of \\[2pt].
  // An empty one is a line too, but not after the last \\.
  function rowsIn(t) {
    const rows = [], re = /\\(begin|end)\s*\{[^{}]*\}|\\\\\*?(?:[ \t]*\[([^\]]*)\])?|\\[^]|[{}]/g;
    let depth = 0, from = 0, skip = '';
    for (let x; (x = re.exec(t));) {
      if (x[1]) depth += x[1] === 'begin' ? 1 : -1; else if (x[0] === '{') depth++; else if (x[0] === '}') depth--;
      else if (/^\\\\/.test(x[0]) && depth <= 0) { rows.push({ text: t.slice(from, x.index).trim(), skip }); skip = x[2] || ''; from = re.lastIndex; }
    }
    const last = t.slice(from).trim();
    if (last || !rows.length) rows.push({ text: last, skip });
    return rows;
  }
  const apart = (skip) => { const k = /^\s*(-?[\d.]+)\s*(pt|bp|em|ex|cm|mm|in|pc)\s*$/.exec(skip); return k ? ` style="margin-top:${+k[1]}${k[2] === 'bp' ? 'pt' : k[2]}"` : ''; };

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

  const SYM = ['*', '†', '‡', '§', '¶', '‖'];
  function titleBlock(p, inline) {
    // JMLR's \name, \email and \addr, and IEEE's lists inside \thanks.
    const venue = hx.venueOf(hx.printing) || '', lined = /^(?:tmlr|jmlr)$/.test(venue);
    const plain = (t) => t && (lined ? t : t.replace(/\\email(?=\s*\{)/g, '\\texttt').replace(/\\(?:name|addr|email)(?![a-zA-Z{])/g, ' ')).replace(/\\(?:orcidlink\s*\{[^{}]*\}|orcidID\s*\{[^{}]*\}|hfil|break)(?![a-zA-Z])/g, ' ').replace(/\\IEEEcompsocitemizethanks(?![a-zA-Z])/g, '\\thanks');
    // As \maketitle does: a control space at the end of a line is a space, and
    // \footnotemark[1] is the first of the symbols. In front of \thanks both
    // marks are set in one place.
    const markOf = (n) => SYM[(n - 1) % SYM.length];
    const marks = (t) => t && t.replace(/(^|[^\\])((?:\\\\)*)\\(?=\s)/g, '$1$2 ')
      .replace(/\\footnotemark\s*\[(\d+)\](?!\s*\\thanks(?![a-zA-Z]))/g, (m, n) => `\\textsuperscript{${markOf(+n)}}`)
      .replace(/\\footnotemark\s*\[\d+\]/g, '');
    p = Object.assign({}, p, { author: marks(plain(p.author)), authors: p.authors && p.authors.map(a => Object.assign({}, a, { name: marks(plain(a.name)) })) });
    const notes = [], ieeeLook = /^ieee/.test(venue) || /\\IEEEcompsoc/.test(p.author || '');
    // \thanks{…} becomes a symbol, and its text a note under the authors.
    const thanks = (t) => {
      let out = '', i = 0;
      for (let k; (k = t.indexOf('\\thanks', i)) >= 0;) {
        const g = braced(t, k + 7 + (/^\s*/.exec(t.slice(k + 7))[0].length));
        if (!g) break;
        const items = g.text.split(/\\IEEEcompsocthanksitem(?![a-zA-Z])/);
        if (ieeeLook) { // without marks; or a list
          if (items[0].trim()) notes.push(inline(items[0].trim()));
          items.slice(1).forEach(t => notes.push(`<span class="hatex-dot">•</span>${inline(t.replace(/^\s*\[[^\]]*\]/, '').trim())}`));
          out += t.slice(i, k);
          i = g.end;
          continue;
        }
        const sym = SYM[notes.length % SYM.length];
        notes.push(`<span class="hatex-sym">${sym}</span>${inline(g.text)}`);
        out += t.slice(i, k) + `\\textsuperscript{${sym}}`;
        i = g.end;
      }
      return out + t.slice(i);
    };
    const sized = /^\s*\\(small|normalsize|large|Large|LARGE|huge|Huge)(?![a-zA-Z])/.exec(p.title || '');
    if (sized) p.title = p.title.slice(sized[0].length);
    const headline = thanks(p.title || ''); // its marks come first
    let authors = '', affils = '';
    if (p.icml) {
      const order = [];
      p.icml.authors.forEach(a => a.keys.forEach(k => { if (!p.icml.symbols[k] && !order.includes(k)) order.push(k); }));
      const used = new Set();
      authors = p.icml.authors.map(a => {
        const marks = a.keys.map(k => { if (p.icml.symbols[k]) { used.add(k); return p.icml.symbols[k]; } const n = order.indexOf(k); return n >= 0 ? String(n + 1) : ''; })
          .filter(Boolean).join(',');
        return `<span class="hatex-author-name">${inline(a.name)}</span>${marks ? `<sup>${marks}</sup>` : ''}`;
      }).join(' <span class="hatex-author-sep"></span>');
      authors = `<div class="hatex-authors hatex-authors-inline">${authors}</div>`;
      affils = order.map((k, n) => {
        const af = p.icml.affils.find(a => a.key === k);
        return af ? `<div><sup>${n + 1}</sup>${inline(af.text)}</div>` : '';
      }).join('');
      if (used.has('equal') || Object.keys(p.icml.symbols).some(k => used.has(k))) {
        Object.keys(p.icml.symbols).filter(k => used.has(k)).forEach(k =>
          notes.push(`<span class="hatex-sym">${p.icml.symbols[k]}</span>${k === 'equal' ? 'Equal contribution' : inline(k)}`));
      }
      if (p.icml.corr.length) notes.push('Correspondence to: ' + p.icml.corr.map(c => inline(c)).join(', ') + '.');
    } else if (p.authors && !p.acm && p.affil && p.affil.length && p.authors.every(a => !a.lines.length)) {
      // authblk: the names in one paragraph; UAI sets them apart.
      const names = p.authors.map(a => `<span class="hatex-author-name">${inline(thanks(a.name))}</span>`), k = names.length;
      authors = `<div class="hatex-authors${venue === 'uai' ? '' : ' hatex-authors-inline'}">${venue === 'uai' ? names.join('') : names.map((n, i) => n + (i < k - 2 ? ', ' : i === k - 2 ? (k > 2 ? ', and ' : ' and ') : '')).join('')}</div>`;
    } else if (p.authors) {
      // acmart: authors that share an affiliation share a box; one, two or
      // three boxes in a row, four in two rows.
      const boxes = [];
      p.authors.forEach(a => { const last = boxes[boxes.length - 1]; if (p.acm && last && !last.placed) { last.name += ' \\\\ ' + a.name; last.lines = [...last.lines, ...a.lines]; last.placed = a.placed; } else boxes.push(Object.assign({}, a)); });
      const row = boxes.length === 4 ? 2 : Math.min(3, boxes.length);
      authors = `<div class="hatex-authors${p.acm ? ` hatex-authors-grid" style="--hx-row:${row}` : ''}">` + boxes.map(a =>
        `<div class="hatex-author"><div class="hatex-author-name">${inline(thanks(a.name))}</div>` +
        (a.lines.length ? `<div class="hatex-author-affil">${a.lines.map(l => inline(l)).join('<br>')}</div>` : '') + '</div>').join('') + '</div>';
    } else if (p.author && /\\affiliations(?![a-zA-Z{])/.test(p.author)) {
      // IJCAI: \author{A \and B \affiliations … \emails …}
      const [names, rest] = p.author.split(/\\affiliations(?![a-zA-Z])/);
      const [aff, emails] = rest.split(/\\emails(?![a-zA-Z])/);
      authors = `<div class="hatex-authors hatex-authors-inline">${thanks(names).split(/\\(?:and|And|AND)(?![a-zA-Z])/).map(n => `<span class="hatex-author-name">${inline(n.trim())}</span>`).join('<span class="hatex-author-sep">, </span>')}</div>`;
      affils = aff.split(/\\\\(?:\s*\[[^\]]*\])?/).map(l => l.trim()).filter(Boolean).map(l => `<div>${inline(l)}</div>`).join('') +
        (emails && emails.trim() ? `<div>${inline(emails.trim())}</div>` : '');
    } else if (p.author && lined) {
      // \name, \addr and \email change the type from there on; \email also
      // goes to the right end of its line. \AND starts anew.
      const small = (t, how) => (t.trim() ? `<span class="${how}">${inline(t.trim())}</span>` : '');
      const people = thanks(p.author.replace(/\\orcidlink\s*\{[^{}]*\}/g, '') + (p.review ? ' \\\\ \\\\ \\hxreview{}' : '')).split(/\\AND(?![a-zA-Z])/);
      authors = people.map(t => {
        let how = 'hatex-au-name';
        return '<div class="hatex-authors hatex-authors-lines">' + rowsIn(t.trim()).map(r => {
          const parts = r.text.split(/\\(name|addr|email|hxreview)(?![a-zA-Z])/);
          let out = small(parts[0], how);
          for (let i = 1; i < parts.length; i += 2) {
            if (parts[i] === 'hxreview') { out += `<span class="hatex-au-plain">${inline(`\\textbf{Reviewed on OpenReview:} ${p.review}`)}</span>`; continue; }
            how = `hatex-au-${parts[i]}`;
            out += small(parts[i + 1], how) || (parts[i] === 'email' ? '' : '');
          }
          return `<div${apart(r.skip)}>${out || '&nbsp;'}</div>`;
        }).join('') + '</div>';
      }).join('');
    } else if (p.author) {
      // Each author is a tabular: its rows never break. \And puts the next one
      // beside it, \AND below.
      const table = (t) => rowsIn(t.trim()).map((r, i) => {
        const text = inline(r.text) || '&nbsp;';
        return i ? `<div${apart(r.skip)}>${text}</div>` : `<div class="hatex-author-name">${text}</div>`;
      });
      const box = (t) => { const [name, ...rest] = table(t); return `<div class="hatex-author">${name}${rest.length ? `<div class="hatex-author-affil">${rest.join('')}</div>` : ''}</div>`; };
      const side = /^(?:acl|aistats)$/.test(venue) ? /\\And(?![a-zA-Z])/ : /\\(?:and|And)(?![a-zA-Z])/;
      const lines = (t) => t.split(/\\AND(?![a-zA-Z])/).map(l => l.split(side).map(b => b.trim()).filter(Boolean)).filter(l => l.length);
      const said = thanks(ieee(p.author)).replace(/\\ANDD(?![a-zA-Z])/g, '\\AND');
      authors = lines(side.test('\\and') ? said : said.replace(/\s*\\and(?![a-zA-Z])\s*/g, ' \\textmd{and} ')).map(l => `<div class="hatex-authors">${l.map(box).join('')}</div>`).join('');
      // AISTATS: the addresses are a line of tables below the names.
      if (p.address) authors += lines(thanks(p.address)).map(l => `<div class="hatex-authors hatex-addresses">${l.map(b => `<div class="hatex-author"><div class="hatex-author-affil">${rowsIn(b).map(r => `<div${apart(r.skip)}>${inline(r.text) || '&nbsp;'}</div>`).join('')}</div></div>`).join('')}</div>`).join('');
      if (p.affiliations) affils = p.affiliations.split(/\\\\(?:\s*\[[^\]]*\])?/).map(l => l.trim()).filter(Boolean).map(l => `<div>${inline(l)}</div>`).join('');
    }
    if (p.affil && p.affil.length) affils += p.affil.map(a => `<div>${inline(plain(venue === 'uai' ? a.replace(/\s*\\\\\s*/g, ' , ') : a))}</div>`).join('');
    if (p.mail) affils += `<div class="hatex-mail">${inline(`\\texttt{${p.mail}}`)}</div>`;
    if (p.boxed) notes.length = 0;
    // \title{\LARGE \bf …}: a size of its own.
    const own = sized ? ` style="--hx-title:${{ small: 0.9, normalsize: 1, large: 1.2, Large: 1.4, LARGE: 1.7, huge: 2, Huge: 2.4 }[sized[1]]}"` : '';
    const title = p.title ? `<div class="hatex-title${sized ? ' sized' : ''}"${own} role="heading" aria-level="1">${inline(headline.trim().replace(/(?:\\\\(?:\s*\[[^\]]*\])?\s*)+$/, ''))}</div>` : '';
    // Without a \date LaTeX's own classes print today's, on a printed page only.
    // Those of a conference or a journal have no place for it.
    if (venue) p.date = '';
    const today = !p.icml && (p.date == null || /^\\today\s*$/.test(p.date.trim()));
    const date = today ? `<div class="hatex-date hatex-today">${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</div>` : p.date && p.date.trim() && !/^\\today\s*$/.test(p.date.trim()) ? `<div class="hatex-date">${inline(p.date)}</div>` : '';
    return `<div class="hatex-span hatex-titleblock${p.abstract ? ' with-abstract' : ''}">${title}${authors}` +
      (affils ? `<div class="hatex-affiliations">${affils}</div>` : '') + date +
      (notes.length ? `<div class="hatex-title-notes">${notes.map(n => `<div>${n}</div>`).join('')}</div>` : '') + '</div>';
  }

  // ── Papers: the bibliography from a .bbl or a .bib ──
  // \bibliography{…} (or biblatex's \printbibliography) is replaced by the
  // .bbl as given, or by what BibTeX makes of the .bib and the .bst. Without
  // a style it is a thebibliography with the entries the text cites: author-year labels for natbib's \citep/\citet
  // styles, numbers otherwise. It is set on one line, so the lines after it
  // keep their numbers.
  function prepareBibliography(src, m, info, edit, each, options) {
    const at = /\\(?:bibliography\s*\{[^}]*\}|printbibliography(?:\s*\[[^\]]*\])?)/.exec(m);
    if (!at) return;
    let bib = '';
    const put = () => { if (bib) edit(at.index, at.index + at[0].length, bib.replace(/\s*\n\s*/g, ' ').trim()); };
    if (options.bbl) {
      bib = listOf(options.bbl, options);
    } else if (hx.Bib) {
      const cites = [], cited = [];
      let all = false;
      each(/\\(?:no)?cite[a-zA-Z]*\*?\s*(?:\[[^\]]*\]\s*){0,2}\{([^}]*)\}/g, (x) => { cites.push([x.index, x[1]]); });
      // \IEEEtitleabstractindextext is set before the notes of the \author.
      const front = /\\IEEEtitleabstractindextext(?=\s*\{)/.exec(m), people = front && /\\author(?![a-zA-Z])/.exec(m);
      if (people && people.index < front.index) {
        const end = (group(m, src, front.index + front[0].length) || { end: front.index }).end;
        cites.forEach(c => { if (c[0] > people.index && c[0] < front.index) c[0] = end + c[0] / src.length; });
        cites.sort((a, b) => a[0] - b[0]);
      }
      for (const [, keys] of cites) keys.split(',').map(k => k.trim()).filter(Boolean).forEach(k => {
        if (k === '*') all = true; else if (!cited.includes(k)) cited.push(k);
      });
      const style = (/\\bibliographystyle\s*\{([^}]*)\}/.exec(m) || [])[1] || '';
      const program = options.bst || (options.bst === undefined && !/^\\print/.test(at[0]) ? hx.bstOf(style.trim()) : '');
      if (program && !/^\\print/.test(at[0])) {
        // As BibTeX does it; what it cannot do is done below.
        try { bib = listOf(hx.bibtex(program, options.bib, cited, { all }).bbl, options); } catch (e) { bib = ''; }
        if (/\\bibitem/.test(bib)) { put(); return; }
        bib = '';
      }
      const entries = hx.Bib.parse(String(options.bib));
      const byKey = new Map(entries.map(e => [e.key, e]));
      const keys = (all ? cited.concat(entries.map(e => e.key).filter(k => !cited.includes(k))) : cited).filter(k => byKey.has(k));
      const how = hx.citeStyle(hx.printing || src), aaai = hx.venueOf(hx.printing || src) === 'aaai';
      const numeric = how.mode ? how.mode === 'numbers' || (how.mode === 'authoryear' && how.nat && hx.numbersOnly(style.trim())) : /\\usepackage\s*(?:\[[^\]]*\])?\s*\{(?:cvpr|iccv|wacv)\}/.test(m) || !/\\cite[pt]\b|\\citeauthor\b|\\citealp\b/.test(m) ||
        /^(plain|unsrt|abbrv|alpha)$|^(ieee|IEEE|splncs|ACM-Reference-Format)/.test(style.trim());
      const last = (a) => a.replace(/[{}]/g, '').trim().split(/\s+/).pop() || '';
      const year = (e) => (e.fields.year || (e.fields.date || '').slice(0, 4) || '').replace(/[^\d]/g, '') || 'n.d.';
      const shortOf = (e) => {
        const a = hx.Bib.authorList(e.fields.author || e.fields.editor || '').map(last);
        return a.length === 0 ? (e.fields.title || e.key).split(/\s+/).slice(0, 3).join(' ') :
          a.length === 1 ? a[0] : a.length === 2 ? `${a[0]} and ${a[1]}` : aaai && a.length === 3 ? `${a[0]}, ${a[1]}, and ${a[2]}` : `${a[0]} et~al.`;
      };
      let list = keys.map(k => byKey.get(k));
      if (!numeric) list.sort((a, b) => shortOf(a).localeCompare(shortOf(b)) || year(a).localeCompare(year(b)));
      else if (!/unsrt|ieeetr|IEEEtran|IEEEbib|iclr|corlabbrvnat/.test(style) && !/sorting\s*=\s*none/.test(m)) {
        // "von Last First", as BibTeX sorts them.
        const name = (a) => {
          const t = a.replace(/[{}\\"'`^~.-]/g, '').trim();
          if (t.includes(',')) return t.replace(/\s*,\s*/g, ' ');
          const w = t.split(/\s+/), von = w.findIndex((x, i) => i > 0 && i < w.length - 1 && /^[a-z]/.test(x)), at = von > 0 ? von : w.length - 1;
          return [...w.slice(at), ...w.slice(0, at)].join(' ');
        };
        const key = (e) => [String(e.fields.author || e.fields.editor || e.fields.title || '').split(/\s+and\s+/i).map(name).join('  '), year(e), e.fields.title || ''].join('   ').toLowerCase();
        const keyed = new Map(list.map(e => [e, key(e)]));
        list.sort((a, b) => (keyed.get(a) < keyed.get(b) ? -1 : keyed.get(a) > keyed.get(b) ? 1 : 0));
      }
      const seen = {};
      list.forEach(e => { const t = shortOf(e) + '|' + year(e); seen[t] = (seen[t] || 0) + 1; });
      const n = {};
      const items = list.map(e => {
        const text = hx.Bib.entry(e, style);
        let label = '';
        if (!numeric || how.nat) {
          const t = shortOf(e) + '|' + year(e);
          const suffix = seen[t] > 1 ? String.fromCharCode(97 + (n[t] = (n[t] || 0) + 1) - 1) : '';
          label = `[${shortOf(e)}(${year(e)}${suffix})]`;
        }
        return `\\bibitem${label}{${e.key}} ${text}`;
      });
      if (items.length) bib = `\\begin{thebibliography}{${items.length}} ${items.join(' ')} \\end{thebibliography}`;
    }
    put();
  }
  // The entries of a .bbl. The definitions before the first are for BibTeX's
  // own page.
  function listOf(bbl, options) {
    const text = hx.expand(String(bbl), options).replace(/(^|[^\\])%[^\n]*/g, '$1');
    const list = /\\begin\{thebibliography\}\s*\{[^{}]*\}/.exec(text), first = text.indexOf('\\bibitem');
    return list && first > 0 ? list[0] + text.slice(first) : text;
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
        case 'DIAMOND': return '<div class="hatex-diamond"><span>✦</span></div>';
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
    if (!info.twocolumn) return html;
    const cols = (part) => (part.trim() ? `<div class="hatex-cols hatex-twocolumn"><div class="hatex-cols-flow">${part}</div></div>` : '');
    // What follows \onecolumn stands outside the columns.
    let out = '', two = true, depth = 0, from = 0;
    const TAG = /<div class="latex-break" data-break="page" data-columns="([12])"><\/div>|<(\/?)(?:div|section|figure|blockquote|ul|ol|li|table|details)\b[^>]*>/g;
    for (let t; (t = TAG.exec(html));) {
      if (!t[1]) { depth += t[2] ? -1 : 1; continue; }
      if (depth) continue;
      const part = html.slice(from, t.index);
      out += (two ? cols(part) : part) + t[0];
      two = t[1] === '2';
      from = t.index + t[0].length;
    }
    return out + (two ? cols(html.slice(from)) : html.slice(from));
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

  // An entry of a document's list, as BibTeX's own styles write it: all the
  // authors, a title in lower case but for what stands in braces, and where
  // it appeared. abbrv and its like shorten the first names.
  function entry(e, style) {
    const f = e.fields, all = (v) => (v || '').replace(/\s+/g, ' ').trim();
    const short = /abbrv|^ieee(?:tr|bib)?$|IEEEtran|splncs|siam|^acm/i.test(style || '');
    const list = authorList(all(f.author || f.editor)).map(a => (short ? abbreviate(a) : a));
    const others = /^others$/i.test(list[list.length - 1] || '') && list.pop();
    const people = others ? `${list.join(', ')}${list.length > 1 ? ',' : ''} et al` : list.length < 3 ? list.join(' and ') : `${list.slice(0, -1).join(', ')}, and ${list[list.length - 1]}`;
    const book = /^(?:book|proceedings|phdthesis|manual)$/i.test(e.type || '');
    const raw = all(f.title || 'Untitled').replace(/\.$/, '');
    const title = book ? `\\emph{${raw}}` : lower(raw);
    const year = (f.year || (f.date || '').slice(0, 4) || '').replace(/\D/g, ''), when = year ? `, ${year}` : '';
    const pages = all(f.pages).replace(/\s*[-–—]+\s*/g, '–'), arxiv = arxivIdOf(e);
    const pp = pages ? (/–|,/.test(pages) ? 'pages ' : 'page ') + pages : '';
    const journal = all(f.journal || f.journaltitle);
    let where;
    if (all(f.booktitle)) where = `In \\emph{${all(f.booktitle)}}${pp ? ', ' + pp : ''}${all(f.publisher) && !/^arxiv$/i.test(f.publisher) ? `. ${all(f.publisher).replace(/\.$/, '')}` : ''}${when}`;
    else if (journal) {
      const at = `${all(f.volume)}${f.number && !/arxiv/i.test(journal) ? `(${all(f.number)})` : ''}`;
      where = `\\emph{${journal}}${at ? ', ' + at : ''}${pages ? (at ? ':' + pages : ', ' + pp) : ''}${when}`;
    } else {
      const who = all(f.school || f.institution || (/^arxiv$/i.test(f.publisher || '') ? '' : f.publisher) || (arxiv ? `arXiv preprint arXiv:${arxiv}` : f.howpublished));
      where = who ? (/^arXiv/.test(who) ? `\\emph{${who}}` : who) + when : year;
    }
    return [people, title, where].filter(Boolean).map(x => x.replace(/\.$/, '')).join('. ') + '.';
  }
  // BibTeX's change.case$: the first letter and the one after a colon stay.
  function lower(t) {
    let depth = 0, out = '', keep = true;
    for (let i = 0; i < t.length; i++) {
      const c = t[i];
      if (c === '\\') { const cmd = /^\\(?:[a-zA-Z]+|[^])/.exec(t.slice(i))[0]; out += cmd; i += cmd.length - 1; continue; }
      if (c === '$') { const j = t.indexOf('$', i + 1); if (j > 0) { out += t.slice(i, j + 1); i = j; keep = false; continue; } }
      if (c === '{') depth++; else if (c === '}') depth--;
      out += depth || keep ? c : c.toLowerCase();
      if (/\S/.test(c) && c !== '{') keep = c === ':';
    }
    return out;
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

  hx.Bib = { parse, format, entry, key, lookup, isLookup, authorList };
})();

// ── src/bst.js ──
// BibTeX: a .bib and a .bst (the style's own program) → the .bbl.
//
// A port of bibtex.web's behaviour: the same reading of the .bib (@string,
// #, @preamble, crossref), the same stack language and built-in functions,
// the same sorting. Two things differ on purpose. Text is Unicode and not
// bytes, so "É" shortens to "É." and not to half a letter; and the output is
// not broken at column 79, which TeX does not see.
//
// hx.bibtex(bst, bib, keys, { all }) → { bbl, warnings }
(function () {
  'use strict';

  const WHITE = /\s/, ALPHA = /[A-Za-z\u0080-\uffff]/, UPPER = /[A-Z]/, LOWER = /[a-z]/;
  const white = (c) => c === ' ' || c === '\n' || (c !== undefined && WHITE.test(c) && c !== '\u00a0');
  const alpha = (c) => c !== undefined && ALPHA.test(c);
  const digit = (c) => c >= '0' && c <= '9';
  const lower = (s) => s.replace(/[A-Z]+/g, x => x.toLowerCase());
  const upper = (s) => s.replace(/[a-z]+/g, x => x.toUpperCase());
  const FOREIGN = new Set(['i', 'j', 'o', 'O', 'oe', 'OE', 'ae', 'AE', 'aa', 'AA', 'l', 'L', 'ss']);
  // The widths of cmr10 from the space to the tilde, as BibTeX has them.
  const WIDTHS = [278, 278, 500, 833, 500, 833, 778, 278, 389, 389, 500, 778, 278, 333, 278, 500, 500, 500, 500, 500, 500, 500, 500, 500, 500, 500, 278, 278, 278, 778, 472, 472, 778, 750, 708, 722, 764, 681, 653, 785, 750, 361, 514, 778, 625, 917, 750, 778, 681, 778, 736, 556, 722, 750, 750, 1028, 750, 750, 611, 278, 500, 278, 500, 278, 278, 500, 556, 444, 556, 444, 306, 500, 556, 278, 306, 528, 278, 833, 556, 500, 556, 528, 392, 394, 389, 556, 528, 722, 528, 528, 444, 500, 1000, 500, 500];
  const widthOf = (c) => WIDTHS[c.charCodeAt(0) - 32] || 0;
  const ENTRY_MAX = 500, GLOBAL_MAX = 200000, STEPS = 4e7;

  // ── The built-in functions on text ──
  // From the "{" of a special character ({\'e}) to after its "}".
  function pastSpecial(s, i) {
    let level = 1;
    for (i++; i < s.length && level > 0; i++) { if (s[i] === '}') level--; else if (s[i] === '{') level++; }
    return i;
  }

  function changeCase(s, how) {
    const conv = how === 'u' ? upper : lower;
    let out = '', level = 0, colon = false;
    for (let i = 0; i < s.length;) {
      const c = s[i], stays = how === 't' && (i === 0 || (colon && white(s[i - 1])));
      if (c === '{') {
        level++;
        if (level === 1 && i + 4 <= s.length && s[i + 1] === '\\' && !stays) {
          out += c; i++;
          while (i < s.length && level > 0) {
            let j = i + 1;
            while (alpha(s[j])) j++;
            const name = s.slice(i + 1, j);
            if (FOREIGN.has(name) && how === 'u' && /^(?:i|j|ss)$/.test(name)) { out += upper(name); while (white(s[j])) j++; }
            else if (FOREIGN.has(name) && name !== 'i' && name !== 'j' && name !== 'ss') out += '\\' + conv(name);
            else out += '\\' + name;
            i = j;
            while (i < s.length && level > 0 && s[i] !== '\\') { if (s[i] === '}') level--; else if (s[i] === '{') level++; i++; }
            out += conv(s.slice(j, i));
          }
          colon = false;
          continue;
        }
        colon = false; out += c;
      } else if (c === '}') { if (level > 0) level--; colon = false; out += c; }
      else if (level === 0) {
        out += stays ? c : conv(c);
        if (c === ':') colon = true; else if (!white(c)) colon = false;
      } else out += c;
      i++;
    }
    return out;
  }

  function purify(s) {
    let out = '', level = 0;
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (white(c) || c === '~' || c === '-') out += ' ';
      else if (alpha(c) || digit(c)) out += c;
      else if (c === '{') {
        level++;
        if (level === 1 && s[i + 1] === '\\') {
          i++;
          while (i < s.length && level > 0) {
            const x = ++i;
            while (alpha(s[i])) i++;
            const name = s.slice(x, i);
            if (FOREIGN.has(name)) out += /^(?:oe|ae|ss)$/i.test(name) ? name : name[0];
            for (; i < s.length && level > 0 && s[i] !== '\\'; i++) {
              if (alpha(s[i]) || digit(s[i])) out += s[i]; else if (s[i] === '}') level--; else if (s[i] === '{') level++;
            }
          }
          i--;
        }
      } else if (c === '}' && level > 0) level--;
    }
    return out;
  }

  // The letters of a text, where {\'e} is one and braces are none: how many
  // there are, or the index after the first n.
  function letters(s, n) {
    let count = 0, level = 0, i = 0;
    while (i < s.length && count < n) {
      const c = s[i++];
      if (c === '{') { level++; if (level === 1 && s[i] === '\\') { i = pastSpecial(s, i - 1); level = 0; count++; } }
      else if (c === '}') { if (level > 0) level--; } else count++;
    }
    return { count, at: i, level };
  }

  function width(s) {
    let sum = 0, level = 0;
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (c === '{') {
        level++;
        if (level === 1 && s[i + 1] === '\\') {
          i++;
          while (i < s.length && level > 0) {
            const x = ++i;
            while (alpha(s[i])) i++;
            if (i < s.length && i === x) i++;
            else { const name = s.slice(x, i); if (FOREIGN.has(name)) sum += { ss: 500, ae: 722, oe: 778, AE: 903, OE: 1014 }[name] || widthOf(name[0]); }
            while (white(s[i])) i++;
            for (; i < s.length && level > 0 && s[i] !== '\\'; i++) { if (s[i] === '}') level--; else if (s[i] === '{') level++; else sum += widthOf(s[i]); }
          }
          i--;
        } else sum += 500;
      } else if (c === '}') { if (level > 0) level--; sum += 500; } else sum += widthOf(c);
    }
    return sum;
  }

  // ── Names ──
  const namesIn = new Map();
  function names(list) {
    let out = namesIn.get(list);
    if (out) return out;
    out = [];
    let level = 0, from = 0;
    for (let i = 0; i < list.length; i++) {
      const c = list[i];
      if (c === '{') level++; else if (c === '}') { if (level > 0) level--; }
      else if (level === 0 && white(c) && /^and\s/i.test(list.substr(i + 1, 4))) { out.push(list.slice(from, i)); from = i + 4; i += 3; }
    }
    out.push(list.slice(from));
    if (namesIn.size > 400) namesIn.clear();
    namesIn.set(list, out);
    return out;
  }

  // Does the token begin in lower case ("van", "{\'e}lan")?
  function isVon(t) {
    for (let i = 0; i < t.length;) {
      if (UPPER.test(t[i])) return false;
      if (LOWER.test(t[i])) return true;
      if (t[i] !== '{') { i++; continue; }
      if (t[i + 1] === '\\') {
        const name = /^[A-Za-z]*/.exec(t.slice(i + 2))[0];
        if (FOREIGN.has(name)) return LOWER.test(name[0]);
        const rest = /[A-Za-z]/.exec(t.slice(i + 2 + name.length, pastSpecial(t, i)));
        return !!rest && LOWER.test(rest[0]);
      }
      i = pastSpecial(t, i);
    }
    return false;
  }

  function partsOf(name) {
    const s = name.trim().replace(/[\s,]+$/, '');
    const tok = [], sep = [], commas = [];
    let starting = true;
    for (let i = 0; i < s.length;) {
      const c = s[i];
      if (c === ',') { if (commas.length < 2) { commas.push(tok.length); sep[tok.length] = ','; } starting = true; i++; }
      else if (white(c)) { if (!starting) sep[tok.length] = ' '; starting = true; i++; }
      else if (c === '~' || c === '-') { if (!starting) sep[tok.length] = c; starting = true; i++; }
      else if (c === '}') i++;
      else {
        if (starting) tok.push('');
        starting = false;
        const j = c === '{' ? pastSpecial(s, i) : i + 1;
        tok[tok.length - 1] += s.slice(i, j); i = j;
      }
    }
    const n = tok.length, p = { tok, sep };
    let von = 0, vonEnd, first, firstEnd, last, jr;
    const lastOf = () => { vonEnd = last - 1; while (vonEnd > von && !isVon(tok[vonEnd - 1])) vonEnd--; if (vonEnd < von) vonEnd = von; };
    if (!commas.length) {
      first = 0; last = jr = n;
      while (von < last - 1 && !isVon(tok[von])) von++;
      if (von < last - 1) lastOf();
      else { while (von > 0 && sep[von] === '-') von--; vonEnd = von; }
      firstEnd = von;
    } else {
      last = commas[0]; jr = commas.length > 1 ? commas[1] : last;
      first = jr; firstEnd = n;
      lastOf();
    }
    p.f = [first, firstEnd]; p.v = [von, vonEnd]; p.l = [vonEnd, last]; p.j = [last, jr];
    return p;
  }

  // At least n characters; BibTeX counts the braces here.
  function enough(s, n) {
    let level = 0, count = 0;
    for (let i = 0; i < s.length && count < n; count++) {
      const c = s[i++];
      if (c === '{') { level++; if (level === 1 && s[i] === '\\') { i = pastSpecial(s, i - 1); level = 0; } }
      else if (c === '}') level--;
    }
    return count >= n;
  }

  const layouts = new Map(); // "{ff~}{vv~}{ll}" → its pieces
  function layoutOf(f) {
    let out = layouts.get(f);
    if (out) return out;
    out = [];
    for (let i = 0; i < f.length;) {
      if (f[i] === '}') { i++; continue; }
      if (f[i] !== '{') { out.push(f[i++]); continue; }
      const end = pastSpecial(f, i), s = f.slice(i + 1, end - 1);
      i = end;
      let level = 0, at = -1;
      for (let k = 0; k < s.length && at < 0; k++) { if (s[k] === '{') level++; else if (s[k] === '}') level--; else if (!level && /[A-Za-z]/.test(s[k])) at = k; }
      if (at < 0) { out.push({ before: s }); continue; }
      const which = s[at].toLowerCase(), full = (s[at + 1] || '').toLowerCase() === which;
      let k = at + (full ? 2 : 1), between = null;
      if (s[k] === '{') { const e = pastSpecial(s, k); between = s.slice(k + 1, e - 1); k = e; }
      out.push({ before: s.slice(0, at), which, full, between, after: s.slice(k) });
    }
    layouts.set(f, out);
    return out;
  }

  function initial(t) {
    for (let i = 0; i < t.length; i++) {
      if (alpha(t[i])) return String.fromCodePoint(t.codePointAt(i));
      if (t[i] === '{' && t[i + 1] === '\\') return t.slice(i, pastSpecial(t, i));
    }
    return '';
  }

  function formatName(list, n, f) {
    const all = names(list);
    if (n < 1 || n > all.length) return '';
    const p = partsOf(all[n - 1]);
    let out = '';
    for (const x of layoutOf(f)) {
      if (typeof x === 'string') { out += x; continue; }
      let s = x.before;
      if (x.which) {
        const part = p[x.which];
        if (!part || part[0] >= part[1]) continue;
        for (let k = part[0]; k < part[1];) {
          s += x.full ? p.tok[k] : initial(p.tok[k]);
          if (++k >= part[1]) break;
          if (x.between !== null) { s += x.between; continue; }
          if (!x.full) s += '.';
          const c = p.sep[k];
          s += c === '-' || c === '~' ? c : k === part[1] - 1 || !enough(s, 3) ? '~' : ' ';
        }
        s += x.after;
      }
      // A tie at the end is one only after something short, or when doubled.
      if (s.endsWith('~')) { s = s.slice(0, -1); if (!s.endsWith('~')) s += enough(s, 3) ? ' ' : '~'; }
      out += s;
    }
    return out;
  }

  // ── The style ──
  function tokens(text) {
    const out = [];
    const re = /%[^\n]*|\s+|"([^"\n]*)"|#([+-]?\d+)|'([^\s"#%'(){}]+)|([{}])|([^\s"#%'{}]+)|[^]/g;
    for (let m; (m = re.exec(text));) {
      if (m[1] !== undefined) out.push({ text: m[1] });
      else if (m[2] !== undefined) out.push({ number: +m[2] });
      else if (m[3] !== undefined) out.push({ quote: m[3].toLowerCase() });
      else if (m[4]) out.push(m[4]);
      else if (m[5]) out.push({ name: m[5].toLowerCase() });
    }
    return out;
  }

  // ── The database ──
  function readBib(text, bst, cites, all, warn) {
    const { fields, macros, types } = bst;
    const list = [], at = new Map(); // the entries wanted, and by key in lower case
    const add = (key, parent) => {
      const k = lower(key);
      let e = at.get(k);
      if (!e) { e = { key, fields: Object.create(null), type: null, asked: !parent, children: 0, strings: Object.create(null), numbers: Object.create(null) }; at.set(k, e); list.push(e); }
      return e;
    };
    for (const k of cites) add(k, false);
    let preamble = '', i = 0;
    const n = text.length;
    const space = () => { while (i < n && white(text[i])) i++; };
    const word = /[^\s"#%'(),={}]*/y, mark = /[{}"]/g;
    const ident = () => { word.lastIndex = i; const w = word.exec(text)[0]; i += w.length; return lower(w); };
    // {…}, "…", a number or a @string's name, joined by #; null: an error.
    const value = () => {
      let v = '';
      for (;;) {
        space();
        const c = text[i];
        if (c === '{' || c === '"') {
          const x = ++i;
          let level = 0;
          for (;; i++) {
            mark.lastIndex = i;
            const at = mark.exec(text), d = at && at[0];
            i = at ? at.index : n;
            if (!at) break;
            if (d === '{') level++;
            else if (d === '}') { if (level === 0) { if (c === '{') break; return null; } level--; }
            else if (d === '"' && c === '"' && level === 0) break;
          }
          if (i >= n) return null;
          v += text.slice(x, i++);
        } else if (c !== undefined && digit(c)) { const x = i; while (digit(text[i])) i++; v += text.slice(x, i); }
        else {
          const name = ident();
          if (!name) return null;
          if (name in macros) v += macros[name]; else warn(`string name "${name}" is undefined`);
        }
        space();
        if (text[i] !== '#') return v.replace(/\s+/g, ' ').trim();
        i++;
      }
    };
    while ((i = text.indexOf('@', i)) >= 0) {
      i++; space();
      const type = ident();
      if (type === 'comment' || !type) continue;
      space();
      const open = text[i];
      if (open !== '{' && open !== '(') { warn(`@${type}: a { or ( is missing`); continue; }
      const close = open === '{' ? '}' : ')';
      i++; space();
      if (type === 'preamble') { const v = value(); if (v !== null) { preamble += v; space(); if (text[i] === close) i++; } continue; }
      if (type === 'string') {
        const name = ident(); space();
        if (text[i] !== '=') { warn('@string without ='); continue; }
        i++;
        const v = value();
        if (v !== null && name) macros[name] = v;
        space(); if (text[i] === close) i++;
        continue;
      }
      const x = i;
      while (i < n && text[i] !== ',' && !white(text[i]) && !(open === '{' && text[i] === '}')) i++;
      const key = text.slice(x, i);
      const known = at.get(lower(key));
      let e = known || (all ? add(key, false) : null);
      if (e && e.type !== null) { warn(`repeated entry ${key}`); e = null; }
      if (e) { e.type = types.has(type) ? type : ''; if (!e.type) warn(`entry type for "${key}" isn't style-file defined`); }
      const skip = !e;
      if (skip) e = { fields: Object.create(null) };
      for (;;) {
        space();
        if (text[i] === close) { i++; break; }
        if (text[i] !== ',') { if (!skip) warn(`I was expecting a , or a ${close} in ${key}`); break; }
        i++; space();
        if (text[i] === close) { i++; break; }
        const name = ident(); space();
        if (!name || text[i] !== '=') { if (!skip) warn(`I was expecting an = in ${key}`); break; }
        i++;
        const v = value();
        if (v === null) { if (!skip) warn(`a field of ${key} does not end`); break; }
        if (skip || !fields.has(name) || name in e.fields) continue;
        e.fields[name] = v;
        if (name === 'crossref') {
          const had = at.has(lower(v)), p = add(v, true);
          p.children++; e.parent = p;
          if (had) e.fields[name] = p.key;
        }
      }
    }
    // What a child lacks its parent has.
    for (const e of list) if (e.parent && e.parent.type !== null) for (const f in e.parent.fields) if (!(f in e.fields)) e.fields[f] = e.parent.fields[f];
    const kept = list.filter(e => {
      if (e.type === null) { if (e.asked) warn(`I didn't find a database entry for "${e.key}"`); return false; }
      return e.asked || e.children >= 2;
    });
    const stays = new Set(kept);
    for (const e of kept) if (e.parent && !stays.has(e.parent)) delete e.fields.crossref;
    return { entries: kept, preamble };
  }

  // ── The program ──
  function bibtex(style, bib, cites, { all = false } = {}) {
    const warnings = [], warn = (w) => { if (warnings.length < 200) warnings.push(w); };
    const toks = tokens(String(style));
    const fns = new Map(), fields = new Set(['crossref']), macros = Object.create(null), types = new Set();
    const strings = Object.create(null), numbers = Object.create(null);
    const stack = [];
    let entry = null, entries = [], preamble = '', steps = 0;
    const out = [];
    const MISSING = { missing: true };

    const pop = () => { if (!stack.length) { warn('you can\'t pop an empty literal stack'); return MISSING; } return stack.pop(); };
    const text = () => { const v = pop(); if (typeof v === 'string') return v; if (v !== MISSING) warn('a string was expected'); return ''; };
    const int = () => { const v = pop(); return typeof v === 'number' ? v : (warn('an integer was expected'), 0); };
    const run = (f) => { if (++steps > STEPS) throw new Error('the bibliography style does not end'); f(); };
    const call = (v) => { if (typeof v === 'function') run(v); else warn('a function was expected'); };
    const push = (v) => { stack.push(v); };
    const words = {
      '>': () => { const b = int(), a = int(); push(a > b ? 1 : 0); },
      '<': () => { const b = int(), a = int(); push(a < b ? 1 : 0); },
      '=': () => { const b = pop(), a = pop(); push(a === b && a !== MISSING ? 1 : 0); },
      '+': () => { const b = int(), a = int(); push(a + b); },
      '-': () => { const b = int(), a = int(); push(a - b); },
      '*': () => { const b = text(), a = text(); push(a + b); },
      ':=': () => { const to = pop(), v = pop(); if (to && to.set) to.set(v); else warn('you can\'t assign to that'); },
      'add.period$': () => { const s = text(), c = s.replace(/\}+$/, '').slice(-1); push(!s || /[.?!]/.test(c) ? s : s + '.'); },
      'call.type$': () => { const f = fns.get(entry.type || 'default.type') || fns.get('default.type'); if (f) run(f); },
      'change.case$': () => { const how = text().toLowerCase(), s = text(); push(/^[tlu]$/.test(how) ? changeCase(s, how) : s); },
      'chr.to.int$': () => { push(text().charCodeAt(0) || 0); },
      'cite$': () => { push(entry.key); },
      'duplicate$': () => { const v = pop(); push(v); push(v); },
      'empty$': () => { const v = pop(); push(v === MISSING || (typeof v === 'string' && !v.trim()) ? 1 : 0); },
      'format.name$': () => { const f = text(), n = int(), s = text(); push(formatName(s, n, f)); },
      'if$': () => { const no = pop(), yes = pop(); call(int() > 0 ? yes : no); },
      'int.to.chr$': () => { push(String.fromCharCode(int())); },
      'int.to.str$': () => { push(String(int())); },
      'missing$': () => { push(pop() === MISSING ? 1 : 0); },
      'newline$': () => { out.push('\n'); },
      'num.names$': () => { const s = text(); push(s ? names(s).length : 0); },
      'pop$': () => { pop(); },
      'preamble$': () => { push(preamble); },
      'purify$': () => { push(purify(text())); },
      'quote$': () => { push('"'); },
      'skip$': () => {},
      'stack$': () => { stack.length = 0; },
      'substring$': () => {
        const len = int(), at = int(), s = text(), n = s.length;
        if (len <= 0 || at === 0 || at > n || at < -n) push('');
        else if (at > 0) push(s.substr(at - 1, len));
        else { const end = n + at + 1; push(s.slice(Math.max(0, end - len), end)); }
      },
      'swap$': () => { const b = pop(), a = pop(); push(b); push(a); },
      'text.length$': () => { push(letters(text(), Infinity).count); },
      'text.prefix$': () => { const n = int(), s = text(); if (n <= 0) { push(''); return; } const x = letters(s, n); push(s.slice(0, x.at) + '}'.repeat(x.level)); },
      'top$': () => { warn(String(pop())); },
      'type$': () => { push(entry.type); },
      'warning$': () => { warn(text()); },
      'while$': () => { const body = pop(), test = pop(); for (;;) { call(test); if (int() <= 0) break; call(body); } },
      'width$': () => { push(width(text())); },
      'write$': () => { out.push(text()); },
    };
    for (const name in words) fns.set(name, words[name]);
    const variable = (name, get, set) => { get.set = set; fns.set(name, get); };
    const number = (name, box) => { variable(name, () => push(box()[name] || 0), v => { box()[name] = typeof v === 'number' ? v : 0; }); };
    const string = (name, box, max) => { variable(name, () => push(box()[name] || ''), v => { box()[name] = typeof v === 'string' ? v.slice(0, max) : ''; }); };
    const ownStrings = () => entry.strings, ownNumbers = () => entry.numbers;
    string('sort.key$', ownStrings, ENTRY_MAX);
    fns.set('entry.max$', () => push(ENTRY_MAX)); fns.set('global.max$', () => push(GLOBAL_MAX));
    const field = (name) => { fields.add(name); fns.set(name, () => { const v = entry.fields[name]; push(v === undefined ? MISSING : v); }); };
    field('crossref');

    let p = 0;
    const group = () => { const list = []; if (toks[p] !== '{') return list; for (p++; p < toks.length && toks[p] !== '}'; p++) if (toks[p].name) list.push(toks[p].name); p++; return list; };
    // From after a "{" to its "}": one function.
    const body = () => {
      const code = [];
      for (; p < toks.length && toks[p] !== '}'; p++) {
        const t = toks[p];
        if (t === '{') { p++; const f = body(); code.push(() => { stack.push(f); }); }
        else if (t.text !== undefined) code.push(() => { stack.push(t.text); });
        else if (t.number !== undefined) code.push(() => { stack.push(t.number); });
        else {
          const name = t.name || t.quote, f = fns.get(name);
          if (!f) { warn(`${name} is an unknown function`); continue; }
          code.push(t.quote ? () => { stack.push(f); } : f);
        }
      }
      if (code.length === 1) return code[0].set ? () => code[0]() : code[0];
      return () => { if ((steps += code.length) > STEPS) throw new Error('the bibliography style does not end'); for (let i = 0; i < code.length; i++) code[i](); };
    };
    const one = () => { const f = fns.get(group()[0]); return f || (() => {}); };
    while (p < toks.length) {
      const t = toks[p++], command = t.name;
      if (command === 'entry') { group().forEach(field); group().forEach(x => number(x, ownNumbers)); group().forEach(x => string(x, ownStrings, ENTRY_MAX)); }
      else if (command === 'integers') group().forEach(x => number(x, () => numbers));
      else if (command === 'strings') group().forEach(x => string(x, () => strings, GLOBAL_MAX));
      else if (command === 'function') { const name = group()[0]; if (toks[p] === '{') { p++; const f = body(); p++; fns.set(name, f); types.add(name); } }
      else if (command === 'macro') { const name = group()[0]; if (toks[p] === '{') { p++; if (toks[p].text !== undefined) macros[name] = toks[p].text; while (p < toks.length && toks[p] !== '}') p++; p++; } }
      else if (command === 'read') { const db = readBib(String(bib), { fields, macros, types }, cites, all, warn); entries = db.entries; preamble = db.preamble; }
      else if (command === 'execute') run(one());
      else if (command === 'iterate' || command === 'reverse') {
        const f = one();
        for (const e of command === 'reverse' ? entries.slice().reverse() : entries) { entry = e; run(f); if (stack.length) { stack.length = 0; warn(`the literal stack isn't empty for entry ${e.key}`); } }
        entry = null;
      } else if (command === 'sort') {
        const key = (e) => e.strings['sort.key$'] || '';
        entries.sort((a, b) => (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0));
      }
    }
    return { bbl: out.join(''), warnings };
  }

  // An editor asks for the same list again with every key that is pressed.
  let last = null;
  hx.bibtex = (style, bib, cites, { all = false } = {}) => {
    const id = cites.join('\n');
    if (last && last.all === all && last.id === id && last.style === style && last.bib === bib) return last.made;
    const made = bibtex(style, bib, cites, { all });
    last = { all, id, style, bib, made };
    return made;
  };
})();

// ── src/styles.js ──
// Built by scripts/bst.py: BibTeX's styles as TeX Live has them, for papers that
// name one and do not bring it. Each holds its own copyright notice: plain,
// abbrv, unsrt, alpha, acm, siam, ieeetr and apalike may be copied freely
// unchanged; natbib's, Elsevier's, IEEEtran's, Springer's and ACM's are under
// the LaTeX Project Public License.
//
// hx.bstOf('plainnat') → its text, or null
(function () {
  'use strict';
  const NAMES = ['plain', 'abbrv', 'unsrt', 'alpha', 'acm', 'siam', 'ieeetr', 'apalike', 'plainnat', 'abbrvnat', 'unsrtnat', 'elsarticle-num-names', 'elsarticle-num', 'elsarticle-harv', 'splncs04', 'IEEEtran', 'IEEEtranN', 'ACM-Reference-Format'];
  const DATA = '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';
  let texts = null;

  // RFC 1951, at once: rendering does not wait for a stream.
  function inflate(b) {
    const out = [];
    let at = 0, bit = 0;
    const bits = (n) => { let v = 0; for (let i = 0; i < n; i++) { v |= ((b[at] >> bit) & 1) << i; if (++bit === 8) { bit = 0; at++; } } return v; };
    const tree = (lengths) => {
      const count = new Array(16).fill(0), next = [0], codes = [];
      for (const n of lengths) if (n) count[n]++;
      for (let i = 1; i < 16; i++) next[i] = next[i - 1] + count[i - 1];
      lengths.forEach((n, s) => { if (n) codes[next[n]++] = s; });
      return { count, codes };
    };
    const read = (t) => {
      let code = 0, first = 0, index = 0;
      for (let n = 1; n < 16; n++) {
        code |= bits(1);
        const c = t.count[n];
        if (code - c < first) return t.codes[index + code - first];
        index += c; first = (first + c) << 1; code <<= 1;
      }
      throw new Error('bad data');
    };
    const LEN = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
    const FAR = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
    for (let last = 0; !last;) {
      last = bits(1);
      if (bits(2) !== 2) throw new Error('bad data');
      const nl = bits(5) + 257, nd = bits(5) + 1, nc = bits(4) + 4, c = new Array(19).fill(0);
      for (let i = 0; i < nc; i++) c[[16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15][i]] = bits(3);
      const t = tree(c), l = [];
      while (l.length < nl + nd) {
        const s = read(t);
        if (s < 16) l.push(s);
        else { const v = s === 16 ? l[l.length - 1] : 0; for (let n = s === 16 ? 3 + bits(2) : s === 17 ? 3 + bits(3) : 11 + bits(7); n--;) l.push(v); }
      }
      const lit = tree(l.slice(0, nl)), dist = tree(l.slice(nl));
      for (;;) {
        const s = read(lit);
        if (s < 256) { out.push(s); continue; }
        if (s === 256) break;
        const k = s - 257, n = LEN[k] + (k < 8 || k === 28 ? 0 : bits((k >> 2) - 1)), d = read(dist), far = FAR[d] + (d < 4 ? 0 : bits((d >> 1) - 1));
        for (let i = 0; i < n; i++) out.push(out[out.length - far]);
      }
    }
    return new Uint8Array(out);
  }

  hx.bstOf = (name) => {
    const i = NAMES.findIndex(n => n.toLowerCase() === String(name).toLowerCase());
    if (i < 0) return null;
    if (!texts) texts = new TextDecoder().decode(inflate(Uint8Array.from(atob(DATA), c => c.charCodeAt(0)))).split('\0');
    return texts[i];
  };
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
  // Of a venue's style only the colours of its links matter, the answers of
  // its checklist (\answerYes, \justificationTODO), and its theorems and proofs.
  const VENUE_STYLE = /^(?:neurips|nips|iclr|icml|cvpr|iccv|eccv|wacv|acl|emnlp|naacl|aaai|ijcai|colm|corl|aistats|uai|jmlr|tmlr|arxiv|preprint)/i;
  function linkColoursOf(sty) {
    const src = hx.mask(sty.replace(/\r\n?/g, '\n'));
    const set = [...src.matchAll(/\\hypersetup\s*\{((?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*)\}/g)]
      .map(m => [...m[1].matchAll(/(?:^|[,\s])((?:colorlinks|hidelinks|allcolors|(?:cite|link|url)color)\s*(?:=\s*(?:\{[^{}]*\}|[^,{}\s]+))?)/g)].map(x => x[1]).join(',')).filter(Boolean);
    const answers = [...src.matchAll(/^[ \t]*(\\newcommand\*?\s*\{?\\(?:(?:answer|justification)[A-Za-z]+|BlackBox)\}?.*\}|\\newtheorem\*?\{\w+\}(?:\[\w+\])?\{[^{}]*\}(?:\[\w+\])?|\\renewenvironment\{proof\}.*\})[ \t]*$/gm)].map(m => m[1]).join(' ');
    if (!set.length) return answers;
    const used = [...src.matchAll(/\\definecolor\s*\{([^{}]*)\}\s*\{[^{}]*\}\s*\{[^{}]*\}/g)].filter(m => set.some(s => s.includes(m[1]))).map(m => m[0]);
    return answers + used.join(' ') + set.map(s => `\\hypersetup{${s}}`).join('');
  }
  const base = (n) => n.replace(/^.*\//, ''); // ext/icml/icml2026 → icml2026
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
    const own = (t) => (/@/.test(t) ? `\\makeatletter ${t}\\makeatother ` : t);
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
    const re = /\\(newcommand|renewcommand|providecommand|DeclareRobustCommand|DeclareMathOperator|[gex]?def|let|newif|newcounter|newcommandx|(?:New|Renew|Provide|Declare)DocumentCommand|(?:New|Renew|Provide|Declare)DocumentEnvironment|(?:re)?newenvironment|newtheorem|definecolor|colorlet|DeclarePairedDelimiter|titleformat|titlespacing)\*?(?![a-zA-Z@])/g;
    for (let x; (x = re.exec(m));) {
      let i = re.lastIndex;
      const def = /def$/.test(x[1]), one = /^(?:let|newif)/.exec(x[1]);
      if (one) { // no braces: up to the end of what it names
        const h = (x[1] === 'let' ? /^\s*\\[a-zA-Z@]+\s*=?\s*\\(?:[a-zA-Z@]+|[^a-zA-Z])/ : /^\s*\\if[a-zA-Z@]+/).exec(m.slice(i));
        if (h) { out.push(own(`\\${x[1]}${h[0]} `)); re.lastIndex = i + h[0].length; }
        continue;
      }
      const groups = { definecolor: 3, DeclarePairedDelimiter: 2, newcounter: 1, titleformat: /\*$/.test(x[0]) ? 2 : 5, titlespacing: 4 }[x[1]] || (/Environment$/.test(x[1]) ? 4 : /environment$|DocumentCommand$/.test(x[1]) ? 3 : def ? 1 : 2);
      let n = 0;
      const name = /^\s*\\[a-zA-Z@]+/.exec(m.slice(i));
      if (name) { i += name[0].length; if (!def) n++; }
      if (def) i += /^[^{]*/.exec(m.slice(i))[0].length;
      while (n < groups && i > 0) {
        const opt = /^\s*\[[^\]]*\]/.exec(m.slice(i));
        if (opt) { i += opt[0].length; continue; }
        i = group(i); n++;
      }
      if (i < 0) continue;
      const text = src.slice(x.index, i);
      re.lastIndex = i;
      if (!/\\@(?:startsection|maketitle|oddhead|evenhead|oddfoot|evenfoot|outputpage)/.test(text) || /^\\renewcommand\s*\{?\\(?:sub)*section/.test(text)) out.push(own(text.replace(/%[^\n]*\n\s*/g, '').replace(/\n+/g, ' ')));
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
        const own = m[12].split(',').map(n => n.trim()).filter(n => n && !/[#\\]/.test(n) && (!LAYOUT_STYLE.test(base(n)) || VENUE_STYLE.test(base(n))));
        const defs = own.map(n => [n, get(n + '.sty', file, true)]).filter(x => x[1]).map(([n, t]) => (LAYOUT_STYLE.test(base(n)) ? linkColoursOf(t) : definitionsOf(t))).filter(Boolean);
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
    if (o.bib && o.bst === undefined) o.bst = styleOf(joined, file, find, get);
    return { source: joined, lines: lineMap(pieces), file, o };
  }

  // The \bibliographystyle's program: the paper's own .bst, or TeX's. A class
  // or package that comes with the paper can name it too.
  function styleOf(source, file, find, get) {
    const named = (t) => (/\\bibliographystyle\s*\{([^{}#\\]+)\}/.exec(hx.mask(t)) || [])[1];
    let name = named(source);
    if (!name && find.names) {
      const used = [...hx.mask(source).matchAll(/\\(?:documentclass|usepackage|RequirePackage)\s*(?:\[[^\]]*\])?\s*\{([^{}]*)\}/g)].flatMap(x => x[1].split(',').map(n => n.trim().split('/').pop()));
      for (const n of find.names) {
        const x = /([^/]+)\.(?:sty|cls)$/i.exec(n);
        if (x && used.includes(x[1])) name = name || named(find.get(n) || '');
      }
    }
    if (!name) return '';
    name = name.trim().replace(/\.bst$/i, '');
    const last = name.split('/').pop() + '.bst';
    const own = !find.names ? null : get(name + '.bst', file, true) || find.names.filter(n => n.split('/').pop() === last).map(n => find.get(n)).find(Boolean);
    return own || hx.bstOf(name) || (find.names ? '' : get(name + '.bst', file, true) || '');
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
    const printing = hx.printing;
    hx.current = options || {};
    hx.printing = source; // with the class and styles that src/layout.js asks for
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
    } finally { hx.current = before; hx.printing = printing; }
  }

  // A fragment (a title, an author line) rendered without its paragraph.
  function inline(tex) {
    return hx.parseLatex(tex).trim()
      .replace(/<span class="latex-line"[^>]*><\/span>/g, '')
      .replace(/^<p\b[^>]*>([\s\S]*)<\/p>$/, '$1').trim();
  }

  // The same with the document's own macros at hand, for src/running.js.
  hx.inlineIn = (macros, tex) => {
    const before = hx.printing;
    hx.printing = '';
    try { return inline(hx.expand(`${macros}\n\\begin{document}\n${tex}\n\\end{document}`, {})); } finally { hx.printing = before; }
  };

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
    version: '3.11.0',
    Error: hx.Error,
    toHTML: hx.toHTML,
    pageSetup: hx.pageSetup,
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
