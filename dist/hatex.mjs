/*! hatex v3.7.0 — LaTeX to HTML in the browser. MIT License. Built from src/ by scripts/build.mjs. */
const HaTeX = (function (window, hatexUrl) {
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
          if (!/^(?:abstract|thebibliography|figure|table|itemize|enumerate|proof)\*?$/.test(n.text)) {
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
          again(`\\begin{${env}}${more}\\end{${env}}`, at);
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
    page: LETTER, text: [516, 672], at: [49.1, 47.1], sep: 12, columns: 2, font: 'times', size: [10, 12], indent: 10, foot: 0,
    title: [24, 28, ''], author: [11, 13.4, ''], head: [24.4, 31.5, 39], abs: [9, 10, 'birn', 0, 9, 10, 0, 'b'],
    h1: [10, 12, 'cm', 18.7, 15.1], h2: [10, 12, 'i', 18.7, 15.1], h3: [10, 12, 'irn', 12, 0], par: ['in', 12], list: [14, 12, 20],
    cap: [8, 9, 18], bib: [8, 9, 9], note: [8, 9], floats: [18.6, 10.2, 18.6], tables: 14.2, tableSize: [8, 9], first: 10,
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
    cap: [9, 11, 21, '', 'b'], bib: [9, 11, 11], note: [9, 11], floats: [22.8, 12, 20], tables: 16, tableSize: [9, 11], numbers: '.',
  };
  const ACL = {
    page: A4, text: [455.2, 704.6], at: [71.1, 71.1], sep: 17.1, columns: 2, font: 'times', size: [10.95, 13.6], indent: 11, foot: 30,
    title: [14.4, 16, 'b'], author: [12, 14, 'B'], box: 161, head: [19, 49, 40], abs: [12, 14, 'bm', 21, 10, 12, 17, ''],
    h1: [12, 14, 'b', 23.9, 21], h2: [10.95, 13.6, 'b', 22.5, 17.5], h3: [10.95, 13.6, 'b', 21, 16.1], par: ['b', 21], list: [22.6, 22.6, 21.9],
    cap: [10, 12, 18.4], bib: [10, 11, 15.5], note: [9, 10], tables: 19.1,
  };
  const AISTATS = {
    page: LETTER, text: [487.8, 668.5], at: [63.2, 72.3], sep: 18.1, columns: 2, font: 'cm', size: [10, 12], indent: 0, skip: 6, foot: 30,
    title: [14.4, 18, 'b'], author: [10, 12, 'B'], head: [39, 50, 35], rules: [4, 1, 27, 22], abs: [12, 14, 'bm', 27, 10, 12, 20, ''],
    h1: [12, 14, 'b', 28.6, 24.5], h2: [10, 12, 'b', 25.7, 21.4], h3: [10, 12, 'b', 24.5, 20.2], par: ['b', 24.5], list: [26, 20, 20],
    cap: [10, 12, 22], bib: [10, 12, 20], note: [9, 10], tables: 17,
  };
  const VENUES = {
    cvpr: CVPR,
    neurips: NEURIPS,
    corl: { ...NEURIPS, size: [10, 12], head: [24.6, 34, 47], rules: null, abs: [10, 12, 'br', 0, 10, 10.95, 36, ''], h1: [12, 14, 'b', 28.8, 24.2], h2: [10, 12, 'b', 24.5, 21.1], h3: [10, 12, 'b', 23.2, 19.7], par: ['b', 24.2], list: [21.5, 16, 36], cap: [9, 10, 17.9] },
    iclr: ICLR,
    colm: { ...ICLR, font: 'palatino', title: [14.4, 16, 'bl'], head: [10.3, 34.7, 40], abs: [12, 14, 'bm', 25, 10, 11, 36, ''], h1: [12, 14, 'b', 29.4, 24], h2: [10, 11, 'b', 25.4, 20.8], h3: [10, 11, 'bi', 24, 19.3], par: ['b', 24], list: [21, 15, 36] },
    tmlr: { ...ICLR, font: 'cm', sans: 'cmss', text: [469.8, 650.4], at: [72.3, 82.2], size: [10, 12], title: [17.28, 22, 'bls'], author: [10, 12, 'Bl'], head: [12, 39.7, 40], abs: [12, 14, 'bms', 31, 10, 12, 36, ''], h1: [12, 14, 'bs', 28.6, 24.5], h2: [10, 12, 'bs', 25.7, 21.4], h3: [10, 12, 'bs', 24.5, 20.2], par: ['b', 24.5], list: [26, 20, 36], cap: [10, 12, 22], bib: [10, 12, 20], note: [8, 9.5], tables: 17 },
    icml: { ...AISTATS, font: 'times', text: [487.8, 650.4], at: [55.6, 67.3], foot: 25, rules: [1, 1, 26, 19], head: [37, 50, 13], abs: [12, 14, 'bm', 19, 10, 12, 20, ''], h1: [12, 14, 'b', 28.7, 19.4], h2: [10, 12, 'b', 25.2, 18.7], h3: [10, 12, 'c', 23.8, 18.7], par: ['b', 24.7], cap: [9, 10, 21, '', 'i'] },
    aistats: AISTATS,
    uai: { ...AISTATS, font: 'times', at: [54.8, 63.2], head: [39, 56, 40], abs: [12, 14, 'bm', 36, 10, 12, 18, ''], h1: [12, 14, 'bu', 30, 24.5], h2: [10, 12, 'bu', 26.5, 22], h3: [10, 12, 'b', 24, 23.9], par: ['b', 23.9], list: [21.9, 15.9, 20], cap: [10, 12, 18.4] },
    acl: ACL,
    aaai: { ...ACL, page: LETTER, text: [505.9, 650.4], at: [54.2, 54.2], sep: 27.1, size: [10, 11], indent: 10, foot: 0, box: 172, head: [55.1, 33.3, 40], affil: [10, 12, ''], abs: [10, 11, 'bm', 17.5, 9, 10, 10, ''], h1: [12, 14, 'bm', 23, 14], h2: [10.95, 12, 'b', 21, 14], h3: [10, 11, 'br', 17, 0], par: ['b', 17], list: [15, 13.5, 13], cap: [10, 11, 21], bib: [9, 10, 12.5], tables: 16 },
    ijcai: { ...ACL, page: LETTER, text: [505.9, 650.4], at: [54.2, 54.2], sep: 18.1, size: [10, 11], indent: 10, foot: 0, box: 172, head: [46.1, 46.1, 40], abs: [12, 14, 'bm', 20, 10, 11, 20, ''], h1: [12, 14, 'b', 24, 15], h2: [10.95, 12, 'b', 20, 14], h3: [10, 11, 'b', 17, 12], par: ['b', 15], list: [15, 15, 20], cap: [10, 11, 21], bib: [9, 10, 12], floats: [16, 12, 12], tables: 16 },
    ieee: IEEE,
    ieeejournal: { ...IEEE, text: [516, 696], at: [49.1, 52.7], head: [24.4, 23.4, 47], h1: [10, 12, 'cm', 25.5, 15.1], h2: [10, 12, 'i', 27.7, 15.1] },
    ieeecs: { ...IEEE, font: 'palatino', sans: 'helvetica', text: [517.9, 706.6], at: [48.2, 40.4], size: [9.54, 11.58], indent: 14.3, first: 0, title: [24.1, 28.1, 's'], author: [11, 13.5, 's'], head: [34, 28.9, 92], abs: [8, 9, 'brs', 0, 8, 9, 0, 's'], h1: [11, 13.5, 'bcs', 29.2, 14.7], h2: [9.54, 11.58, 'bs', 27.2, 14.7], h3: [9.54, 11.58, 'is', 22.8, 13.8], par: ['n', 11.6], list: [17.6, 11.6, 19.1], cap: [8, 9, 20.3, 's', 's'], bib: [8, 9, 9] },
    ieeeconf: { ...IEEE, text: [505.9, 684], at: [54.2, 50.3], sep: 14.5, title: [16, 20, ''], head: [35, 31.5, 40], floats: [20.4, 12, 12] },
    llncs: LLNCS,
    acm: {
      page: LETTER, text: [506.3, 626], at: [54, 84], sep: 24, columns: 2, font: 'libertine', sans: 'biolinum', size: [9, 11], indent: 10, foot: 0,
      title: [17.28, 20, 'bs'], author: [12, 14, ''], affil: [10, 12, ''], head: [12, 23.8, 20], abs: [10.95, 13, 'b', 13.8, 9, 11, 0, ''],
      h1: [10.95, 13, 'b', 21.2, 13.8], h2: [10.95, 13, 'b', 21.2, 13.8], h3: [9, 11, 'ir', 16.4, 0], par: ['in', 16.4], list: [12.9, 11, 28.7],
      cap: [9, 11, 19.7, 'b', 'b'], bib: [7, 8, 8], note: [7, 8], floats: [15, 12, 12], tables: 15.5,
    },
    jmlr: { page: LETTER, text: [433.6, 614.3], at: [90.3, 91.2], font: 'cm', size: [10.95, 13.6], indent: 17, foot: 30, title: [14.4, 18, 'b'], author: [10.95, 13.6, 'Bl'], head: [22, 32.8, 38], abs: [12, 14, 'bm', 16, 10, 12, 20, ''], h1: [12, 14, 'b', 31.3, 20.8], h2: [10.95, 13.6, 'b', 28.1, 19.4], h3: [10.95, 13.6, 'c', 26.6, 19.4], par: ['b', 20.7], list: [22.6, 22.6, 27.4], cap: [10.95, 13.6, 23.6], bib: [10.95, 13.6, 22.6], note: [9, 11], tables: 19.1 },
    interspeech: { page: A4, text: [483.7, 668.6], at: [57.8, 74.3], sep: 28.5, columns: 2, font: 'times', size: [9, 11], indent: 15, foot: 0, title: [14.4, 18, 'b'], author: [12, 14, 'i'], affil: [10, 12, ''], head: [45.7, 26, 34], abs: [12, 14, 'bm', 18, 9, 11, 0, ''], h1: [12, 14, 'bm', 23.7, 15.7], h2: [9, 11, 'b', 20.9, 15.7], h3: [9, 11, 'i', 20.9, 15.7], par: ['i', 23.6], list: [12.4, 12.4, 9], cap: [9, 11, 17.3, 'i', ''], bib: [8, 9.5, 11], note: [8, 9.5], tables: 15.5 },
    icassp: { page: LETTER, text: [505.9, 650.4], at: [54.2, 72.3], sep: 17.3, columns: 2, font: 'times', size: [9, 10.8], indent: 15, foot: 0, title: [14.4, 18, 'bmu'], author: [12, 14, 'im'], affil: [12, 14, ''], head: [40, 28, 40], abs: [9, 11, 'bmu', 16, 9, 10.8, 0, ''], h1: [9, 11, 'bmu', 27, 17], h2: [9, 11, 'b', 24, 15], h3: [9, 11, 'i', 22, 14], par: ['b', 22], list: [18, 18, 20], cap: [9, 10.8, 19, '', 'b'], bib: [9, 10.8, 14], note: [8, 9.5], tables: 15 },
  };

  // From the last line of the abstract to the first heading.
  const AFTER = { cvpr: 36, neurips: 33.5, iclr: 34, icml: 37.7, acl: 24, aaai: 28, ieee: 18.7, ieeejournal: 31.1, ieeecs: 34.8, ieeeconf: 18.7, ijcai: 29, llncs: 34, acm: 20.7, jmlr: 31.3, tmlr: 37.6, colm: 34.4, corl: 28.5, aistats: 37.6, uai: 37.6, interspeech: 34.2, icassp: 30 };
  // From a caption above a table to the table's first row.
  const ABOVE = { cvpr: 25.3, neurips: 19.4, iclr: 12.4, icml: 13.1, acl: 27.1, aaai: 12.4, ieee: 20.6, ieeejournal: 20.6, ieeecs: 23.3, ieeeconf: 22.1, ijcai: 12.4, llncs: 22.3, acm: 26.3, jmlr: 14.5, tmlr: 13, colm: 12.5, corl: 19.4, aistats: 13, uai: 25.6, interspeech: 24, icassp: 14 };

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
    const width = at.text[0];
    const set = { textwidth: v => { if (v > 60) at.text = [v, at.text[1]]; }, textheight: v => { if (v > 60) at.text = [at.text[0], v]; }, columnsep: v => { at.sep = v; }, parindent: v => { at.indent = v; at.first = at.first && v; }, parskip: v => { at.skip = v; }, oddsidemargin: v => { at.at = [72.27 + v, at.at[1]]; at.side = true; },
      textfloatsep: v => { at.floats = [v, ...(at.floats || [20, 12, 12]).slice(1)]; }, floatsep: v => { const f = at.floats || [20, 12, 12]; at.floats = [f[0], v, f[2]]; }, intextsep: v => { at.floats = [...(at.floats || [20, 12, 12]).slice(0, 2), v]; },
      abovecaptionskip: v => { at.cap = [at.cap[0], at.cap[1], at.cap[2] - 10 + v, ...at.cap.slice(3)]; } };
    for (const m of pre.matchAll(/\\(?:setlength\s*\{?\s*\\([a-zA-Z]+)\s*\}?\s*\{([^{}]*)\}|(textwidth|textheight|columnsep|parindent|parskip|oddsidemargin)\s*=?\s*(-?[\d.]+\s*(?:pt|in|cm|mm|em|ex|pc)))/g)) {
      const v = set[m[1] || m[3]] && length(m[2] || m[4], at);
      if (v != null && set[m[1] || m[3]]) set[m[1] || m[3]](v);
    }
    if (at.text[0] !== width && !at.side && !geo) at.at = [Math.max(20, at.at[0] - (venue ? 0 : (at.text[0] - width) / 2)), at.at[1]];
    let stretch = 1;
    for (const m of pre.matchAll(/\\(?:linespread|setstretch)\s*\{([\d.]+)\}|\\renewcommand\s*\{?\\baselinestretch\}?\s*\{([\d.]+)\}|\\(onehalfspacing|doublespacing)/g)) stretch = m[3] ? (m[3][0] === 'o' ? 1.25 : 1.667) : parseFloat(m[1] || m[2]) || 1;
    if (zh) { stretch *= /^ctex/.test(cls.name) || has(/^ctex$/) ? 1.3 : 1.15; at.indent = at.first = 2 * at.size[0]; }
    // \captionsetup and the options of the caption package.
    const capKeys = [...styles.filter(s => s.name === 'caption').map(s => s.options), ...[...pre.matchAll(/\\captionsetup\s*\{((?:[^{}]|\{[^{}]*\})*)\}/g)].map(m => m[1])].map(keysOf);
    let [cs, cl, cd, cstyle = '', cname = ''] = at.cap;
    for (const k of capKeys) {
      const sizes = { scriptsize: 0.7, footnotesize: 0.8, small: 0.9, normalsize: 1, large: 1.2 }, f = String(k.font || '');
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
    const rows = at.tableSize || plain, tableGap = venue ? ABOVE[venue] : at.cap[1] + 1 + (has(/^(?:sub)?caption$/) ? 10 : 0);
    const rules = at.rules || [0, 0, 0, 0], below = at.title[1] / 2 - 0.335 * at.title[0];
    const disp = (SETTING[venue] || {}).display || [size, size, 0, size < 10.5 ? 6 : 6.5];
    const vars = {
      'font': font(size, line), 'family': family, 'sans': fontAt(at.sans || 'cmss', size), 'mono': fontAt(at.mono || (at.font === 'times' && has(/^(?:times|courier|aaai\d*|ijcai\d*|icml\d*|cvpr|iccv|wacv|acl)$/) ? 'courier' : 'cmtt'), size), 'size': px(size), 'line': px(line),
      'indent': px(at.indent), 'first': px(at.first || 0), 'skip': px(at.skip || 0),
      'title-font': font(...at.title), 'title-align': align(at.title[2], 'center'), 'title-case': /u/.test(at.title[2]) ? 'uppercase' : 'none',
      'title-top': px(Math.max(0, at.head[0] - (at.rules ? rules[0] + rules[2] : at.title[1] / 2 + 0.335 * at.title[0]))),
      'title-gap': px(at.rules ? at.head[1] - rules[3] - rules[1] - at.author[1] / 2 - 0.335 * at.author[0] : gap(at.head[1], at.title, at.author)),
      'author-font': font(...at.author.slice(0, 2), at.author[2].toLowerCase()), 'author-align': align(at.author[2], 'center'),
      'affil-font': font(...(at.affil ? at.affil : [at.author[0], at.author[1], at.author[2].replace(/B/, '').toLowerCase()])),
      'abs-gap': px(gap(at.head[2], at.affil || at.author, at.abs)),
      'title-box': px(at.box ? at.box - at.abs[1] / 2 - 0.335 * at.abs[0] - gap(at.head[2], at.affil || at.author, at.abs) : 0),
      'abs-head': font(...at.abs.slice(0, 3)), 'abs-align': align(at.abs[2]), 'abs-case': /u/.test(at.abs[2]) ? 'uppercase' : 'none',
      'abs-font': font(at.abs[4], at.abs[5] * stretch, at.abs[7]), 'abs-inset': px(at.abs[6]), 'abs-below': px(/r/.test(at.abs[2]) ? 0 : gap(at.abs[3], at.abs, at.abs.slice(4))),
      'abs-after': px(Math.max(0, gap(AFTER[venue] || at.h1[3], at.abs.slice(4), at.h1))),
      'abs-first': px(/n/.test(at.abs[7] + at.abs[2]) ? at.indent : 0),
      'par-gap': px(Math.max(0, gap(wide(at.par[1]), body, body))), 'par-font': `${/i/.test(at.par[0]) ? 'italic' : 'normal'} normal ${/b/.test(at.par[0]) ? 700 : 400} 1em/1 ${family}`, 'par-indent': px(/n/.test(at.par[0]) ? at.indent : 0),
      'list-gap': px(Math.max(0, gap(at.list[0], plain, plain))), 'item-gap': px(Math.max(0, gap(at.list[1], plain, plain))), 'list-inset': px(at.list[2]), 'bullet': at.dash ? '"–"' : at.font === 'times' ? '"•"' : '"\u2219"',
      // \u2219 in KaTeX_Main is the bullet of Computer Modern, which most fonts leave as it is.
      'bullet-font': at.font === 'times' || at.dash ? '"Times New Roman", "Nimbus Roman", serif' : 'KaTeX_Main, serif',
      'cap-font': font(cs, cl, cstyle), 'cap-label': font(cs, cl, cname), 'cap-gap': px(Math.max(0, cd - cl / 2 - 0.335 * cs)), 'cap-below': px(Math.max(0, tableGap - cl / 2 + 0.335 * cs - 3.6 - rows[1] / 2 - 0.335 * rows[0])), 'subcap-font': font(...(at.subcap || [cs, cl])),
      'bib-font': font(at.bib[0], at.bib[1]), 'bib-gap': px(Math.max(0, at.bib[2] - at.bib[1])),
      'note-font': font(...at.note), 'note-rule': NOTE_RULE[venue] === undefined ? '40%' : px(NOTE_RULE[venue]), 'float-text': px((at.floats || [20])[0]), 'float-gap': px((at.floats || [0, 12])[1]), 'float-in': px((at.floats || [0, 0, 12])[2]),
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
    const classes = [`latex-look-${venue || 'article'}`, at.columns === 2 && 'two', at.rules && 'title-rules', /r/.test(at.abs[2]) && 'abs-run', /r/.test(at.h3[2]) && 'h3-run', at.compact && 'lists-flush'].filter(Boolean);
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
      floatText: (at.floats || [20])[0] * PT, floatGap: (at.floats || [0, 12])[1] * PT,
      topFraction: frac[0], floats: frac,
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
  const dialectOf = (source) => DIALECT[venueOf(hx.printing || source)] || {};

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

  Object.assign(hx, { venueOf, pageSetup, dialectOf, listSettings, citeStyle, numbersOnly });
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
    const later = (/\\pagestyle\s*\{(\w+)\}/.exec(m) || [])[1], here = (/\\thispagestyle\s*\{(\w+)\}/.exec(m) || [])[1];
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

  const SIZES = {
    tiny: 0.6, scriptsize: 0.7, footnotesize: 0.8, small: 0.9, normalsize: 1,
    smaller: 0.9, larger: 1.2, large: 1.2, Large: 1.44, LARGE: 1.73, huge: 2.07, Huge: 2.49,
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
    thead: ['<span class="latex-stack">', '</span>'], Centerstack: ['<span class="latex-stack">', '</span>'],
    textls: ['', ''], uppercase: ['', ''], MakeUppercase: ['<span style="text-transform:uppercase">', '</span>'], MakeLowercase: ['<span style="text-transform:lowercase">', '</span>'],
    IEEEmembership: ['', ''], inst: ['<sup>', '</sup>'], textnumero: ['', ''], uwave: ['<u>', '</u>'], dashuline: ['<u>', '</u>'],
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
    newblock: ' ', newline: '<br>', par: ' ', hfill: ' ', hfil: ' ', indent: '',
    noindent: '', centering: '', raggedright: '', raggedleft: '', 
    maketitle: '', newpage: '', clearpage: '', cleardoublepage: '',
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
    guillemotleft: '«', guillemotright: '»', guillemetleft: '«', guillemetright: '»', guilsinglleft: '‹', guilsinglright: '›', og: '«&nbsp;', fg: '&nbsp;»', flqq: '«', frqq: '»', flq: '‹', frq: '›',
    glqq: '„', grqq: '“', glq: '‚', grq: '‘', quotedblbase: '„', quotesinglbase: '‚', textquestiondown: '¿', textexclamdown: '¡', texttildelow: '˷', textbardbl: '‖', textcelsius: '°C', textperthousand: '‰', textpertenthousand: '‱',
    textestimated: '℮', textfractionsolidus: '⁄', textonequarter: '¼', textthreequarters: '¾', textonesuperior: '¹', texttwosuperior: '²', textthreesuperior: '³', textyen: '¥', textcent: '¢', textsterling: '£', textcurrency: '¤', textwon: '₩', textlira: '₤', textnumero: '№',
    textbrokenbar: '¦', textsection: '§', textparagraph: '¶', textlnot: '¬', textdiv: '÷', textohm: 'Ω', textmho: '℧', textopenbullet: '◦', textcircledP: '℗', textservicemark: '℠', textreferencemark: '※', textinterrobang: '‽', textmusicalnote: '♪', textblank: '␢',
    textlangle: '⟨', textrangle: '⟩', textlbrackdbl: '⟦', textrbrackdbl: '⟧', textordmasculine: 'º', textmacron: '¯', textacutedbl: '˝', textasciiacute: '´', textasciigrave: '`', textasciidieresis: '¨', textasciimacron: '¯', textasciibreve: '˘', textasciicaron: 'ˇ',
    textgamma: 'γ', textdelta: 'δ', textepsilon: 'ε', textlambda: 'λ', textpi: 'π', textsigma: 'σ', textomega: 'ω', textOmega: 'Ω', textDelta: 'Δ', textinfty: '∞', textapprox: '≈', textleq: '≤', textgeq: '≥', textneq: '≠', textcommaabove: '',
    guillemets: '', lbrack: '[', rbrack: ']', lq: '‘', rq: '’', ng: 'ŋ', NG: 'Ŋ', dj: 'đ', DJ: 'Đ', IJ: 'Ĳ', ij: 'ĳ', SS: 'ẞ', nobreakspace: '&nbsp;', textvisiblespace: '␣', dotfill: '', arraybackslash: '', tabularnewline: '<br>',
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
    if (m && m[1].trim() && m[2].trim()) return { short: m[1].trim(), year: m[2].trim() };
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

    // 1. Verbatim-like content first, before comments or math touch it.
    s = s.replace(/\\begin\{([vV]erbatim\*?|lstlisting|minted)\}([\s\S]*?)\\end\{\1\}/g, (m, env, body) => {
      let lang = '', caption = '', label = '', place = '';
      if (env === 'lstlisting') {
        const opt = readOptional(body, 0);
        if (opt) {
          body = body.slice(opt.end);
          const l = /language\s*=\s*(?:\[[^\]]*\])?\s*\{?([\w+#-]+)/i.exec(opt.content);
          if (l) lang = l[1];
          caption = optionOf(opt.content, 'caption');
          label = optionOf(opt.content, 'label');
          const f = /(?:^|,)\s*float(\*)?\s*(?:=\s*\{?\s*(\*)?\s*([!htbpH]*)\s*\}?\s*)?(?=,|$)/.exec(opt.content);
          if (f) place = (f[1] || f[2] || '') + (f[3] || 'tbp');
        }
      } else if (/^V/.test(env)) body = body.replace(/^\s*\[[^\]]*\]/, '');
      else if (env === 'minted') {
        const opt = /^\s*(\[[^\]]*\])?\s*\{([^}]*)\}/.exec(body);
        if (opt) { body = body.slice(opt[0].length); lang = opt[2]; }
      }
      body = stripMarks(body);
      const code = slot(ctx, codeBlock(body.replace(/^[ \t]*\n/, '').replace(/\n[ \t]*$/, ''), lang), true);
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

    s = collectTitles(ctx, s);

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
    return `<nav class="latex-toc"><p class="latex-toc-title">${esc(ctx.names.contents)}</p>` + list.map(e =>
      `<p class="latex-toc-entry latex-toc-${Math.min(4, e.level - least + 1)}"><a href="#${esc(e.id)}">${e.num ? `<span class="latex-toc-num">${esc(e.num)}</span>` : ''}${e.html}</a></p>`).join('') + '</nav>';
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
      const arg = readGroup(s, m.index + m[0].length), said = arg ? arg.content : '';
      const wide = m[1] === 'adjustbox' ? /(?:^|,)\s*(?:max\s+)?width\s*=\s*([\d.]*)\s*\\(?:line|text|column)width/.exec(said) : fit && /^\s*([\d.]*)\s*\\(?:line|text|column)width\s*$/.exec(said);
      const times = m[1] === 'scalebox' && /\\begin\s*\{(?:tabular|tabu|array)/.test(body.content) && parseFloat(said);
      const by = wide && !/max\s+width/.test(said) ? `w=${wide[1] || 1}` : times > 0 ? `s=${times}` : '';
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

  function codeBlock(code, lang) {
    lang = String(lang || '').toLowerCase();
    const P = window.Prism;
    const grammar = P && P.languages[lang];
    const body = grammar ? P.highlight(code, grammar, lang) : esc(code);
    const cls = 'language-' + (grammar ? lang : 'plaintext');
    return `<pre class="${cls}"><code class="${cls}">${body}</code></pre>`;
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
      return html.replace('<span class="katex">', () => `<span class="katex" role="math" aria-label="${label}">`);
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
  function vskip(tex) {
    const own = { smallskip: 3, medskip: 6, bigskip: 12 }[tex.slice(1)];
    const m = own ? [0, own, 'pt'] : /\{\s*(-?[\d.]*)\s*(pt|bp|in|cm|mm|em|ex|pc|\\baselineskip|\\parskip)/.exec(tex);
    const n = m && (m[1] === '' ? 1 : m[1] === '-' ? -1 : parseFloat(m[1]));
    if (!n || !isFinite(n) || m[2] === '\\parskip') return '';
    const unit = { bp: 'pt', '\\baselineskip': 'lh' }[m[2]] || m[2];
    return `<div class="latex-vskip latex-vskip-${n < 0 ? 'up' : 'down'}" style="--v:${+n.toFixed(3)}${unit}"></div>`;
  }

  const LAYOUT_GLUE = /\\(?:hfill|hfil|quad|qquad|centering|par|medskip|bigskip|smallskip|vfill|noindent)(?![a-zA-Z])|\\[hv]space\*?\s*\{[^}]*\}|~|\\\\/g;

  function renderBlocks(ctx, s) {
    // joined: what follows goes on in the same paragraph, so it has no indent
    // of its own ('first': it is the one under a heading).
    let out = '', para = '', joined = '', later = '';
    const flush = () => { paragraph(); out += later; later = ''; };
    const paragraph = () => {
      const text = para.trim(), cls = joined ? ` class="latex-${joined}"` : '';
      para = '';
      if (!text) return;
      // A paragraph made only of block-level slots is emitted bare.
      // Layout glue between them (\hfill, \quad, ...) is dropped, as on paper.
      const glueless = text.replace(LAYOUT_GLUE, '');
      const bare = stripMarks(glueless).trim();
      const onlySlots = /^(\u0001\d+\u0001\s*)+$/.test(bare) &&
        bare.match(/\u0001(\d+)\u0001/g).every(t => ctx.slots[+t.slice(1, -1)].block);
      if (onlySlots) { joined = joined || 'noindent'; out += glueless.replace(MARK_RE, (x, n) => lineAnchor(n)).trim(); return; }
      const first = /^\s*\u0005(\d+)\u0005/.exec(text);
      const html = renderInline(ctx, first ? text.slice(first[0].length) : text).trim();
      if (html.replace(/<(?!img|hr|br|\u0001)[^>]*>/g, '').trim()) {
        out += `<p${first ? ` data-line="${first[1]}"` : ''}${cls}>` + html + '</p>';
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
        const inText = para.trim(), was = joined;
        flush();
        out += tagLine(renderEnvironment(ctx, env, body), line);
        // A float only interrupts the text around it.
        joined = FLOAT_ENVS[env.replace(/\*$/, '')] || ctx.floats[env.replace(/\*$/, '')] ? (inText ? 'noindent' : was) : 'noindent';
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
        const v = vskip(tok), text = stripMarks(para).trim();
        if (v && text) later += v; // under the line it stands in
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
        `${body.slice(p.end).trim()}</figure>`;
    }
    if (env === 'appendices') return renderBlocks(ctx, '\\appendix ' + body);
    if (/^(?:acks?|acknowledg(?:e)?ments?)$/i.test(env)) return `<h2>${esc(ctx.zh ? '致谢' : 'Acknowledgments')}</h2>` + renderBlocks(ctx, body);
    if (/^(?:IEEEkeywords|keywords?|CCSdesc)$/i.test(env)) return renderBlocks(ctx, `\\textbf{${ctx.zh ? '关键词：' : 'Keywords:'}} ` + body.trim().replace(/\s*\\(?:sep|and|quad|qquad)(?![a-zA-Z])\s*/g, ', '));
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
      return '<div class="latex-fit"><div>' + renderBlocks(ctx, g ? body.slice(g.end) : body) + '</div></div>';
    }
    if (env === 'latexfit') {
      const o = readOptional(body, 0), by = o && /^([ws])=([\d.]+)$/.exec(o.content.trim());
      return `<div class="latex-fit"${by ? ` data-${by[1] === 'w' ? 'width' : 'scale'}="${by[2]}"` : ''}><div>` + renderBlocks(ctx, o ? body.slice(o.end) : body) + '</div></div>';
    }
    if (env === 'minipage') {
      const w = readGroup(body, afterOptions(body, 0));
      const width = w ? cssWidth(w.content) : '';
      return `<div class="latex-minipage${/\\(?:centering|centerline)(?![a-zA-Z])/.test(body) ? ' latex-centered' : ''}"${width ? ` style="width:${width}"` : ''}>` +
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
        if (own) raw = raw.slice(own.end);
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
      const type = tag === 'ol' ? ` type="${types[(ctx.listDepth - 1) % 4]}"` : '';
      const inside = [...(chunks[0] + (items[0] || '').split('\\begin')[0]).matchAll(/\\hxlist\{([^{}]*)\}/g)].map(m => m[1]).join(',');
      const widest = tag === 'dl' ? '' : pattern ? plainText(ctx, numbered ? labelOf() : pattern) || '•' : tag === 'ol' ? `${next - 1}.` : '•';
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

    const hasCaption = /\\caption(?!\*|setup|of\*)/.test(top), of = /\\captionof\s*\{\s*(figure|table|algorithm)\s*\}/.exec(top);
    if (of) kind = of[1];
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

    const lab = takeLabels(ctx, n || /\\caption(?:of)?\*/.test(top) ? replaceCaptions(ctx, top, n ? capLabel(ctx, kind, n) : '', kind) : top, n, kind);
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
    return inner.replace('<figure class="latex-float', `<figure${width ? ` style="width:${width}"` : ''} class="latex-subfloat latex-float`);
  }

  // subfigure / subtable: "(a) caption", referenced as "1a".
  function renderSubfloat(ctx, kind, parentNum, body) {
    const w = readGroup(body, afterOptions(body, 0));
    const width = w ? cssWidth(w.content) : '';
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
    return `<figure class="latex-subfloat"${width ? ` style="width:${width}"` : ''}${lab.id ? ` id="${esc(lab.id)}"` : ''}>${html}</figure>`;
  }

  // "0.45\linewidth" → "45%", "5cm" → "5cm"
  function cssWidth(w) {
    const rel = /^\s*([\d.]*)\s*\\(linewidth|textwidth|columnwidth|hsize)/.exec(w);
    if (rel) return Math.floor(parseFloat(rel[1] || '1') * 1000 + 1e-6) / 10 + '%';
    const abs = /^\s*([\d.]+)\s*(cm|mm|in|pt|em|ex|pc|px)\s*$/.exec(w);
    return abs ? abs[1] + abs[2] : '';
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
      (isProof ? '.' : (ctx.zh ? '' : '.')) + '</span> ';
    let html = renderBlocks(ctx, body);
    ctx.currentRef = before;
    if (/^<p[ >]/.test(html)) html = html.replace(/^(<p[^>]*>)/, (m) => m + head);
    else html = '<p>' + head + '</p>' + html;
    if (isProof) {
      const qed = `<span class="latex-qed">${esc(ctx.names.qed || '□')}</span>`;
      html = html.endsWith('</p>') ? html.slice(0, -4) + qed + '</p>' : html + qed;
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
      cols.push({ align, left: rule, right: false, pre, post: '', lead, tail: '', tightL: tight, tightR: false, width, wrap: /[pmbPMXQJ]/.test(c), bg: color ? safeColor(color[2], color[1]) : null });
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
    let pending = [], ruleColor = null; // \arrayrulecolor{…}: from here on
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
        if (wraps || (colSpec && colSpec.wrap) || isLong(content) || /<(?:p|div|ul|ol|dl|figure)\b/.test(text)) cls.push('wraps');
        cells.push(`<${tag}${span > 1 ? ` colspan="${span}"` : ''}${rowspan > 1 ? ` rowspan="${rowspan}"` : ''}` +
          `${cls.length ? ` class="${cls.join(' ')}"` : ''}${cellBg ? ` style="background-color:${cellBg}"` : ''}>` +
          `${text}</${tag}>`);
        col += span;
      });
      // class stays first: the bottom-rule pass below merges into it.
      const near = [topClass, rows[r + 1] && rows[r + 1].rules.length && 'rule-next'].filter(Boolean).join(' ');
      return `<tr${near ? ` class="${near}"` : ''}${row.line ? ` data-line="${row.line}"` : ''}${styled(row, r)}>${cells.join('')}</tr>`;
    });

    ctx.tab = tab;
    const own = [tab.size !== 1 && `font-size:${tab.size}em`, (tab.sep !== 6 || tab.size !== 1) && `--hx-tabcolsep:${+(tab.sep / 10 / tab.size).toFixed(3)}em`, tab.stretch !== 1 && `--hx-arraystretch:${tab.stretch}`].filter(Boolean).join(';');
    const bottom = lastRules;
    const head = trHtml.slice(0, headerCount).join('');
    const bodyRows = trHtml.slice(headerCount);
    if (bottom && bodyRows.length) bodyRows[bodyRows.length - 1] = bodyRows[bodyRows.length - 1].replace(/^<tr( class="([^"]*)")?/, (m, a, c) => `<tr class="${c ? c + ' ' : ''}${bottom}"`);
    const sized = cols.some(c => c.width) ? `<colgroup>${cols.map(c => `<col${c.width ? ` style="width:${c.width}"` : ''}>`).join('')}</colgroup>` : '';
    const table = `<div class="latex-table-wrap"${own ? ` style="${own}"` : ''}><table class="latex-table">` + sized +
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
      const [open, close] = DECLARATIONS[name];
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
      const [open, close] = WRAPPERS[name];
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
        return { html: renderInline(ctx, a.content + b.content), end: b.end };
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

  const SYM = ['*', '†', '‡', '§', '¶', '‖'];
  function titleBlock(p, inline) {
    // JMLR's \name, \email and \addr, and IEEE's lists inside \thanks.
    const plain = (t) => t && t.replace(/\\(?:name|addr|orcidlink\s*\{[^{}]*\}|orcidID\s*\{[^{}]*\}|IEEEcompsoc(?:itemizethanks|thanksitem))(?![a-zA-Z])/g, ' ').replace(/\\email(?=\s*\{)/g, '\\texttt').replace(/\\email(?![a-zA-Z{])/g, ' ');
    // As \maketitle does: a control space at the end of a line is a space, and
    // \footnotemark[1] is the first of the symbols. In front of \thanks both
    // marks are set in one place.
    const markOf = (n) => SYM[(n - 1) % SYM.length];
    const marks = (t) => t && t.replace(/(^|[^\\])((?:\\\\)*)\\(?=\s)/g, '$1$2 ')
      .replace(/\\footnotemark\s*\[(\d+)\](?!\s*\\thanks(?![a-zA-Z]))/g, (m, n) => `\\textsuperscript{${markOf(+n)}}`)
      .replace(/\\footnotemark\s*\[\d+\]/g, '');
    p = Object.assign({}, p, { author: marks(plain(p.author)), authors: p.authors && p.authors.map(a => Object.assign({}, a, { name: marks(plain(a.name)) })) });
    const notes = [];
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
      if (p.icml.corr.length) notes.push('Correspondence to: ' + p.icml.corr.map(c => inline(c)).join(', ') + '.');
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
    if (p.boxed) notes.length = 0;
    const title = p.title ? `<div class="hatex-title" role="heading" aria-level="1">${inline(thanks(p.title).replace(/\\\\(?:\s*\[[^\]]*\])?/g, ' '))}</div>` : '';
    // Without a \date LaTeX's own classes print today's, on a printed page only.
    const today = !p.icml && (p.date == null ? !hx.venueOf(hx.printing) : /^\\today\s*$/.test(p.date.trim()));
    const date = today ? `<div class="hatex-date hatex-today">${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</div>` : p.date && p.date.trim() && !/^\\today\s*$/.test(p.date.trim()) ? `<div class="hatex-date">${inline(p.date)}</div>` : '';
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
      const cites = hx.citeStyle(hx.printing || src), aaai = hx.venueOf(hx.printing || src) === 'aaai';
      const numeric = cites.mode ? cites.mode === 'numbers' || (cites.mode === 'authoryear' && cites.nat && hx.numbersOnly(style.trim())) : /\\usepackage\s*(?:\[[^\]]*\])?\s*\{(?:cvpr|iccv|wacv)\}/.test(m) || !/\\cite[pt]\b|\\citeauthor\b|\\citealp\b/.test(m) ||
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
        if (!numeric || cites.nat) {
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
  // Of a venue's style only the colours of its links matter.
  const VENUE_STYLE = /^(?:neurips|nips|iclr|icml|cvpr|iccv|eccv|wacv|acl|emnlp|naacl|aaai|ijcai|colm|corl|aistats|uai|jmlr|tmlr|arxiv|preprint)/i;
  function linkColoursOf(sty) {
    const src = hx.mask(sty.replace(/\r\n?/g, '\n'));
    const set = [...src.matchAll(/\\hypersetup\s*\{((?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*)\}/g)]
      .map(m => [...m[1].matchAll(/(?:^|[,\s])((?:colorlinks|hidelinks|allcolors|(?:cite|link|url)color)\s*(?:=\s*(?:\{[^{}]*\}|[^,{}\s]+))?)/g)].map(x => x[1]).join(',')).filter(Boolean);
    if (!set.length) return '';
    const used = [...src.matchAll(/\\definecolor\s*\{([^{}]*)\}\s*\{[^{}]*\}\s*\{[^{}]*\}/g)].filter(m => set.some(s => s.includes(m[1]))).map(m => m[0]);
    return used.join(' ') + set.map(s => `\\hypersetup{${s}}`).join('');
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

// ── src/lint.js ──
// Errors and warnings for a post's source, shown in the editor's Problems list.
//
// Checks: unmatched \begin/\end, unbalanced braces, unclosed $ math,
// \ref / \cite to something that doesn't exist, duplicate \label, rows whose
// cell count doesn't match the tabular's column spec, missing front matter.
//
// hx.lintSource(text) → [{ line, severity: 'error'|'warning', message }]
// Image paths are checked separately by the editor (it can look in the repo).
(function () {
  'use strict';

  const lineOf = (text, pos) => text.slice(0, pos).split('\n').length;

  // Comments and verbatim content blanked out, positions kept (extend.js).
  const mask = (text) => hx.mask(text);

  function frontMatterProblems(text) {
    const out = [];
    const m = /^%[ \t]*---[ \t]*\n((?:%.*\n)*?)%[ \t]*---[ \t]*(?:\n|$)/.exec(text);
    if (!m) {
      out.push({ line: 1, severity: 'warning',
        message: 'No front matter: add a "% ---" block with title, date and tag' });
      return out;
    }
    const fields = m[1].split('\n').map(l => l.replace(/^%[ \t]?/, ''));
    const get = (k) => (fields.find(l => l.startsWith(k + ':')) || '').slice(k.length + 1).trim();
    if (!get('title')) out.push({ line: 2, severity: 'warning', message: 'Front matter has no title' });
    if (!get('date')) out.push({ line: 2, severity: 'warning', message: 'Front matter has no date' });
    else if (!/^\d{4}[-/]\d{1,2}[-/]\d{1,2}$/.test(get('date'))) {
      out.push({ line: 2, severity: 'warning', message: `Date "${get('date')}" is not YYYY-MM-DD` });
    }
    if (!get('tag')) out.push({ line: 2, severity: 'warning', message: 'Front matter has no tag (it decides the folder)' });
    return out;
  }

  // The {groups} that follow each other from i on: at most two, { text, end }.
  function groupsAt(s, i) {
    const out = [];
    while (out.length < 2) {
      while (/\s/.test(s[i] || '')) i++;
      if (s[i] === '[') { i = s.indexOf(']', i) + 1; continue; }
      if (s[i] !== '{') break;
      let depth = 0, k = i;
      for (; k < s.length; k++) {
        if (s[k] === '\\') k++;
        else if (s[k] === '{') depth++;
        else if (s[k] === '}' && --depth === 0) break;
      }
      if (k >= s.length) break;
      out.push({ text: s.slice(i + 1, k), end: k + 1 });
      i = k + 1;
    }
    return out;
  }

  function lintLatex(text, known) {
    const problems = [];
    // LaTeX stops reading at the first \end{document}.
    const src = mask(text).replace(/(\n[ \t]*\\end\s*\{document\})[\s\S]*$/, '$1');

    // \begin / \end pairing
    const stack = [];
    const envRe = /\\(begin|end)\s*\{([^}]*)\}/g;
    for (let m; (m = envRe.exec(src));) {
      const name = m[2].trim();
      if (m[1] === 'begin') stack.push({ name, pos: m.index });
      else {
        const top = stack.pop();
        if (!top) problems.push({ line: lineOf(src, m.index), severity: 'error', message: `\\end{${name}} without \\begin{${name}}` });
        else if (top.name !== name) {
          problems.push({ line: lineOf(src, m.index), severity: 'error', message: `\\end{${name}} closes \\begin{${top.name}} (line ${lineOf(src, top.pos)})` });
        }
      }
    }
    stack.forEach(s => problems.push({ line: lineOf(src, s.pos), severity: 'error', message: `\\begin{${s.name}} is never closed` }));

    // braces
    const braces = [];
    for (let i = 0; i < src.length; i++) {
      if (src[i] === '\\') { i++; continue; }
      if (src[i] === '{') braces.push(i);
      else if (src[i] === '}' && !braces.pop()) {
        problems.push({ line: lineOf(src, i), severity: 'error', message: 'Unmatched "}"' });
      }
    }
    braces.slice(0, 3).forEach(i => problems.push({ line: lineOf(src, i), severity: 'error', message: 'Unclosed "{"' }));

    // $ … $ and \[ … \]
    let open = null;
    for (let i = 0; i < src.length; i++) {
      const c = src[i];
      if (c === '\\') {
        if (src[i + 1] === '[') { if (!open) open = { pos: i, kind: '\\[' }; i++; continue; }
        if (src[i + 1] === ']') { if (open && open.kind === '\\[') open = null; i++; continue; }
        i++;
        continue;
      }
      if (c === '$') {
        const dd = src[i + 1] === '$';
        const kind = dd ? '$$' : '$';
        if (open && open.kind === kind) open = null;
        else if (!open) open = { pos: i, kind };
        if (dd) i++;
      }
    }
    if (open) problems.push({ line: lineOf(src, open.pos), severity: 'error', message: `Unclosed ${open.kind === '\\[' ? '\\[ … \\]' : open.kind + ' math'}` });

    // labels, refs, citations
    const labels = new Map();
    for (let m, re = /\\label\{([^}]*)\}/g; (m = re.exec(src));) {
      const key = m[1].trim();
      if (labels.has(key)) {
        problems.push({ line: lineOf(src, m.index), severity: 'warning', message: `Duplicate \\label{${key}} (first on line ${labels.get(key)})` });
      } else labels.set(key, lineOf(src, m.index));
    }
    for (const m of src.matchAll(/[[,]\s*label\s*=\s*\{?([^,{}\]]+)/g)) if (!labels.has(m[1].trim())) labels.set(m[1].trim(), lineOf(src, m.index));
    for (let m, re = /\\(?:eq|auto|c|C|page|name)?ref\{([^}]*)\}/g; (m = re.exec(src));) {
      m[1].split(',').map(k => k.trim()).filter(Boolean).forEach(key => {
        if (!labels.has(key) && !key.includes('#')) problems.push({ line: lineOf(src, m.index), severity: 'warning', message: `Reference to unknown label "${key}"` });
      });
    }
    const bib = new Set();
    for (const m of String(known.bib || '').matchAll(/@\w+\s*[{(]\s*([^\s,{}]+)\s*,/g)) bib.add(m[1]);
    for (const m of String(known.bbl || '').matchAll(/\\bibitem\s*(?:\[(?:[^\[\]]|\[[^\]]*\])*\])?\s*(?:%\s*)?\{([^}]*)\}/g)) bib.add(m[1].trim());
    const elsewhere = !bib.size && /\\(?:bibliography|addbibresource)\s*[[{]/.test(src); // in a file this can't see
    for (let m, re = /\\bibitem\s*(?:\[[^\]]*\])?\{([^}]*)\}/g; (m = re.exec(src));) bib.add(m[1].trim());
    for (let m, re = /\\(?:cite|citep|citet|parencite|textcite|autocite)(?:\[[^\]]*\])*\{([^}]*)\}/g; (m = re.exec(src));) {
      m[1].split(',').map(k => k.trim()).filter(Boolean).forEach(key => {
        if (!bib.has(key) && !elsewhere) {
          problems.push({ line: lineOf(src, m.index), severity: 'warning',
            message: bib.size ? `Citation "${key}" is not in the bibliography` : `Citation "${key}" but there is no bibliography` });
        }
      });
    }

    // TikZJax runs plain TeX with Computer Modern only.
    for (let m, re = /\\begin\{(tikzpicture|tikzcd)\}([\s\S]*?)\\end\{\1\}/g; (m = re.exec(src));) {
      const bad = /[^\x00-\x7F]/.exec(m[2]);
      if (bad) {
        problems.push({ line: lineOf(src, m.index + m[0].indexOf(bad[0])), severity: 'warning',
          message: `TikZ can't typeset "${bad[0]}": pictures are compiled by plain TeX, so labels must be ASCII` });
      }
    }

    // tabular rows vs column spec
    const tabRe = /\\begin\{(tabular\*?|tabularx|tabulary|longtable)\}/g;
    for (let m; (m = tabRe.exec(src));) {
      const endIdx = src.indexOf('\\end{' + m[1] + '}', m.index);
      const body = src.slice(m.index + m[0].length, endIdx < 0 ? src.length : endIdx);
      if (/\\begin\{(?:tabular|longtable)/.test(body)) continue; // the inner table is checked by itself
      const before = /^\s*(?:\[[^\]]*\]\s*)?/.exec(body)[0].length;
      let args = groupsAt(body, before);
      if (/[*xy]$/.test(m[1]) && args.length > 1) args = args.slice(1); // the width
      if (!args.length) continue;
      const specM = [body.slice(0, args[0].end), args[0].text];
      let spec = specM[1].replace(/[@!><]\s*\{(?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*\}/g, '').replace(/([pmbXSwW])\s*(?:\{(?:[^{}]|\{[^{}]*\})*\})+/g, '$1').replace(/\|/g, '');
      spec = spec.replace(/\*\{(\d+)\}\{([^{}]*)\}/g, (x, n, sub) => sub.repeat(+n));
      const cols = (spec.match(/[lcrpmbXSJ]/g) || []).length;
      if (!cols || /[a-zA-Z]/.test(spec.replace(/[lcrpmbXSJwW]/g, ''))) continue; // \newcolumntype: unknown here
      const rows = body.slice(specM[0].length).split(/\\\\/);
      let offset = m.index + m[0].length + specM[0].length;
      rows.forEach((row, i) => {
        const start = offset;
        offset += row.length + 2;
        const clean = row.replace(/\\(?:hline|toprule|midrule|bottomrule|addlinespace)\b/g, '')
          .replace(/\\(?:cline|cmidrule)\s*(?:\([^)]*\))?\s*\{[^}]*\}/g, '')
          .replace(/\\rowcolor\s*(?:\[[^\]]*\])?\s*\{[^}]*\}/g, '');
        if (!clean.trim() || i === rows.length - 1 && !clean.includes('&')) return;
        let count = 0, depth = 0;
        for (let j = 0; j < clean.length; j++) {
          const c = clean[j];
          if (c === '\\') { j++; continue; }
          if (c === '{') depth++;
          else if (c === '}') depth--;
          else if (c === '&' && depth === 0) count++;
        }
        let cells = count + 1;
        for (let mm, mre = /\\multicolumn\s*\{(\d+)\}/g; (mm = mre.exec(clean));) cells += +mm[1] - 1;
        if (cells > cols) { // fewer is fine: the rest of the row is empty
          problems.push({ line: lineOf(src, start + (row.length - row.trimStart().length)), severity: 'warning',
            message: `Row has ${cells} cell${cells === 1 ? '' : 's'}, but the table has ${cols} columns` });
        }
      });
    }

    return problems;
  }

  // known: { bib, bbl }, when the bibliography is in a file of its own.
  hx.lintSource = function (text, known) {
    const problems = lintLatex(text, known || {}).concat(frontMatterProblems(text));
    problems.sort((a, b) => a.line - b.line || (a.severity === b.severity ? 0 : a.severity === 'error' ? -1 : 1));
    return problems;
  };

  // Image paths a post references, for the editor to look up in the repo.
  hx.referencedImages = function (text) {
    const out = [];
    const src = mask(text);
    const re = /\\includegraphics\*?\s*(?:\[[^\]]*\])?\s*\{([^}]*)\}/g;
    for (let m; (m = re.exec(src));) {
      const path = m[1].trim();
      if (path && !/^(https?:|data:)/.test(path)) out.push({ path, line: lineOf(src, m.index) });
    }
    return out;
  };
})();

// ── src/embed.js ──
// Self-contained output: images as base64 data URIs, and whole documents as
// one HTML file with the stylesheets, fonts, TikZ pictures and script inside.
//
// Files come from fetch in a browser and from the file system (or fetch, for
// URLs) in Node. options.read replaces either: it gets the path as written
// and returns the file, or nothing to fall back to the normal way.
(function () {
  'use strict';

  const inBrowser = typeof document !== 'undefined';
  const URL_LIKE = /^(?:[a-z][a-z0-9+.-]+:|\/\/)/i; // two letters or more: C:\ is a path

  const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  // ── Reading files ──
  function nodeModule(name) {
    const p = typeof process === 'object' && process;
    if (p && p.getBuiltinModule) return p.getBuiltinModule(name);
    throw new Error('reading files needs Node 20.16 or later, or a `read` option');
  }

  // Where `path` points: a URL, or a file path in Node.
  function resolvePath(path, base) {
    if (inBrowser) return new URL(path, new URL(base || '', document.baseURI)).href;
    if (path.startsWith('//')) return 'https:' + path;
    if (URL_LIKE.test(path)) return path;
    if (base && URL_LIKE.test(base)) return new URL(path, base).href;
    return nodeModule('node:path').resolve(base || '.', path);
  }

  async function fromResponse(resp) {
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    return { bytes: new Uint8Array(await resp.arrayBuffer()), type: resp.headers.get('content-type') || '' };
  }

  async function toFile(got) {
    if (typeof got === 'string') return { bytes: new TextEncoder().encode(got), type: '' };
    if (typeof Response !== 'undefined' && got instanceof Response) return fromResponse(got);
    if (typeof Blob !== 'undefined' && got instanceof Blob) return { bytes: new Uint8Array(await got.arrayBuffer()), type: got.type };
    if (ArrayBuffer.isView(got)) return { bytes: new Uint8Array(got.buffer, got.byteOffset, got.byteLength), type: '' };
    return { bytes: new Uint8Array(got), type: '' };
  }

  async function readFile(path, options) {
    const { base, read } = options || {};
    if (read) {
      const got = await read(path);
      if (got != null) return toFile(got);
    }
    const at = resolvePath(path, base);
    if (inBrowser || /^(?:https?|data|blob):/i.test(at)) return fromResponse(await fetch(at));
    const fs = nodeModule('node:fs/promises');
    const file = /^file:/i.test(at) ? new URL(at) : at;
    try {
      return toFile(await fs.readFile(file));
    } catch (e) {
      // A path written for the browser may be percent-encoded (my%20plot.png).
      if (typeof file !== 'string' || !/%[0-9a-f]{2}/i.test(path)) throw e;
      return toFile(await fs.readFile(resolvePath(decodeURI(path), base)));
    }
  }
  const readBytes = async (path, options) => (await readFile(path, options)).bytes;
  const toBytes = async (got) => (await toFile(got)).bytes;
  const readText = async (path, options) => new TextDecoder().decode((await readFile(path, options)).bytes);

  // ── Data URIs ──
  const TYPES = {
    png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', avif: 'image/avif',
    svg: 'image/svg+xml', bmp: 'image/bmp', ico: 'image/x-icon',
  };

  // The content decides, then the server, then the extension: files are often
  // misnamed, and a missing file may come back as an HTML page with status 200.
  function imageType(path, file) {
    const head = String.fromCharCode(...file.bytes.subarray(0, 16));
    if (head.startsWith('\x89PNG')) return TYPES.png;
    if (head.startsWith('\xff\xd8\xff')) return TYPES.jpg;
    if (head.startsWith('GIF8')) return TYPES.gif;
    if (head.startsWith('RIFF') && head.slice(8, 12) === 'WEBP') return TYPES.webp;
    if (/^ftypavi[fs]/.test(head.slice(4))) return TYPES.avif;
    const text = new TextDecoder().decode(file.bytes.subarray(0, 4096)).replace(/^\ufeff/, '').trimStart();
    if (/^(?:<\?xml|<!--|<!doctype svg|<svg)/i.test(text) && /<svg[\s>]/i.test(new TextDecoder().decode(file.bytes))) return TYPES.svg;
    if (/^(?:<!doctype html|<html)/i.test(text)) throw new Error('got an HTML page instead of an image');
    const said = file.type.split(';')[0].trim().toLowerCase();
    if (said.startsWith('image/')) return said;
    const ext = (/\.([a-z0-9]+)(?:[?#].*)?$/i.exec(path) || [, ''])[1].toLowerCase();
    if (TYPES[ext]) return TYPES[ext];
    throw new Error('not an image');
  }

  function base64(bytes) {
    if (typeof Buffer === 'function' && Buffer.from) return Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).toString('base64');
    let s = '';
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(s);
  }
  const dataUri = (bytes, type) => `data:${type};base64,${base64(bytes)}`;

  // ── PDF and EPS figures ──
  // Browsers can't show them as images. In a browser PDF.js draws the first
  // page; in Node the usual command-line tools do, if they are installed.
  const PDFJS = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/legacy/build/';
  let pdfjs = null;
  async function drawPdf(bytes, options) {
    if (!inBrowser) {
      const run = (cmd, args) => new Promise((resolve, reject) => {
        const child = nodeModule('node:child_process').execFile(cmd, args, { encoding: 'buffer', maxBuffer: 1 << 28 },
          (error, out) => (error || !out.length ? reject(error || new Error('no output')) : resolve(new Uint8Array(out))));
        child.stdin.on('error', () => {});
        child.stdin.end(bytes);
      });
      const eps = bytes[0] !== 0x25 || bytes[1] !== 0x50 || bytes[2] !== 0x44; // not %PD(F)
      try {
        if (eps) return dataUri(await run('gs', ['-q', '-dSAFER', '-dBATCH', '-dNOPAUSE', '-dEPSCrop', '-r200', '-sDEVICE=png16m', '-dTextAlphaBits=4', '-dGraphicsAlphaBits=4', '-sOutputFile=-', '-']), TYPES.png);
        const svg = await run('pdftocairo', ['-svg', '-f', '1', '-l', '1', '-', '-']);
        if (svg.length < 1.5e6) return dataUri(svg, TYPES.svg);
        return dataUri(await run('pdftocairo', ['-png', '-singlefile', '-r', '200', '-', '-']), TYPES.png);
      } catch (error) {
        throw new Error(error.code === 'ENOENT' ? `drawing it needs ${eps ? 'gs (Ghostscript)' : 'pdftocairo (Poppler)'}` : `it can't be drawn: ${error.message}`);
      }
    }
    if (bytes[1] !== 0x50 || bytes[2] !== 0x44) throw new Error('browsers can\'t show EPS figures; convert it to PDF, SVG or PNG');
    const base = (options && options.pdfjsBase) || PDFJS;
    pdfjs = pdfjs || import(/* @vite-ignore */ /* webpackIgnore: true */ base + 'pdf.min.mjs').then(lib => {
      lib.GlobalWorkerOptions.workerSrc = base + 'pdf.worker.min.mjs';
      return lib;
    });
    pdfjs.catch(() => { pdfjs = null; });
    // PDF.js takes the bytes over, so it gets a copy.
    const task = (await pdfjs).getDocument({ data: bytes.slice(), isEvalSupported: false, cMapUrl: base.replace(/legacy\/build\/$/, 'cmaps/'), cMapPacked: true, standardFontDataUrl: base.replace(/legacy\/build\/$/, 'standard_fonts/') });
    try {
      const page = await (await task.promise).getPage(1);
      const natural = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale: Math.min(4, Math.max(1, 1600 / natural.width)) });
      const canvas = Object.assign(document.createElement('canvas'), { width: Math.ceil(viewport.width), height: Math.ceil(viewport.height) });
      await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
      const uri = canvas.toDataURL('image/png');
      naturalWidth.set(uri, natural.width);
      return uri;
    } finally { task.destroy(); }
  }
  const isPdfOrEps = (b) => /^(?:%PDF|%!PS|\xc5\xd0\xd3\xc6)/.test(String.fromCharCode(...b.subarray(0, 4)));

  const naturalWidth = new Map(); // drawn PDF → its width in points

  async function imageUri(path, options) {
    const file = await readFile(path, options);
    if (!file.bytes.length) throw new Error('the file is empty');
    if (isPdfOrEps(file.bytes)) return drawPdf(file.bytes, options);
    return dataUri(file.bytes, imageType(path, file));
  }

  const report = (options, what, error) => hx.report(options, what, error);

  // ── Missing figures ──
  // A box with the file's name stands where the figure would be, as wide as
  // the figure, so that the caption and the text around it keep their place.
  const nameOf = (path) => path.split(/[?#]/)[0].split('/').pop() || path;
  function placeholder(path, style) {
    const name = nameOf(path);
    const width = (/(?:^|;)\s*(width:[^;"]+)/.exec(style || '') || [])[1];
    return `<span class="latex-missing" role="img" data-path="${esc(path)}" aria-label="Missing figure: ${esc(name)}"${width ? ` style="${width}"` : ''}><span>${esc(name)}</span></span>`;
  }
  function showMissing(img, path) {
    const holder = document.createElement('div');
    holder.innerHTML = placeholder(path, img.getAttribute('style'));
    img.replaceWith(holder.firstChild);
  }

  // ── Images ──
  const isData = (src) => /^data:/i.test(src);

  // On a page, images already read stay in memory, so that an editor that
  // renders on every keystroke swaps them in without a flicker. One cache per
  // `read`: two readers may give different files for one path.
  const caches = new WeakMap();
  function cacheFor(options) {
    const key = (options && options.read) || caches;
    if (!caches.has(key)) caches.set(key, new Map());
    return caches.get(key);
  }

  // For files that change while the page is open.
  const forget = (read) => caches.delete(read);
  // Puts an image that was read before in at once; false when it wasn't.
  function fromCache(img, options) {
    let hit;
    try { hit = cacheFor(options).get(resolvePath(srcOf(img), options && options.base)); } catch (_) { /* not a path */ }
    if (hit && hit.uri) setUri(img, hit.uri);
    return !!(hit && hit.uri);
  }

  // Nothing is left to load later, and a lazy image could print as a blank.
  // An image that waits to be read has its path in data-src.
  const srcOf = (img) => img.dataset.src || img.getAttribute('src') || '';
  function setUri(img, uri) {
    delete img.dataset.src;
    img.removeAttribute('loading');
    // scale=0.3 of a page 468 points wide, as in most papers.
    if (img.dataset.scale && !img.hasAttribute('width') && naturalWidth.has(uri)) img.style.width = `${Math.min(100, Math.round(naturalWidth.get(uri) * img.dataset.scale / 4.68))}%`;
    img.src = uri;
  }

  // options.only: just these images, for loading them as they come into view.
  async function embedInElement(root, options) {
    const cache = cacheFor(options);
    const jobs = new Map();
    const failed = [];
    ((options && options.only) || root.querySelectorAll('img.latex-img')).forEach(img => {
      const src = srcOf(img);
      if (!src || isData(src)) return;
      let key;
      try { key = resolvePath(src, options && options.base); } catch (_) { return; }
      const hit = cache.get(key);
      if (hit && hit.uri) { setUri(img, hit.uri); return; }
      if (!hit) {
        const entry = {};
        cache.set(key, entry);
        entry.ready = imageUri(src, options).then(uri => (entry.uri = uri), error => {
          cache.delete(key); // it may exist next time
          report(options, src, error);
          return null;
        });
      }
      const job = jobs.get(key) || { src, ready: cache.get(key).ready, imgs: [] };
      job.imgs.push(img);
      jobs.set(key, job);
    });
    await Promise.all([...jobs.values()].map(async ({ src, ready, imgs }) => {
      const uri = await ready;
      if (!uri) {
        failed.push(src);
        imgs.forEach(img => {
          if (!img.isConnected) return;
          // Another site may let the page show an image it can't read.
          if (options && options.own && !URL_LIKE.test(src)) { showMissing(img, src); return; }
          img.onerror = () => showMissing(img, src);
          delete img.dataset.src;
          img.src = src;
        });
        return;
      }
      // The page may have given the image another source in the meantime.
      imgs.forEach(img => { if (srcOf(img) === src) setUri(img, uri); });
    }));
    return failed;
  }

  const unesc = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
  const IMG = /(<img class="latex-img" src=")([^"]*)("[^>]*>)/g;

  async function embedInHtml(html, options) {
    const uris = new Map();
    for (const m of html.matchAll(IMG)) if (m[2] && !isData(m[2])) uris.set(m[2], null);
    await Promise.all([...uris.keys()].map(async (src) => {
      try { uris.set(src, await imageUri(unesc(src), options)); }
      catch (error) { report(options, unesc(src), error); }
    }));
    return html.replace(IMG, (m, before, src, after) =>
      uris.get(src) ? before + uris.get(src) + after.replace(' loading="lazy"', '')
        : !src || isData(src) || URL_LIKE.test(unesc(src)) ? m : placeholder(unesc(src), (/style="([^"]*)"/.exec(after) || [])[1]));
  }

  // ── How large a picture is before it is drawn ──
  // In CSS pixels, as pdfLaTeX counts: a PDF by its CropBox, a bitmap by the
  // resolution it names, or 72 dots per inch. null when the file doesn't say.
  async function imageSize(bytes) {
    const at = (i) => (bytes[i] << 8) | bytes[i + 1], long = (i) => at(i) * 65536 + at(i + 2);
    const latin = (b) => { let t = ''; for (let i = 0; i < b.length; i += 0x8000) t += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return t; };
    const sized = (w, h, x, y) => (w > 0 && h > 0 ? { w: w * 96 / (x || 72), h: h * 96 / (y || x || 72) } : null);
    if (bytes[0] === 0x89 && bytes[1] === 0x50) {
      let x = 0, y = 0;
      for (let i = 8; i + 12 < bytes.length;) {
        const type = latin(bytes.subarray(i + 4, i + 8));
        if (type === 'pHYs' && bytes[i + 16] === 1) { x = Math.round(long(i + 8) * 0.0254); y = Math.round(long(i + 12) * 0.0254); }
        if (type === 'IDAT') break;
        i += 12 + long(i);
      }
      return sized(long(16), long(20), x, y);
    }
    if (bytes[0] === 0xff && bytes[1] === 0xd8) {
      let x = 0, y = 0;
      for (let i = 2; i + 9 < bytes.length;) {
        if (bytes[i] !== 0xff) { i++; continue; }
        const m = bytes[i + 1];
        if (m === 0xff || (m >= 0xd0 && m <= 0xd9)) { i += m === 0xff ? 1 : 2; continue; }
        if (m === 0xe0 && latin(bytes.subarray(i + 4, i + 8)) === 'JFIF') { const k = { 1: 1, 2: 2.54 }[bytes[i + 11]]; if (k) { x = at(i + 12) * k; y = at(i + 14) * k; } }
        if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return sized(at(i + 7), at(i + 5), x, y);
        i += 2 + at(i + 2);
      }
      return null;
    }
    if (bytes[0] === 0x47 && bytes[1] === 0x49) return sized(bytes[6] | (bytes[7] << 8), bytes[8] | (bytes[9] << 8));
    if (bytes[0] === 0x25 && bytes[1] === 0x50) {
      const text = latin(bytes);
      const box = (t) => {
        const num = '\\s*(-?[\\d.]+)', find = (name) => new RegExp(`/${name}\\s*\\[${num}${num}${num}${num}`).exec(t), m = find('CropBox') || find('MediaBox');
        if (!m) return null;
        const w = Math.abs(m[3] - m[1]), h = Math.abs(m[4] - m[2]);
        return /\/Rotate\s+-?(?:90|270)\b/.test(t) ? sized(h, w) : sized(w, h);
      };
      const got = box(text);
      if (got) return got;
      // The page is in a compressed part of the file.
      for (const m of text.matchAll(/\/Type\s*\/ObjStm\b[^]{0,400}?stream\r?\n/g)) {
        const from = m.index + m[0].length, to = text.indexOf('endstream', from);
        if (to < 0) break;
        const inner = new DecompressionStream('deflate'), out = new Response(inner.readable).arrayBuffer().catch(() => null), pen = inner.writable.getWriter();
        pen.write(bytes.slice(from, to)).catch(() => {});
        pen.close().catch(() => {});
        // Bytes after the end of the data are an error to some browsers.
        const plain = await out, size = plain && box(latin(new Uint8Array(plain)));
        if (size) return size;
      }
      return null;
    }
    const svg = /<svg\b[^>]*>/.exec(latin(bytes.subarray(0, 6000)));
    if (svg) {
      const view = /viewBox\s*=\s*["']\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)/.exec(svg[0]);
      const side = (k) => { const m = new RegExp(`\\s${k}\\s*=\\s*["']([\\d.]+)(px|pt|in|cm|mm)?["']`).exec(svg[0]); return m ? m[1] * { px: 1, pt: 4 / 3, in: 96, cm: 37.795, mm: 3.7795 }[m[2] || 'px'] : 0; };
      const w = side('width'), h = side('height');
      if (w && h) return { w, h };
      if (view) return { w: +view[1], h: +view[2] };
    }
    return null;
  }
  // Writes the size of each picture into its tag, so that a page can be laid
  // out before the pictures are drawn. `wait`: at most so many milliseconds;
  // the promise is fulfilled with { html, rest }, rest being a promise of the
  // same with those that took longer, or null.
  async function sizeInHtml(html, options, wait) {
    const sizes = new Map();
    for (const m of html.matchAll(IMG)) if (m[2] && !isData(m[2])) sizes.set(m[2], undefined);
    if (!sizes.size) return { html, rest: null };
    const all = Promise.all([...sizes.keys()].map(async (src) => {
      let size = null;
      try { size = await imageSize((await readFile(unesc(src), options)).bytes); } catch (_) { /* shown as missing later */ }
      sizes.set(src, size);
    }));
    const write = () => html.replace(IMG, (m, before, src, after) => {
      const size = sizes.get(src);
      if (!size) return m;
      const scale = /data-scale="([\d.]+)"/.exec(after);
      let tail = after.replace(/ (?:width|height)="[\d.]+"/g, '').replace(/>$/, ` width="${+size.w.toFixed(1)}" height="${+size.h.toFixed(1)}">`);
      if (scale) tail = tail.replace(/width:[\d.]+%/, `width:${+(size.w * scale[1]).toFixed(1)}px`);
      else tail = tail.replace(/style="(height:[^";]+)"/, 'style="$1;width:auto"');
      return before + src + tail;
    });
    if (wait) await Promise.race([all, new Promise(done => setTimeout(done, wait))]); else await all;
    const open = [...sizes.values()].includes(undefined);
    return { html: write(), rest: open ? all.then(() => ({ html: write(), rest: null })) : null };
  }

  // The same for pictures on a page: each gets its size as soon as it is known,
  // in the order of the text, and onsize(images) is told. A few at a time, so
  // that the first figures don't wait for the last ones.
  const blankOf = (w, h) => `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}'/%3E`;
  async function sizeInElement(root, options, onsize) {
    const jobs = new Map();
    root.querySelectorAll('img.latex-img').forEach(img => { const src = srcOf(img); if (src && !isData(src)) jobs.set(src, [...(jobs.get(src) || []), img]); });
    const queue = [...jobs];
    const next = async () => {
      for (let job; (job = queue.shift());) {
        const [src, imgs] = job;
        let size = null;
        try { size = await imageSize((await readFile(src, options)).bytes); } catch (_) { /* shown as missing later */ }
        if (!size) continue;
        const w = +size.w.toFixed(1), h = +size.h.toFixed(1);
        for (const img of imgs) {
          img.setAttribute('width', w);
          img.setAttribute('height', h);
          if (img.dataset.scale && /%$/.test(img.style.width)) img.style.width = `${+(size.w * img.dataset.scale).toFixed(1)}px`;
          else if (img.style.height && !img.style.width) img.style.width = 'auto';
          if (img.classList.contains('hatex-waiting')) img.src = blankOf(w, h);
        }
        if (onsize) onsize(imgs);
      }
    };
    await Promise.all([next(), next(), next(), next()]);
  }

  // ── One file ──
  const dirOf = (url) => url.replace(/[?#].*$/, '').replace(/[^/\\]*$/, '');

  // @font-face rules with the WOFF2 file inside; faces `keep` turns down go.
  async function embedFonts(css, from, options, keep) {
    const faces = css.match(/@font-face\s*\{[^}]*\}/g) || [];
    const done = new Map(await Promise.all(faces.map(async (face) => {
      const family = (/font-family:\s*["']?([^;"'}]+)/.exec(face) || [, ''])[1].trim();
      if (keep && !keep(family)) return [face, ''];
      const url = (/url\(\s*["']?([^"')]+\.woff2)["']?\s*\)/.exec(face) || [])[1];
      if (!url) return [face, face];
      try {
        const at = URL_LIKE.test(url) ? url : dirOf(from) + url;
        const { bytes } = await readFile(at, options);
        return [face, face.replace(/([;{]\s*)src:[^;}]*/, `$1src:url("${dataUri(bytes, 'font/woff2')}") format("woff2")`)];
      } catch (error) {
        report(options, `the font ${family}`, error);
        return [face, face];
      }
    })));
    return css.replace(/@font-face\s*\{[^}]*\}/g, face => done.get(face));
  }

  function titleOf(source) {
    const front = /^%\s*title:\s*(.+)$/m.exec(source);
    if (front) return front[1].trim().replace(/^(["'])(.*)\1$/, '$2');
    const tex = /\\title\s*(?:\[[^\]]*\])?\s*\{([^{}]*)\}/.exec(source);
    return tex ? tex[1].replace(/\\\\|~|\s+/g, ' ').trim() : '';
  }

  // hatex.js inside a <script> must not contain what ends or nests one.
  const inScript = (js) => js.replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--');

  // tools: { parse, version, selfUrl, tikzDefaults, tikzCompiled, fixTikzFontFaces } from the runtime.
  async function standalone(source, options, tools) {
    const o = Object.assign({}, tools.tikzDefaults, options);
    let body = await embedInHtml(tools.parse(source, o), o);

    // hatex.css and hatex.js, from where this script was loaded.
    const home = o.hatexBase != null ? o.hatexBase : dirOf(tools.selfUrl || '');
    if (!home) throw hx.fail('not-found', 'HaTeX.standalone: pass `hatexBase`, the folder with hatex.js and hatex.css');
    // These come from the library's own folder, not from the document's.
    const lib = { read: o.read, onError: o.onError };
    const need = (path) => readText(path, lib).catch(error => {
      throw hx.fail('not-found', `HaTeX.standalone: can't read ${path}: ${error.message}`, error);
    });
    const katexLink = inBrowser && document.querySelector('link[href*="katex"][href*=".css"]');
    const katexCss = o.katexCss || (katexLink && katexLink.href) ||
      `https://cdn.jsdelivr.net/npm/katex@${(window.katex && window.katex.version) || '0.16.9'}/dist/katex.min.css`;
    const [css, js, maths] = await Promise.all([
      need(home + 'hatex.css'), need(home + 'hatex.js'),
      need(katexCss).then(text => embedFonts(text, katexCss, lib)),
    ]);

    // TikZ pictures: compiled in this session, or saved under tikzSvgBase.
    const svgs = new Map();
    const hashes = [...new Set([...body.matchAll(/data-tikz-hash="([^"]+)"/g)].map(m => m[1]))];
    await Promise.all(hashes.map(async (hash) => {
      let svg = tools.tikzCompiled.get(hash);
      let error = new Error('it has no saved SVG, so readers need a connection to see it');
      if (!svg && o.tikzSvgBase != null) {
        try { svg = await readText(o.tikzSvgBase + hash + '.svg', o); } catch (_) {}
      }
      if (svg && svg.trim().startsWith('<svg')) svgs.set(hash, svg.trim());
      else report(o, `the TikZ picture ${hash}`, error);
    }));
    body = body.replace(/(<div class="latex-tikz" data-tikz-hash="([^"]+)"[^>]*>)<script[\s\S]*?<\/script>/g,
      (m, open, hash) => svgs.has(hash) ? open + svgs.get(hash) : m);
    let tikzFonts = '';
    if (svgs.size) {
      const all = [...svgs.values()].join('');
      const used = new Set([...all.matchAll(/font-family(?:=|:)\s*["']?([\w-]+)/g)].map(m => m[1]));
      const from = o.tikzjaxBase + 'fonts.css';
      try {
        tikzFonts = tools.fixTikzFontFaces(await embedFonts(await readText(from, lib), from, lib, f => used.has(f)), from).trim();
      } catch (error) { report(o, 'the TikZ fonts', error); }
    }

    const pass = { embedImages: false, tikzSvgBase: null, tikzjaxBase: o.tikzjaxBase };
    for (const k of ['copyButtons', 'deckBar', 'zoom', 'animate', 'tikzLive']) if (o[k] !== undefined) pass[k] = o[k];
    const wide = /class="[^"]*\bhatex-deck\b/.test(body) ? '72rem' : /class="[^"]*\bhatex-cols/.test(body) ? '62rem' : '46rem';
    const lang = o.lang || (/[\u3400-\u9fff]/.test(source) ? 'zh' : 'en');
    return `<!doctype html>
<html lang="${esc(lang)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="generator" content="HaTeX ${tools.version}">
<title>${esc(o.title || titleOf(source) || 'Document')}</title>
<style>${maths}</style>
${tikzFonts ? `<style data-hatex-tikz-fonts>${tikzFonts}</style>\n` : ''}<style>${css.replace(/@font-face\s*\{[^}]*url\("fonts\/[^}]*\}\n?/g, '')}</style>
<style>
body { max-width: ${wide}; margin: 3rem auto; padding: 0 1.25rem; }
${o.css || ''}
</style>
</head>
<body>
<article class="hatex"${o.theme ? ` data-theme="${esc(o.theme)}"` : ''}>
${body}
</article>
<script>${inScript(js)}</script>
<script>HaTeX.enhance(document.querySelector('.hatex'), ${JSON.stringify(pass).replace(/</g, '\\u003c')});</script>
</body>
</html>
`;
  }

  // Every image path in an HTML string through `fn`.
  const mapImages = (html, fn) => html.replace(IMG, (m, before, src, after) => before + esc(fn(unesc(src))) + after);

  hx.embed = { imageSize, blankOf, sizeInHtml, sizeInElement, forget, fromCache, embedInElement, embedInHtml, mapImages, srcOf, readText, readBytes, toBytes, unesc, standalone };
})();

// ── src/archive.js ──
// Papers in one file: an item (a zip with the text first and the assets after
// it), any other zip, or an arXiv source (.tar, .tar.gz, or one gzipped .tex).
//
// hx.archive = { open(source, options) → Archive, pack(files, options) → { bytes, head }, isText }
// Archive: { names, text: Map, read(name) → Promise<bytes>, item }
//
// On a server that answers range requests, opening a zip by its URL fetches
// only the text part; an asset is fetched when `read` asks for it.
(function () {
  'use strict';

  const TEXT = /\.(?:tex|ltx|bib|bbl|sty|cls|bst|bbx|cbx|clo|def|cfg|tikz|pgf|txt|md|csv|dat|json)$/i;
  // What HaTeX reads as text. The TeX packages in a paper's folder are not used.
  const isText = (name) => TEXT.test(name) || /(?:^|\/)[^.\/]+$/.test(name);
  const isJunk = (name) => /\/$|(?:^|\/)(?:__MACOSX\/|\.)|(?:^|\/)Thumbs\.db$/i.test(name);
  const utf8 = new TextEncoder();
  const decode = (bytes) => {
    try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes); }
    catch (_) { return new TextDecoder('windows-1252').decode(bytes); } // papers from before UTF-8
  };
  const view = (b) => new DataView(b.buffer, b.byteOffset, b.byteLength);

  async function pipe(bytes, stream) {
    return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
  }
  const inflate = (bytes) => pipe(bytes, new DecompressionStream('deflate-raw'));
  const deflate = (bytes) => pipe(bytes, new CompressionStream('deflate-raw'));

  // ── Zip: reading ──
  // Entries from the central directory at the end of the file.
  function directory(tail, size) {
    const v = view(tail);
    let end = tail.length - 22;
    while (end >= 0 && v.getUint32(end, true) !== 0x06054b50) end--;
    if (end < 0) return null;
    const count = v.getUint16(end + 10, true);
    let at = v.getUint32(end + 16, true) - (size - tail.length);
    if (at < 0) return { from: size - tail.length + at }; // starts before this tail
    const entries = [];
    for (let i = 0; i < count; i++) {
      if (v.getUint32(at, true) !== 0x02014b50) throw hx.fail('bad-archive', 'the zip file is damaged');
      const n = v.getUint16(at + 28, true);
      entries.push({
        name: decode(tail.subarray(at + 46, at + 46 + n)),
        method: v.getUint16(at + 10, true), size: v.getUint32(at + 20, true), at: v.getUint32(at + 42, true),
      });
      at += 46 + n + v.getUint16(at + 30, true) + v.getUint16(at + 32, true);
    }
    return { entries };
  }

  async function unpackEntry(bytes, e) {
    const v = view(bytes);
    if (v.getUint32(0, true) !== 0x04034b50) throw hx.fail('bad-archive', 'the zip file is damaged');
    const from = 30 + v.getUint16(26, true) + v.getUint16(28, true);
    const data = bytes.subarray(from, from + e.size);
    if (data.length < e.size) return null; // the name field was longer than expected
    if (e.method === 0) return data;
    if (e.method === 8) return inflate(data);
    throw new Error(`${e.name} is compressed in a way browsers can't read`);
  }

  // The entries at the front, read in order, as an item stores its text.
  // null when the file is not laid out like that.
  async function front(bytes) {
    const v = view(bytes);
    const out = new Map();
    let at = 0;
    while (at + 30 <= bytes.length && v.getUint32(at, true) === 0x04034b50) {
      const size = v.getUint32(at + 18, true), n = v.getUint16(at + 26, true);
      if (v.getUint16(at + 6, true) & 8) return null; // sizes come after the data
      const end = at + 30 + n + v.getUint16(at + 28, true) + size;
      if (end > bytes.length) return null;
      const name = decode(bytes.subarray(at + 30, at + 30 + n));
      out.set(name, decode(await unpackEntry(bytes.subarray(at, end), { name, size, method: v.getUint16(at + 8, true) })));
      at = end;
    }
    return at === bytes.length && out.size ? out : null;
  }

  // The length of the text part, when a zip is laid out as an item: all text
  // first, then the assets, stored as they are. Otherwise 0.
  function headOf(bytes, entries) {
    const list = entries.slice().sort((a, b) => a.at - b.at);
    const n = list.findIndex(e => !isText(e.name)), v = view(bytes);
    const rest = n < 0 ? [] : list.slice(n);
    if (!list.length || list[0].at || list[0].name !== 'item.json' || n === 0 || rest.some(e => isText(e.name) || e.method)) return 0;
    if (list.some(e => v.getUint16(e.at + 6, true) & 8)) return 0;
    if (n > 0) return list[n].at;
    const last = list[list.length - 1];
    return last.at + 30 + v.getUint16(last.at + 26, true) + v.getUint16(last.at + 28, true) + last.size;
  }

  // bytes of [from, to) of a file on a server, or the whole file if it
  // doesn't do ranges: { bytes, whole, size }.
  async function fetchRange(url, from, to, init) {
    const range = from < 0 ? `bytes=${from}` : `bytes=${from}-${to - 1}`;
    const resp = await fetch(url, Object.assign({}, init, { headers: { Range: range } }));
    if (resp.status === 416) return fetchAll(url, init);
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const bytes = new Uint8Array(await resp.arrayBuffer());
    if (resp.status !== 206) return { bytes, whole: true, size: bytes.length };
    const total = +(/\/(\d+)$/.exec(resp.headers.get('content-range') || '') || [])[1];
    return { bytes, whole: false, size: total || 0 };
  }
  async function fetchAll(url, init) {
    const resp = await fetch(url, init);
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const bytes = new Uint8Array(await resp.arrayBuffer());
    return { bytes, whole: true, size: bytes.length };
  }

  async function openZipUrl(url, head, init) {
    let text = null;
    if (head) {
      const got = await fetchRange(url, 0, head, init);
      if (got.whole) return fromBytes(got.bytes);
      text = await front(got.bytes);
    }
    let listed = null;
    const list = () => (listed = listed || (async () => {
      let got = await fetchRange(url, -66000);
      if (got.whole) return { whole: got.bytes, entries: directory(got.bytes, got.size).entries };
      let dir = directory(got.bytes, got.size);
      if (dir && dir.from !== undefined) {
        got = await fetchRange(url, dir.from, got.size);
        dir = directory(got.bytes, got.size);
      }
      if (!dir) throw hx.fail('bad-archive', 'not a zip file');
      return { entries: dir.entries };
    })().catch(error => { listed = null; throw error; }));
    const readEntry = async (e, whole) => {
      if (whole) return unpackEntry(whole.subarray(e.at), e);
      // The local header may carry more than the directory says; 300 bytes cover it.
      const { bytes } = await fetchRange(url, e.at, e.at + 30 + utf8.encode(e.name).length + 300 + e.size);
      return (await unpackEntry(bytes, e)) || unpackEntry((await fetchAll(url)).bytes.subarray(e.at), e);
    };
    if (!text) {
      const { entries, whole } = await list();
      const wanted = entries.filter(e => isText(e.name) && !isJunk(e.name));
      // Text that lies together, as in an item, comes in one request.
      const from = Math.min(...wanted.map(e => e.at)), to = Math.max(...wanted.map(e => e.at + 330 + e.name.length * 3 + e.size));
      const near = !whole && wanted.length > 1 && to - from < 200000 + 2 * wanted.reduce((n, e) => n + e.size, 0) ? (await fetchRange(url, from, to)) : null;
      const readText = async (e) => {
        const got = near && (near.whole ? near.bytes.subarray(e.at) : near.bytes.subarray(e.at - from));
        return decode((got && await unpackEntry(got, e)) || await readEntry(e, whole));
      };
      text = new Map(await Promise.all(wanted.map(async e => [e.name, await readText(e)])));
    }
    return {
      text,
      names: async () => (await list()).entries.map(e => e.name).filter(n => !isJunk(n)),
      read: async (name) => {
        const { entries, whole } = await list();
        const e = entries.find(x => x.name === name);
        return e ? readEntry(e, whole) : null;
      },
    };
  }

  // ── Whole files ──
  function untar(bytes) {
    const files = new Map();
    const str = (at, n) => decode(bytes.subarray(at, at + n)).replace(/\0[\s\S]*$/, '');
    let long = '';
    for (let at = 0; at + 512 <= bytes.length && bytes[at];) {
      const size = parseInt(str(at + 124, 12).trim() || '0', 8) || 0;
      const type = String.fromCharCode(bytes[at + 156] || 48);
      const data = bytes.subarray(at + 512, at + 512 + size);
      const prefix = str(at + 257, 5) === 'ustar' ? str(at + 345, 155) : '';
      if (type === 'L') long = decode(data).replace(/\0[\s\S]*$/, '');
      else if (type === 'x') long = (/\d+ path=([^\n]*)\n/.exec(decode(data)) || [, ''])[1];
      else {
        const name = long || (prefix ? prefix + '/' : '') + str(at, 100);
        if (type === '0' || type === '7') files.set(name.replace(/^\.\//, ''), data);
        long = '';
      }
      at += 512 + Math.ceil(size / 512) * 512;
    }
    return files;
  }

  async function fromBytes(bytes) {
    if (bytes[0] === 0x1f && bytes[1] === 0x8b) {
      const inner = await pipe(bytes, new DecompressionStream('gzip'));
      // A single file from arXiv has no name of its own.
      return isTar(inner) ? fromFiles(untar(inner)) : fromFiles(new Map([['main.tex', inner]]));
    }
    if (bytes[0] === 0x50 && bytes[1] === 0x4b) {
      const dir = directory(bytes, bytes.length);
      if (!dir || !dir.entries) throw hx.fail('bad-archive', 'the zip file is damaged');
      const files = await Promise.all(dir.entries.filter(e => !isJunk(e.name)).map(async e => [e.name, await unpackEntry(bytes.subarray(e.at), e)]));
      return Object.assign(fromFiles(new Map(files)), { head: headOf(bytes, dir.entries) });
    }
    if (isTar(bytes)) return fromFiles(untar(bytes));
    if (String.fromCharCode(...bytes.subarray(0, 4)) === '%PDF') throw hx.fail('no-source', 'this is a PDF; HaTeX needs the LaTeX source');
    throw hx.fail('bad-archive', 'not a zip or tar file');
  }
  const isTar = (b) => b.length > 512 && String.fromCharCode(...b.subarray(257, 262)) === 'ustar';

  function fromFiles(files) {
    const text = new Map();
    for (const [name, bytes] of files) {
      if (isJunk(name)) files.delete(name);
      else if (isText(name)) text.set(name, decode(bytes));
    }
    return { text, names: async () => [...files.keys()], read: async (name) => files.get(name) || null };
  }

  // ── The item in the archive ──
  // Everything in one folder counts as being at the top.
  function commonFolder(names) {
    const first = /^[^/]+\//.exec(names[0] || '');
    return first && names.every(n => n.startsWith(first[0])) ? first[0] : '';
  }
  async function open(source, options) {
    try { return await openAny(source, options); }
    catch (error) {
      throw hx.fail(/^HTTP |ENOENT|fetch|Failed|NetworkError|not the same/i.test(error.message) || error.code === 'ENOENT' ? 'not-found' : 'bad-archive',
        `HaTeX: can't open ${typeof source === 'string' ? source : 'the file'}: ${error.message}`, error);
    }
  }
  async function openAny(source, options) {
    const o = options || {};
    let got;
    if (typeof source === 'string') {
      if (/\.(?:zip)(?:[?#]|$)/i.test(source) && (typeof document !== 'undefined' || /^https?:/i.test(source))) {
        const url = typeof document !== 'undefined' ? new URL(source, document.baseURI).href : source;
        got = await openZipUrl(url, o.head, o.fetch);
      } else got = await fromBytes(await hx.embed.readBytes(source));
    } else got = await fromBytes(await hx.embed.toBytes(source));

    let folder = commonFolder([...got.text.keys()]);
    if (folder && (await got.names()).some(n => !n.startsWith(folder))) folder = '';
    const text = new Map([...got.text].map(([n, t]) => [n.slice(folder.length), t]));
    let item = {};
    try { item = JSON.parse(text.get('item.json') || '{}') || {}; } catch (_) {}
    const main = hx.mainOf(text, item.main);
    if (!main) throw hx.fail('no-source', 'there is no .tex file in it');
    return {
      text, item, main,
      head: folder ? 0 : got.head || 0,
      names: async () => (await got.names()).map(n => n.slice(folder.length)),
      read: (name) => got.read(folder + name),
    };
  }

  // ── Zip: writing ──
  let crcTable = null;
  function crc32(bytes) {
    if (!crcTable) {
      crcTable = Uint32Array.from({ length: 256 }, (_, n) => {
        for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
        return n;
      });
    }
    let c = -1;
    for (let i = 0; i < bytes.length; i++) c = crcTable[(c ^ bytes[i]) & 255] ^ (c >>> 8);
    return (c ^ -1) >>> 0;
  }

  // files: a Map or object, name → string or bytes. The text goes first,
  // compressed; the assets follow as they are, so that a browser can read
  // each one by its place in the file. `head` is the length of the text part.
  // The same files always give the same bytes.
  async function pack(files, options) {
    const all = new Map(files instanceof Map ? files : Object.entries(files));
    const texts = [], assets = [];
    const sizes = {};
    for (const [name, content] of all) {
      if (isJunk(name) || name === 'item.json') continue;
      const bytes = typeof content === 'string' ? utf8.encode(content) : await hx.embed.toBytes(content);
      if (isText(name)) texts.push([name, bytes]);
      else {
        assets.push([name, bytes]);
        const size = await hx.embed.imageSize(bytes).catch(() => null);
        if (size) sizes[name] = [+size.w.toFixed(1), +size.h.toFixed(1)];
      }
    }
    const byName = (a, b) => (a[0] < b[0] ? -1 : 1);
    const main = hx.mainOf(new Map(texts.map(([n, b]) => [n, decode(b)])), options && options.main);
    if (!main) throw hx.fail('no-source', 'an item needs a .tex file');
    texts.sort((a, b) => (b[0] === main) - (a[0] === main) || byName(a, b));
    assets.sort(byName);
    const item = Object.assign({ item: 1, main }, options && options.meta, Object.keys(sizes).length ? { sizes } : null);
    texts.unshift(['item.json', utf8.encode(JSON.stringify(item) + '\n')]);

    const parts = [], dir = [];
    let at = 0, head = 0;
    const put = (b) => { parts.push(b); at += b.length; };
    const entry = async ([name, bytes], squeeze) => {
      const id = utf8.encode(name);
      const small = squeeze ? await deflate(bytes) : bytes;
      const h = new Uint8Array(30), v = view(h);
      v.setUint32(0, 0x04034b50, true);
      v.setUint16(4, 20, true);
      v.setUint16(6, 0x800, true); // names are UTF-8
      v.setUint16(8, squeeze ? 8 : 0, true);
      v.setUint16(12, 0x21, true); // 1980-01-01: no clock, so equal files pack equally
      v.setUint32(14, crc32(bytes), true);
      v.setUint32(18, small.length, true);
      v.setUint32(22, bytes.length, true);
      v.setUint16(26, id.length, true);
      const c = new Uint8Array(46);
      c.set([0x50, 0x4b, 1, 2, 20, 0]);
      c.set(h.subarray(4, 30), 6);
      view(c).setUint32(42, at, true);
      dir.push(c, id);
      put(h); put(id); put(small);
    };
    for (const t of texts) await entry(t, true);
    head = at;
    for (const a of assets) await entry(a, false);
    const from = at;
    dir.forEach(put);
    const e = new Uint8Array(22), v = view(e);
    v.setUint32(0, 0x06054b50, true);
    v.setUint16(8, dir.length / 2, true);
    v.setUint16(10, dir.length / 2, true);
    v.setUint32(12, at - from, true);
    v.setUint32(16, from, true);
    put(e);
    const bytes = new Uint8Array(at);
    parts.reduce((n, p) => { bytes.set(p, n); return n + p.length; }, 0);
    return { bytes, head, item };
  }

  hx.archive = { open, pack, isText };
})();

// ── src/paper.js ──
// HaTeX.create({ workdir }) → a paper: LaTeX in, HTML out, with every file the
// source names (\input, \includegraphics, .bib, saved TikZ pictures) read
// from the working directory: a folder in Node, a URL in a browser.
// HaTeX.open(file) → the same for a paper in one file (src/archive.js), with
// its files at hand: a main file, meta data, and pack() to write it again.
//
// hx.createPaper(options, api), hx.openPaper(source, options, api)
// api: { parse, enhance, standalone, lint, selfUrl, version } from the runtime.
(function () {
  'use strict';

  const inBrowser = typeof document !== 'undefined';
  const KATEX = 'https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/';

  const isTexName = (s) => /^[^\n\\{}$%]+\.tex$/i.test(s.trim());
  const isUrlOrRoot = (p) => /^(?:[a-z][a-z0-9+.-]+:|[/#])/i.test(p);

  const { slash, argOf } = hx;
  const warn = (options, what, error) => hx.report(options, what, error);

  // ── KaTeX and the stylesheets, when the page hasn't loaded them ──
  const loading = new Map(); // url → promise, shared by all papers
  function load(url, make) {
    if (!loading.has(url)) {
      loading.set(url, new Promise((resolve, reject) => {
        const el = make(url);
        el.onload = resolve;
        el.onerror = () => { loading.delete(url); el.remove(); reject(new Error(`can't load ${url}`)); };
        // First in <head>, so that the page's own styles still win.
        document.head.prepend(el);
      }));
    }
    return loading.get(url);
  }
  const loadScript = (url) => load(url, src => Object.assign(document.createElement('script'), { src }));
  const loadStyle = (url) => load(url, href => Object.assign(document.createElement('link'), { rel: 'stylesheet', href }));

  function hasStyle(className, test) {
    const probe = document.createElement('div');
    probe.className = className;
    probe.style.display = 'none';
    document.documentElement.appendChild(probe);
    const found = test(getComputedStyle(probe));
    probe.remove();
    return found;
  }

  // KaTeX as installed next to the project, or next to HaTeX. Node only.
  function nodeKatex(selfUrl) {
    const { createRequire } = process.getBuiltinModule('node:module');
    for (const from of [process.cwd() + '/', selfUrl]) {
      try {
        const require = createRequire(from);
        return { katex: require('katex'), css: require.resolve('katex').replace(/[^/\\]*$/, 'katex.min.css') };
      } catch (_) {}
    }
    return null;
  }

  // ── What a source says about itself ──
  // LaTeX → the words, with formulas as $…$. `first`: only the first paragraph.
  function plainText(tex, first) {
    const own = window.katex;
    window.katex = { renderToString: (t) => `<i>\u0003${t.replace(/&/g, '&amp;').replace(/</g, '&lt;')}\u0003</i>` };
    let html;
    try { html = hx.parseLatex(tex); } catch (_) { return ''; } finally { window.katex = own; }
    html = html.replace(/<(style|script|svg)\b[\s\S]*?<\/\1>/g, ' ').replace(/<sup class="latex-fn[\s\S]*?<\/sup>/g, '').split('<div class="latex-footnotes')[0];
    const words = (h) => hx.embed.unesc(h.replace(/<\/?(?:strong|em|b|i|code|sup|sub|span|a|u|mark)\b[^>]*>/g, '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' '))
      .replace(/\s+/g, ' ').replace(/ (?=[.,;:!?)\]])/g, '').replace(/\u0003([^\u0003]*)\u0003/g, (m, t) => `$${t.trim()}$`).trim();
    if (!first) return words(html);
    return [...html.matchAll(/<p[ >][\s\S]*?<\/p>/g)].map(m => words(m[0])).find(t => t.length > 20) || '';
  }

  // Front matter ("% ---" lines), then \title and the abstract, then item.json.
  function metaOf(raw, item) {
    const meta = {};
    const source = hx.expand(raw);
    const clean = (t) => t.replace(/%[^\n]*\n/g, '\n').replace(/\\(?:thanks|footnote|vspace\*?|label)\s*\{[^{}]*\}/g, '').replace(/\\\\(?:\[[^\]]*\])?|\\(?:newline|centering|bf|large|Large|LARGE)(?![a-zA-Z])|~/g, ' ').replace(/\s+/g, ' ').trim();
    const title = clean(argOf(source, 'title|icmltitle|aistatstitle'));
    if (title) meta.title = plainText(title);
    const m = hx.mask(source);
    const abs = /\\begin\s*\{abstract\}([\s\S]*?)\\end\s*\{abstract\}/.exec(m);
    const abstract = abs ? source.slice(abs.index + abs[0].indexOf('}') + 1, abs.index + abs[0].lastIndexOf('\\end')) : argOf(source, 'abstract');
    if (abstract) meta.abstract = plainText(abstract);
    for (const [k, v] of Object.entries(item || {})) if (!['item', 'main', 'sizes'].includes(k)) meta[k] = v;
    const front = /^%[ \t]*---[ \t]*\n((?:%.*\n)*?)%[ \t]*---/.exec(source.replace(/\r\n?/g, '\n'));
    if (front) {
      for (const l of front[1].split('\n')) {
        const kv = /^%[ \t]*([\w-]+)[ \t]*:[ \t]*(.*?)[ \t]*$/.exec(l);
        if (kv && kv[2]) meta[kv[1]] = kv[2].replace(/^(["'])(.*)\1$/, '$2');
      }
    }
    if (!meta.excerpt) {
      const text = meta.abstract || plainText(source, true);
      if (text) meta.excerpt = text.length > 240 ? text.slice(0, 240).replace(/\$[^$]*$/, (t, at, all) => ((all.match(/\$/g) || []).length % 2 ? '' : t)).replace(/\s+\S*$/, (t, at) => (at > 120 ? '' : t)) + '…' : text;
    }
    meta.slides = /\\documentclass\s*(?:\[[^\]]*\])?\s*\{beamer\}/.test(m);
    return meta;
  }

  // A paper over some files. `store` is where they are:
  //   { load(path) → Promise<text>, bytes(path) → Promise, onPage(path), text?: Map, names?() }
  function makePaper(defaults, store, api) {
    // Files a source names, read once: path → text, or null when missing.
    const files = new Map();
    const errors = new Map();
    const names = new Map(); // text handed out by `read` → its file name

    async function readFresh(path) {
      let text;
      try { text = await store.load(path); }
      catch (error) { throw hx.fail('not-found', `HaTeX: can't read ${path}${store.where ? ` in ${store.where}` : ''}: ${error.message}`, error); }
      names.set(text, path);
      return text;
    }

    // The document with the files it names, from what is loaded so far.
    // `wanted` collects those that aren't; an empty set means it is done.
    function assemble(source, file, options, wanted, onProblem) {
      return hx.assemble(source, file, Object.assign({}, defaults, options), {
        get: (path) => {
          const text = store.text ? store.lookup(path) : files.get(path);
          if (text === undefined) wanted.add(path);
          return text;
        },
        names: store.text ? [...store.text.keys()] : null,
        why: (path) => (errors.get(path) || { message: 'not in the paper' }).message,
      }, onProblem);
    }

    async function gather(latex, options) {
      let source = latex == null && store.main ? store.lookup(store.main) : String(latex == null ? '' : latex);
      let file = latex == null ? store.main : null;
      if (isTexName(source)) source = await readFresh((file = source.trim()));
      file = file || names.get(source) || null;
      for (;;) {
        const wanted = new Set();
        let problems = [];
        const got = assemble(source, file, options, wanted, (what, error) => problems.push([what, error]));
        if (!wanted.size) {
          problems.forEach(([what, error]) => warn(got.o, what, error));
          return got;
        }
        await Promise.all([...wanted].map(path => store.load(path).then(
          text => files.set(path, text), error => { errors.set(path, error); files.set(path, null); })));
      }
    }

    // ── Figures ──
    // LaTeX looks for a figure in the folders of \graphicspath and adds the
    // extension itself. `read` does the same for the paths in the HTML.
    let candidates = hx.figureNames('');
    const lookIn = (source) => { candidates = hx.figureNames(source); };
    const found = new Map(); // path as written → name of the file
    async function readAsset(path) {
      if (defaults.read) {
        const got = await defaults.read(path);
        if (got != null) return got;
      }
      if (isUrlOrRoot(path)) return null;
      if (found.has(path)) return store.bytes(found.get(path));
      let first = null;
      for (const name of store.names ? await store.pick(candidates(path)) : candidates(path)) {
        try {
          const bytes = await store.bytes(name);
          found.set(path, name);
          return bytes;
        } catch (error) { first = first || error; }
      }
      throw first || new Error('not in the paper');
    }
    // On a page image paths may carry the workdir.
    const readOnPage = (path) => readAsset(store.prefix && path.startsWith(store.prefix) ? path.slice(store.prefix.length) : path);

    function toHtml(got) {
      lookIn(got.source);
      return hx.finish(Object.assign({}, got, { o: Object.assign({}, got.o, { sizes: store.sizes }) }));
    }

    async function needKatex(o) {
      if (window.katex) return;
      if (!inBrowser) {
        const found = nodeKatex(api.selfUrl);
        if (found) window.katex = found.katex;
        else warn(o, 'formulas are left as source', new Error('KaTeX is not installed (npm install katex)'));
      } else if (o.katexBase !== null) {
        await loadScript((o.katexBase || KATEX) + 'katex.min.js').catch(error => warn(o, 'formulas are left as source', error));
      }
    }

    async function needStyles(o) {
      const jobs = [];
      if (o.katexBase !== null && !hasStyle('katex', s => s.fontFamily.includes('KaTeX_Main'))) jobs.push((o.katexBase || KATEX) + 'katex.min.css');
      if (!hasStyle('hatex', s => s.getPropertyValue('--hatex-css').trim())) {
        jobs.push((o.hatexBase != null ? o.hatexBase : api.selfUrl.replace(/[?#].*$/, '').replace(/[^/]*$/, '')) + 'hatex.css?v=' + api.version);
      }
      await Promise.all(jobs.map(url => loadStyle(url).catch(error => warn(o, 'a stylesheet is missing', error))));
    }

    // LaTeX (or the name of a .tex file) → HTML with the images inside.
    async function parse(latex, options) {
      const [got] = await Promise.all([gather(latex, options), needKatex(Object.assign({}, defaults, options))]);
      let html = toHtml(got);
      if (got.o.embedImages !== false) html = await hx.embed.embedInHtml(html, { read: readAsset, onError: got.o.onError, own: true });
      return inBrowser ? hx.embed.mapImages(html, store.onPage) : html;
    }

    // Straight onto the page. When calls overlap, the last one wins.
    const latest = new WeakMap();
    async function render(target, latex, options) {
      const root = typeof target === 'string' ? document.querySelector(target) : target;
      if (!root) throw hx.fail('no-target', `HaTeX: no element matches ${target}`);
      const turn = (latest.get(root) || 0) + 1;
      latest.set(root, turn);
      const early = Object.assign({}, defaults, options);
      const [got] = await Promise.all([gather(latex, options), needKatex(early), needStyles(early)]);
      if (latest.get(root) !== turn) return root;
      root.innerHTML = hx.embed.mapImages(toHtml(got), store.onPage);
      return api.enhance(root, pageOptions(got.o));
    }
    function pageOptions(options) {
      const o = Object.assign({}, defaults, options);
      const tikz = o.tikzSvgBase === undefined ? 'tikz/' : o.tikzSvgBase;
      return Object.assign(o, { base: undefined, read: readOnPage, own: true },
        store.names ? { tikzSvgBase: null, tikzRead: tikz === null ? undefined : readTikz } : { tikzSvgBase: tikz === null ? null : store.onPage(tikz) });
    }
    const readTikz = (hash) => store.pick([`tikz/${hash}.svg`]).then(([name]) => (name ? store.bytes(name).then(b => new TextDecoder().decode(b)) : null));

    // LaTeX → one HTML file with everything inside.
    async function standalone(latex, options) {
      const [got] = await Promise.all([gather(latex, options), needKatex(Object.assign({}, defaults, options))]);
      const { source, o } = got;
      lookIn(source);
      if (!o.katexCss && !inBrowser) {
        const found = nodeKatex(api.selfUrl);
        if (found) o.katexCss = found.css;
      }
      if (!o.title) o.title = metaOf(source, store.item).title;
      return api.standalone(source, Object.assign(o, { base: '', read: async (path) => (isUrlOrRoot(path) ? (defaults.read ? defaults.read(path) : null) : readAsset(path)) }));
    }

    // Problems, with the file and line each one is in.
    async function lint(latex, options) {
      const { source, lines, o } = await gather(latex, options);
      const problems = api.lint(source, Object.assign({}, options, { bib: o.bib, bbl: o.bbl }));
      if (store.names) {
        lookIn(source);
        for (const { path, line } of hx.referencedImages(source)) {
          if (!path.includes('#') && !(await store.pick(candidates(path))).length) problems.push({ line, severity: 'warning', message: `Figure "${path}" is not in the paper` });
        }
        problems.sort((a, b) => a.line - b.line);
      }
      return problems.map(p => { const { file, line } = lines[p.line - 1] || p; return Object.assign({}, p, { file, line }); });
    }

    return { paper: { read: readFresh, parse, render, standalone, lint }, assemble, toHtml, pageOptions, readAsset, found, forget: () => { hx.embed.forget(readAsset); hx.embed.forget(readOnPage); } };
  }

  function librariesOf(defaults) {
    if (defaults.katex) window.katex = defaults.katex;
    if (defaults.Prism) window.Prism = defaults.Prism;
  }

  function createPaper(settings, api) {
    const defaults = Object.assign({}, typeof settings === 'string' ? { workdir: settings } : settings);
    let workdir = String(defaults.workdir || '');
    if (workdir && !/[/\\]$/.test(workdir)) workdir += '/';
    librariesOf(defaults);
    const { paper } = makePaper(defaults, {
      where: workdir,
      prefix: workdir,
      onPage: (path) => (!workdir || !path || isUrlOrRoot(path) ? path : workdir + path),
      bytes: (path) => hx.embed.readBytes(path, { base: workdir }),
      load: async (path) => {
        const text = await hx.embed.readText(path, { base: workdir, read: defaults.read });
        // Some servers answer a missing file with their front page.
        if (/^\s*<(?:!doctype html|html)/i.test(text)) throw new Error('got an HTML page instead');
        return text;
      },
    }, api);
    return Object.assign({ workdir }, paper);
  }

  // ── A paper in one file ──
  async function openPaper(source, options, api) {
    const defaults = Object.assign({}, options);
    librariesOf(defaults);
    const archive = await hx.archive.open(source, defaults);
    const added = new Map(); // assets written since, name → bytes
    const removed = new Set();
    const { text, item } = archive;
    const names = async () => {
      const all = new Set((await archive.names()).filter(n => !removed.has(n)));
      for (const n of [...text.keys(), ...added.keys()]) all.add(n);
      all.delete('item.json');
      return [...all].sort();
    };
    const lookup = (path) => {
      if (text.has(path)) return text.get(path);
      const low = path.toLowerCase();
      for (const [n, t] of text) if (n.toLowerCase() === low) return t;
      return null;
    };
    const bytes = async (name) => {
      if (added.has(name)) return added.get(name);
      if (text.has(name)) return new TextEncoder().encode(text.get(name));
      const got = removed.has(name) ? null : await archive.read(name);
      if (!got) throw new Error('not in the paper');
      return got;
    };
    const store = {
      main: archive.main, text, item, lookup, names, bytes,
      sizes: item.sizes || {},
      onPage: (path) => path,
      load: async (path) => { const t = lookup(slash(path)); if (t === null) throw new Error('not in the paper'); return t; },
      pick: async (paths) => {
        const all = await names();
        const low = new Map(all.map(n => [n.toLowerCase(), n]));
        return paths.map(p => (all.includes(p) ? p : low.get(p.toLowerCase()))).filter(Boolean);
      },
    };
    const { paper, assemble, toHtml, pageOptions, readAsset, found, forget } = makePaper(defaults, store, api);
    const now = (opts, onProblem) => assemble(lookup(store.main) || '', store.main, opts, new Set(), onProblem || (() => {}));

    return Object.assign(paper, {
      main: archive.main,
      head: archive.head,
      files: names,
      text: (name) => lookup(name || store.main),
      bytes,
      asset: readAsset,
      meta: () => metaOf(now().source, item),
      // Without waiting: the text is here already. For editors.
      source: (opts) => now(opts).source,
      // The page its class and styles ask for (src/layout.js).
      pageSetup: (opts) => hx.pageSetup(now(opts).source, { style: (name) => ['.sty', '.cls'].map(x => lookup(name + x) || [...store.text].filter(([n]) => n.endsWith('/' + name + x)).map(([, t]) => t)[0]).find(Boolean), ...opts }),
      html: (opts) => toHtml(now(opts)),
      // The size of every figure, written into the HTML (sizeInHtml), or into
      // an element while it is on the page (sizeInElement).
      measure: (target, then) => (typeof target === 'string' ? hx.embed.sizeInHtml(target, { read: readAsset }, then) : hx.embed.sizeInElement(target, { read: readAsset }, then)),
      enhance: (root, opts) => api.enhance(root, pageOptions(opts)),
      write(name, content) {
        const path = slash(name);
        found.clear();
        removed.delete(path);
        if (typeof content === 'string' && hx.archive.isText(path)) text.set(path, content);
        else {
          forget();
          added.set(path, typeof content === 'string' ? new TextEncoder().encode(content) : content);
          delete store.sizes[path];
        }
      },
      remove(name) {
        found.clear();
        forget();
        text.delete(name); added.delete(name); removed.add(name);
      },
      // The paper as an item: { bytes, head }.
      async pack() {
        const all = new Map();
        for (const n of await names()) all.set(n, text.has(n) ? text.get(n) : await bytes(n));
        const meta = Object.fromEntries(Object.entries(item).filter(([k]) => !['item', 'main', 'sizes'].includes(k)));
        return hx.archive.pack(all, { main: store.main, meta });
      },
    });
  }

  hx.createPaper = createPaper;
  hx.openPaper = openPaper;
  hx.metaOf = metaOf;
})();

// ── src/runtime.js ──
// hatex runtime: puts parseLatex() output into a page and does what the HTML
// can't do by itself — \resizebox fitting, TikZ pictures (pre-rendered SVG or
// live TikZJax), in-document links (\ref, \eqref, \cite, footnotes), copy
// buttons on code and click-to-zoom figures.
//
// window.HaTeX = { version, toHTML, create, open, pack, use, parse, render, enhance, layout, lint,
//                  images, embedImages, standalone, tikzSvgs, Bib }
(function () {
  'use strict';

  const DEFAULTS = {
    embedImages: true,    // \includegraphics files become base64 data URIs in the page
    tikzSvgBase: 'tikz/', // pre-rendered pictures live at <tikzSvgBase><hash>.svg; null skips the lookup
    tikzLive: true,       // compile pictures without an SVG in the browser (TikZJax, ~6 MB on first use)
    tikzErrors: false,    // show TeX errors in place of a failed picture (listens to the console)
    tikzjaxBase: 'https://cdn.jsdelivr.net/npm/@drgrice1/tikzjax@1.0.0-beta24/dist/',
    copyButtons: true,
    deckBar: true,        // the bar above a deck: slide count, double-click hint, Present button
    zoom: true,
    animate: true,        // false: links jump without scrolling or flashing, zoom has no fade
  };
  const selfUrl = typeof hatexUrl === 'string' ? hatexUrl : '';
  const hasDOM = typeof document !== 'undefined';
  const optionsOf = new WeakMap(); // root element → options it was enhanced with

  // The easy way in (src/paper.js): a paper that finds its own files.
  // options: a workdir, or { workdir, ...any other option }.
  function create(options) {
    return hx.createPaper(options, { parse, enhance, standalone, lint, selfUrl, version: HaTeX.version });
  }

  // A paper in one file: an item, a zip or an arXiv source (src/archive.js).
  // source: a URL (a path in Node), or a File, Blob or bytes.
  function open(source, options) {
    return hx.openPaper(source, options, { parse, enhance, standalone, lint, selfUrl, version: HaTeX.version });
  }

  // Files → an item. files: { name: text or bytes }; gives { bytes, head }.
  const pack = (files, options) => hx.archive.pack(files, options);

  // Hand in KaTeX / Prism where they aren't globals (Node, bundlers).
  function use(libs) {
    if (libs && libs.katex) window.katex = libs.katex;
    if (libs && libs.Prism) window.Prism = libs.Prism;
    return HaTeX;
  }

  // LaTeX → HTML: the core, src/html.js. `parse` is its older name.
  const { toHTML, inline } = hx;
  const parse = toHTML;

  function render(target, source, options) {
    const root = typeof target === 'string' ? document.querySelector(target) : target;
    if (!root) throw hx.fail('no-target', `no element matches ${target}`);
    root.classList.add('hatex');
    root.innerHTML = parse(source, options);
    return enhance(root, options);
  }

  function enhance(root, options) {
    const opts = Object.assign({}, DEFAULTS, options);
    root.classList.add('hatex');
    optionsOf.set(root, opts);
    if (opts.tikzErrors) root.setAttribute('data-hatex-tikz-errors', '');
    setupDecks(root);
    layout(root);
    if (hasDOM && document.fonts && document.fonts.ready) document.fonts.ready.then(() => layout(root));
    wrapCodeLines(root);
    if (opts.copyButtons) addCopyButtons(root);
    if (opts.zoom) makeZoomable(root);
    loadTikz(root, opts);
    if (opts.embedImages === 'lazy') embedWhenSeen(root, opts);
    else if (opts.embedImages) embedImages(root, opts);
    return root;
  }

  // ── Self-contained output (src/embed.js) ──
  // Puts the \includegraphics files into the document itself. An HTML string
  // gives a new string; an element is changed in place, and the promise is
  // fulfilled with it once every image that can be embedded is.
  function embedImages(target, options) {
    if (typeof target === 'string' && target.includes('<')) return hx.embed.embedInHtml(target, options);
    const root = typeof target === 'string' ? document.querySelector(target) : target;
    if (!root) return Promise.resolve(target);
    return hx.embed.embedInElement(root, Object.assign({}, optionsOf.get(root), options)).then(failed => {
      root.dispatchEvent(new CustomEvent('hatex:images', { bubbles: true, detail: { failed } }));
      return root;
    });
  }

  // embedImages: 'lazy' reads each image when the reader comes near it.
  function embedWhenSeen(root, opts) {
    const imgs = [...root.querySelectorAll('img.latex-img')].filter(i => !/^data:/i.test(hx.embed.srcOf(i)) && !hx.embed.fromCache(i, opts));
    if (!imgs.length) return;
    if (!window.IntersectionObserver) { embedImages(root, opts); return; }
    // An empty picture of the same size holds the place.
    imgs.forEach(img => {
      const [w, h] = [img.getAttribute('width') || 320, img.getAttribute('height') || 180];
      img.dataset.src = hx.embed.srcOf(img);
      img.src = hx.embed.blankOf(w, h);
      img.classList.add('hatex-waiting');
    });
    const seen = new IntersectionObserver((entries) => {
      const only = entries.filter(e => e.isIntersecting).map(e => e.target);
      if (!only.length) return;
      only.forEach(img => seen.unobserve(img));
      hx.embed.embedInElement(root, Object.assign({}, opts, { only })).then(() => {
        const moved = only.some(img => !img.hasAttribute('height'));
        only.forEach(img => img.classList.remove('hatex-waiting'));
        if (moved) Promise.all(only.map(img => img.decode().catch(() => {}))).then(() => layout(root));
      });
    }, { rootMargin: '800px 0px' });
    imgs.forEach(img => seen.observe(img));
  }

  // A LaTeX source as the text of one HTML file that needs nothing else.
  function standalone(source, options) {
    return hx.embed.standalone(source, options, {
      parse, version: HaTeX.version, selfUrl,
      tikzDefaults: { tikzSvgBase: DEFAULTS.tikzSvgBase, tikzjaxBase: DEFAULTS.tikzjaxBase },
      tikzCompiled, fixTikzFontFaces,
    });
  }

  const rootOf = (el) => el.closest('.hatex');
  const optsFor = (el) => optionsOf.get(rootOf(el)) || DEFAULTS;
  const reducedMotion = () => hasDOM && window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const still = (el) => reducedMotion() || optsFor(el).animate === false;
  const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  // ── Layout ──
  // Everything that depends on the rendered width: which wide items span
  // both columns, \resizebox fitting, and slide scaling. Runs again on
  // resize, when fonts arrive and when a TikZ picture lands.
  function layout(root) {
    if (!root || !hasDOM) return;
    requestAnimationFrame(() => {
      // An app that has dealt the text out over pages of its own marks the
      // element: nothing on them is moved or fitted again.
      if (root.hasAttribute('data-hatex-pages')) { root.querySelectorAll('.hatex-deck').forEach(fitDeck); return; }
      unpaginate(root);
      layoutNotes(root);
      paginate(root);
      columnize(root);
      fitDisplays(root);
      fitBoxesNow(root);
      root.querySelectorAll('.hatex-deck').forEach(fitDeck);
    });
  }

  // ── Interlinear notes (\jiazhu) ──
  // A note is set in two small lines inside one line of text: its box is as
  // long as half its characters. In vertical guji text a note that doesn't
  // fit where it stands continues at the top of the next column, as in old
  // books, instead of leaving a gap: it is split into pieces that each fit.
  const isMark = (n) => n.parentElement && n.parentElement.matches('.hatex-ju, .hatex-dou');
  function noteChars(el) {
    let n = 0;
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let t; (t = walker.nextNode());) if (!isMark(t)) n += [...t.data.replace(/\s/g, '')].length;
    return n;
  }
  const sizeNote = (j) => j.style.setProperty('--hx-jz', Math.max(1, Math.ceil(noteChars(j) / 2)));

  // The first `count` characters of a note move into a new piece before it.
  function splitNote(j, count) {
    const walker = document.createTreeWalker(j, NodeFilter.SHOW_TEXT);
    let seen = 0, end = null;
    for (let t; (t = walker.nextNode());) {
      if (isMark(t)) continue;
      const chars = [...t.data];
      for (let i = 0, off = 0; i < chars.length; off += chars[i].length, i++) {
        if (/\s/.test(chars[i])) continue;
        if (++seen === count) { end = { node: t, offset: off + chars[i].length }; break; }
      }
      if (end) break;
    }
    if (!end) return null;
    const range = document.createRange();
    range.setStart(j, 0);
    range.setEnd(end.node, end.offset);
    // A mark right after the cut belongs with the first piece.
    const next = end.node.nextSibling;
    if (end.offset === end.node.data.length && next && next.nodeType === 1 && next.matches('.hatex-ju, .hatex-dou')) range.setEndAfter(next);
    const piece = j.cloneNode(false);
    piece.appendChild(range.extractContents());
    j.before(piece);
    sizeNote(piece);
    sizeNote(j);
    return piece;
  }

  // ── Leaves (guji, vertical) ──
  // A vertical text wider than the page doesn't scroll sideways: it is cut
  // into leaves (頁) as wide as the page, stacked from top to bottom, the way
  // a thread-bound book turns a scroll into pages. Each cut falls between two
  // columns, never inside a note or beside a 句讀 mark. On the next layout
  // the leaves are joined again and cut for the new width.
  const LEAF = '.hatex-guji, .hatex-vertical';
  function unpaginate(root) {
    root.querySelectorAll('.hatex-leaves').forEach(wrap => {
      const [first, ...rest] = wrap.querySelectorAll(':scope > .hatex-guji, :scope > .hatex-vertical');
      rest.forEach(leaf => { joinInto(first, leaf); leaf.remove(); });
      if (first) { first.normalize(); first.style.width = ''; }
      wrap.classList.remove('hatex-leaves');
    });
  }
  // Moves b's content to the end of a, gluing back elements a cut split.
  function joinInto(a, b) {
    while (b.firstChild) {
      const n = b.firstChild, last = a.lastChild;
      if (n.nodeType === 1 && n.hasAttribute('data-hx-cont') && last && last.nodeType === 1 && last.tagName === n.tagName) {
        joinInto(last, n);
        n.remove();
      } else a.appendChild(n);
    }
  }
  function paginate(root) {
    root.querySelectorAll('.hatex-guji-wrap, .hatex-vertical-wrap').forEach(wrap => {
      let leaf = wrap.querySelector(LEAF);
      if (!leaf || !wrap.clientWidth) return;
      // guji leaves are sheets of --hx-guji-aspect (width to height; 4/3 by
      // default, a landscape page), set from right to left where the page
      // has room for more than one; plain vertical text uses leaves as wide
      // as the page.
      const cs = getComputedStyle(leaf);
      const frame = ['borderLeftWidth', 'borderRightWidth', 'paddingLeft', 'paddingRight'].reduce((n, k) => n + parseFloat(cs[k]), 0);
      const pitch = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.9;
      let sheet = wrap.clientWidth;
      if (leaf.classList.contains('hatex-guji')) {
        // A whole number of columns, as near the aspect as the page allows,
        // so that no part-column is left ruled at the edge.
        let cols = Math.round((leaf.getBoundingClientRect().height * aspectOf(leaf) - frame) / pitch);
        while (cols > 1 && cols * pitch + frame > wrap.clientWidth) cols--;
        sheet = Math.max(1, cols) * pitch + frame;
      }
      const leaves = [leaf];
      for (let guard = 0; guard < 400 && leaf.getBoundingClientRect().width > sheet + 1; guard++) {
        wrap.classList.add('hatex-leaves');
        const next = cutLeaf(leaf, sheet);
        if (!next) break;
        leaves.push(leaf = next);
      }
      // Every leaf has the frame of a full one, as in a book: the last is
      // not narrower, its text just ends, and the ruled columns after it
      // stay empty.
      // The width set is the content's: the frame's border and padding come on top.
      if (leaves.length > 1) leaves.forEach(l => { l.style.width = (sheet - frame) + 'px'; });
    });
  }
  // --hx-guji-aspect as a number: "4/3", "1.414" or "3 / 4".
  function aspectOf(el) {
    const v = getComputedStyle(el).getPropertyValue('--hx-guji-aspect').trim();
    const m = /^([\d.]+)\s*(?:\/\s*([\d.]+))?$/.exec(v);
    const a = m ? parseFloat(m[1]) / (m[2] ? parseFloat(m[2]) : 1) : NaN;
    return a > 0 ? a : 4 / 3;
  }

  // Cuts leaf after as many columns as fit in `width`; returns the new leaf.
  function cutLeaf(leaf, width) {
    const cs = getComputedStyle(leaf);
    const box = leaf.getBoundingClientRect();
    const right = box.right - parseFloat(cs.borderRightWidth) - parseFloat(cs.paddingRight);
    const extra = box.width - (box.right - box.left) + parseFloat(cs.borderLeftWidth) + parseFloat(cs.paddingLeft) +
      parseFloat(cs.borderRightWidth) + parseFloat(cs.paddingRight);
    const pitch = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.9;
    const cols = Math.max(1, Math.floor((width - extra + 1) / pitch));
    const limit = right - cols * pitch + pitch / 2; // a unit whose right edge is left of this starts column cols + 1
    // Units: a note, or a character outside notes and marks.
    const walker = document.createTreeWalker(leaf, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
      acceptNode: (n) => n.nodeType === 1
        ? (n.matches('.hatex-jiazhu') ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP)
        : (n.parentElement.closest('.hatex-jiazhu, .hatex-ju, .hatex-dou') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
    });
    const range = document.createRange();
    let at = null;
    for (let n; !at && (n = walker.nextNode());) {
      if (n.nodeType === 1) {
        const r = n.getBoundingClientRect();
        if (r.width && r.right < limit) { range.setStartBefore(n); at = true; }
        continue;
      }
      const chars = [...n.data];
      for (let i = 0, off = 0; i < chars.length; off += chars[i].length, i++) {
        if (/\s/.test(chars[i])) continue;
        const cr = document.createRange();
        cr.setStart(n, off); cr.setEnd(n, off + chars[i].length);
        const r = cr.getBoundingClientRect();
        if (r.width && r.right < limit) { range.setStart(n, off); at = true; break; }
      }
    }
    if (!at) return null;
    range.setEndAfter(leaf.lastChild);
    // The elements cut in two are those around the cut. They are marked on the
    // new side, to be glued back later; what merely comes first there, such as
    // a whole note, is not, or it would be glued into the mark before it.
    let split = 0;
    for (let e = range.startContainer; e !== leaf; e = e.parentNode) if (e.nodeType === 1) split++;
    const frag = range.extractContents();
    for (let e = frag.firstElementChild; e && split > 0; e = e.firstElementChild, split--) e.setAttribute('data-hx-cont', '');
    const next = leaf.cloneNode(false);
    next.appendChild(frag);
    leaf.after(next);
    return next;
  }

  function layoutNotes(root) {
    root.querySelectorAll('.hatex-jiazhu').forEach(j => {
      // Put back pieces from an earlier layout, then size.
      if (j.dataset.jz) {
        const id = j.dataset.jz;
        let next = j.nextElementSibling;
        while (next && next.dataset && next.dataset.jz === id) { j.append(...next.childNodes); const n2 = next.nextElementSibling; next.remove(); next = n2; }
      }
      sizeNote(j);
    });
    root.querySelectorAll('.hatex-guji').forEach(g => {
      const cs = getComputedStyle(g);
      const box = g.getBoundingClientRect();
      const bottom = box.bottom - parseFloat(cs.borderBottomWidth) - parseFloat(cs.paddingBottom);
      const top = box.top + parseFloat(cs.borderTopWidth) + parseFloat(cs.paddingTop);
      const pitch = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.9;
      let id = 0;
      for (const j of [...g.querySelectorAll('.hatex-jiazhu')]) {
        j.dataset.jz = ++id;
        let cur = j;
        for (let guard = 0; guard < 20; guard++) {
          const r = cur.getBoundingClientRect();
          const half = parseFloat(getComputedStyle(cur).fontSize);
          // A zero-size probe marks where the text before the note ends; if
          // that is in the previous column, the note should start there.
          const probe = document.createElement('span');
          cur.before(probe);
          const pen = probe.getBoundingClientRect();
          probe.remove();
          const wrapped = pen.right > r.right + pitch / 2 && bottom - pen.bottom >= half;
          const avail = wrapped ? bottom - pen.bottom : bottom - r.top;
          if (!wrapped && r.bottom <= bottom + 1) break; // fits where it is
          // Cut, then check the piece really landed where it should (in the
          // gap, or down to the foot of this column); if not, cut shorter.
          let placed = false;
          for (let perLine = Math.floor(avail / half); perLine >= 1 && !placed; perLine--) {
            const piece = splitNote(cur, perLine * 2);
            if (!piece) break;
            const pr = piece.getBoundingClientRect();
            placed = pr.bottom <= bottom + 1 && (wrapped ? Math.abs(pr.right - pen.right) < pitch / 2 : Math.abs(pr.right - r.right) < pitch / 2);
            if (placed) piece.dataset.jz = id;
            else { cur.prepend(...piece.childNodes); piece.remove(); sizeNote(cur); }
          }
          if (!placed) break;
        }
      }
    });
  }

  // ── Columns ──
  // Two-column documents and multicols. CSS multi-column layout misplaces
  // KaTeX's inline maths in Safari, so the runtime lays the columns out
  // itself: the flow is cut into chunks at every full-width item (section
  // headings, the abstract, figure* and table*), and each chunk is shared
  // out over side-by-side columns of about equal height. Everything else
  // stays in its column, as in LaTeX: an equation too wide for it is scaled
  // down to fit. A reader only ever goes down one short column and up to
  // the next. Below a minimum width it stays one column.
  function columnize(root) {
    root.querySelectorAll('.hatex-cols-flow').forEach(flow => {
      const box = flow.parentElement;
      const doc = box.classList.contains('hatex-twocolumn');
      flow.querySelectorAll(':scope > .hatex-cols-chunk').forEach(chunk => {
        chunk.querySelectorAll(':scope > .hatex-col').forEach(c => c.replaceWith(...c.childNodes));
        chunk.replaceWith(...chunk.childNodes);
      });
      const n = doc ? 2 : parseInt(getComputedStyle(box).getPropertyValue('--hx-cols'), 10) || 2;
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      const gap = (doc ? 2.4 : 2) * rem;
      const min = doc ? parseFloat(getComputedStyle(box).getPropertyValue('--hx-cols-min')) || 50 : 32;
      if (n < 2 || flow.clientWidth < min * rem) return;

      const chunks = [];
      let chunk = null;
      [...flow.childNodes].forEach(node => {
        if (node.nodeType === 1 && node.matches('h2, .latex-abstract, .hatex-span, .hatex-cols')) {
          chunk = null;
          return;
        }
        if (!chunk) {
          if (node.nodeType !== 1 && !node.textContent.trim()) return;
          chunk = document.createElement('div');
          chunk.className = 'hatex-cols-chunk';
          node.before(chunk);
          chunks.push(chunk);
        }
        chunk.appendChild(node);
      });
      chunks.forEach(c => balance(c, n, gap));
    });
  }

  // Share a chunk's content out over n side-by-side columns of about equal
  // height. A column can break before any block; inside a theorem, proof,
  // quote, list, bibliography or footnotes before any of its paragraphs or
  // items; and inside a
  // paragraph just before or after a displayed equation. The break closest
  // to an even share wins; a \columnbreak forces it, and a heading never
  // ends a column.
  function balance(chunk, n, gap) {
    const nodes = [...chunk.childNodes];
    const cols = [];
    for (let i = 0; i < n; i++) {
      const c = document.createElement('div');
      c.className = 'hatex-col';
      cols.push(c);
    }
    chunk.style.gap = gap + 'px';
    chunk.append(...cols);
    cols[0].append(...nodes);
    fitDisplays(cols[0]); // heights as they will be
    for (let c = 0; c < n - 1; c++) {
      const from = cols[c];
      const forced = from.querySelector(':scope > .hatex-colbreak');
      let node = forced ? forced.nextSibling : null;
      if (!forced) {
        const target = from.scrollHeight / (n - c);
        let best = null;
        for (const p of breakPoints(from)) {
          if (!best || Math.abs(p.y - target) < Math.abs(best.y - target)) best = p;
        }
        node = best && best.node;
      }
      if (!node) continue;
      node = splitUpTo(node, from);
      const move = [];
      for (let k = node; k; k = k.nextSibling) move.push(k);
      cols[c + 1].append(...move);
    }
  }

  // Candidate places to start the next column, with their height in the
  // column: [{ node, y }], where the column would start at `node`.
  function breakPoints(col) {
    const out = [];
    const total = col.scrollHeight;
    const add = (node, y) => {
      if (!node || y <= 0 || y >= total) return;
      const prev = node.previousElementSibling;
      if (prev && /^H[2-6]$/.test(prev.tagName)) return; // a heading never ends a column
      out.push({ node, y });
    };
    const walk = (el, depth) => {
      [...el.children].forEach((k, i) => {
        if (getComputedStyle(k).display.startsWith('inline')) return; // never inside a line
        if (i > 0 || el === col) add(k, k.offsetTop);
        if (depth > 3) return;
        if (k.matches('div.latex-theorem, blockquote, ul, ol, li, div.latex-center, div.latex-bib, div.latex-footnotes')) walk(k, depth + 1);
        else if (k.tagName === 'P') {
          k.querySelectorAll(':scope > .katex-display').forEach(d => {
            const prev = d.previousElementSibling;
            const start = prev && prev.classList.contains('latex-anchor') ? prev : d;
            if (start.previousSibling) add(start, d.offsetTop);
            if (d.nextSibling && d.nextSibling.textContent.trim()) add(d.nextSibling, d.offsetTop + d.offsetHeight);
          });
        }
      });
    };
    walk(col, 0);
    return out;
  }

  // Make `node` start a top-level block of `col` by splitting each element
  // between them: everything from `node` on moves into a copy of its parent.
  function splitUpTo(node, col) {
    while (node.parentElement && node.parentElement !== col) {
      const parent = node.parentElement;
      const rest = parent.cloneNode(false);
      rest.removeAttribute('id');
      rest.removeAttribute('data-line');
      rest.classList.add('hatex-split-after');
      if (parent.tagName === 'OL') {
        const before = [...parent.children].indexOf(node);
        rest.setAttribute('start', (parseInt(parent.getAttribute('start'), 10) || 1) + before);
      }
      for (let k = node; k;) { const next = k.nextSibling; rest.appendChild(k); k = next; }
      parent.classList.add('hatex-split-before');
      parent.after(rest);
      node = rest;
    }
    return node;
  }

  // KaTeX centres a formula across the full width and pins its number to
  // the right edge, so a numbered equation needs the number's width (and a
  // gap) clear on both sides of the formula.
  function displayWidth(d) {
    const html = d.querySelector('.katex-html');
    if (!html) return 0;
    let formula = 0, line = 0, tag = 0;
    for (const part of html.children) {
      const w = part.getBoundingClientRect().width;
      if (part.classList.contains('tag')) tag = w;
      else if (part.classList.contains('newline')) line = 0; // a \\ in the formula: the widest line counts
      else formula = Math.max(formula, line += w);
    }
    return formula + (tag ? 2 * (tag + 20) : 0);
  }

  // ── \resizebox{\linewidth}{!}{...} ──
  // Scale the content down to the available width (not below 55%, after
  // which it scrolls instead).
  // A display equation too wide for its line (a column, or the page on a
  // narrow screen) is scaled down until it fits, number included. It never
  // scrolls: a typeset page has no scrollbars.
  // `from`: an element, or the equations themselves.
  function fitDisplays(from) {
    // All are measured, then all are scaled: in turns, the browser would lay
    // the whole paper out again for every equation.
    const all = from.querySelectorAll ? [...from.querySelectorAll('.katex-display')] : from;
    all.forEach(d => { if (d.style.zoom) d.style.zoom = ''; });
    // Both on screen, so a scaled slide or column measures alike.
    const sizes = all.map(d => [displayWidth(d), d.getBoundingClientRect().width]);
    all.forEach((d, i) => {
      const [need, room] = sizes[i];
      if (need > room && room > 0) d.style.zoom = (Math.floor(room / need * 1000) / 1000).toString();
    });
  }

  function fitBoxesNow(root) {
    const all = [...root.querySelectorAll('.latex-fit')].filter(box => box.firstElementChild);
    all.forEach(box => { if (box.firstElementChild.style.zoom) box.firstElementChild.style.zoom = ''; });
    const sizes = all.map(box => [box.clientWidth, box.firstElementChild.scrollWidth]);
    all.forEach((box, i) => {
      const inner = box.firstElementChild, [avail, need] = sizes[i];
      if (avail > 0 && need > avail) inner.style.zoom = Math.max(0.55, avail / need).toFixed(3);
    });
  }

  // ── Slides ──
  // A deck is a column of slide frames. Each slide is laid out at a fixed
  // design size (beamer's, e.g. 960x540 for 16:9, 768x576 for 4:3) and
  // scaled to its frame, so it looks the same at any width; content taller
  // than a slide is shrunk to fit. "Present" shows one slide at a time.
  function setupDecks(root) {
    const opts = optionsOf.get(root) || DEFAULTS;
    root.querySelectorAll('.hatex-deck:not([data-ready])').forEach(deck => {
      deck.dataset.ready = '1';
      const W = +deck.dataset.w, H = +deck.dataset.h;
      deck.querySelectorAll('.hatex-slide').forEach(s => { s.style.width = W + 'px'; s.style.height = H + 'px'; });
      const frames = [...deck.querySelectorAll('.hatex-slide-frame')];
      if (opts.deckBar) {
        const bar = document.createElement('div');
        bar.className = 'hatex-deck-bar';
        bar.innerHTML = `<span>${frames.length} slides · double-click one to present from it</span>` +
          '<button type="button" class="hatex-present">Present</button>';
        deck.prepend(bar);
        bar.querySelector('button').addEventListener('click', () => present(deck, 0));
      }
      frames.forEach((f, i) => f.addEventListener('dblclick', () => { if (!deck.classList.contains('hatex-presenting')) present(deck, i); }));
      if (window.ResizeObserver) new ResizeObserver(() => requestAnimationFrame(() => fitDeck(deck))).observe(deck);
    });
  }

  // A slide is never taller than the space it's seen in (the scrolling pane
  // around it, or the window), so a whole slide is always on screen.
  function viewHeight(el) {
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      const oy = getComputedStyle(p).overflowY;
      if ((oy === 'auto' || oy === 'scroll') && p.clientHeight > 0) return p.clientHeight;
    }
    return window.innerHeight;
  }

  function fitDeck(deck) {
    const W = +deck.dataset.w, H = +deck.dataset.h;
    const presenting = deck.classList.contains('hatex-presenting');
    const bar = deck.querySelector('.hatex-deck-bar');
    const maxW = Math.max(240, (viewHeight(deck) - (bar ? bar.offsetHeight : 0) - 40) * W / H);
    deck.querySelectorAll('.hatex-slide-frame').forEach(frame => {
      frame.style.maxWidth = presenting ? '' : Math.round(maxW) + 'px';
      if (!frame.offsetParent && !presenting) return;
      const slide = frame.firstElementChild;
      slide.style.transform = `scale(${frame.clientWidth / W})`;
      const body = slide.querySelector('.hatex-slide-body'), content = body && body.firstElementChild;
      if (!content) return;
      content.style.zoom = '';
      // Text rewraps as it shrinks, so the height at one zoom does not predict
      // the next: search for the largest zoom that fits, down to 0.5.
      const room = body.clientHeight;
      if (!(content.scrollHeight > room + 1)) return;
      let lo = 0.5, hi = 1;
      for (let k = 0; k < 7; k++) {
        const z = Math.floor((lo + hi) * 500) / 1000;
        content.style.zoom = z;
        if (content.scrollHeight * z <= room + 1) lo = z; else hi = z;
      }
      content.style.zoom = lo;
    });
  }

  function present(deck, start) {
    const frames = [...deck.querySelectorAll('.hatex-slide-frame')];
    let i = Math.max(0, Math.min(frames.length - 1, start));
    const show = () => {
      frames.forEach((f, k) => f.classList.toggle('current', k === i));
      fitDeck(deck);
    };
    const go = (d) => { i = Math.max(0, Math.min(frames.length - 1, i + d)); show(); };
    const onKey = (e) => {
      if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(e.key)) { e.preventDefault(); go(1); }
      else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); go(-1); }
      else if (e.key === 'Home') { i = 0; show(); }
      else if (e.key === 'End') { i = frames.length - 1; show(); }
      else if (e.key === 'Escape') stop();
    };
    const onClick = (e) => {
      if (e.target.closest('a, button')) return;
      go(e.clientX < window.innerWidth / 3 ? -1 : 1);
    };
    // The wheel: a notch turns one slide. A swipe on a trackpad sends a long
    // run of events that dies away, and turns one slide too.
    let heard = 0, turned = 0, sum = 0, last = 0, coasting = false;
    const onWheel = (e) => {
      if (e.ctrlKey) return; // zooming
      e.preventDefault();
      const by = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      const d = by * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1);
      const now = performance.now(), size = Math.abs(d), before = last;
      if (!size) return;
      if (now - heard > 120) { sum = 0; coasting = false; }
      heard = now;
      last = size;
      if (now - turned < 250 || (coasting && size < 100 && size <= before)) return;
      if (sum * d < 0) sum = 0;
      sum += d;
      if (Math.abs(sum) < 40) return;
      go(sum > 0 ? 1 : -1);
      sum = 0;
      turned = now;
      coasting = true;
    };
    const onFs = () => { if (!document.fullscreenElement) stop(); };
    // The double-click that started presenting selected a word; don't show it.
    if (window.getSelection) window.getSelection().removeAllRanges();
    function stop() {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('fullscreenchange', onFs);
      deck.removeEventListener('click', onClick);
      deck.removeEventListener('wheel', onWheel);
      deck.classList.remove('hatex-presenting');
      frames.forEach(f => f.classList.remove('current'));
      if (document.fullscreenElement === deck && document.exitFullscreen) document.exitFullscreen().catch(() => {});
      requestAnimationFrame(() => { fitDeck(deck); frames[i].scrollIntoView({ block: 'center' }); });
    }
    deck.classList.add('hatex-presenting');
    show();
    document.addEventListener('keydown', onKey);
    deck.addEventListener('click', onClick);
    deck.addEventListener('wheel', onWheel, { passive: false });
    if (deck.requestFullscreen) {
      deck.requestFullscreen().then(() => {
        document.addEventListener('fullscreenchange', onFs);
        fitDeck(deck);
      }).catch(() => {});
    }
  }

  // ── In-document links ──
  // \ref, \eqref, \cite and footnotes scroll to their target without touching
  // the URL, then flash it.
  function followLink(e) {
    const a = e.target.closest('.hatex a[href^="#tex"]');
    if (!a) return;
    const root = rootOf(a);
    let target = root.querySelector('#' + CSS.escape(a.getAttribute('href').slice(1)));
    if (!target) return;
    e.preventDefault();
    // Equation anchors are empty markers: flash the equation that follows.
    if (target.classList.contains('latex-anchor')) {
      const eq = target.nextElementSibling;
      if (eq && eq.classList.contains('katex-display')) target = eq;
    }
    if (still(a)) {
      target.scrollIntoView({ block: 'center' });
      return;
    }
    target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    target.classList.remove('latex-flash');
    void target.offsetWidth;
    target.classList.add('latex-flash');
  }

  // ── Code blocks ──
  // ── Code lines ──
  // Long code lines wrap (see hatex.css). So that a wrapped part isn't taken
  // for a line of its own, each line becomes a block with a hanging indent:
  // its continuation sits under the line's own indentation, one step in.
  // The newline stays at the end of each line, so copying is unchanged.
  // Prism's spans can run across lines (a long string or comment); they are
  // closed at the end of each line and opened again on the next.
  function wrapCodeLines(root) {
    root.querySelectorAll('pre > code:not([data-hatex-lines])').forEach(code => {
      code.setAttribute('data-hatex-lines', '');
      const parts = code.innerHTML.match(/<[^>]*>|[^<]+/g) || [];
      const lines = [];
      let open = [], line = '';
      const finish = () => { lines.push(line + '</span>'.repeat(open.length)); line = open.join(''); };
      for (const part of parts) {
        if (part[0] === '<') {
          if (part[1] === '/') open.pop(); else if (!part.endsWith('/>')) open.push(part);
          line += part;
          continue;
        }
        const pieces = part.split('\n');
        pieces.forEach((piece, k) => {
          if (k > 0) { line += '\n'; finish(); }
          line += piece;
        });
      }
      if (line.replace(/<[^>]*>/g, '')) finish();
      code.innerHTML = lines.map(html => {
        const lead = /^[ \t]*/.exec(html.replace(/<[^>]*>/g, ''))[0];
        const indent = [...lead].reduce((n, c) => n + (c === '\t' ? 8 - n % 8 : 1), 0);
        return `<span class="hatex-code-line" style="--hx-indent:${indent}">${html}</span>`;
      }).join('');
    });
  }

  function addCopyButtons(root) {
    root.querySelectorAll('pre').forEach(pre => {
      if (pre.querySelector('.hatex-copy')) return;
      const btn = document.createElement('button');
      btn.className = 'hatex-copy';
      btn.type = 'button';
      btn.textContent = 'copy';
      btn.addEventListener('click', async () => {
        const code = pre.querySelector('code') || pre;
        try { await navigator.clipboard.writeText(code.textContent); btn.textContent = 'copied'; }
        catch (_) { btn.textContent = 'press ⌘C'; }
        setTimeout(() => { btn.textContent = 'copy'; }, 1400);
      });
      pre.appendChild(btn);
    });
  }

  // ── Click to zoom ──
  // TikZ pictures arrive after the rest, so this also runs when one lands.
  function makeZoomable(scope) {
    scope.querySelectorAll('img, .latex-tikz svg').forEach(el => {
      if (el.dataset.zoom) return;
      el.dataset.zoom = '1';
      el.classList.add('hatex-zoomable');
      el.addEventListener('click', () => openZoom(el));
    });
  }

  function openZoom(el) {
    const overlay = document.createElement('div');
    overlay.className = 'hatex-zoom';
    const instant = still(el);
    if (instant) overlay.style.transition = 'none';
    // The overlay sits outside .hatex, so it borrows the page's paper colour.
    const paper = getComputedStyle(el).getPropertyValue('--hx-paper').trim();
    if (paper) overlay.style.setProperty('--hx-paper', paper);
    const copy = el.cloneNode(true);
    copy.classList.remove('hatex-zoomable');
    copy.removeAttribute('style');
    overlay.appendChild(copy);
    document.body.appendChild(overlay);
    requestAnimationFrame(() => overlay.classList.add('open'));
    const close = () => {
      overlay.classList.remove('open');
      document.removeEventListener('keydown', onKey);
      setTimeout(() => overlay.remove(), instant ? 0 : 200);
    };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    overlay.addEventListener('click', close);
    document.addEventListener('keydown', onKey);
  }

  // ── TikZ ──
  // Each picture is <div class="latex-tikz" data-tikz-hash="…"> holding its
  // code in <script type="text/x-tikz">. A pre-rendered <hash>.svg is used
  // when there is one; otherwise TikZJax (real TeX in WebAssembly) compiles it.
  const tikzMissing = new Set(); // SVG URLs known not to exist
  const tikzFetched = new Map(); // SVG URL → its text, so a re-render puts it back without a flash
  const tikzCompiled = new Map(); // hash → SVG compiled in this session, so a re-render doesn't compile again
  const loaded = { fonts: false, script: false };

  // TikZJax's Computer Modern fonts claim an ascent of 0.1em (hhea), where
  // the glyphs reach 0.75em. Browsers that size text by those numbers (Chrome
  // and Safari on macOS) then think a label is a thin strip at its baseline
  // and may leave the top of it unpainted, e.g. half a word after going full
  // screen. So the faces are declared again with ascent-override and
  // descent-override (Chrome, Firefox); the transparent stroke on TikZ text
  // in hatex.css covers browsers without them (Safari).
  function loadTikzFonts(base) {
    if (loaded.fonts) return;
    loaded.fonts = true;
    if (document.querySelector('style[data-hatex-tikz-fonts]')) return; // a standalone file has them inside
    const link = () => {
      const css = document.createElement('link');
      css.rel = 'stylesheet';
      css.href = base + 'fonts.css';
      document.head.appendChild(css);
    };
    if (typeof fetch !== 'function') { link(); return; }
    const from = new URL(base + 'fonts.css', document.baseURI);
    fetch(from).then(r => r.ok ? r.text() : Promise.reject(new Error(r.status))).then(text => {
      const style = document.createElement('style');
      style.dataset.hatexTikzFonts = '';
      style.textContent = fixTikzFontFaces(text, from);
      document.head.appendChild(style);
    }).catch(link);
  }
  function fixTikzFontFaces(css, from) {
    return css
      .replace(/url\((['"]?)(?!data:)([^'")]+)\1\)/g, (m, q, u) => `url("${new URL(u, from).href}")`)
      .replace(/@font-face\s*\{/g, '@font-face { ascent-override: 75%; descent-override: 25%; line-gap-override: 0%;');
  }
  function loadTikzJaxScript(base) {
    loadTikzFonts(base);
    if (loaded.script) return;
    loaded.script = true;
    const js = document.createElement('script');
    js.src = base + 'tikzjax.js';
    document.head.appendChild(js);
  }

  // Put a picture on screen. TikZJax's viewBox ends exactly at the outline of
  // the drawing, cutting off the outer half of every line along its edges,
  // and TeX's default 0.4pt line comes out at about 0.64 CSS px here: a
  // horizontal edge that falls between two pixel rows all but disappears.
  // So on screen the viewBox gets 1pt of room on each side and every line
  // is drawn 0.2pt heavier (text is stroke="none" and stays as it is).
  // Saved SVG files are left exactly as TeX made them.
  function showTikzSvg(svg) {
    if (!svg || svg.hasAttribute('data-hatex-shown')) return;
    svg.setAttribute('data-hatex-shown', '');
    const vb = svg.viewBox && svg.viewBox.baseVal;
    if (vb && vb.width) {
      const pad = 1;
      svg.setAttribute('viewBox', [vb.x - pad, vb.y - pad, vb.width + 2 * pad, vb.height + 2 * pad].join(' '));
      ['width', 'height'].forEach(dim => {
        const v = svg.getAttribute(dim), n = parseFloat(v);
        if (n) svg.setAttribute(dim, (n + 2 * pad) + v.replace(/^[\d.]+/, ''));
      });
    }
    svg.querySelectorAll('[stroke-width]').forEach(el => {
      const w = parseFloat(el.getAttribute('stroke-width'));
      if (w >= 0) el.setAttribute('stroke-width', +(w + 0.2).toFixed(4));
    });
    scaleTikzSvg(svg);
  }

  // TeX sizes are in pt; show pictures 1.2× so their 10pt labels match the
  // body text (1.8× on a slide, whose text is larger).
  function scaleTikzSvg(svg) {
    const w = parseFloat(svg && svg.getAttribute('width'));
    if (!w) return;
    const k = svg.closest('.hatex-slide') ? 1.8 : 1.2;
    svg.style.width = (w * 4 / 3 * k).toFixed(1) + 'px';
    svg.style.height = 'auto';
    // Its width can change which items span columns or how a slide fits.
    layout(svg.closest('.hatex'));
  }

  async function prerenderedTikz(url) {
    if (tikzMissing.has(url)) return null;
    try {
      const resp = await fetch(url);
      const text = resp.ok ? await resp.text() : '';
      if (text.trim().startsWith('<svg')) {
        tikzFetched.set(url, text);
        return text;
      }
    } catch (_) {}
    tikzMissing.add(url);
    return null;
  }

  function loadTikz(root, opts) {
    root.querySelectorAll('.latex-tikz[data-tikz-hash]:not([data-tikz-state])').forEach(async (box) => {
      box.dataset.tikzState = 'loading';
      const pending = box.querySelector('script[type="text/x-tikz"]');
      const hash = box.dataset.tikzHash;
      // A standalone file has the picture in place already.
      const own = [...box.children].find(c => c.localName === 'svg');
      if (own) {
        showTikzSvg(own);
        box.dataset.tikzState = 'static';
        if (opts.zoom) makeZoomable(box);
        return;
      }
      const url = opts.tikzSvgBase != null ? opts.tikzSvgBase + hash + '.svg' : null;
      // Pictures seen before in this session go in synchronously.
      const svg = tikzCompiled.get(hash) || (url && tikzFetched.get(url)) ||
        (url ? await prerenderedTikz(url) : null) ||
        (opts.tikzRead ? await opts.tikzRead(hash).catch(() => null) : null);
      if (!box.isConnected) return;
      if (svg) {
        loadTikzFonts(opts.tikzjaxBase);
        box.innerHTML = svg;
        showTikzSvg(box.querySelector('svg'));
        box.dataset.tikzState = 'static';
        if (opts.zoom) makeZoomable(box);
        return;
      }
      if (!opts.tikzLive || !pending) {
        box.dataset.tikzState = 'missing';
        return;
      }
      // A fresh <script type="text/tikz"> is what TikZJax's observer picks up.
      box.appendChild(Object.assign(document.createElement('div'), { className: 'latex-tikz-status' }));
      const live = document.createElement('script');
      live.type = 'text/tikz';
      [...pending.attributes].forEach(a => { if (a.name !== 'type') live.setAttribute(a.name, a.value); });
      if (opts.tikzErrors) { live.setAttribute('data-show-console', 'true'); watchTikzConsole(); }
      live.textContent = pending.textContent;
      pending.replaceWith(live);
      box.dataset.tikzState = 'live';
      loadTikzJaxScript(opts.tikzjaxBase);
      updateTikzProgress();
    });
  }

  // TikZJax compiles one picture at a time and only on a reader's first
  // visit, so say how far along it is instead of showing bare spinners.
  function updateTikzProgress() {
    const boxes = [...document.querySelectorAll('.hatex .latex-tikz[data-tikz-state="live"]')];
    const done = document.querySelectorAll('.hatex .latex-tikz[data-tikz-state="compiled"]').length;
    const total = boxes.length + done;
    boxes.forEach((box, i) => {
      const label = box.querySelector('.latex-tikz-status');
      if (!label) return;
      label.textContent = total > 1
        ? `Compiling with TeX… ${done + 1} of ${total}${i ? ' (queued)' : ''}`
        : 'Compiling with TeX… (first time only)';
    });
  }

  function tikzFinished(e) {
    // Only pictures HaTeX rendered: a page may compile TikZ of its own.
    const box = e.target.closest && e.target.closest('.hatex .latex-tikz[data-tikz-hash]');
    if (!box) return;
    const hash = box.dataset.tikzHash;
    const svg = svgFile(e.target);
    tikzCompiled.set(hash, svg);
    // A re-render may have replaced this box while TeX was busy; its
    // successor, still waiting in the queue, takes the result now.
    const boxes = [...document.querySelectorAll(`.hatex .latex-tikz[data-tikz-hash="${hash}"][data-tikz-state="live"]`)];
    if (box.isConnected) {
      box.dataset.tikzState = 'compiled';
      delete box.dataset.tikzError;
      const label = box.querySelector('.latex-tikz-status');
      if (label) label.remove();
      showTikzSvg(e.target);
      if (optsFor(box).zoom) makeZoomable(box);
    }
    boxes.filter(b => b !== box).forEach(b => {
      b.innerHTML = svg;
      showTikzSvg(b.querySelector('svg'));
      b.dataset.tikzState = 'compiled';
      if (optsFor(b).zoom) makeZoomable(b);
    });
    updateTikzProgress();
    [...new Set([box, ...boxes])].filter(b => b.isConnected).forEach(b =>
      b.dispatchEvent(new CustomEvent('hatex:tikz', { bubbles: true, detail: { hash, svg } })));
  }

  // TeX prints its log to the console (data-show-console); pictures compile
  // one at a time, so a "!" line belongs to the picture still waiting.
  let consoleWatched = false;
  function watchTikzConsole() {
    if (consoleWatched) return;
    consoleWatched = true;
    ['log', 'error', 'warn'].forEach(kind => {
      const orig = console[kind].bind(console);
      console[kind] = (...args) => {
        try { noteTikzLog(args.map(a => (a && a.stack) || String(a)).join(' ')); } catch (_) {}
        orig(...args);
      };
    });
  }
  function noteTikzLog(line) {
    const failed = /^!\s?(.+)/m.exec(line);
    const crashed = line.includes('Could not find file input.dvi');
    if (!failed && !crashed) return;
    const box = document.querySelector('.hatex[data-hatex-tikz-errors] .latex-tikz[data-tikz-state="live"]');
    if (!box || box.dataset.tikzError) return;
    const message = failed ? failed[1].trim() : 'TeX could not produce the picture';
    // TeX stops at the first "!" error, so the picture will not appear.
    box.dataset.tikzError = message;
    box.dataset.tikzState = 'failed';
    box.innerHTML = `<div class="latex-tikz-error">TikZ: ${esc(message)}</div>`;
    updateTikzProgress();
    box.dispatchEvent(new CustomEvent('hatex:tikz-error', {
      bubbles: true, detail: { hash: box.dataset.tikzHash, message },
    }));
  }

  // The SVG file to save as <hash>.svg so the next visit skips compiling.
  function svgFile(svg) {
    const copy = svg.cloneNode(true);
    copy.removeAttribute('style');
    copy.removeAttribute('data-zoom');
    copy.removeAttribute('data-hatex-shown');
    copy.classList.remove('hatex-zoomable');
    if (!copy.getAttribute('class')) copy.removeAttribute('class');
    return copy.outerHTML + '\n';
  }

  // Pictures in `root` that were compiled live in this session, as the files
  // to put under tikzSvgBase: [{ hash, file: '<hash>.svg', svg }].
  function tikzSvgs(root) {
    const hashes = [...root.querySelectorAll('.latex-tikz[data-tikz-hash]')].map(box => box.dataset.tikzHash);
    return [...new Set(hashes)].filter(h => tikzCompiled.has(h))
      .map(hash => ({ hash, file: hash + '.svg', svg: tikzCompiled.get(hash) }));
  }

  // ── Checks ──
  // Structural problems in a source: [{ line, severity, message }]. The blog
  // front-matter checks are left out unless asked for.
  function lint(source, options) {
    const all = hx.lintSource(source);
    return options && options.frontMatter ? all : all.filter(p => !/front matter/i.test(p.message));
  }

  // Local image paths the source refers to: [{ path, line }].
  function images(source) {
    return hx.referencedImages(source);
  }

  if (hasDOM) {
    document.addEventListener('click', followLink);
    document.addEventListener('tikzjax-load-finished', tikzFinished);
    let queued = false;
    window.addEventListener('resize', () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        document.querySelectorAll('.hatex').forEach(layout);
      });
    });
  }

  const HaTeX = {
    version: '3.7.0',
    Error: hx.Error,
    toHTML, pageSetup: hx.pageSetup, create, open, pack, use, parse, render, enhance, layout, fitDisplays, lint, images, embedImages, standalone, tikzSvgs,
    Bib: hx.Bib,
  };
  window.HaTeX = HaTeX;
  if (typeof module === 'object' && module && module.exports) module.exports = HaTeX;
})();
return window.HaTeX;
}).call(undefined, typeof window !== 'undefined' ? window : globalThis, import.meta.url);
export default HaTeX;
export const { toHTML, create, open, pack, use, parse, render, enhance, layout, lint, images, embedImages, standalone, tikzSvgs, Bib } = HaTeX;
