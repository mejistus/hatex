/*! hatex v3.11.0 — LaTeX to HTML in the browser. MIT License. Built from src/ by scripts/build.mjs. */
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

  // onsize({ w, h }): told as soon as enough of a picture is there to say how
  // large it will be, while the rest is still on its way.
  async function fromResponse(resp, onsize) {
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    if (onsize && resp.body && typeof TransformStream === 'function') {
      let head = new Uint8Array(0), size = null;
      const watch = new TransformStream({
        async transform(chunk, out) {
          out.enqueue(chunk);
          if (size || head.length > 262144) return;
          const more = new Uint8Array(head.length + chunk.length);
          more.set(head);
          more.set(chunk, head.length);
          head = more;
          size = head[0] === 0x25 ? null : await imageSize(head, true).catch(() => null);
          if (size) onsize(size);
        },
      });
      resp = new Response(resp.body.pipeThrough(watch), { headers: resp.headers });
    }
    return { bytes: new Uint8Array(await resp.arrayBuffer()), type: resp.headers.get('content-type') || '' };
  }

  async function toFile(got, onsize) {
    if (typeof got === 'string') return { bytes: new TextEncoder().encode(got), type: '' };
    if (typeof Response !== 'undefined' && got instanceof Response) return fromResponse(got, onsize);
    if (typeof Blob !== 'undefined' && got instanceof Blob) return { bytes: new Uint8Array(await got.arrayBuffer()), type: got.type };
    if (ArrayBuffer.isView(got)) return { bytes: new Uint8Array(got.buffer, got.byteOffset, got.byteLength), type: '' };
    return { bytes: new Uint8Array(got), type: '' };
  }

  async function readFile(path, options, onsize) {
    const { base, read } = options || {};
    if (read) {
      const got = await read(path, onsize);
      if (got != null) return toFile(got, onsize);
    }
    const at = resolvePath(path, base);
    if (inBrowser || /^(?:https?|data|blob):/i.test(at)) return fromResponse(await fetch(at), onsize);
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
  const readBytes = async (path, options, onsize) => (await readFile(path, options, onsize)).bytes;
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
  async function drawPdf(bytes, options, onpart) {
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
    const base = new URL((options && options.pdfjsBase) || PDFJS, document.baseURI).href;
    let got = await inWorker(bytes, base, onpart);
    if (!got) got = await onPage(bytes, base);
    naturalWidth.set(got.uri, got.width);
    return got.uri;
  }
  const helpers = (base) => ({ isEvalSupported: false, cMapUrl: base.replace(/legacy\/build\/$/, 'cmaps/'), cMapPacked: true, standardFontDataUrl: base.replace(/legacy\/build\/$/, 'standard_fonts/') });
  // 1600 pixels across, or all there are; never more than a canvas can hold.
  const sizeOf = (page) => {
    const { width, height } = page.getViewport({ scale: 1 }), scale = Math.min(4, Math.max(Math.min(1, 2000 / width), 1600 / width), Math.sqrt(16e6 / (width * height)));
    return { width, viewport: page.getViewport({ scale }), small: page.getViewport({ scale: scale * Math.min(0.5, 480 / (width * scale)) }) };
  };

  // On the page itself, where there are no canvases for workers.
  async function onPage(bytes, base) {
    pdfjs = pdfjs || import(/* @vite-ignore */ /* webpackIgnore: true */ base + 'pdf.min.mjs').then(lib => {
      lib.GlobalWorkerOptions.workerSrc = base + 'pdf.worker.min.mjs';
      return lib;
    });
    pdfjs.catch(() => { pdfjs = null; });
    // PDF.js takes the bytes over, so it gets a copy.
    const task = (await pdfjs).getDocument({ data: bytes.slice(), ...helpers(base) });
    try {
      const page = await (await task.promise).getPage(1), { width, viewport } = sizeOf(page);
      const canvas = Object.assign(document.createElement('canvas'), { width: Math.ceil(viewport.width), height: Math.ceil(viewport.height) });
      await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
      return { uri: canvas.toDataURL('image/png'), width };
    } finally { task.destroy(); }
  }

  // In a worker, so that the page never waits for a figure: some have
  // thousands of transparent layers and take a minute. One that takes long is
  // shown small first; onpart(uri) gets that. null: the worker can't do it.
  const PDF_SLOW = 2500, PDF_LIMIT = 180000;
  function pdfWorker(base, config, sizeOf, slow) {
    let mask = null; // how the next picture drawn is to become a mask
    const draw = OffscreenCanvasRenderingContext2D.prototype.drawImage;
    OffscreenCanvasRenderingContext2D.prototype.drawImage = function (...args) {
      if (!mask) return draw.apply(this, args);
      // What PDF.js does with an SVG filter, which a worker doesn't have.
      const [image, x, y, w, h, ...to] = args, { map, light } = mask, copy = new OffscreenCanvas(w, h), pen = copy.getContext('2d', { willReadFrequently: true });
      mask = null;
      draw.call(pen, image, x, y, w, h, 0, 0, w, h);
      const pixels = pen.getImageData(0, 0, w, h), d = pixels.data;
      for (let i = 0; i < d.length; i += 4) {
        const v = light ? Math.round(0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]) : d[i + 3];
        d[i + 3] = map ? map[v] : v;
      }
      pen.putImageData(pixels, 0, 0);
      return draw.call(this, copy, 0, 0, w, h, ...to);
    };
    class Canvases {
      create(w, h) { const canvas = new OffscreenCanvas(w, h); return { canvas, context: canvas.getContext('2d') }; }
      reset(c, w, h) { c.canvas.width = w; c.canvas.height = h; }
      destroy(c) { c.canvas.width = c.canvas.height = 0; c.canvas = c.context = null; }
    }
    class Filters {
      addFilter(map) { if (map) throw new Error('needs the page'); return 'none'; }
      addHCMFilter() { return 'none'; }
      addHighlightHCMFilter() { return 'none'; }
      addAlphaFilter(map) { mask = { map }; return 'none'; }
      addLuminosityFilter(map) { mask = { map, light: true }; return 'none'; }
      destroy() {}
    }
    const ownerDocument = { fonts: self.fonts, baseURI: base, createElement: () => new OffscreenCanvas(1, 1) };
    const say = (message) => postMessage(Object.assign({ hatex: true }, message));
    const ready = Promise.all([import(base + 'pdf.min.mjs'), import(base + 'pdf.worker.min.mjs')]);
    const uriOf = async (canvas) => new FileReaderSync().readAsDataURL(await canvas.convertToBlob({ type: 'image/png' }));
    addEventListener('message', async ({ data }) => {
      if (!data || !data.pdf) return;
      let lib, task;
      try { [lib] = await ready; } catch (_) { say({ cannot: true }); return; }
      try {
        task = lib.getDocument(Object.assign({ data: data.pdf, ownerDocument, CanvasFactory: Canvases, FilterFactory: Filters, disableFontFace: true, useWorkerFetch: true, verbosity: 0 }, config));
        const page = await (await task.promise).getPage(1), { width, viewport, small } = sizeOf(page), began = performance.now();
        const paint = (viewport, pause) => {
          const canvas = new OffscreenCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height)), job = page.render({ canvasContext: canvas.getContext('2d'), viewport });
          if (pause) job.onContinue = pause;
          return job.promise.then(() => canvas);
        };
        let shown = false;
        const canvas = await paint(viewport, (go) => {
          if (shown || performance.now() - began < slow) { go(); return; }
          shown = true;
          paint(small).then(uriOf).then(uri => { say({ part: uri, width }); go(); }, go);
        });
        say({ uri: await uriOf(canvas), width });
      } catch (error) { say(/needs the page/.test(error.message) ? { cannot: true } : { error: error.message || String(error) }); }
      if (task) task.destroy();
    });
  }
  // A few workers, kept for a while; each draws one figure at a time.
  const pool = { idle: [], count: 0, queue: [], broken: false };
  const mostWorkers = () => Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 4) >> 1));
  function inWorker(bytes, base, onpart) {
    if (pool.broken || typeof OffscreenCanvas !== 'function' || typeof Worker !== 'function' || !OffscreenCanvas.prototype.convertToBlob) return Promise.resolve(null);
    return new Promise((resolve, reject) => { pool.queue.push({ bytes, base, onpart, resolve, reject }); nextPdf(); });
  }
  function nextPdf() {
    if (!pool.queue.length) return;
    const { base } = pool.queue[0];
    let at = pool.idle.findIndex(w => w.base === base);
    if (at < 0) {
      if (pool.count >= mostWorkers()) return;
      const code = `const config = ${JSON.stringify(helpers(base))}, sizeOf = ${sizeOf};\n(${pdfWorker})(${JSON.stringify(base)}, config, sizeOf, ${PDF_SLOW});`;
      const url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
      try { pool.idle.push(Object.assign(new Worker(url, { type: 'module' }), { base })); } catch (_) { pool.broken = true; pool.queue.splice(0).forEach(j => j.resolve(null)); return; }
      pool.count++;
      at = pool.idle.length - 1;
    }
    const worker = pool.idle.splice(at, 1)[0], job = pool.queue.shift();
    clearTimeout(worker.rest);
    const end = (drop) => {
      clearTimeout(limit);
      worker.onmessage = worker.onerror = null;
      const stop = () => { worker.terminate(); pool.count--; };
      if (drop) stop(); else {
        pool.idle.push(worker);
        worker.rest = setTimeout(() => { pool.idle.splice(pool.idle.indexOf(worker), 1); stop(); }, 10000);
      }
      nextPdf();
    };
    let part = null;
    const limit = setTimeout(() => { end(true); if (part) job.resolve(part); else job.reject(new Error('drawing it takes too long')); }, PDF_LIMIT);
    worker.onmessage = ({ data }) => {
      if (!data || !data.hatex) return; // PDF.js talks to itself
      if (data.part) {
        part = { uri: data.part, width: data.width };
        naturalWidth.set(part.uri, part.width);
        if (job.onpart) job.onpart(part.uri);
        return;
      }
      end(false);
      if (data.uri) job.resolve(data); else if (data.cannot) job.resolve(null); else job.reject(new Error(data.error));
    };
    // It could not start: no workers from here, or an old browser.
    worker.onerror = () => { pool.broken = true; end(true); job.resolve(null); pool.queue.splice(0).forEach(j => j.resolve(null)); };
    const copy = job.bytes.slice();
    worker.postMessage({ pdf: copy }, [copy.buffer]);
    nextPdf();
  }
  const isPdfOrEps = (b) => /^(?:%PDF|%!PS|\xc5\xd0\xd3\xc6)/.test(String.fromCharCode(...b.subarray(0, 4)));

  const naturalWidth = new Map(); // drawn PDF → its width in points

  async function imageUri(path, options, onpart) {
    const file = (options && options.given) || await readFile(path, options);
    if (!file.bytes.length) throw new Error('the file is empty');
    if (isPdfOrEps(file.bytes)) return drawPdf(file.bytes, options, onpart);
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
  const forget = (read) => { caches.delete(read); sizes.delete(read); };
  // How large the files are, kept in the same way: path → { w, h }.
  const sizes = new WeakMap();
  const sizesFor = (options) => { const key = (options && options.read) || caches; if (!sizes.has(key)) sizes.set(key, new Map()); return sizes.get(key); };
  // Puts an image that was read before in at once; false when it wasn't.
  function fromCache(img, options) {
    let hit;
    try { hit = cacheFor(options).get(resolvePath(srcOf(img), options && options.base)); } catch (_) { /* not a path */ }
    const size = sizesFor(options).get(srcOf(img));
    if (hit && hit.uri && size) setSize(img, size);
    if (hit && hit.uri) setUri(img, hit.uri);
    return !!(hit && hit.uri);
  }

  // Whether an image on the page still shows what this one asks for: its file
  // may have been written anew.
  function isSame(img, asked, options) {
    if (img.classList.contains('hatex-waiting')) return srcOf(img) === srcOf(asked);
    let hit;
    try { hit = cacheFor(options).get(resolvePath(srcOf(asked), options && options.base)); } catch (_) { /* not a path */ }
    return !!hit && !!hit.uri && hit.uri === img.src;
  }

  // Nothing is left to load later, and a lazy image could print as a blank.
  // An image that waits to be read has its path in data-src.
  const srcOf = (img) => img.dataset.src || img.getAttribute('src') || '';
  function setUri(img, uri) {
    delete img.dataset.src;
    // scale=0.3 of a page 468 points wide, as in most papers.
    if (img.dataset.scale && !img.hasAttribute('width') && naturalWidth.has(uri)) img.style.width = `${Math.min(100, Math.round(naturalWidth.get(uri) * img.dataset.scale / 4.68))}%`;
    img.src = uri; // before the next line, or the browser goes for the path
    img.removeAttribute('loading');
  }

  // A small version stands there while the figure is still being drawn.
  function showPart(img, src, uri) {
    if (srcOf(img) !== src) return;
    img.dataset.src = src;
    img.src = uri;
  }

  // options.only: just these images, for loading them as they come into view;
  // options.given: their file, when it has been read already.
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
        const entry = { imgs: [] };
        cache.set(key, entry);
        entry.ready = imageUri(src, options, uri => { entry.part = uri; entry.imgs.forEach(img => showPart(img, src, uri)); }).then(uri => (entry.uri = uri), error => {
          cache.delete(key); // it may exist next time
          report(options, src, error);
          return null;
        });
      }
      const job = jobs.get(key) || { src, ready: cache.get(key).ready, imgs: [] };
      job.imgs.push(img);
      cache.get(key).imgs.push(img);
      if (cache.get(key).part) showPart(img, src, cache.get(key).part);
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
  // `begun`: only its beginning is there.
  async function imageSize(bytes, begun) {
    const at = (i) => (bytes[i] << 8) | bytes[i + 1], long = (i) => at(i) * 65536 + at(i + 2);
    const latin = (b) => { let t = ''; for (let i = 0; i < b.length; i += 0x8000) t += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return t; };
    const sized = (w, h, x, y) => (w > 0 && h > 0 ? { w: w * 96 / (x || 72), h: h * 96 / (y || x || 72) } : null);
    if (bytes[0] === 0x89 && bytes[1] === 0x50) {
      let x = 0, y = 0, known = !begun;
      for (let i = 8; i + 12 < bytes.length;) {
        const type = latin(bytes.subarray(i + 4, i + 8));
        if (type === 'pHYs' && bytes[i + 16] === 1) { x = Math.round(long(i + 8) * 0.0254); y = Math.round(long(i + 12) * 0.0254); }
        if (type === 'IDAT') { known = true; break; }
        i += 12 + long(i);
      }
      return known ? sized(long(16), long(20), x, y) : null;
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
        const inner = new DecompressionStream('deflate'), out = inner.readable.getReader(), pen = inner.writable.getWriter();
        pen.write(bytes.slice(from, to)).catch(() => {});
        pen.close().catch(() => {});
        // Bytes after the end of the data are an error, but what came before
        // them is good.
        let plain = '';
        try { for (let part; !(part = await out.read()).done;) plain += latin(part.value); } catch (_) { /* its end */ }
        const size = plain && box(plain);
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
  // Its shape is that of the file, as in TeX: the pixels it is drawn with are
  // whole numbers, and a line may break elsewhere for less than one.
  const keepShape = (img, w, h) => { if (w > 0 && h > 0) img.style.aspectRatio = `${+(w / h).toFixed(5)}`; };
  function setSize(img, size) {
    const was = img.outerHTML, w = +size.w.toFixed(1), h = +size.h.toFixed(1);
    img.setAttribute('width', w);
    img.setAttribute('height', h);
    keepShape(img, size.w, size.h);
    if (img.dataset.scale && /%$/.test(img.style.width)) img.style.width = `${+(size.w * img.dataset.scale).toFixed(1)}px`;
    else if (img.style.height && !img.style.width) img.style.width = 'auto';
    if (img.classList.contains('hatex-waiting')) img.src = blankOf(w, h);
    return img.outerHTML !== was;
  }
  // The pictures that are still to be read, each with an empty one of its size
  // in its place, and class hatex-waiting.
  function holdImages(root, options) {
    const all = [...root.querySelectorAll('img.latex-img')];
    all.forEach(i => keepShape(i, i.getAttribute('width'), i.getAttribute('height')));
    const imgs = all.filter(i => srcOf(i) && !isData(srcOf(i)) && !fromCache(i, options));
    imgs.forEach(img => {
      img.dataset.src = srcOf(img);
      const w = img.getAttribute('width') || 320, h = img.getAttribute('height') || 180;
      keepShape(img, w, h);
      img.src = blankOf(w, h);
      img.classList.add('hatex-waiting');
    });
    return imgs;
  }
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
        imgs.forEach(img => setSize(img, size));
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

  hx.embed = { imageSize, blankOf, sizeInHtml, sizeInElement, setSize, sizesFor, holdImages, isSame, readFile, forget, fromCache, embedInElement, embedInHtml, mapImages, srcOf, readText, readBytes, toBytes, unesc, standalone };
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

// ── src/cuts.js ──
// Where a block may be cut between two lines, and the white space that gives:
// what TeX's page builder weighs. src/pages.js decides, this file measures
// and cuts.
//
//   hx.cuts.findCut(el, limit, must)          the last line of el that ends above limit
//   hx.cuts.near(el, limit, line, tex)        the lines near it, with TeX's penalties
//   hx.cuts.split(el, limit, must, at)        cuts there; returns the second part
//   hx.cuts.chop(el, most)                    divides a block with very many formulas
//   hx.cuts.rowsIn(d), .divide(d, rows), .unrow(root)   \allowdisplaybreaks: one formula per row, and back
//   hx.cuts.glueIn(blocks, page)              the space that stretches and shrinks
//   hx.cuts.badness(t, s)                     TeX's badness of filling t with s
hx.cuts = (() => {
  'use strict';
  const HEADING = 'h1, h2, h3, h4, h5, h6';
  // A listing with a caption stands in the text, unless it asks to float.
  const FLOAT = '.latex-float:not(.latex-listing:not([data-place]))';
  // Never cut open.
  const ATOMIC = `img, svg, .katex, .katex-display, .latex-tikz, ${FLOAT}, .latex-fit, .latex-row, .latex-minipage, .latex-subfloat, ` +
    '.hatex-cols, .hatex-guji, .hatex-vertical, .hatex-titleblock, tr, hr, button, iframe, video, canvas';
  const rect = (n) => n.getBoundingClientRect();
  const blank = (n) => n.nodeType === 3 ? !n.data.trim() : n.nodeType !== 1;
  const px = (v) => parseFloat(v) || 0;

  // ── Cutting a block between two lines ──
  // The things that stand on its lines, in order: words, formulas, pictures.
  function unitsOf(el) {
    const out = [];
    const walk = (n) => {
      if (n.nodeType === 3) {
        const re = /[\u2e80-\u9fff\uf900-\uffef]|[^\s\u2e80-\u9fff\uf900-\uffef]+/g;
        for (let m; (m = re.exec(n.data));) out.push({ node: n, from: m.index, to: m.index + m[0].length });
      } else if (n.nodeType === 1 && !n.matches('.hatex-copy, script, style')) {
        if (n.matches(ATOMIC)) out.push({ node: n });
        else n.childNodes.forEach(walk);
      }
    };
    el.childNodes.forEach(walk);
    return out;
  }
  const probe = typeof document === 'undefined' ? null : document.createRange();
  function place(u) {
    let r;
    if (u.node.nodeType === 3) {
      probe.setStart(u.node, u.from);
      probe.setEnd(u.node, u.to);
      const all = probe.getClientRects();   // a hyphenated word is on two lines
      r = all[all.length - 1];
    } else r = rect(u.node);
    return r || { top: 0, bottom: 0, height: 0 };
  }
  // ── White space that gives ──
  // The places in these blocks where TeX's space can stretch or shrink:
  // { el, side, st, sh }, with el's margin on that side.
  function glueIn(blocks, page) {
    const { heads, parskip, eq } = page.tex, out = [];
    const add = (el, side, g) => { if (g[0] || g[1]) out.push({ el, side, st: g[0], sh: g[1] }); };
    const PT = 96 / 72.27;
    const inside = (el) => {
      el.querySelectorAll('.katex-display').forEach(d => { const s = d.dataset.short !== undefined; if (!d.matches('.pg-next')) add(d, 'top', eq[s ? 1 : 0]); if (!d.matches('.pg-row') || !d.nextElementSibling?.matches('.pg-next')) add(d, 'bottom', eq[s ? 3 : 2]); });
      const items = el.matches('ul, ol, dl') ? el.children : el.querySelectorAll('li + li, dd + dt');
      for (const li of items) if (li.previousElementSibling && !li.classList.contains('hatex-split-after')) add(li, 'top', heads[8]);
      if (parskip) el.querySelectorAll('.latex-theorem > p + p').forEach(p => add(p, 'top', [parskip, 0]));
    };
    blocks.forEach((b, i) => {
      if (i > 0 && !b.classList.contains('hatex-split-after')) {
        const h = { H1: 0, H2: 0, H3: 2, H4: 4, H5: 6 }[b.classList.contains('pg-runin') ? 'H4' : b.nodeName];
        if (blocks[i - 1].matches(HEADING) && (h !== undefined || b.classList.contains('latex-runin'))) add(b, 'top', heads[{ H1: 1, H2: 1, H3: 3, H4: 5, H5: 5 }[blocks[i - 1].nodeName]] || [0, 0]);
        else if (h !== undefined) add(b, 'top', heads[h]);
        else if (b.classList.contains('latex-runin')) add(b, 'top', heads[6]);
        else if (b.matches('ul, ol, dl')) add(b, 'top', heads[7]);
        else if (b.matches('.latex-float, .hatex-span')) add(b, 'top', [2 * PT, 2 * PT]);
        else if (b.matches('.latex-theorem')) add(b, 'top', heads[7]);
        else if (b.nodeName === 'P') {
          const p = blocks[i - 1], g = { H1: 1, H2: 1, H3: 3, H4: 5 }[p.nodeName];
          add(b, 'top', g !== undefined ? heads[g] : p.matches('ul, ol, dl, .latex-theorem') ? heads[7] : [parskip, 0]);
        }
      }
      if (b.matches('p, ul, ol, dl, .latex-theorem, blockquote, .latex-bib')) inside(b);
      if (b.matches('.latex-bib')) b.querySelectorAll('li + li').forEach(li => { if (!out.some(o => o.el === li)) add(li, 'top', heads[8]); });
    });
    return out;
  }
  const badness = (t, s) => (t <= 0 ? 0 : s <= 0 ? 10000 : Math.min(10000, Math.floor(100 * (t / s) ** 3 + 0.5)));

  // The lines of a block near `limit` where the page may end, as TeX sees
  // them: [{ cut, y: the bottom of the line before it, cost }].
  function near(el, limit, line, tex) {
    const out = [];
    let lim = limit;
    for (let k = 0; k < 5; k++) {
      const c = findCut(el, lim, true);
      if (!c || c.node === el || !c.y) { if (c && c.y) lim = c.y; break; }
      let cost = 0;
      if (c.node.nodeType === 1 && c.node.matches('.pg-next')) cost = tex.rows;
      else if (c.display) cost = 10000;
      else if (c.lines) { if (c.first) cost += tex.club; if (c.last) cost += c.last === 'display' ? 50 : tex.widow; if (c.hyphen) cost += 100; }
      out.push({ cut: c, y: c.y, cost });
      lim = c.y - 2;
      if (c.y < limit - 6 * line) break;
    }
    return out;
  }

  // Where to cut so that all before it ends above `limit`: { node, from }.
  function findCut(el, limit, must) {
    if (el.matches(ATOMIC) && must !== 'open') return { node: el };
    if (must === 'open' && !el.matches('.hatex-span')) must = true;
    const kids = [...el.childNodes].filter(n => !blank(n) && !(n.matches && n.matches('.hatex-copy, script, style, colgroup')));
    const inline = kids.some(n => n.nodeType === 3 || (getComputedStyle(n).display.startsWith('inline') && rect(n).height));
    if (!inline) {
      const over = kids.findIndex(n => rect(n).height && rect(n).bottom > limit);
      if (over < 0) return null;
      // Only the white space below its last line is over: cut after it.
      const cut = findCut(kids[over], limit, must) || (kids[over + 1] ? { node: kids[over + 1], y: rect(kids[over]).bottom } : null);
      if (cut && cut.node === kids[over] && !cut.y && over > 0) { let p = over - 1; while (p > 0 && !rect(kids[p]).height) p--; cut.y = rect(kids[p]).height ? rect(kids[p]).bottom : 0; }
      return cut;
    }
    const units = unitsOf(el);
    let lo = 0, hi = units.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (place(units[mid]).bottom > limit) hi = mid; else lo = mid + 1;
    }
    if (lo === units.length) return null;
    // Back to the first thing on that line.
    const lineStart = (i) => {
      const top = place(units[i]).top;
      while (i > 0) {
        const p = place(units[i - 1]);
        if ((p.top + p.bottom) / 2 <= top) break;
        i--;
      }
      return i;
    };
    let at = lineStart(lo);
    if (!must) {
      // At least two lines on either side.
      const lineOf = (i) => { let k = i; const top = place(units[i]).bottom; while (k < units.length && place(units[k]).top < top) k++; return k; };
      if (at > 0 && lineOf(at) >= units.length && !units[at].node.matches?.('.katex-display')) at = lineStart(at - 1);
      if (at === 0 || lineStart(at - 1) === 0) return { node: el };
    }
    const u = units[at];
    if (at === 0) return { node: el };
    // For TeX's page builder: where the line before ends, and what it is.
    const half = px(getComputedStyle(el).lineHeight) / 2, b = place(units[at - 1]), before = units[at - 1].node;
    const shown = before.nodeType === 1 && before.matches('.katex-display');
    let k = at;
    const low = place(u).bottom;
    while (k < units.length && place(units[k]).top < low - 2) k++;
    const start = lineStart(at - 1), br = before.nodeType === 3 && (before.nextSibling || (before.parentNode.matches('.pg-x') && before.parentNode.nextSibling));
    return { ...u, y: shown ? b.bottom : (b.top + b.bottom) / 2 + half, lines: !shown, first: start === 0 || !!units[start - 1].node.matches?.('.katex-display'), last: k >= units.length || (units[k].node.matches?.('.katex-display') ? 'display' : false), display: !!u.node.matches?.('.katex-display'), hyphen: !!(br && br.classList && br.classList.contains('pg-hy')) };
  }
  // Moves what comes after the cut into a copy of the block, and returns that.
  // must: even if that leaves a single line; 'open': even a float.
  function split(el, limit, must, at) {
    const cs = getComputedStyle(el);
    const cut = at || findCut(el, limit - px(cs.paddingBottom) - px(cs.borderBottomWidth), must);
    if (!cut) return null;
    const range = document.createRange();
    let { node, from } = cut;
    if (from && node.data.slice(0, from).trim()) range.setStart(node, from);
    else {
      // At the start of its parent the cut belongs before the parent; and a
      // heading or an empty marker right before it goes along.
      for (let guard = 0; guard < 200; guard++) {
        if (node === el) return null;
        let prev = node.previousSibling;
        while (prev && blank(prev)) prev = prev.previousSibling;
        if (!prev) { node = node.parentNode; continue; }
        if (prev.nodeType === 1 && !prev.matches('br, .pg-hy, .pg-sf, .pg-up, .pg-fill') && (prev.matches(HEADING) || !rect(prev).height)) { node = prev; continue; }
        break;
      }
      range.setStartBefore(node);
    }
    range.setEnd(el, el.childNodes.length);
    // Rows held together by a cell that spans them stay on one page.
    if (node.nodeName === 'TR') {
      let row = node;
      const held = (r) => { let n = 0; for (let p = r.previousElementSibling; p; p = p.previousElementSibling) { n++; if ([...p.cells].some(c => c.rowSpan > n)) return true; } return false; };
      while (row && held(row)) row = row.previousElementSibling;
      if (row && row !== node && row.previousElementSibling) { node = row; range.setStartBefore(row); }
    }
    if (node.nodeName === 'TR') {
      // Both parts keep the columns of the whole table.
      for (const tr of [node, node.closest('table').querySelector('tr')]) {
        const widths = [...tr.cells].map(c => rect(c).width);
        [...tr.cells].forEach((c, i) => { if (!c.style.width) { c.style.width = widths[i] + 'px'; c.setAttribute('data-a4-w', ''); } });
      }
    }
    // A line that goes on in the next column is a full one.
    const inText = from || (node.previousSibling && node.parentNode !== el.parentNode), last = range.startContainer.nodeType === 3 ? range.startContainer.parentNode.closest('p') : range.startContainer.nodeName === 'P' && inText ? range.startContainer : null;
    if (last && el.contains(last) && !last.querySelector('.katex-display, br')) last.classList.add('pg-cut');
    const tail = takeOff(el, range);
    el.after(tail);
    return tail;
  }
  // The same before anything is laid out: a proof with a hundred formulas is
  // divided after the first few of them. null if it is not that long.
  // With `weight`: or after so many elements.
  function chop(el, most, weight) {
    if (!el.matches('p, .latex-theorem, div:not([class])')) return null;
    const maths = el.querySelectorAll('.katex-display');
    let k = 0, sum = 0;
    while (k < maths.length && k < most && sum < weight) sum += maths[k++].getElementsByTagName('*').length;
    if (k === maths.length || (sum < weight && maths.length < 2 * most)) return null;
    const at = maths[k - 1];
    for (let e = at.parentNode; e !== el; e = e.parentNode) if (!e.matches('p, div:not([class]), .latex-theorem')) return null;
    const range = document.createRange();
    range.setStartAfter(at);
    range.setEnd(el, el.childNodes.length);
    return takeOff(el, range);
  }
  // \allowdisplaybreaks: a formula of several rows becomes a formula for every
  // row, each where it stood. The first of them is the old one.
  // KaTeX puts the rows of a column at `top: …em`, equal in all columns.
  const listsOf = (d) => [...d.querySelectorAll('.katex-html > .base > .mtable > [class*="col-align"] > .vlist-t > .vlist-r:first-child > .vlist, .katex-html > .tag > .vlist-t > .vlist-r:first-child > .vlist')];
  const level = (span) => parseFloat(span.style.top);
  // rowsIn(d) measures, divide(d, rows) does it and gives the new ones.
  function rowsIn(d) {
    if (d.matches('.pg-row')) return null;
    const lists = listsOf(d), inside = lists.filter(l => !l.closest('.tag')), levels = [];
    for (const l of inside) for (const s of l.children) if (!levels.some(v => Math.abs(v - level(s)) < 0.01)) levels.push(level(s));
    levels.sort((a, b) => a - b);
    if (levels.length < 2 || levels.some(v => !(v < 1e9))) return null;
    const z = px(d.style.zoom) || 1, box = rect(d), of = (s) => levels.reduce((k, v, i) => (Math.abs(v - level(s)) < Math.abs(levels[k] - level(s)) ? i : k), 0);
    const ink = levels.map(() => [Infinity, -Infinity]), spans = lists.map(l => [...l.children].map(s => [of(s), s]));
    lists.forEach((l, i) => { if (!l.closest('.tag')) for (const [k, s] of spans[i]) for (const e of s.querySelectorAll(':scope > :not(.pstrut), .vlist-t, .delimsizing')) { const r = rect(e); ink[k][0] = Math.min(ink[k][0], r.top); ink[k][1] = Math.max(ink[k][1], r.bottom); } });
    if (ink.some(([a, b]) => !(b >= a))) return null;
    const ends = [box.top, ...levels.slice(1).map((v, i) => (ink[i][1] + ink[i + 1][0]) / 2), box.bottom].map(y => (y - box.top) / z);
    return ends.some((y, i) => i && y <= ends[i - 1]) ? null : { lists, levels, spans, ends, wide: box.width / z, widths: lists.map(l => rect(l.closest('.vlist-t')).width / z) };
  }
  function divide(d, { lists, levels, spans, ends, wide, widths }) {
    lists.forEach((l, i) => { l.closest('.vlist-t').style.minWidth = widths[i].toFixed(3) + 'px'; });
    for (const l of lists) l.replaceChildren();
    const below = d.style.getPropertyValue('margin-bottom'), pieces = [d, ...levels.slice(1).map(() => d.cloneNode(true))];
    pieces.forEach((piece, k) => {
      listsOf(piece).forEach((l, i) => l.append(...spans[i].filter(([at]) => at === k).map(([, s]) => s)));
      piece.classList.add('pg-row');
      piece.style.height = (ends[k + 1] - ends[k]).toFixed(3) + 'px';
      if (piece.style.containIntrinsicSize) piece.style.containIntrinsicSize = `${wide}px ${piece.style.height}`;
      if (k) { piece.removeAttribute('id'); piece.classList.add('pg-next'); piece.style.setProperty('margin-top', '0px', 'important'); piece.querySelector('.katex').style.cssText += `;position:relative;top:${(-ends[k]).toFixed(3)}px`; }
      piece.style.setProperty('margin-bottom', k < pieces.length - 1 ? '0px' : below, 'important');
      if (k) pieces[k - 1].after(piece);
    });
    return pieces;
  }
  // And back.
  function unrow(root) {
    root.querySelectorAll('.pg-row:not(.pg-next)').forEach(d => {
      const lists = listsOf(d);
      let below = d.style.getPropertyValue('margin-bottom');
      for (let n; (n = d.nextElementSibling) && n.matches('.pg-next');) {
        listsOf(n).forEach((l, i) => lists[i].append(...l.children));
        below = n.style.getPropertyValue('margin-bottom');
        n.remove();
      }
      d.classList.remove('pg-row');
      d.style.height = '';
      d.style.setProperty('margin-bottom', below, 'important');
    });
  }
  // Moves what is in the range, up to the end of el, into a second part of it.
  function takeOff(el, range) {
    let depth = 0;
    for (let e = range.startContainer; e !== el; e = e.parentNode) if (e.nodeType === 1) { depth++; e.classList.add('hatex-split-before'); }
    el.classList.add('hatex-split-before');
    const items = (list) => [...list.children].filter(c => c.tagName === 'LI').length;
    const tail = el.cloneNode(false);
    tail.appendChild(range.extractContents());
    for (let t = tail, h = el; t && depth >= 0; t = t.firstChild, h = h.lastChild, depth--) {
      t.removeAttribute('id');
      t.removeAttribute('data-line');
      t.classList.remove('hatex-split-before', 'pg-cut');
      t.classList.add('hatex-split-after');
      if (t !== tail) t.setAttribute('data-a4-cont', '');
      if (t.tagName === 'OL') t.setAttribute('start', (+h.getAttribute('start') || 1) + items(h) - (depth > 0 ? 1 : 0));
    }
    return tail;
  }

  return { HEADING, FLOAT, rect, blank, px, findCut, near, split, chop, rowsIn, divide, unrow, glueIn, badness };
})();

// ── src/typeset.js ──
// Paragraphs broken into lines as TeX breaks them.
//
// TeX looks at a whole paragraph and picks the breaks that make all its lines
// look best together (Knuth & Plass, "Breaking Paragraphs into Lines"; tex.web
// §813–890); a browser fills one line after the other. With the fonts of the
// PDF (hatex/core/dist/fonts) the lines come out the same as there. Hyphens are
// Liang's, with the patterns of hyphen.tex. microtype's font expansion and
// hanging punctuation count when a paper loads that package.
//
//   hx.typeset.lines(elements, tex)   breaks the text of each element; tex is
//                                  pageSetup().tex: tolerance, penalties, …
//   hx.typeset.clear(element)         takes the breaks out again
hx.typeset = (() => {
  'use strict';
  const PT = 96 / 72.27;
  const PATTERNS = '.ach4 .ad4der .af1t .al3t .am5at .an5c .ang4 .ani5m .ant4 .an3te .anti5s .ar5s .ar4tie .ar4ty .as3c .as1p .as1s .aster5 .atom5 .au1d .av4i .awn4 .ba4g .ba5na .bas4e .ber4 .be5ra .be3sm .be5sto .bri2 .but4ti .cam4pe .can5c .capa5b .car5ol .ca4t .ce4la .ch4 .chill5i .ci2 .cit5r .co3e .co4r .cor5ner .de4moi .de3o .de3ra .de3ri .des4c .dictio5 .do4t .du4c .dumb5 .earth5 .eas3i .eb4 .eer4 .eg2 .el5d .el3em .enam3 .en3g .en3s .eq5ui5t .er4ri .es3 .eu3 .eye5 .fes3 .for5mer .ga2 .ge2 .gen3t4 .ge5og .gi5a .gi4b .go4r .hand5i .han5k .he2 .hero5i .hes3 .het3 .hi3b .hi3er .hon5ey .hon3o .hov5 .id4l .idol3 .im3m .im5pin .in1 .in3ci .ine2 .in2k .in3s .ir5r .is4i .ju3r .la4cy .la4m .lat5er .lath5 .le2 .leg5e .len4 .lep5 .lev1 .li4g .lig5a .li2n .li3o .li4t .mag5a5 .mal5o .man5a .mar5ti .me2 .mer3c .me5ter .mis1 .mist5i .mon3e .mo3ro .mu5ta .muta5b .ni4c .od2 .odd5 .of5te .or5ato .or3c .or1d .or3t .os3 .os4tl .oth3 .out3 .ped5al .pe5te .pe5tit .pi4e .pio5n .pi2t .pre3m .ra4c .ran4t .ratio5na .ree2 .re5mit .res2 .re5stat .ri4g .rit5u .ro4q .ros5t .row5d .ru4d .sci3e .self5 .sell5 .se2n .se5rie .sh2 .si2 .sing4 .st4 .sta5bl .sy2 .ta4 .te4 .ten5an .th2 .ti2 .til4 .tim5o5 .ting4 .tin5k .ton4a .to4p .top5i .tou5s .trib5ut .un1a .un3ce .under5 .un1e .un5k .un5o .un3u .up3 .ure3 .us5a .ven4de .ve5ra .wil5i .ye4 4ab. a5bal a5ban abe2 ab5erd abi5a ab5it5ab ab5lat ab5o5liz 4abr ab5rog ab3ul a4car ac5ard ac5aro a5ceou ac1er a5chet 4a2ci a3cie ac1in a3cio ac5rob act5if ac3ul ac4um a2d ad4din ad5er. 2adi a3dia ad3ica adi4er a3dio a3dit a5diu ad4le ad3ow ad5ran ad4su 4adu a3duc ad5um ae4r aeri4e a2f aff4 a4gab aga4n ag5ell age4o 4ageu ag1i 4ag4l ag1n a2go 3agog ag3oni a5guer ag5ul a4gy a3ha a3he ah4l a3ho ai2 a5ia a3ic. ai5ly a4i4n ain5in ain5o ait5en a1j ak1en al5ab al3ad a4lar 4aldi 2ale al3end a4lenti a5le5o al1i al4ia. ali4e al5lev 4allic 4alm a5log. a4ly. 4alys 5a5lyst 5alyt 3alyz 4ama am5ab am3ag ama5ra am5asc a4matis a4m5ato am5era am3ic am5if am5ily am1in ami4no a2mo a5mon amor5i amp5en a2n an3age 3analy a3nar an3arc anar4i a3nati 4and ande4s an3dis an1dl an4dow a5nee a3nen an5est. a3neu 2ang ang5ie an1gl a4n1ic a3nies an3i3f an4ime a5nimi a5nine an3io a3nip an3ish an3it a3niu an4kli 5anniz ano4 an5ot anoth5 an2sa an4sco an4sn an2sp ans3po an4st an4sur antal4 an4tie 4anto an2tr an4tw an3ua an3ul a5nur 4ao apar4 ap5at ap5ero a3pher 4aphi a4pilla ap5illar ap3in ap3ita a3pitu a2pl apoc5 ap5ola apor5i apos3t aps5es a3pu aque5 2a2r ar3act a5rade ar5adis ar3al a5ramete aran4g ara3p ar4at a5ratio ar5ativ a5rau ar5av4 araw4 arbal4 ar4chan ar5dine ar4dr ar5eas a3ree ar3ent a5ress ar4fi ar4fl ar1i ar5ial ar3ian a3riet ar4im ar5inat ar3io ar2iz ar2mi ar5o5d a5roni a3roo ar2p ar3q arre4 ar4sa ar2sh 4as. as4ab as3ant ashi4 a5sia. a3sib a3sic 5a5si4t ask3i as4l a4soc as5ph as4sh as3ten as1tr asur5a a2ta at3abl at5ac at3alo at5ap ate5c at5ech at3ego at3en. at3era ater5n a5terna at3est at5ev 4ath ath5em a5then at4ho ath5om 4ati. a5tia at5i5b at1ic at3if ation5ar at3itu a4tog a2tom at5omiz a4top a4tos a1tr at5rop at4sk at4tag at5te at4th a2tu at5ua at5ue at3ul at3ura a2ty au4b augh3 au3gu au4l2 aun5d au3r au5sib aut5en au1th a2va av3ag a5van ave4no av3era av5ern av5ery av1i avi4er av3ig av5oc a1vor 3away aw3i aw4ly aws4 ax4ic ax4id ay5al aye4 ays4 azi4er azz5i 5ba. bad5ger ba4ge bal1a ban5dag ban4e ban3i barbi5 bari4a bas4si 1bat ba4z 2b1b b2be b3ber bbi4na 4b1d 4be. beak4 beat3 4be2d be3da be3de be3di be3gi be5gu 1bel be1li be3lo 4be5m be5nig be5nu 4bes4 be3sp be5str 3bet bet5iz be5tr be3tw be3w be5yo 2bf 4b3h bi2b bi4d 3bie bi5en bi4er 2b3if 1bil bi3liz bina5r4 bin4d bi5net bi3ogr bi5ou bi2t 3bi3tio bi3tr 3bit5ua b5itz b1j bk4 b2l2 blath5 b4le. blen4 5blesp b3lis b4lo blun4t 4b1m 4b3n bne5g 3bod bod3i bo4e bol3ic bom4bi bon4a bon5at 3boo 5bor. 4b1ora bor5d 5bore 5bori 5bos4 b5ota both5 bo4to bound3 4bp 4brit broth3 2b5s2 bsor4 2bt bt4l b4to b3tr buf4fer bu4ga bu3li bumi4 bu4n bunt4i bu3re bus5ie buss4e 5bust 4buta 3butio b5uto b1v 4b5w 5by. bys4 1ca cab3in ca1bl cach4 ca5den 4cag4 2c5ah ca3lat cal4la call5in 4calo can5d can4e can4ic can5is can3iz can4ty cany4 ca5per car5om cast5er cas5tig 4casy ca4th 4cativ cav5al c3c ccha5 cci4a ccompa5 ccon4 ccou3t 2ce. 4ced. 4ceden 3cei 5cel. 3cell 1cen 3cenc 2cen4e 4ceni 3cent 3cep ce5ram 4cesa 3cessi ces5si5b ces5t cet4 c5e4ta cew4 2ch 4ch. 4ch3ab 5chanic ch5a5nis che2 cheap3 4ched che5lo 3chemi ch5ene ch3er. ch3ers 4ch1in 5chine. ch5iness 5chini 5chio 3chit chi2z 3cho2 ch4ti 1ci 3cia ci2a5b cia5r ci5c 4cier 5cific. 4cii ci4la 3cili 2cim 2cin c4ina 3cinat cin3em c1ing c5ing. 5cino cion4 4cipe ci3ph 4cipic 4cista 4cisti 2c1it cit3iz 5ciz ck1 ck3i 1c4l4 4clar c5laratio 5clare cle4m 4clic clim4 cly4 c5n 1co co5ag coe2 2cog co4gr coi4 co3inc col5i 5colo col3or com5er con4a c4one con3g con5t co3pa cop3ic co4pl 4corb coro3n cos4e cov1 cove4 cow5a coz5e co5zi c1q cras5t 5crat. 5cratic cre3at 5cred 4c3reta cre4v cri2 cri5f c4rin cris4 5criti cro4pl crop5o cros4e cru4d 4c3s2 2c1t cta4b ct5ang c5tant c2te c3ter c4ticu ctim3i ctu4r c4tw cud5 c4uf c4ui cu5ity 5culi cul4tis 3cultu cu2ma c3ume cu4mi 3cun cu3pi cu5py cur5a4b cu5ria 1cus cuss4i 3c4ut cu4tie 4c5utiv 4cutr 1cy cze4 1d2a 5da. 2d3a4b dach4 4daf 2dag da2m2 dan3g dard5 dark5 4dary 3dat 4dativ 4dato 5dav4 dav5e 5day d1b d5c d1d4 2de. deaf5 deb5it de4bon decan4 de4cil de5com 2d1ed 4dee. de5if deli4e del5i5q de5lo d4em 5dem. 3demic dem5ic. de5mil de4mons demor5 1den de4nar de3no denti5f de3nu de1p de3pa depi4 de2pu d3eq d4erh 5derm dern5iz der5s des2 d2es. de1sc de2s5o des3ti de3str de4su de1t de2to de1v dev3il 4dey 4d1f d4ga d3ge4t dg1i d2gy d1h2 5di. 1d4i3a dia5b di4cam d4ice 3dict 3did 5di3en d1if di3ge di4lato d1in 1dina 3dine. 5dini di5niz 1dio dio5g di4pl dir2 di1re dirt5i dis1 5disi d4is3t d2iti 1di1v d1j d5k2 4d5la 3dle. 3dled 3dles. 4dless 2d3lo 4d5lu 2dly d1m 4d1n4 1do 3do. do5de 5doe 2d5of d4og do4la doli4 do5lor dom5iz do3nat doni4 doo3d dop4p d4or 3dos 4d5out do4v 3dox d1p 1dr drag5on 4drai dre4 drea5r 5dren dri4b dril4 dro4p 4drow 5drupli 4dry 2d1s2 ds4p d4sw d4sy d2th 1du d1u1a du2c d1uca duc5er 4duct. 4ducts du5el du4g d3ule dum4be du4n 4dup du4pe d1v d1w d2y 5dyn dy4se dys5p e1a4b e3act ead1 ead5ie ea4ge ea5ger ea4l eal5er eal3ou eam3er e5and ear3a ear4c ear5es ear4ic ear4il ear5k ear2t eart3e ea5sp e3ass east3 ea2t eat5en eath3i e5atif e4a3tu ea2v eav3en eav5i eav5o 2e1b e4bel. e4bels e4ben e4bit e3br e4cad ecan5c ecca5 e1ce ec5essa ec2i e4cib ec5ificat ec5ifie ec5ify ec3im eci4t e5cite e4clam e4clus e2col e4comm e4compe e4conc e2cor ec3ora eco5ro e1cr e4crem ec4tan ec4te e1cu e4cul ec3ula 2e2da 4ed3d e4d1er ede4s 4edi e3dia ed3ib ed3ica ed3im ed1it edi5z 4edo e4dol edon2 e4dri e4dul ed5ulo ee2c eed3i ee2f eel3i ee4ly ee2m ee4na ee4p1 ee2s4 eest4 ee4ty e5ex e1f e4f3ere 1eff e4fic 5efici efil4 e3fine ef5i5nite 3efit efor5es e4fuse. 4egal eger4 eg5ib eg4ic eg5ing e5git5 eg5n e4go. e4gos eg1ul e5gur 5egy e1h4 eher4 ei2 e5ic ei5d eig2 ei5gl e3imb e3inf e1ing e5inst eir4d eit3e ei3th e5ity e1j e4jud ej5udi eki4n ek4la e1la e4la. e4lac elan4d el5ativ e4law elaxa4 e3lea el5ebra 5elec e4led el3ega e5len e4l1er e1les el2f el2i e3libe e4l5ic. el3ica e3lier el5igib e5lim e4l3ing e3lio e2lis el5ish e3liv3 4ella el4lab ello4 e5loc el5og el3op. el2sh el4ta e5lud el5ug e4mac e4mag e5man em5ana em5b e1me e2mel e4met em3ica emi4e em5igra em1in2 em5ine em3i3ni e4mis em5ish e5miss em3iz 5emniz emo4g emoni5o em3pi e4mul em5ula emu3n e3my en5amo e4nant ench4er en3dic e5nea e5nee en3em en5ero en5esi en5est en3etr e3new en5ics e5nie e5nil e3nio en3ish en3it e5niu 5eniz 4enn 4eno eno4g e4nos en3ov en4sw ent5age 4enthes en3ua en5uf e3ny. 4en3z e5of eo2g e4oi4 e3ol eop3ar e1or eo3re eo5rol eos4 e4ot eo4to e5out e5ow e2pa e3pai ep5anc e5pel e3pent ep5etitio ephe4 e4pli e1po e4prec ep5reca e4pred ep3reh e3pro e4prob ep4sh ep5ti5b e4put ep5uta e1q equi3l e4q3ui3s er1a era4b 4erand er3ar 4erati. 2erb er4bl er3ch er4che 2ere. e3real ere5co ere3in er5el. er3emo er5ena er5ence 4erene er3ent ere4q er5ess er3est eret4 er1h er1i e1ria4 5erick e3rien eri4er er3ine e1rio 4erit er4iu eri4v e4riva er3m4 er4nis 4ernit 5erniz er3no 2ero er5ob e5roc ero4r er1ou er1s er3set ert3er 4ertl er3tw 4eru eru4t 5erwau e1s4a e4sage. e4sages es2c e2sca es5can e3scr es5cu e1s2e e2sec es5ecr es5enc e4sert. e4serts e4serva 4esh e3sha esh5en e1si e2sic e2sid es5iden es5igna e2s5im es4i4n esis4te esi4u e5skin es4mi e2sol es3olu e2son es5ona e1sp es3per es5pira es4pre 2ess es4si4b estan4 es3tig es5tim 4es2to e3ston 2estr e5stro estruc5 e2sur es5urr es4w eta4b eten4d e3teo ethod3 et1ic e5tide etin4 eti4no e5tir e5titio et5itiv 4etn et5ona e3tra e3tre et3ric et5rif et3rog et5ros et3ua et5ym et5z 4eu e5un e3up eu3ro eus4 eute4 euti5l eu5tr eva2p5 e2vas ev5ast e5vea ev3ell evel3o e5veng even4i ev1er e5verb e1vi ev3id evi4l e4vin evi4v e5voc e5vu e1wa e4wag e5wee e3wh ewil5 ew3ing e3wit 1exp 5eyc 5eye. eys4 1fa fa3bl fab3r fa4ce 4fag fain4 fall5e 4fa4ma fam5is 5far far5th fa3ta fa3the 4fato fault5 4f5b 4fd 4fe. feas4 feath3 fe4b 4feca 5fect 2fed fe3li fe4mo fen2d fend5e fer1 5ferr fev4 4f1f f4fes f4fie f5fin. f2f5is f4fly f2fy 4fh 1fi fi3a 2f3ic. 4f3ical f3ican 4ficate f3icen fi3cer fic4i 5ficia 5ficie 4fics fi3cu fi5del fight5 fil5i fill5in 4fily 2fin 5fina fin2d5 fi2ne f1in3g fin4n fis4ti f4l2 f5less flin4 flo3re f2ly5 4fm 4fn 1fo 5fon fon4de fon4t fo2r fo5rat for5ay fore5t for4i fort5a fos5 4f5p fra4t f5rea fres5c fri2 fril4 frol5 2f3s 2ft f4to f2ty 3fu fu5el 4fug fu4min fu5ne fu3ri fusi4 fus4s 4futa 1fy 1ga gaf4 5gal. 3gali ga3lo 2gam ga5met g5amo gan5is ga3niz gani5za 4gano gar5n4 gass4 gath3 4gativ 4gaz g3b gd4 2ge. 2ged geez4 gel4in ge5lis ge5liz 4gely 1gen ge4nat ge5niz 4geno 4geny 1geo ge3om g4ery 5gesi geth5 4geto ge4ty ge4v 4g1g2 g2ge g3ger gglu5 ggo4 gh3in gh5out gh4to 5gi. 1gi4a gia5r g1ic 5gicia g4ico gien5 5gies. gil4 g3imen 3g4in. gin5ge 5g4ins 5gio 3gir gir4l g3isl gi4u 5giv 3giz gl2 gla4 glad5i 5glas 1gle gli4b g3lig 3glo glo3r g1m g4my gn4a g4na. gnet4t g1ni g2nin g4nio g1no g4non 1go 3go. gob5 5goe 3g4o4g go3is gon2 4g3o3na gondo5 go3ni 5goo go5riz gor5ou 5gos. gov1 g3p 1gr 4grada g4rai gran2 5graph. g5rapher 5graphic 4graphy 4gray gre4n 4gress. 4grit g4ro gruf4 gs2 g5ste gth3 gu4a 3guard 2gue 5gui5t 3gun 3gus 4gu4t g3w 1gy 2g5y3n gy5ra h3ab4l hach4 hae4m hae4t h5agu ha3la hala3m ha4m han4ci han4cy 5hand. han4g hang5er hang5o h5a5niz han4k han4te hap3l hap5t ha3ran ha5ras har2d hard3e har4le harp5en har5ter has5s haun4 5haz haz3a h1b 1head 3hear he4can h5ecat h4ed he5do5 he3l4i hel4lis hel4ly h5elo hem4p he2n hena4 hen5at heo5r hep5 h4era hera3p her4ba here5a h3ern h5erou h3ery h1es he2s5p he4t het4ed heu4 h1f h1h hi5an hi4co high5 h4il2 himer4 h4ina hion4e hi4p hir4l hi3ro hir4p hir4r his3el his4s hith5er hi2v 4hk 4h1l4 hlan4 h2lo hlo3ri 4h1m hmet4 2h1n h5odiz h5ods ho4g hoge4 hol5ar 3hol4e ho4ma home3 hon4a ho5ny 3hood hoon4 hor5at ho5ris hort3e ho5ru hos4e ho5sen hos1p 1hous house3 hov5el 4h5p 4hr4 hree5 hro5niz hro3po 4h1s2 h4sh h4tar ht1en ht5es h4ty hu4g hu4min hun5ke hun4t hus3t4 hu4t h1w h4wart hy3pe hy3ph hy2s 2i1a i2al iam4 iam5ete i2an 4ianc ian3i 4ian4t ia5pe iass4 i4ativ ia4tric i4atu ibe4 ib3era ib5ert ib5ia ib3in ib5it. ib5ite i1bl ib3li i5bo i1br i2b5ri i5bun 4icam 5icap 4icar i4car. i4cara icas5 i4cay iccu4 4iceo 4ich 2ici i5cid ic5ina i2cip ic3ipa i4cly i2c5oc 4i1cr 5icra i4cry ic4te ictu2 ic4t3ua ic3ula ic4um ic5uo i3cur 2id i4dai id5anc id5d ide3al ide4s i2di id5ian idi4ar i5die id3io idi5ou id1it id5iu i3dle i4dom id3ow i4dr i2du id5uo 2ie4 ied4e 5ie5ga ield3 ien5a4 ien4e i5enn i3enti i1er. i3esc i1est i3et 4if. if5ero iff5en if4fr 4ific. i3fie i3fl 4ift 2ig iga5b ig3era ight3i 4igi i3gib ig3il ig3in ig3it i4g4l i2go ig3or ig5ot i5gre igu5i ig1ur i3h 4i5i4 i3j 4ik i1la il3a4b i4lade i2l5am ila5ra i3leg il1er ilev4 il5f il1i il3ia il2ib il3io il4ist 2ilit il2iz ill5ab 4iln il3oq il4ty il5ur il3v i4mag im3age ima5ry imenta5r 4imet im1i im5ida imi5le i5mini 4imit im4ni i3mon i2mu im3ula 2in. i4n3au 4inav incel4 in3cer 4ind in5dling 2ine i3nee iner4ar i5ness 4inga 4inge in5gen 4ingi in5gling 4ingo 4ingu 2ini i5ni. i4nia in3io in1is i5nite. 5initio in3ity 4ink 4inl 2inn 2i1no i4no4c ino4s i4not 2ins in3se insur5a 2int. 2in4th in1u i5nus 4iny 2io 4io. ioge4 io2gr i1ol io4m ion3at ion4ery ion3i io5ph ior3i i4os io5th i5oti io4to i4our 2ip ipe4 iphras4 ip3i ip4ic ip4re4 ip3ul i3qua iq5uef iq3uid iq3ui3t 4ir i1ra ira4b i4rac ird5e ire4de i4ref i4rel4 i4res ir5gi ir1i iri5de ir4is iri3tu 5i5r2iz ir4min iro4g 5iron. ir5ul 2is. is5ag is3ar isas5 2is1c is3ch 4ise is3er 3isf is5han is3hon ish5op is3ib isi4d i5sis is5itiv 4is4k islan4 4isms i2so iso5mer is1p is2pi is4py 4is1s is4sal issen4 is4ses is4ta. is1te is1ti ist4ly 4istral i2su is5us 4ita. ita4bi i4tag 4ita5m i3tan i3tat 2ite it3era i5teri it4es 2ith i1ti 4itia 4i2tic it3ica 5i5tick it3ig it5ill i2tim 2itio 4itis i4tism i2t5o5m 4iton i4tram it5ry 4itt it3uat i5tud it3ul 4itz. i1u 2iv iv3ell iv3en. i4v3er. i4vers. iv5il. iv5io iv1it i5vore iv3o3ro i4v3ot 4i5w ix4o 4iy 4izar izi4 5izont 5ja jac4q ja4p 1je jer5s 4jestie 4jesty jew3 jo4p 5judg 3ka. k3ab k5ag kais4 kal4 k1b k2ed 1kee ke4g ke5li k3en4d k1er kes4 k3est. ke4ty k3f kh4 k1i 5ki. 5k2ic k4ill kilo5 k4im k4in. kin4de k5iness kin4g ki4p kis4 k5ish kk4 k1l 4kley 4kly k1m k5nes 1k2no ko5r kosh4 k3ou kro5n 4k1s2 k4sc ks4l k4sy k5t k1w lab3ic l4abo laci4 l4ade la3dy lag4n lam3o 3land lan4dl lan5et lan4te lar4g lar3i las4e la5tan 4lateli 4lativ 4lav la4v4a 2l1b lbin4 4l1c2 lce4 l3ci 2ld l2de ld4ere ld4eri ldi4 ld5is l3dr l4dri le2a le4bi left5 5leg. 5legg le4mat lem5atic 4len. 3lenc 5lene. 1lent le3ph le4pr lera5b ler4e 3lerg 3l4eri l4ero les2 le5sco 5lesq 3less 5less. l3eva lev4er. lev4era lev4ers 3ley 4leye 2lf l5fr 4l1g4 l5ga lgar3 l4ges lgo3 2l3h li4ag li2am liar5iz li4as li4ato li5bi 5licio li4cor 4lics 4lict. l4icu l3icy l3ida lid5er 3lidi lif3er l4iff li4fl 5ligate 3ligh li4gra 3lik 4l4i4l lim4bl lim3i li4mo l4im4p l4ina 1l4ine lin3ea lin3i link5er li5og 4l4iq lis4p l1it l2it. 5litica l5i5tics liv3er l1iz 4lj lka3 l3kal lka4t l1l l4law l2le l5lea l3lec l3leg l3lel l3le4n l3le4t ll2i l2lin4 l5lina ll4o lloqui5 ll5out l5low 2lm l5met lm3ing l4mod lmon4 2l1n2 3lo. lob5al lo4ci 4lof 3logic l5ogo 3logu lom3er 5long lon4i l3o3niz lood5 5lope. lop3i l3opm lora4 lo4rato lo5rie lor5ou 5los. los5et 5losophiz 5losophy los4t lo4ta loun5d 2lout 4lov 2lp lpa5b l3pha l5phi lp5ing l3pit l4pl l5pr 4l1r 2l1s2 l4sc l2se l4sie 4lt lt5ag ltane5 l1te lten4 ltera4 lth3i l5ties. ltis4 l1tr ltu2 ltur3a lu5a lu3br luch4 lu3ci lu3en luf4 lu5id lu4ma 5lumi l5umn. 5lumnia lu3o luo3r 4lup luss4 lus3te 1lut l5ven l5vet4 2l1w 1ly 4lya 4lyb ly5me ly3no 2lys4 l5yse 1ma 2mab ma2ca ma5chine ma4cl mag5in 5magn 2mah maid5 4mald ma3lig ma5lin mal4li mal4ty 5mania man5is man3iz 4map ma5rine. ma5riz mar4ly mar3v ma5sce mas4e mas1t 5mate math3 ma3tis 4matiza 4m1b mba4t5 m5bil m4b3ing mbi4v 4m5c 4me. 2med 4med. 5media me3die m5e5dy me2g mel5on mel4t me2m mem1o3 1men men4a men5ac men4de 4mene men4i mens4 mensu5 3ment men4te me5on m5ersa 2mes 3mesti me4ta met3al me1te me5thi m4etr 5metric me5trie me3try me4v 4m1f 2mh 5mi. mi3a mid4a mid4g mig4 3milia m5i5lie m4ill min4a 3mind m5inee m4ingl min5gli m5ingly min4t m4inu miot4 m2is mis4er. mis5l mis4ti m5istry 4mith m2iz 4mk 4m1l m1m mma5ry 4m1n mn4a m4nin mn4o 1mo 4mocr 5mocratiz mo2d1 mo4go mois2 moi5se 4mok mo5lest mo3me mon5et mon5ge moni3a mon4ism mon4ist mo3niz monol4 mo3ny. mo2r 4mora. mos2 mo5sey mo3sp moth3 m5ouf 3mous mo2v 4m1p mpara5 mpa5rab mpar5i m3pet mphas4 m2pi mpi4a mp5ies m4p1in m5pir mp5is mpo3ri mpos5ite m4pous mpov5 mp4tr m2py 4m3r 4m1s2 m4sh m5si 4mt 1mu mula5r4 5mult multi3 3mum mun2 4mup mu4u 4mw 1na 2n1a2b n4abu 4nac. na4ca n5act nag5er. nak4 na4li na5lia 4nalt na5mit n2an nanci4 nan4it nank4 nar3c 4nare nar3i nar4l n5arm n4as nas4c nas5ti n2at na3tal nato5miz n2au nau3se 3naut nav4e 4n1b4 ncar5 n4ces. n3cha n5cheo n5chil n3chis nc1in nc4it ncour5a n1cr n1cu n4dai n5dan n1de nd5est. ndi4b n5d2if n1dit n3diz n5duc ndu4r nd2we 2ne. n3ear ne2b neb3u ne2c 5neck 2ned ne4gat neg5ativ 5nege ne4la nel5iz ne5mi ne4mo 1nen 4nene 3neo ne4po ne2q n1er nera5b n4erar n2ere n4er5i ner4r 1nes 2nes. 4nesp 2nest 4nesw 3netic ne4v n5eve ne4w n3f n4gab n3gel nge4n4e n5gere n3geri ng5ha n3gib ng1in n5git n4gla ngov4 ng5sh n1gu n4gum n2gy 4n1h4 nha4 nhab3 nhe4 3n4ia ni3an ni4ap ni3ba ni4bl ni4d ni5di ni4er ni2fi ni5ficat n5igr nik4 n1im ni3miz n1in 5nine. nin4g ni4o 5nis. nis4ta n2it n4ith 3nitio n3itor ni3tr n1j 4nk2 n5kero n3ket nk3in n1kl 4n1l n5m nme4 nmet4 4n1n2 nne4 nni3al nni4v nob4l no3ble n5ocl 4n3o2d 3noe 4nog noge4 nois5i no5l4i 5nologis 3nomic n5o5miz no4mo no3my no4n non4ag non5i n5oniz 4nop 5nop5o5li nor5ab no4rary 4nosc nos4e nos5t no5ta 1nou 3noun nov3el3 nowl3 n1p4 npi4 npre4c n1q n1r nru4 2n1s2 ns5ab nsati4 ns4c n2se n4s3es nsid1 nsig4 n2sl ns3m n4soc ns4pe n5spi nsta5bl n1t nta4b nter3s nt2i n5tib nti4er nti2f n3tine n4t3ing nti4p ntrol5li nt4s ntu3me nu1a nu4d nu5en nuf4fe n3uin 3nu3it n4um nu1me n5umi 3nu4n n3uo nu3tr n1v2 n1w4 nym4 nyp4 4nz n3za 4oa oad3 o5a5les oard3 oas4e oast5e oat5i ob3a3b o5bar obe4l o1bi o2bin ob5ing o3br ob3ul o1ce och4 o3chet ocif3 o4cil o4clam o4cod oc3rac oc5ratiz ocre3 5ocrit octor5a oc3ula o5cure od5ded od3ic odi3o o2do4 odor3 od5uct. od5ucts o4el o5eng o3er oe4ta o3ev o2fi of5ite ofit4t o2g5a5r og5ativ o4gato o1ge o5gene o5geo o4ger o3gie 1o1gis og3it o4gl o5g2ly 3ogniz o4gro ogu5i 1ogy 2ogyn o1h2 ohab5 oi2 oic3es oi3der oiff4 oig4 oi5let o3ing oint5er o5ism oi5son oist5en oi3ter o5j 2ok o3ken ok5ie o1la o4lan olass4 ol2d old1e ol3er o3lesc o3let ol4fi ol2i o3lia o3lice ol5id. o3li4f o5lil ol3ing o5lio o5lis. ol3ish o5lite o5litio o5liv olli4e ol5ogiz olo4r ol5pl ol2t ol3ub ol3ume ol3un o5lus ol2v o2ly om5ah oma5l om5atiz om2be om4bl o2me om3ena om5erse o4met om5etry o3mia om3ic. om3ica o5mid om1in o5mini 5ommend omo4ge o4mon om3pi ompro5 o2n on1a on4ac o3nan on1c 3oncil 2ond on5do o3nen on5est on4gu on1ic o3nio on1is o5niu on3key on4odi on3omy on3s onspi4 onspir5a onsu4 onten4 on3t4i ontif5 on5um onva5 oo2 ood5e ood5i oo4k oop3i o3ord oost5 o2pa ope5d op1er 3opera 4operag 2oph o5phan o5pher op3ing o3pit o5pon o4posi o1pr op1u opy5 o1q o1ra o5ra. o4r3ag or5aliz or5ange ore5a o5real or3ei ore5sh or5est. orew4 or4gu 4o5ria or3ica o5ril or1in o1rio or3ity o3riu or2mi orn2e o5rof or3oug or5pe 3orrh or4se ors5en orst4 or3thi or3thy or4ty o5rum o1ry os3al os2c os4ce o3scop 4oscopi o5scr os4i4e os5itiv os3ito os3ity osi4u os4l o2so os4pa os4po os2ta o5stati os5til os5tit o4tan otele4g ot3er. ot5ers o4tes 4oth oth5esi oth3i4 ot3ic. ot5ica o3tice o3tif o3tis oto5s ou2 ou3bl ouch5i ou5et ou4l ounc5er oun2d ou5v ov4en over4ne over3s ov4ert o3vis oviti4 o5v4ol ow3der ow3el ow5est ow1i own5i o4wo oy1a 1pa pa4ca pa4ce pac4t p4ad 5pagan p3agat p4ai pain4 p4al pan4a pan3el pan4ty pa3ny pa1p pa4pu para5bl par5age par5di 3pare par5el p4a4ri par4is pa2te pa5ter 5pathic pa5thy pa4tric pav4 3pay 4p1b pd4 4pe. 3pe4a pear4l pe2c 2p2ed 3pede 3pedi pedia4 ped4ic p4ee pee4d pek4 pe4la peli4e pe4nan p4enc pen4th pe5on p4era. pera5bl p4erag p4eri peri5st per4mal perme5 p4ern per3o per3ti pe5ru per1v pe2t pe5ten pe5tiz 4pf 4pg 4ph. phar5i phe3no ph4er ph4es. ph1ic 5phie ph5ing 5phisti 3phiz ph2l 3phob 3phone 5phoni pho4r 4phs ph3t 5phu 1phy pi3a pian4 pi4cie pi4cy p4id p5ida pi3de 5pidi 3piec pi3en pi4grap pi3lo pi2n p4in. pind4 p4ino 3pi1o pion4 p3ith pi5tha pi2tu 2p3k2 1p2l2 3plan plas5t pli3a pli5er 4plig pli4n ploi4 plu4m plum4b 4p1m 2p3n po4c 5pod. po5em po3et5 5po4g poin2 5point poly5t po4ni po4p 1p4or po4ry 1pos pos1s p4ot po4ta 5poun 4p1p ppa5ra p2pe p4ped p5pel p3pen p3per p3pet ppo5site pr2 pray4e 5preci pre5co pre3em pref5ac pre4la pre3r p3rese 3press pre5ten pre3v 5pri4e prin4t3 pri4s pris3o p3roca prof5it pro3l pros3e pro1t 2p1s2 p2se ps4h p4sib 2p1t pt5a4b p2te p2th pti3m ptu4r p4tw pub3 pue4 puf4 pul3c pu4m pu2n pur4r 5pus pu2t 5pute put3er pu3tr put4ted put4tin p3w qu2 qua5v 2que. 3quer 3quet 2rab ra3bi rach4e r5acl raf5fi raf4t r2ai ra4lo ram3et r2ami rane5o ran4ge r4ani ra5no rap3er 3raphy rar5c rare4 rar5ef 4raril r2as ration4 rau4t ra5vai rav3el ra5zie r1b r4bab r4bag rbi2 rbi4f r2bin r5bine rb5ing. rb4o r1c r2ce rcen4 r3cha rch4er r4ci4b rc4it rcum3 r4dal rd2i rdi4a rdi4er rdin4 rd3ing 2re. re1al re3an re5arr 5reav re4aw r5ebrat rec5oll rec5ompe re4cre 2r2ed re1de re3dis red5it re4fac re2fe re5fer. re3fi re4fy reg3is re5it re1li re5lu r4en4ta ren4te re1o re5pin re4posi re1pu r1er4 r4eri rero4 re5ru r4es. re4spi ress5ib res2t re5stal re3str re4ter re4ti4z re3tri reu2 re5uti rev2 re4val rev3el r5ev5er. re5vers re5vert re5vil rev5olu re4wh r1f rfu4 r4fy rg2 rg3er r3get r3gic rgi4n rg3ing r5gis r5git r1gl rgo4n r3gu rh4 4rh. 4rhal ri3a ria4b ri4ag r4ib rib3a ric5as r4ice 4rici 5ricid ri4cie r4ico rid5er ri3enc ri3ent ri1er ri5et rig5an 5rigi ril3iz 5riman rim5i 3rimo rim4pe r2ina 5rina. rin4d rin4e rin4g ri1o 5riph riph5e ri2pl rip5lic r4iq r2is r4is. ris4c r3ish ris4p ri3ta3b r5ited. rit5er. rit5ers rit3ic ri2tu rit5ur riv5el riv3et riv3i r3j r3ket rk4le rk4lin r1l rle4 r2led r4lig r4lis rl5ish r3lo4 r1m rma5c r2me r3men rm5ers rm3ing r4ming. r4mio r3mit r4my r4nar r3nel r4ner r5net r3ney r5nic r1nis4 r3nit r3niv rno4 r4nou r3nu rob3l r2oc ro3cr ro4e ro1fe ro5fil rok2 ro5ker 5role. rom5ete rom4i rom4p ron4al ron4e ro5n4is ron4ta 1room 5root ro3pel rop3ic ror3i ro5ro ros5per ros4s ro4the ro4ty ro4va rov5el rox5 r1p r4pea r5pent rp5er. r3pet rp4h4 rp3ing r3po r1r4 rre4c rre4f r4reo rre4st rri4o rri4v rron4 rros4 rrys4 4rs2 r1sa rsa5ti rs4c r2se r3sec rse4cr rs5er. rs3es rse5v2 r1sh r5sha r1si r4si4b rson3 r1sp r5sw rtach4 r4tag r3teb rten4d rte5o r1ti rt5ib rti4d r4tier r3tig rtil3i rtil4l r4tily r4tist r4tiv r3tri rtroph4 rt4sh ru3a ru3e4l ru3en ru4gl ru3in rum3pl ru2n runk5 run4ty r5usc ruti5n rv4e rvel4i r3ven rv5er. r5vest r3vey r3vic rvi4v r3vo r1w ry4c 5rynge ry3t sa2 2s1ab 5sack sac3ri s3act 5sai salar4 sal4m sa5lo sal4t 3sanc san4de s1ap sa5ta 5sa3tio sat3u sau4 sa5vor 5saw 4s5b scan4t5 sca4p scav5 s4ced 4scei s4ces sch2 s4cho 3s4cie 5scin4d scle5 s4cli scof4 4scopy scour5a s1cu 4s5d 4se. se4a seas4 sea5w se2c3o 3sect 4s4ed se4d4e s5edl se2g seg3r 5sei se1le 5self 5selv 4seme se4mol sen5at 4senc sen4d s5ened sen5g s5enin 4sentd 4sentl sep3a3 4s1er. s4erl ser4o 4servo s1e4s se5sh ses5t 5se5um 5sev sev3en sew4i 5sex 4s3f 2s3g s2h 2sh. sh1er 5shev sh1in sh3io 3ship shiv5 sho4 sh5old shon3 shor4 short5 4shw si1b s5icc 3side. 5sides 5sidi si5diz 4signa sil4e 4sily 2s1in s2ina 5sine. s3ing 1sio 5sion sion5a si2r sir5a 1sis 3sitio 5siu 1siv 5siz sk2 4ske s3ket sk5ine sk5ing s1l2 s3lat s2le slith5 2s1m s3ma small3 sman3 smel4 s5men 5smith smol5d4 s1n4 1so so4ce soft3 so4lab sol3d2 so3lic 5solv 3som 3s4on. sona4 son4g s4op 5sophic s5ophiz s5ophy sor5c sor5d 4sov so5vi 2spa 5spai spa4n spen4d 2s5peo 2sper s2phe 3spher spho5 spil4 sp5ing 4spio s4ply s4pon spor4 4spot squal4l s1r 2ss s1sa ssas3 s2s5c s3sel s5seng s4ses. s5set s1si s4sie ssi4er ss5ily s4sl ss4li s4sn sspend4 ss2t ssur5a ss5w 2st. s2tag s2tal stam4i 5stand s4ta4p 5stat. s4ted stern5i s5tero ste2w stew5a s3the st2i s4ti. s5tia s1tic 5stick s4tie s3tif st3ing 5stir s1tle 5stock stom3a 5stone s4top 3store st4r s4trad 5stratu s4tray s4trid 4stry 4st3w s2ty 1su su1al su4b3 su2g3 su5is suit3 s4ul su2m sum3i su2n su2r 4sv sw2 4swo s4y 4syc 3syl syn5o sy5rin 1ta 3ta. 2tab ta5bles 5taboliz 4taci ta5do 4taf4 tai5lo ta2l ta5la tal5en tal3i 4talk tal4lis ta5log ta5mo tan4de tanta3 ta5per ta5pl tar4a 4tarc 4tare ta3riz tas4e ta5sy 4tatic ta4tur taun4 tav4 2taw tax4is 2t1b 4tc t4ch tch5et 4t1d 4te. tead4i 4teat tece4 5tect 2t1ed te5di 1tee teg4 te5ger te5gi 3tel. teli4 5tels te2ma2 tem3at 3tenan 3tenc 3tend 4tenes 1tent ten4tag 1teo te4p te5pe ter3c 5ter3d 1teri ter5ies ter3is teri5za 5ternit ter5v 4tes. 4tess t3ess. teth5e 3teu 3tex 4tey 2t1f 4t1g 2th. than4 th2e 4thea th3eas the5at the3is 3thet th5ic. th5ica 4thil 5think 4thl th5ode 5thodic 4thoo thor5it tho5riz 2ths 1tia ti4ab ti4ato 2ti2b 4tick t4ico t4ic1u 5tidi 3tien tif2 ti5fy 2tig 5tigu till5in 1tim 4timp tim5ul 2t1in t2ina 3tine. 3tini 1tio ti5oc tion5ee 5tiq ti3sa 3tise tis4m ti5so tis4p 5tistica ti3tl ti4u 1tiv tiv4a 1tiz ti3za ti3zen 2tl t5la tlan4 3tle. 3tled 3tles. t5let. t5lo 4t1m tme4 2t1n2 1to to3b to5crat 4todo 2tof to2gr to5ic to2ma tom4b to3my ton4ali to3nat 4tono 4tony to2ra to3rie tor5iz tos2 5tour 4tout to3war 4t1p 1tra tra3b tra5ch traci4 trac4it trac4te tras4 tra5ven trav5es5 tre5f tre4m trem5i 5tria tri5ces 5tricia 4trics 2trim tri4v tro5mi tron5i 4trony tro5phe tro3sp tro3v tru5i trus4 4t1s2 t4sc tsh4 t4sw 4t3t2 t4tes t5to ttu4 1tu tu1a tu3ar tu4bi tud2 4tue 4tuf4 5tu3i 3tum tu4nis 2t3up. 3ture 5turi tur3is tur5o tu5ry 3tus 4tv tw4 4t1wa twis4 4two 1ty 4tya 2tyl type3 ty5ph 4tz tz4e 4uab uac4 ua5na uan4i uar5ant uar2d uar3i uar3t u1at uav4 ub4e u4bel u3ber u4bero u1b4i u4b5ing u3ble. u3ca uci4b uc4it ucle3 u3cr u3cu u4cy ud5d ud3er ud5est udev4 u1dic ud3ied ud3ies ud5is u5dit u4don ud4si u4du u4ene uens4 uen4te uer4il 3ufa u3fl ugh3en ug5in 2ui2 uil5iz ui4n u1ing uir4m uita4 uiv3 uiv4er. u5j 4uk u1la ula5b u5lati ulch4 5ulche ul3der ul4e u1len ul4gi ul2i u5lia ul3ing ul5ish ul4lar ul4li4b ul4lis 4ul3m u1l4o 4uls uls5es ul1ti ultra3 4ultu u3lu ul5ul ul5v um5ab um4bi um4bly u1mi u4m3ing umor5o um2p unat4 u2ne un4er u1ni un4im u2nin un5ish uni3v un3s4 un4sw unt3ab un4ter. un4tes unu4 un5y un5z u4ors u5os u1ou u1pe uper5s u5pia up3ing u3pl up3p upport5 upt5ib uptu4 u1ra 4ura. u4rag u4ras ur4be urc4 ur1d ure5at ur4fer ur4fr u3rif uri4fic ur1in u3rio u1rit ur3iz ur2l url5ing. ur4no uros4 ur4pe ur4pi urs5er ur5tes ur3the urti4 ur4tie u3ru 2us u5sad u5san us4ap usc2 us3ci use5a u5sia u3sic us4lin us1p us5sl us5tere us1tr u2su usur4 uta4b u3tat 4ute. 4utel 4uten uten4i 4u1t2i uti5liz u3tine ut3ing ution5a u4tis 5u5tiz u4t1l ut5of uto5g uto5matic u5ton u4tou uts4 u3u uu4m u1v2 uxu3 uz4e 1va 5va. 2v1a4b vac5il vac3u vag4 va4ge va5lie val5o val1u va5mo va5niz va5pi var5ied 3vat 4ve. 4ved veg3 v3el. vel3li ve4lo v4ely ven3om v5enue v4erd 5vere. v4erel v3eren ver5enc v4eres ver3ie vermi4n 3verse ver3th v4e2s 4ves. ves4te ve4te vet3er ve4ty vi5ali 5vian 5vide. 5vided 4v3iden 5vides 5vidi v3if vi5gn vik4 2vil 5vilit v3i3liz v1in 4vi4na v2inc vin5d 4ving vio3l v3io4r vi1ou vi4p vi5ro vis3it vi3so vi3su 4viti vit3r 4vity 3viv 5vo. voi4 3vok vo4la v5ole 5volt 3volv vom5i vor5ab vori4 vo4ry vo4ta 4votee 4vv4 v4y w5abl 2wac wa5ger wag5o wait5 w5al. wam4 war4t was4t wa1te wa5ver w1b wea5rie weath3 wed4n weet3 wee5v wel4l w1er west3 w3ev whi4 wi2 wil2 will5in win4de win4g wir4 3wise with3 wiz5 w4k wl4es wl3in w4no 1wo2 wom1 wo5ven w5p wra4 wri4 writa4 w3sh ws4l ws4pe w5s4t 4wt wy4 x1a xac5e x4ago xam3 x4ap xas5 x3c2 x1e xe4cuto x2ed xer4i xe5ro x1h xhi2 xhil5 xhu4 x3i xi5a xi5c xi5di x4ime xi5miz x3o x4ob x3p xpan4d xpecto5 xpe3d x1t2 x3ti x1u xu3a xx4 y5ac 3yar4 y5at y1b y1c y2ce yc5er y3ch ych4e ycom4 ycot4 y1d y5ee y1er y4erf yes4 ye4t y5gi 4y3h y1i y3la ylla5bl y3lo y5lu ymbol5 yme4 ympa3 yn3chr yn5d yn5g yn5ic 5ynx y1o4 yo5d y4o5g yom4 yo5net y4ons y4os y4ped yper5 yp3i y3po y4poc yp2ta y5pu yra5m yr5ia y3ro yr4r ys4c y3s2e ys3ica ys3io 3ysis y4so yss4 ys1t ys3ta ysur4 y3thin yt3ic y1w za1 z5a2b zar2 4zb 2ze ze4n ze4p z1er ze3ro zet4 2z1i z4il z4is 5zl 4zm 1zo zo4m zo5ol zte4 4z1z2 z4zy';
  const EXCEPTIONS = 'as-so-ciate as-so-ciates dec-li-na-tion oblig-a-tory phil-an-thropic present presents project projects reci-procity re-cog-ni-zance ref-or-ma-tion ret-ri-bu-tion ta-ble';

  // ── Hyphenation ──
  let trie = null;
  const known = new Map();
  function loadPatterns() {
    trie = new Map();
    for (const p of PATTERNS.split(' ')) {
      const letters = p.replace(/\d/g, ''), at = new Array(letters.length + 1).fill(0);
      let i = 0;
      for (const c of p) if (c >= '0' && c <= '9') at[i] = +c; else i++;
      trie.set(letters, at);
    }
    for (const w of EXCEPTIONS.split(' ')) {
      const at = [];
      let i = 0;
      for (const c of w) if (c === '-') at.push(i); else i++;
      known.set(w.replace(/-/g, ''), at);
    }
  }
  // Where a word of letters may be cut: after how many of them.
  function hyphens(word) {
    if (!trie) loadPatterns();
    const w = word.toLowerCase();
    let at = known.get(w);
    if (at) return at;
    at = [];
    if (w.length >= 5) {
      const s = `.${w}.`, n = new Array(s.length + 1).fill(0);
      for (let i = 0; i < s.length; i++) for (let j = i + 1; j <= s.length && j - i <= 9; j++) {
        const p = trie.get(s.slice(i, j));
        if (p) for (let k = 0; k < p.length; k++) if (p[k] > n[i + k]) n[i + k] = p[k];
      }
      for (let i = 2; i <= w.length - 3; i++) if (n[i + 1] % 2) at.push(i);
    }
    known.set(w, at);
    return at;
  }

  // ── Fonts ──
  // A space in ems: [width, stretch, shrink, more after a full stop].
  const SPACE = {
    Times: [0.25, 0.15, 0.06, 0.06], Palatino: [0.25, 0.15, 0.06, 0.06], Helvetica: [0.278, 0.166, 0.066, 0.066],
    Libertine: [0.25, 0.125, 0.0833, 0.0417], Biolinum: [0.25, 0.125, 0.0833, 0.0417],
    Roman: [0.333334, 0.166667, 0.111112, 0.111112], 'Roman:b': [0.383331, 0.191666, 0.127777, 0.127777], 'Roman:i': [0.357776, 0.153333, 0.102222, 0.102222],
    // cmr5 … cmr17 have wider spaces the smaller they are
    Roman5: [0.472229, 0.208338, 0.138891, 0.138891], Roman6: [0.416661, 0.194443, 0.129628, 0.129628], Roman7: [0.384923, 0.184525, 0.123016, 0.123016], Roman8: [0.354172, 0.177086, 0.118057, 0.118057],
    Roman9: [0.34259, 0.171295, 0.114197, 0.114197], Roman12: [0.326386, 0.163193, 0.108795, 0.108795], Roman17: [0.301888, 0.156731, 0.104487, 0.104487],
    'Roman12:b': [0.375, 0.1875, 0.125, 0.125], 'Roman12:i': [0.350003, 0.150002, 0.100001, 0.100001],
    Sans: [0.33333, 0.16667, 0.11111, 0.11111], Mono: [0.525, 0, 0, 0.525], Courier: [0.6, 0, 0, 0],
  };
  // How far a character hangs into the margin, in thousandths of its width.
  const table = (s) => { const m = new Map(); for (const p of s.split(' ')) { const [c, l, r] = [p[0], ...p.slice(1).split('/')]; m.set(c, [+l || 0, +r || 0]); } return m; };
  const HANG = {
    Times: table('A50/50 F/50 J50/ K/50 L/80 T50/50 V50/50 W50/50 X50/50 Y80/80 k/50 r/50 v50/50 w50/50 x50/50 y50/70 1150/150 470/ 750/100 ./700 ,/500 :/500 ;/300 !/100 ?/100 @100/100 ~200/250 &50/100 %100/100 *200/200 +250/250 (100/ )/200 /100/200 -500/500 –300/300 —200/200 ‘500/500 ’300/500 “300/400 ”300/400'),
    Palatino: table('A50/50 J50/ K/50 L/50 T50/50 V50/50 W50/50 X50/50 Y50/50 k/50 p50/50 q50/ r/50 v50/50 w50/50 x50/50 y50/70 1100/100 7/50 ./700 ,/500 :/500 ;/500 !/100 ?/200 @50/50 ~200/250 &50/100 %100/100 *200/200 +250/250 (100/ )/300 /200/300 -400/500 –300/300 —200/200 ‘500/700 ’500/700 “300/400 ”300/400'),
    Roman: table('A50/50 F/50 J50/ K/50 L/50 T50/50 V50/50 W50/50 X50/50 Y50/50 k/50 r/50 t/70 v50/50 w50/50 x50/50 y50/70 0/50 1100/200 250/50 350/50 470/70 5/50 6/50 750/100 8/50 9/50 ./700 ,/500 :/500 ;/500 !/100 ?/200 @50/50 ~200/250 %50/50 *300/300 +250/250 (300/ )/300 /200/300 -400/500 –400/300 —300/200 ‘500/700 ’500/600 “500/300 ”200/600'),
  };
  HANG.other = table('A50/50 F/50 J50/ K/50 L/50 T50/50 V50/50 W50/50 X50/50 Y50/50 k/50 r/50 v50/50 w50/50 x50/50 y/50 150/50 450/50 750/50 ./700 ,/500 :/500 ;/300 !/100 ?/100 @50/50 ~200/250 %50/50 *200/200 +250/250 (100/ )/200 /100/200 -500/500 –300/300 —200/200 ‘300/500 ’300/500 “300/400 ”300/400');

  const pen = typeof document === 'undefined' ? null : document.createElement('canvas').getContext('2d');
  const fonts = new Map();
  let spacing = null; // IEEE's classes have spaces of their own
  function fontOf(cs) {
    const key = `${cs.fontStyle}|${cs.fontVariantCaps}|${cs.fontWeight}|${cs.fontSize}|${cs.fontFamily}|${cs.textTransform}|${cs.letterSpacing}`;
    let f = fonts.get(key);
    if (f) return f;
    const size = parseFloat(cs.fontSize), family = /HaTeX (\w+)(?: (\d+))?/.exec(cs.fontFamily) || [], name = family[1] || 'other';
    const bold = +cs.fontWeight >= 600, italic = cs.fontStyle !== 'normal';
    const space = (name === 'Times' || name === 'Palatino') && spacing || SPACE[`${name}${family[2] || ''}${bold ? ':b' : italic ? ':i' : ''}`] || SPACE[`${name}${bold ? ':b' : italic ? ':i' : ''}`] || SPACE[name] || SPACE.Times;
    f = {
      css: `${cs.fontStyle} ${cs.fontVariantCaps === 'small-caps' ? 'small-caps' : 'normal'} ${cs.fontWeight} ${size * 100}px ${cs.fontFamily}`, // a browser rounds small sizes: ask for a large one
      size, name, mono: name === 'Mono' || name === 'Courier' || /mono/i.test(cs.fontFamily.split(',')[0]), upper: cs.textTransform === 'uppercase',
      space: space.map(v => v * size),
      extra: parseFloat(cs.letterSpacing) || 0, hang: HANG[name] || HANG.other, widths: new Map(),
    };
    fonts.set(key, f);
    return f;
  }
  function width(f, text) {
    let w = f.widths.get(text);
    if (w === undefined) {
      if (pen.now !== f) {
        pen.font = f.css;
        pen.fontKerning = 'normal';
        pen.textRendering = 'geometricPrecision';
        pen.now = f;
      }
      w = pen.measureText(f.upper ? text.toUpperCase() : text).width / 100 + f.extra * text.length;
      f.widths.set(text, w);
    }
    return w;
  }

  // ── A paragraph as TeX's list of boxes, glue and penalties ──
  // The items are plain arrays of numbers beside each other, for speed:
  //   box: w, e (how much of it is text, that can be expanded)
  //   glue: w, st, sh; may break before it
  //   pen: cost, w (a hyphen's), hy; may break here
  // `at` says where in the page a break is put: { node, from } or { before }.
  const URL_BREAK = /[.@\\/!_|;>\]),?&'+=#:]/;
  const CJK = /[\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef\u3000-\u303f]/;
  const NOSTART = /[、。，．：；！？）」』】》〉”’…—]/, NOEND = /[（「『【《〈“‘]/;
  const leads = (it) => !!it.fill && /\b(?:rule|dots)\b/.test(it.el.className); // it prints something
  function itemsOf(nodes, tex) {
    const items = [];
    let factor = 1000, word = null, text = false, skipSpace = true;
    const flush = () => { word = null; };
    const SF = { '.': 3000, '?': 3000, '!': 3000, ':': 2000, ';': 1500, ',': 1250 };
    // Hyphens go into words that stand between two spaces, after the fact:
    // TeX tries that only for a word that follows glue and is not followed by
    // a formula or a hyphen.
    const glue = (f, at, fixed) => {
      const [w, st, sh, more] = f.space, frenchy = tex.french || factor === 1000;
      const g = frenchy ? { t: 1, w, st, sh } : { t: 1, w: w + (factor >= 2000 ? more : 0), st: st * factor / 1000, sh: sh * 1000 / factor };
      if (fixed) items.push({ t: 2, cost: 10000, w: 0 });
      items.push({ ...g, base: w, at, fixed });
      flush();
    };
    const chars = (node, f, from, to, data) => {
      // One stretch without spaces, cut after hyphens and dashes, and into
      // syllables.
      const s = data.slice(from, to);
      let done = 0;
      const box = (end) => {
        if (end > done) items.push({ t: 0, w: width(f, s.slice(0, end)) - (done ? width(f, s.slice(0, done)) : 0), text: s.slice(done, end), f, exp: !f.mono });
        done = end;
      };
      // url.sty: a break after these, never a hyphen.
      if (node.parentNode.closest('.latex-url')) {
        for (let i = 0; i < s.length - 1; i++) {
          if (!URL_BREAK.test(s[i]) || URL_BREAK.test(s[i + 1])) continue;
          box(i + 1);
          items.push({ t: 2, cost: s[i] === ':' ? 100 : 200, w: 0, at: { node, from: from + i + 1 } });
        }
        box(s.length);
        factor = 1000;
        text = true;
        return;
      }
      const re = /[-\u2010–—]+|[\u200b\u00ad]|[A-Za-z]+|[^-\u2010–—\u200b\u00adA-Za-z]+/g;
      for (let m; (m = re.exec(s));) {
        const c = m[0], end = m.index + c.length;
        if (c === '\u200b' || c === '\u00ad') {
          box(m.index);
          done = end;
          items.push({ t: 2, cost: c === '\u00ad' ? tex.hyphen : 100, w: c === '\u00ad' ? width(f, '-') : 0, hy: c === '\u00ad', at: { node, from: from + end } });
        } else if (/^[-\u2010–—]/.test(c)) {
          box(end);
          if (!f.mono) items.push({ t: 2, cost: tex.exhyphen, w: 0, ex: true, at: { node, from: from + end } });
        } else if (/^[A-Za-z]/.test(c)) {
          if (f.mono || c.length < 5) continue;
          items.push({ t: 3, word: c, f, node, from: from + m.index, done: done === m.index ? 0 : m.index - done, at: items.length, s, i: m.index });
          // The syllables are looked up only if the first pass fails; until
          // then this item is a marker in front of the word.
        } else if (CJK.test(c)) {
          for (let i = m.index; i < end; i++) {
            if (!CJK.test(s[i])) continue;
            box(i + 1);
            if (!NOSTART.test(s[i + 1] || '') && !NOEND.test(s[i])) { items.push({ t: 1, w: 0, st: 0.05 * f.size, sh: 0, base: 0, zh: true, at: { node, from: from + i + 1 } }); }
          }
        }
      }
      box(s.length);
      for (let i = s.length - 1; i >= 0; i--) {
        const c = s[i];
        if (/[)'\]’”"]/.test(c)) continue;
        const v = SF[c];
        factor = v ? (v > 1000 && (i > 0 ? /[A-Z]/.test(s[i - 1]) : factor === 999) ? 1000 : v) : /[A-Z]/.test(c) ? 999 : 1000;
        break;
      }
      text = true;
    };
    const walk = (node, f) => {
      if (node.nodeType === 3) {
        const data = node.data, re = /[ \t\n\r]+|\u00a0|[^ \t\n\r\u00a0]+/g;
        for (let m; (m = re.exec(data));) {
          if (m[0] === '\u00a0') { glue(f, { node, from: m.index + 1 }, true); skipSpace = false; } else if (/^[ \t\n\r]/.test(m[0])) {
            if (!skipSpace) glue(f, { node, from: m.index + m[0].length });
            skipSpace = true;
          } else { chars(node, f, m.index, m.index + m[0].length, data); skipSpace = false; }
        }
        return;
      }
      if (node.nodeType !== 1 || node.nodeName === 'SCRIPT' || node.nodeName === 'STYLE') return;
      const cs = getComputedStyle(node);
      if (cs.display === 'none' || cs.position === 'absolute' || cs.position === 'fixed' || cs.float !== 'none') return;
      if (node.classList.contains('latex-fill')) { // \\hfill, \\hrulefill, \\dotfill
        items.push({ t: 1, w: 0, st: 0, sh: 0, base: 0, fill: node.classList.contains('fil') ? 1 : 2, el: node, at: { before: node } });
        factor = 1000;
        return;
      }
      if (node.classList.contains('katex')) {
        const parts = node.querySelectorAll('.katex-html > .base');
        const size = parseFloat(cs.fontSize);
        parts.forEach((b, i) => {
          const last = b.lastElementChild, strut = b.firstElementChild;
          let tail = 0, op = last;
          if (last && last.classList.contains('mspace')) { tail = last.getBoundingClientRect().width; op = last.previousElementSibling; }
          const h = strut && strut.classList.contains('strut') ? parseFloat(strut.style.height) * size : 0, d = h ? -(parseFloat(strut.style.verticalAlign) || 0) * size : 0;
          const rel = op && op.classList.contains('mrel'), bin = op && op.classList.contains('mbin');
          items.push({ t: 0, w: b.getBoundingClientRect().width - tail, math: true, up: h - d, down: d });
          if (i < parts.length - 1) {
            if (rel || bin) items.push({ t: 2, cost: rel ? tex.rel : tex.bin, w: 0, at: { before: parts[i + 1] } });
            else items.push({ t: 2, cost: 10000, w: 0 });
          }
          if (tail) items.push({ t: 1, w: tail, st: bin ? tail / 2 : tail, sh: bin ? tail : 0, base: tail, fixed: true, mu: true });
        });
        if (!parts.length) items.push({ t: 0, w: node.getBoundingClientRect().width });
        factor = 1000;
        skipSpace = false;
        return;
      }
      const side = (a, b) => (parseFloat(cs[a]) || 0) + (parseFloat(cs[b]) || 0);
      if (!/^(?:inline|contents|ruby)$/.test(cs.display) || /^(?:IMG|svg|BUTTON|VIDEO|CANVAS|INPUT)$/.test(node.nodeName)) {
        items.push({ t: 0, w: node.getBoundingClientRect().width + side('marginLeft', 'marginRight'), atom: true });
        factor = 1000;
        skipSpace = false;
        return;
      }
      const own = fontOf(cs), before = side('marginLeft', 'paddingLeft') + (parseFloat(cs.borderLeftWidth) || 0), after = side('marginRight', 'paddingRight') + (parseFloat(cs.borderRightWidth) || 0);
      if (before) items.push({ t: 0, w: before });
      for (const pseudo of ['::before', '::after']) {
        if (pseudo === '::after') node.childNodes.forEach(c => walk(c, own));
        if (!node.className) continue;
        const ps = getComputedStyle(node, pseudo), c = /^"([^"]*)"$/.exec(ps.content);
        if (c && c[1] && ps.position !== 'absolute' && ps.display !== 'none') items.push({ t: 0, w: width(fontOf(ps), c[1].replace(/\\(?:0*)([0-9a-f]+) ?/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))) + (parseFloat(ps.marginLeft) || 0) + (parseFloat(ps.marginRight) || 0) });
      }
      if (after) items.push({ t: 0, w: after });
    };
    const base = fontOf(getComputedStyle(nodes[0].parentNode));
    nodes.forEach(n => walk(n, base));
    while (items.length && items[items.length - 1].t === 1 && !leads(items[items.length - 1])) items.pop(); // \unskip
    return { items, text, base };
  }
  // Puts the syllables in: a marker and the box behind it become several.
  function hyphenate(items, tex) {
    const out = [];
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (it.t !== 3) { out.push(it); continue; }
      // The box with this word, and what stands around the word.
      const marks = [it];
      while (items[i + 1] && items[i + 1].t === 3) marks.push(items[++i]);
      const box = items[++i];
      let k = out.length - 1, lone = true;
      while (k >= 0 && out[k].t === 0 && !out[k].math && !out[k].atom && !/-$/.test(out[k].text || '')) { if (/[A-Za-z]$/.test(out[k].text || '')) lone = false; k--; }
      if (k >= 0 && out[k].t !== 1) lone = false;
      let j = i + 1;
      while (items[j] && (items[j].t === 0 || items[j].t === 3) && !items[j].math && !items[j].atom) { if (items[j].t === 0 && /^[A-Za-z]/.test(items[j].text || '')) lone = false; j++; }
      if (items[j] && items[j].t !== 1 && !(items[j].t === 2 && items[j].cost === 10000)) lone = false;
      const at = box.text.indexOf(marks[0].word), before = box.text.slice(0, at);
      // Only the first word of the stretch is tried ("and/or", "x)y").
      const m = marks[0], cuts = lone && at >= 0 && !/[A-Za-zÀ-ÿ]/.test(before) && !/^[À-ÿ]/.test(box.text.slice(at + m.word.length)) ? hyphens(m.word) : [];
      if (!cuts.length) { out.push(box); continue; }
      const f = m.f, start = m.from - at;
      let done = 0, w0 = 0;
      for (const c of cuts) {
        const end = at + c, w = width(f, box.text.slice(0, end));
        out.push({ ...box, w: w - w0, text: box.text.slice(done, end) });
        out.push({ t: 2, cost: tex.hyphen, w: width(f, box.text.slice(0, end) + '-') - w, hy: true, f, at: { node: m.node, from: start + end } });
        done = end;
        w0 = w;
      }
      out.push({ ...box, w: box.w - w0, text: box.text.slice(done) });
    }
    return out;
  }

  // ── Knuth & Plass ──
  const badness = (t, s) => {
    if (t === 0) return 0;
    if (s <= 0) return 10000;
    const r = t / s;
    return r > 10.6 ? 10000 : Math.min(10000, Math.floor(100 * r * r * r + 0.5));
  };
  // Tries one set of breaks. wide(k): how wide line k is.
  function pass(items, wide, tex, threshold, final, emergency, fil) {
    const n = items.length, micro = tex.micro ? 0.02 : 0;
    const W = new Float64Array(n + 1), S = new Float64Array(n + 1), K = new Float64Array(n + 1), X = new Float64Array(n + 1), F = new Uint16Array(n + 1);
    for (let i = 0; i < n; i++) {
      const it = items[i];
      W[i + 1] = W[i] + (it.t < 2 ? it.w : 0);
      S[i + 1] = S[i] + (it.t === 1 ? it.st : 0);
      K[i + 1] = K[i] + (it.t === 1 ? it.sh : 0);
      X[i + 1] = X[i] + (it.exp ? it.w : 0);
      F[i + 1] = F[i] + (it.fill ? 1 : 0);
    }
    const left = (i) => {
      if (!micro) return 0;
      while (i < n && (items[i].t !== 0 || !items[i].w)) i++;
      const b = items[i];
      if (!b || !b.text) return 0;
      const h = b.f.hang.get(b.text[0]);
      return h && h[0] ? h[0] / 1000 * width(b.f, b.text[0]) : 0;
    };
    const right = (i, hy) => {
      if (!micro) return 0;
      let b;
      if (hy) { b = items[i]; const h = b.f && b.f.hang.get('-'); return h ? h[1] / 1000 * width(b.f, '-') : 0; }
      for (i--; i >= 0 && (items[i].t !== 0 || !items[i].w); i--);
      b = items[i];
      if (!b || !b.text) return 0;
      const c = b.text[b.text.length - 1], h = b.f.hang.get(c);
      return h && h[1] ? h[1] / 1000 * width(b.f, c) : 0;
    };
    // After a break glue and penalties are dropped up to the next box.
    const startAt = (i) => { while (i < n && items[i].t !== 0) { if (items[i].t === 1 || items[i].t === 2) i++; else break; } return i; };
    let active = [{ i: -1, s: 0, line: 0, fit: 1, d: 0, hy: false, prev: null, l: left(0) }];
    let best = null;
    for (let i = 0; i <= n; i++) {
      const it = items[i], end = i === n;
      let cost;
      if (end) cost = -10000;
      else if (it.t === 1) { const p = items[i - 1]; if (it.fixed || !p || (p.t !== 0 && !(it.fill && p.t === 1) && !p.hy && !p.ex && !(it.zh && p.t === 1))) continue; cost = 0; } else if (it.t === 2) { if (it.cost >= 10000) continue; cost = it.cost; } else continue;
      const hy = !end && it.t === 2 && (it.hy || it.ex), more = !end && it.t === 2 ? it.w : 0, r = right(i, !end && it.hy);
      const found = [null, null, null, null];
      const keep = [];
      let low = Infinity;
      for (const a of active) {
        let short = wide(a.line) - (W[i] - W[a.s] + more) + a.l + r, st = S[i] - S[a.s] + emergency, sh = K[i] - K[a.s];
        if (i < a.s) { keep.push(a); continue; }
        const text = X[i] - X[a.s];
        if (micro && short) {
          const can = text * micro;
          if (short > 0) short = can > short ? can / 40 : short - can;
          else short = can > -short ? -can / 40 : short + can;
        }
        let b, fit;
        if (short >= 0) {
          const full = end || fil || F[i] > F[a.s]; // something fills the line
          b = full ? 0 : badness(short, st);
          fit = b > 99 ? 3 : b > 12 ? 2 : 1; // very loose, loose, decent
          if (full) fit = 1;
        } else {
          b = -short > sh + 1e-6 ? 10001 : badness(-short, sh);
          fit = b > 12 ? 0 : 1; // tight
        }
        let d, forced = false;
        if (b > 10000 || end) {
          if (b > 10000) {
            // Too long: this start is out, unless nothing else is left.
            if (final && !keep.length && low === Infinity && a === active[active.length - 1]) forced = true; else continue;
          }
        }
        if (!forced && b > threshold) { if (!end) keep.push(a); continue; }
        if (forced) d = 0; else {
          d = (tex.line + b) ** 2;
          if (Math.abs(tex.line + b) >= 10000) d = 1e8;
          if (cost > 0) d += cost * cost; else if (cost < 0 && cost > -10000) d -= cost * cost;
          if (hy && a.hy) d += 10000;
          if (end && a.hy) d += 5000;
          if (Math.abs(fit - a.fit) > 1) d += 10000;
        }
        d += a.d;
        if (!found[fit] || d <= found[fit].d) found[fit] = { d, a };
        low = Math.min(low, d);
        if (!end && !forced) keep.push(a);
      }
      if (end) {
        for (let k = 0; k < 4; k++) if (found[k] && (!best || found[k].d <= best.d)) best = { d: found[k].d, prev: found[k].a, i: n };
        return best;
      }
      if (low < Infinity) {
        const s = startAt(i + (it.t === 2 ? 1 : 0)), l = left(s);
        for (let k = 0; k < 4; k++) if (found[k] && found[k].d <= low + 10000) keep.push({ i, s, line: found[k].a.line + 1, fit: k, d: found[k].d, hy, prev: found[k].a, l });
      }
      active = keep;
      if (!active.length) return null;
    }
    return best;
  }
  function breaks(items, wide, tex, fil) {
    const plain = items.filter(i => i.t !== 3);
    let end = tex.pretolerance >= 0 ? pass(plain, wide, tex, tex.pretolerance, false, 0, fil) : null, list = plain;
    if (!end) {
      list = hyphenate(items, tex);
      end = pass(list, wide, tex, tex.tolerance, !(tex.emergency > 0), 0, fil) || pass(list, wide, tex, tex.tolerance, true, tex.emergency || 0, fil);
    }
    if (!end) return null;
    const at = [];
    for (let b = end; b && b.i >= 0; b = b.prev) at.unshift(b);
    return { items: list, at };
  }

  // ── Into the page ──
  const make = (cls, tag = 'span') => Object.assign(document.createElement(tag), { className: cls });
  // The runs of text in a paragraph: a displayed formula or \\ ends one.
  function runsOf(el) {
    const runs = [];
    let run = [];
    const end = (last) => { runs.push({ nodes: run, stop: last }); run = []; };
    for (const n of el.childNodes) {
      // (What a link to a formula points at is no text, and no end of it.)
      if (n.nodeType === 8 || n.nodeType === 1 && (n.classList.contains('latex-drop') || n.classList.contains('latex-anchor'))) continue;
      // {\small \begin{equation} … \end{equation}}: a formula in a group of its own.
      const alone = n.nodeType === 1 && n.nodeName === 'SPAN' && [...n.childNodes].filter(c => (c.nodeType === 3 ? c.data.trim() : c.nodeType === 1 && !c.matches('.latex-anchor, .latex-line')));
      if (alone && alone.length === 1 && alone[0].nodeType === 1 && alone[0].classList.contains('katex-display')) { end(alone[0]); continue; }
      if (n.nodeType === 1 && (n.nodeName === 'BR' || n.classList.contains('katex-display') || n.classList.contains('latex-vskip') || /^(?:block|flex|table|grid|list-item)$/.test(getComputedStyle(n).display))) { end(n); continue; }
      run.push(n);
    }
    end(null);
    return runs.filter(r => r.stop || r.nodes.length);
  }
  // As exact as the browser has it: clientWidth is rounded.
  function contentWidth(el, cs) {
    const pad = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight), w = parseFloat(cs.width);
    if (!/px$/.test(cs.width) || !el.clientWidth) return el.clientWidth - pad;
    return cs.boxSizing === 'border-box' ? w - pad - parseFloat(cs.borderLeftWidth) - parseFloat(cs.borderRightWidth) : w;
  }
  // What stands beside el in the text: the wrapfigures before it that reach
  // down to its lines. How much one of them takes from a line at height y.
  function besides(el) {
    const own = el.getBoundingClientRect(), z = own.width && el.offsetWidth && Math.abs(own.width / el.offsetWidth - 1) > 0.01 ? own.width / el.offsetWidth : 1;
    const cs = getComputedStyle(el), px = (v) => parseFloat(v) || 0, left = own.left / z + px(cs.paddingLeft), right = own.right / z - px(cs.paddingRight), top = own.top / z + px(cs.paddingTop);
    const list = [];
    for (let p = el.previousElementSibling, n = 0; p && n < 24; p = p.previousElementSibling, n++) {
      if (!p.classList.contains('latex-wrap')) continue;
      const s = getComputedStyle(p), r = p.getBoundingClientRect();
      if (s.float === 'none' || !r.height) continue;
      list.push({ from: r.top / z - px(s.marginTop) - top, to: r.bottom / z + px(s.marginBottom) - top, takes: Math.max(0, s.float === 'left' ? r.right / z + px(s.marginRight) - left : right - r.left / z + px(s.marginLeft)) });
    }
    return list.some(f => f.to > 0.5) ? (y, line) => list.reduce((n, f) => (y + line > f.from + 0.5 && y < f.to - 0.5 ? n + f.takes : n), 0) : null;
  }
  function plan(el, tex, taken) {
    const cs = getComputedStyle(el);
    let wide = contentWidth(el, cs);
    // A caption as wide as its one line: a hair more or it breaks.
    if (el.nodeName === 'FIGCAPTION' && el.clientHeight < 1.6 * (parseFloat(cs.lineHeight) || 1e9)) wide += 1;
    if (!(wide > 40) || el.querySelector('br.pg-br')) return null;
    const align = cs.textAlign, fil = /center|left|right|start|end/.test(align) && align !== 'justify';
    let indent = parseFloat(cs.textIndent) || 0;
    const out = [], displays = [], prev = el.previousElementSibling;
    // A heading that runs in with the text takes from its first line.
    if (prev && prev.matches('h4, h5, .latex-abstract-title')) { const ps = getComputedStyle(prev); if (ps.float === 'left') indent += prev.getBoundingClientRect().width + parseFloat(ps.marginRight); }
    const own = fontOf(cs), line = parseFloat(cs.lineHeight) || own.size * 1.2;
    // A large first letter: the lines beside it are shorter.
    const letter = el.querySelector(':scope > .latex-drop'), beside = letter ? letter.getBoundingClientRect().width + parseFloat(getComputedStyle(letter).marginRight) : 0, deep = letter ? +letter.style.getPropertyValue('--n') : 0;
    let down = 0; // where the lines of a run begin
    runsOf(el).forEach((run, k) => {
      const shown = run.stop && run.stop.nodeType === 1 && run.stop.classList.contains('katex-display') ? run.stop : null;
      if (shown) displays.push({ el: shown, wide, run: null });
      if (!run.nodes.length) return;
      const { items, text } = itemsOf(run.nodes, tex);
      if (!items.length || !text && !items.some(i => i.fill)) return;
      const at = down, widths = (n) => wide - (k ? 0 : (n ? 0 : indent) + (n < deep ? beside : 0)) - (taken ? taken(at + n * line, line) : 0), got = breaks(items, widths, tex, fil);
      if (!got) return;
      if (taken) down += got.at.length * line + (run.stop && run.stop.nodeType === 1 ? run.stop.getBoundingClientRect().height : 0);
      out.push({ ...got, widths, wide, fil, last: run.nodes[run.nodes.length - 1] });
      if (shown) displays[displays.length - 1].run = out[out.length - 1];
    });
    // Formulas on lines of their own, where TeX puts them: its \\abovedisplayskip
    // counts from baseline to baseline, and is shorter after a short line.
    for (const d of displays) {
      const struts = [...d.el.querySelectorAll('.katex-html > .base > .strut')], size = struts.length ? parseFloat(getComputedStyle(struts[0].parentNode).fontSize) : 0;
      if (!size) continue;
      const r = d.el.getBoundingClientRect(), s = struts.map(x => x.getBoundingClientRect());
      d.top = Math.min(...s.map(x => x.top)) - r.top;
      d.low = r.bottom - Math.max(...s.map(x => x.bottom));
      const down = Math.max(...struts.map(x => -(parseFloat(x.style.verticalAlign) || 0))) * parseFloat(getComputedStyle(d.el.querySelector('.katex')).fontSize);
      d.height = Math.max(...s.map(x => x.bottom)) - Math.min(...s.map(x => x.top));
      d.down = Math.min(d.height, down);
      d.up = d.height - d.down;
      d.width = s.length ? Math.max(...[...d.el.querySelectorAll('.katex-html > .base')].map(x => x.getBoundingClientRect().right)) - Math.min(...s.map(x => x.left)) : 0;
      // The number beside it takes part in where TeX puts the formula (tex.web §1202).
      const tag = d.el.classList.contains('tag-below') ? [] : [...d.el.querySelectorAll('.katex-html > .tag > :not(.strut)')].map(x => x.getBoundingClientRect().width);
      d.tag = tag.reduce((a, b) => a + b, 0);
      d.aligned = /^\s*\\begin\{(?:align|gather|multline|flalign|eqnarray)/.test(d.el.dataset.env || d.el.querySelector('.katex').getAttribute('aria-label') || '');
    }
    return { el, out, own, line, fil, displays };
  }
  // Deals `room` out among the fills of a line; what is as strong as \\hfil
  // gets nothing beside an \\hfill, or else shares with `more` others (the end
  // of a paragraph, the margins of centred text). Returns what they took.
  function share(fills, room, more) {
    const strong = fills.filter(f => !f.classList.contains('fil')), who = strong.length ? strong : fills, each = room / (who.length + (strong.length ? 0 : more));
    who.forEach(f => { f.style.width = Math.max(0, each - 0.02).toFixed(2) + 'px'; });
    return each * who.length;
  }
  // The same for text that the browser broke into lines: in tables, listings.
  function fills(elements) {
    const all = elements.flatMap(e => [...e.querySelectorAll('.latex-fill')]).filter(f => !f.closest('.pg-tex'));
    if (!all.length) return;
    const homes = new Map(), range = document.createRange(), puts = [];
    for (const f of all) {
      let h = f.parentNode;
      f.style.width = '0px';
      while (getComputedStyle(h).display === 'inline' && h.parentElement) h = h.parentNode;
      if (homes.has(h)) homes.get(h).push(f); else homes.set(h, [f]);
    }
    for (const [h, own] of homes) {
      const cs = getComputedStyle(h), z = h.currentCSSZoom || 1, box = h.getBoundingClientRect(), of = (a, b) => ((parseFloat(cs[a]) || 0) + (parseFloat(cs[b]) || 0)) * z;
      if (/flex|grid/.test(cs.display) || !box.width) continue;
      const left = box.left + of('paddingLeft', 'borderLeftWidth'), right = box.right - of('paddingRight', 'borderRightWidth'), centred = /center|right|end/.test(cs.textAlign);
      range.selectNodeContents(h);
      const rects = [...range.getClientRects()].filter(r => r.width > 0), lines = new Map();
      for (const f of own) {
        const y = f.getBoundingClientRect().bottom, key = Math.round(y);
        const line = [...lines.values()].find(l => Math.abs(l.y - y) < 3) || { y, list: [] };
        line.list.push(f);
        lines.set(key, line);
      }
      for (const { y, list } of lines.values()) {
        const on = rects.filter(r => r.top <= y + 1 && r.bottom >= y - 1);
        const from = on.length ? Math.min(...on.map(r => r.left)) : left, to = on.length ? Math.max(...on.map(r => r.right)) : left;
        puts.push([list, (right - to + (centred ? from - left : 0)) / z - 0.5, centred ? 2 : 1]);
      }
    }
    puts.forEach(([list, room, more]) => { if (room > 0) share(list, room, more); });
  }
  // The glue of each line, and the marks that carry it.
  function begins(el, formula) {
    const prev = el.previousElementSibling;
    if (el.nodeName !== 'P' || !prev || !/^(?:P|UL|OL|DL)$/.test(prev.nodeName) || el.matches('.latex-noindent, .latex-first, .latex-goes-on, .hatex-split-after, [data-a4-cont]')) return false;
    for (let n = formula.previousSibling; n; n = n.previousSibling) if (!(n.nodeType === 3 ? !n.data.trim() : n.nodeType === 8 || n.matches('.latex-anchor, .latex-line'))) return false;
    return true;
  }
  function apply({ el, out, own, line, fil, displays }, tex) {
    if (!out.length && !displays.length) return;
    pen.font = own.css;
    pen.now = null;
    const box = pen.measureText('x'), over = line / 2 + (box.fontBoundingBoxAscent - box.fontBoundingBoxDescent) / 200;
    el.classList.add('pg-tex');
    const puts = [];
    let slack = own.space[2];
    for (const run of out) {
      const { items, at, widths, wide, last } = run;
      let from = 0, depth = 0;
      at.forEach((b, k) => {
        let s = from;
        while (s < items.length && items[s].t !== 0 && !(k === 0 && items[s].fill)) s++;
        const stop = b.i, tail = k === at.length - 1;
        let w = 0, st = 0, sh = 0, spaces = 0, stretch = 0, up = 0, down = 0, e = 0;
        const fills = [];
        for (let i = s; i < stop; i++) {
          const it = items[i];
          if (it.t < 2) w += it.w;
          if (it.t === 1) { st += it.st; sh += it.sh; if (!it.mu && !it.zh) spaces++; }
          if (it.exp) e += it.w;
          if (it.fill) fills.push(it.el);
          if (it.math) { up = Math.max(up, it.up); down = Math.max(down, it.down); }
        }
        const brk = items[stop], hy = !tail && brk.t === 2 && brk.hy;
        if (hy) w += brk.w;
        let room = widths(k) - w;
        if (fills.length && room > 0) room -= share(fills, room, fil ? 2 : tail ? 1 : 0);
        // No further than this: a line that does not fit sticks out, and the
        // words of the others stay apart.
        if (room < 0 && spaces) slack = Math.max(slack, Math.min(-room / spaces, own.space[0] * 0.6));
        // Wider after a full stop: the browser gives all spaces the same.
        // microtype: what is missing or too much is first shared by the letters,
        // up to 2% of their width.
        const x = tex.micro && !fil && !tail && e > 0 ? Math.max(-1, Math.min(1, room / (e * 0.02))) : 0;
        if (x) { let n = 0; for (let i = s; i < stop; i++) if (items[i].exp && items[i].text) n += items[i].text.length; stretch = n ? x * e * 0.02 / n : 0; } else stretch = 0;
        const ratio = !tail && room > 0 && st ? Math.min(2, room / st) : 0;
        if (!fil) for (let i = s; i < stop; i++) {
          const it = items[i];
          if (it.t !== 1 || it.mu || it.zh || it.w - it.base < 0.1) continue;
          const extra = it.w - it.base + ratio * (it.st - own.space[1]);
          if (extra > 0.3) puts.push({ at: it.at, el: () => { const m = make('pg-sf'); m.style.marginLeft = extra.toFixed(2) + 'px'; return m; } });
        }
        // Two lines that would touch are set further apart.
        const need = Math.max(up, own.size * 0.7) + depth + tex.lineskip - line;
        if ((up > own.size * 0.75 || depth > own.size * 0.5) && need > tex.lineskip && k > 0) puts.push({ at: at[k - 1] && items[at[k - 1].i].at, order: 1, el: () => { const m = make('pg-up'); m.style.height = (over + need).toFixed(2) + 'px'; return m; } });
        depth = Math.max(down, own.size * 0.21);
        if (!tail) {
          // The space after a relation at the end of a line is dropped.
          const loose = brk.t === 2 && items[stop + 1] && items[stop + 1].mu ? items[stop + 1].w : 0;
          puts.push({ at: brk.at, el: () => { const f = document.createDocumentFragment(); if (loose) { const m = make('pg-sf'); m.style.marginLeft = -loose.toFixed(2) + 'px'; f.append(m); } if (hy) f.append(make('pg-hy')); const br = make('pg-br', 'br'); br.stretch = stretch; f.append(br); return f; } });
        } else if (!fil) {
          // The last line keeps its spaces: a filler takes up the rest.
          run.used = wide - widths(k) + w;
          run.depth = depth;
          const rest = room - 0.01;
          puts.push({ after: last, el: () => { const m = make('pg-fill'); m.style.width = Math.max(0, rest).toFixed(2) + 'px'; return m; } });
        }
        from = stop + (tail ? 0 : 1);
        if (!tail && brk.t === 1) from = stop + 1;
      });
    }
    const [above, below, shortAbove, shortBelow] = tex.display;
    for (const d of displays) {
      if (!d.height) continue;
      // A formula that begins a paragraph, after a blank line: TeX has made a
      // line of the paragraph's indent by then, which stays empty.
      const empty = !d.run && d === displays[0] && begins(el, d.el), skip = empty ? line + (parseFloat(getComputedStyle(el.previousElementSibling).marginBottom) || 0) : 0;
      const pre = d.run && d.run.used !== undefined ? d.run.used + 2 * own.size : empty ? (parseFloat(getComputedStyle(el).textIndent) || 0) + 2 * own.size : -1e9;
      const side = (d.wide - d.width) / 2, aside = d.tag > 0 && side < 2 * d.tag ? (d.wide - d.width - d.tag) / 2 : side;
      const short = !d.aligned && !fil && aside > pre;
      const a = (short ? shortAbove : above) + Math.max(line, (d.run ? d.run.depth || 0 : 0) + d.up + tex.lineskip);
      const off = d.el.classList.contains('tag-below') ? parseFloat(d.el.style.getPropertyValue('--below')) : 0;
      const b = off ? off + line : (short ? shortBelow : below) + Math.max(line, d.down + own.size * 0.68 + tex.lineskip);
      if (short) d.el.dataset.short = '';
      d.el.style.setProperty('margin-top', `calc(${(a + skip - d.up - (line - over) - d.top).toFixed(2)}px + var(--v-above, 0px))`, 'important');
      d.el.style.setProperty('margin-bottom', `calc(${(b - d.down - over - d.low).toFixed(2)}px + var(--v-below, 0px))`, 'important');
    }
    if (fil) el.classList.add('pg-ragged'); else el.style.wordSpacing = (-slack - 0.02).toFixed(3) + 'px';
    // Back to front, so that places in the same text stay right.
    for (let i = puts.length - 1; i >= 0; i--) {
      const { at, after, el: mark } = puts[i];
      if (after) { after.after(mark()); continue; }
      if (!at) continue;
      if (at.before) { at.before.before(mark()); continue; }
      const { node, from } = at, home = node.parentNode;
      if (from >= node.data.length) node.after(mark());
      else if (from <= 0) node.before(mark());
      else { node.splitText(from); node.after(mark()); }
    }
    if (tex.micro && !fil) expand(el);
  }
  // Spreads the letters of each line by as much as its <br> says.
  function expand(el) {
    let line = [];
    const walk = (n) => {
      for (const c of [...n.childNodes]) {
        if (c.nodeType === 3) { if (c.data.trim()) line.push(c); continue; }
        if (c.nodeType !== 1 || c.matches('.katex, .katex-display, code, .pg-hy, .pg-fill')) { if (c.nodeType === 1 && c.matches('.katex-display, .pg-fill')) line = []; continue; }
        if (c.nodeName !== 'BR') { walk(c); continue; }
        if (Math.abs(c.stretch) > 0.004) for (const t of line) {
          const x = make('pg-x');
          x.style.letterSpacing = c.stretch.toFixed(3) + 'px';
          t.before(x);
          x.append(t);
        }
        line = [];
      }
    };
    walk(el);
  }
  // Lines with formulas are taller than others: where the lines came to stand
  // is looked at afterwards, and if another one is beside the figure, once more.
  function beside(el, tex) {
    const taken = besides(el);
    let p = plan(el, tex, taken);
    if (!p) return [];
    apply(p, tex);
    for (let turn = 0; taken && turn < 2 && p.out.length === 1; turn++) {
      const box = el.getBoundingClientRect(), z = p.out[0].wide / contentWidth(el, getComputedStyle(el)) || 1, top = box.top + (parseFloat(getComputedStyle(el).paddingTop) || 0);
      const ends = [...el.querySelectorAll('br.pg-br')].map(b => { const q = b.getBoundingClientRect(); return ((q.top + q.bottom) / 2 - top) / z + p.line / 2; });
      const real = (y) => { const n = Math.round(y / p.line); return n ? (n <= ends.length ? ends[n - 1] : (ends[ends.length - 1] || 0) + (n - ends.length) * p.line) : 0; };
      if (!ends.some((_, n) => Math.abs(taken(real((n + 1) * p.line), p.line) - taken((n + 1) * p.line, p.line)) > 1)) break;
      const same = turn && ends.length;
      clear(el);
      const q = plan(el, tex, (y, line) => taken(real(y), line));
      if (!q) break;
      apply(p = q, tex);
      if (same) break;
    }
    return [p];
  }
  // between: called when all is measured and nothing changed yet.
  function lines(elements, tex, between) {
    if ((tex.space || null) !== spacing) { spacing = tex.space || null; fonts.clear(); }
    const all = [], homes = new Map(), wrapped = (el) => {
      const home = el.parentNode;
      if (!homes.has(home)) homes.set(home, !!home && [...home.children].some(c => c.classList.contains('latex-wrap')));
      return homes.get(home) && !el.classList.contains('latex-wrap');
    };
    // Beside a wrapfigure one paragraph moves the next: they come one by one.
    const later = elements.filter(wrapped);
    for (const el of later.length ? elements.filter(e => !wrapped(e)) : elements) { const p = plan(el, tex); if (p) all.push(p); }
    if (between) between();
    all.forEach(p => apply(p, tex));
    // Figures that go to the top or the foot of a page are not in between.
    const away = [...new Set(later.map(e => e.parentNode))].flatMap(h => [...h.children]).filter(e => e.matches('.latex-float:not(.latex-wrap, .latex-listing), .hatex-span:not(.hatex-titleblock)') && !/h/i.test((e.matches('.hatex-span') ? e.querySelector('[data-place]') || e : e).dataset.place || '')).map(e => [e, e.style.display]);
    away.forEach(([e]) => { e.style.display = 'none'; });
    for (const el of later) { el.beside = true; all.push(...beside(el, tex)); }
    away.forEach(([e, was]) => { e.style.display = was; });
    // What does not fit after all (an unknown font, say) is left to the browser.
    all.filter(p => p.out.length && p.el.scrollWidth > p.el.clientWidth + p.own.size).forEach(p => { p.el.dataset.wide = ''; });
    return all.length;
  }
  function clear(el) {
    el.querySelectorAll('.pg-br, .pg-hy, .pg-sf, .pg-up, .pg-fill').forEach(m => m.remove());
    el.querySelectorAll('.pg-x').forEach(x => x.replaceWith(...x.childNodes));
    el.normalize();
    el.querySelectorAll('.latex-fill').forEach(f => { f.style.width = ''; });
    el.classList.remove('pg-tex', 'pg-ragged');
    el.style.wordSpacing = '';
  }

  // Widths measured before a font was there are wrong.
  const forget = () => fonts.clear();

  return { lines, fills, clear, hyphens, forget };
})();

// ── src/pages.js ──
// Articles as printed pages: the paper size, margins, columns and
// type of the document class, from HaTeX's pageSetup() (src/layout.js).
//
// The rendered blocks are laid out once in a single flow as wide as a column,
// and then dealt out: each column takes blocks until it is full. A paragraph,
// list, theorem, code block or bibliography is cut between two lines, never
// leaving a single line behind; a heading stays with what follows it. Figures
// and tables go where LaTeX puts them: to the top of the column, to its foot,
// where they stand ([h]), or to the next column (or page, when they are as
// wide as the page) while the text runs on. Footnotes stand at the foot of the
// column that refers to them.
//
// \onecolumn and \twocolumn start a page that is set in the other way.
//
// Nothing is copied, only moved, so line links, figures that are still
// loading and compiled TikZ pictures all keep working. What has yet to come is
// kept at the start of every page: when a figure arrives and changes a height,
// only the pages from there on are set again.
//
// The lines are broken by src/typeset.js; src/cuts.js cuts the blocks.
//
//   hx.paging.fonts(setup, maths)     loads the fonts of these pages: a promise
//   hx.paging.faces(box)              loads the others that are used: a promise
//   hx.paging.late(box)               true if fonts have come since its pages were set
//   hx.paging.prepare(box, setup)     wraps freshly rendered HTML (before HaTeX.enhance)
//   hx.paging.patch(box, html, setup, keep) the same paper with changes: keeps what is equal
//   hx.paging.paginate(box, ms, pause) deals it out over sheets; with ms, stops after that time:
//                                     at the end of a page, or with `pause` in the middle of one
//   hx.paging.unfinished(box)         true if it stopped: the next paginate goes on from there
//   hx.paging.touched(box, el)        el changed its size: the next paginate starts from there
//   hx.paging.onchange = (box) => {}  asked when a height changed
//   hx.paging.fit(box)                scales the sheets to the box's width
//   hx.paging.sheets(box), .page(box, scroller) the sheets; the number of the one in view
hx.paging = (() => {
  'use strict';
  const WHOLE = '.hatex-cols, .hatex-guji, .hatex-vertical, .hatex-jiazhu, .latex-tikz'; // HaTeX lays these out itself
  const NOT_PICTURES = 'table, svg, canvas, figure, figcaption, .latex-minipage, .latex-subfloat, .katex'; // what a line of pictures has not
  const INLINE = /^(?:#text|SPAN|A|EM|STRONG|B|I|U|S|SUB|SUP|CODE|SMALL|BR|MARK)$/;
  const states = new WeakMap();
  const make = (cls, tag = 'div') => Object.assign(document.createElement(tag), { className: cls });
  const { HEADING, FLOAT, rect, blank, px, split, glueIn, badness } = hx.cuts;

  // The blocks of rendered HTML, as pages are made of them. cols: it has two
  // columns, at least somewhere. sigs: what each of them was rendered as,
  // without the lines of the source it came from.
  function blocksOf(box, page) {
    const isDoc = (n) => n.nodeType === 1 && n.matches('.hatex-twocolumn'), cols = [...box.childNodes].some(isDoc);
    const nodes = [...box.childNodes].flatMap(n => (isDoc(n) ? [...n.childNodes].flatMap(f => (f.nodeType === 1 && f.matches('.hatex-cols-flow') ? [...f.childNodes] : [f])) : [n]));
    // Loose text between blocks gets a block of its own.
    const blocks = [];
    let run = null;
    nodes.forEach(n => {
      if (n.nodeType === 8 || (blank(n) && !run)) return;
      if (INLINE.test(n.nodeName)) {
        if (!run) blocks.push(run = make('a4-run'));
        run.appendChild(n);
      } else { run = null; blocks.push(n); }
    });
    // A heading that runs in with the text is the first of its words.
    if (page.classes.includes('h3-run')) for (let i = blocks.length - 2; i >= 0; i--) {
      const h = blocks[i], p = blocks[i + 1];
      if (h.nodeName !== 'H4' || p.nodeName !== 'P' || p.matches('.latex-runin, .pg-runin')) continue;
      p.prepend(h, ' ');
      p.classList.add('pg-runin');
      blocks.splice(i, 1);
    }
    const sigs = blocks.map(b => b.outerHTML.replace(/ data-line="\d+"/g, ''));
    blocks.forEach(b => b.nodeType === 1 && b.querySelectorAll('p').forEach(p => { if (!p.textContent.trim() && p.querySelector('.latex-img') && !p.querySelector(NOT_PICTURES)) p.classList.add('pg-pics'); }));
    return { blocks, cols, sigs };
  }
  const countBib = (b) => { if (b.nodeType === 1) b.querySelectorAll('.latex-bib ol').forEach(ol => ol.style.setProperty('--pg-bib-digits', String(ol.children.length).length)); };
  // The mark that the ids of a document start with (src/latex.js).
  const markOf = (html) => (/\bid="(tex[a-z0-9]{6,})-/.exec(html) || [])[1];

  function prepare(box, setup) {
    const page = setup, mark = markOf(box.innerHTML), { blocks, cols, sigs } = blocksOf(box, setup);
    const old = states.get(box);
    if (old) old.watch.disconnect();
    const host = make('a4-host'), stack = make(`a4-stack latex-page ${page.classes.filter(c => c !== 'two').join(' ')}`), flow = make('a4-flow'), bench = make('a4-bench'), store = make('a4-flow');
    store.hidden = true;
    for (const [k, v] of Object.entries(page.vars)) stack.style.setProperty(k, v);
    const px2 = (v) => v.toFixed(2) + 'px';
    for (const [k, v] of Object.entries({ w: page.width, h: page.height, top: page.top, left: page.left, low: page.height - page.top - page.textHeight, tw: page.textWidth, cw: page.columnWidth, sep: page.columnSep, foot: page.height - page.top - page.textHeight - page.foot })) stack.style.setProperty('--a4-' + k, px2(v));
    if (page.running) for (const [k, v] of Object.entries({ head: px2(page.running.y), 'head-font': page.running.font, rule: px2((page.running.rule || [0])[0]), 'rule-gap': px2((page.running.rule || [0, 0])[1]) })) stack.style.setProperty('--a4-' + k, v);
    if (!page.zh && !stack.lang) stack.lang = 'en';
    flow.append(...blocks);
    // Notes for the foot of a column: \footnote, and \thanks on the first page.
    const notes = [], notesBox = flow.querySelector('.latex-footnotes');
    const take = (el, ref) => notes.push({ el, home: el.parentNode, ref });
    const own = [...flow.querySelectorAll('.hatex-title-notes > div')];
    if (page.name === 'icml') { // \\printAffiliationsAndNotice: one paragraph
      const places = [...flow.querySelectorAll('.hatex-affiliations > div')], all = [...own.filter(e => e.querySelector('.hatex-sym')), ...places, ...own.filter(e => !e.querySelector('.hatex-sym'))];
      if (all.length) {
        const el = make('pg-run');
        all.forEach((d, i) => { d.querySelectorAll('.hatex-sym').forEach(s => { const sup = make('', 'sup'); sup.append(...s.childNodes); s.replaceWith(sup); }); if (i) el.append(' '); el.append(...d.childNodes); if (places.includes(d) && !/[.!?]\s*$/.test(el.textContent) && !places.includes(all[i + 1])) el.append('.'); d.remove(); });
        (flow.querySelector('.hatex-title-notes') || flow.querySelector('.hatex-affiliations')).append(el);
        take(el, null);
      }
    } else own.forEach(el => take(el, null));
    // What the conference prints there: a note, or a box below all notes.
    const extras = page.running || {}, spare = make('a4-notes latex-footnotes'), note = (html, cls) => { const el = make(cls); el.innerHTML = html; spare.append(el); return el; };
    (extras.notes || []).forEach(html => take(note(html, 'pg-venue'), null));
    const low = extras.low ? note(extras.low.html, `pg-low pg-low-${extras.low.rule || 'plain'}`) : null;
    if (notesBox) {
      let n = 0;
      notesBox.querySelectorAll('ol > li').forEach(li => {
        n = +li.getAttribute('value') || n + 1;
        if (!li.matches('.latex-fn-own')) li.dataset.n = n;
        take(li, li.id.replace(/-fn(\d+)$/, '-fnref$1'));
      });
      notesBox.hidden = true;
    }
    blocks.forEach(countBib);
    // Nothing is laid out before its turn comes; except columns and vertical
    // text inside the paper, which HaTeX lays out as a whole, and drawings.
    const whole = !!flow.querySelector(WHOLE);
    flow.hidden = !whole;
    box.toggleAttribute('data-hatex-pages', !whole);
    bench.append(flow);
    stack.append(bench, store);
    host.append(stack);
    box.replaceChildren(host);
    box.classList.add('a4');
    const two = cols && !(blocks[0] && turnOf(blocks[0]) === 1);
    const state = { whole, mark, cols, sigs, host, stack, flow, bench, store, run: null, two, page, notes, low, blocks, tails: [], glued: [], sheets: [], saves: [], fed: new Map(), fitted: new WeakSet(), heights: new Map() };
    // A note is set as wide as the column its reference stands in.
    let wide = !two;
    const where = new Map();
    if (cols && notes.some(n => n.ref)) for (const b of blocks) { if (b.nodeType !== 1) continue; if (turnOf(b)) wide = turnOf(b) === 1; b.querySelectorAll('[id*="-fnref"]').forEach(e => where.set(e.id, wide)); }
    notes.forEach(n => { n.wide = where.has(n.ref) ? where.get(n.ref) : !two; });
    state.watch = new ResizeObserver((entries) => {
      if (!box.clientWidth || !state.host.isConnected) return;
      for (const { target: el } of entries) {
        if (state.heights.has(el) && Math.abs(el.offsetHeight - state.heights.get(el)) > 1) { touched(box, el); if (api.onchange) api.onchange(box); return; }
      }
    });
    states.set(box, state);
  }
  // The paper was compiled again: the blocks that are as before stay, with all
  // that was found out about them, and the pages up to the first change stand.
  // The next paginate goes on from there. 'same' if nothing is different, and
  // false if too much is.
  // keep(old, new): whether a figure still shows the same file.
  function patch(box, html, setup, keep) {
    const st = states.get(box);
    if (!st || st.whole || !st.sheets.length || JSON.stringify(setup) !== JSON.stringify(st.page)) return false;
    halt(st);
    const mark = markOf(html), fresh = make('');
    fresh.innerHTML = mark && st.mark ? html.split(mark + '-').join(st.mark + '-') : html;
    const next = blocksOf(fresh, setup), all = (b, sel) => (b.nodeType === 1 ? [...(b.matches(sel) ? [b] : []), ...b.querySelectorAll(sel)] : []);
    const own = (b) => all(b, '.latex-footnotes, .hatex-title-notes, .hatex-affiliations').length > 0;
    if (next.cols !== st.cols || next.blocks.some(b => all(b, WHOLE).length)) return false;
    // Equal blocks, whichever place they have.
    const there = new Map();
    st.sigs.forEach((s, i) => { if (there.has(s)) there.get(s).push(i); else there.set(s, [i]); });
    const from = next.sigs.map((s, i) => {
      const some = there.get(s), old = some && (some[0] === i || !some.includes(i) ? some[0] : i);
      if (old === undefined) return -1;
      const b = all(next.blocks[i], 'img.latex-img'), a = b.length ? all(st.blocks[old], 'img.latex-img') : b;
      if (a.length !== b.length || b.some((img, k) => !keep(a[k], img))) return -1;
      some.splice(some.indexOf(old), 1);
      if (!some.length) there.delete(s);
      return old;
    });
    // The title and the notes are taken apart for the first page.
    const kept = new Set(from);
    if (st.blocks.some((b, i) => !kept.has(i) && own(b)) || next.blocks.some((b, i) => from[i] < 0 && own(b))) return false;
    let k = 0;
    while (k < from.length && from[k] === k) k++;
    const same = k === from.length && k === st.blocks.length;
    // The pages that saw neither the first change nor what stands before it.
    const seen = (b) => (b && st.fed.has(b) ? st.fed.get(b) : Infinity), last = st.unfinished ? st.sheets.length : st.sheets.length - 1;
    const at = Math.min(last, seen(st.blocks[k]), seen(st.blocks[k - 1]), st.from === undefined ? Infinity : st.from);
    if (!same) {
      const saved = st.saves[at];
      if (!saved) return false;
      undo(st, at);
      const cut = k < st.blocks.length ? saved.rest.indexOf(st.blocks[k]) : saved.rest.length;
      const blocks = from.map((o, i) => (o < 0 ? next.blocks[i] : st.blocks[o]));
      const gone = st.blocks.filter((b, i) => !kept.has(i));
      if (cut >= 0) st.saves[at] = { ...saved, rest: [...saved.rest.slice(0, cut), ...blocks.slice(k)] };
      gone.forEach(b => { b.remove(); st.fed.delete(b); });
      blocks.slice(k).forEach(b => st.fed.delete(b));
      const added = blocks.filter((b, i) => from[i] < 0);
      added.forEach(countBib);
      st.flow.append(...added); // in the document, so that they can be filled in
      st.blocks = blocks;
      st.from = cut < 0 ? 0 : at;
      st.unfinished = false;
    }
    // Lines above may have been added: every block knows its own again.
    const lines = (parts) => parts.flatMap(p => all(p, '[data-line]')).filter(e => !e.hasAttribute('data-a4-cont'));
    const tails = new Map(st.tails.map(({ head, tail }) => [head, tail]));
    from.forEach((o, i) => {
      if (o < 0) return;
      const now = lines([next.blocks[i]]), parts = [st.blocks[i]];
      if (!now.length) return;
      while (tails.has(parts[parts.length - 1])) parts.push(tails.get(parts[parts.length - 1]));
      const was = lines(parts);
      if (was.length === now.length) was.forEach((e, n) => { if (e.dataset.line !== now[n].dataset.line) e.dataset.line = now[n].dataset.line; });
    });
    st.sigs = next.sigs;
    return same && st.from === undefined ? 'same' : 'changed';
  }
  // Text is measured with its fonts, so they come first: a promise. Those of
  // the maths are asked for if there is any.
  function fonts(page, maths) {
    const math = maths ? ['KaTeX_Main', 'italic 10px KaTeX_Math', 'KaTeX_Size1', 'KaTeX_Size2', 'KaTeX_Size3', 'KaTeX_Size4', 'KaTeX_AMS', 'KaTeX_Caligraphic', 'bold 10px KaTeX_Main'].map(f => (f.includes(' ') ? f : `10px ${f}`)) : [];
    return Promise.all([...page.fonts, ...(page.running && page.running.font ? [page.running.font] : []), ...math].map(f => document.fonts.load(f).catch(() => {})));
  }

  // Every other face that this paper uses, asked of the browser and loaded
  // together: one that came by itself would have the pages set once more. An
  // element looks like the others with its class in a parent of that class.
  function faces(box) {
    const seen = new Set(), found = new Map(), walk = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
    for (let t; (t = walk.nextNode());) {
      if (!/\S/.test(t.data)) continue;
      const e = t.parentNode, up = e.parentNode, key = `${e.nodeName}.${e.className}|${up.nodeName}.${up.className}|${up.parentNode && up.parentNode.className}`;
      if (seen.has(key) || e.closest('.katex-mathml, style, svg')) continue;
      seen.add(key);
      const cs = getComputedStyle(e), font = `${cs.fontStyle} ${cs.fontWeight} 10px ${cs.fontFamily}`;
      if (!found.has(font)) found.set(font, t.data.trim().slice(0, 20));
    }
    return Promise.all([...found].map(([font, text]) => document.fonts.load(font, text).catch(() => {})));
  }

  // The paragraphs among these blocks, broken into lines as TeX does.
  const TEXT = 'p, li, figcaption, .latex-caption, h1, h2, h3, h4, h5, .hatex-title, .hatex-title-notes > div, .a4-notes > *';
  const NOT = '.latex-table, .latex-alg, pre, .hatex-guji, .hatex-vertical, .hatex-cols, .katex, .latex-cell';
  // \@IEEEdynamictitlevspace: the space under the title is such that a whole
  // number of lines fits under it.
  function underTitle(el, page) {
    if (!page.title) return;
    const next = el.nextElementSibling, last = el.matches('.with-abstract') && next && next.matches('.hatex-span') ? next : el;
    const { line, norm, least, skip, first } = page.title, tall = rect(last).bottom - rect(el).top + skip;
    const main = page.textHeight - tall - norm - page.title.topskip, less = Math.floor(main / line) * line - main + line;
    let space = norm - less;
    let head = last.nextElementSibling;
    while (head && !heightOn(head)) head = head.nextElementSibling;
    if (page.title.raised && head && head.nodeName === 'H2') { head.classList.add('pg-raised'); head.style.top = -page.title.raised + 'px'; }
    if (less >= line / 2 || space < least) space += line;
    last.style.marginBottom = px(space + skip + first);
  }
  // Times has small capitals of its own, wider than those a browser makes.
  function smallCaps(blocks) {
    for (const b of blocks) for (const el of [b, ...b.querySelectorAll('.hatex-title, h1, h2, h3, h4, .latex-sc, figcaption')]) {
      if (el.matches('.pg-tex') || el.querySelector('.pg-sc')) continue;
      const cs = getComputedStyle(el);
      if (cs.fontVariantCaps !== 'small-caps' || !/^"?HaTeX Times/.test(cs.fontFamily)) continue;
      const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), all = [];
      for (let n; (n = walk.nextNode());) if (/[a-z\u00df-\u00ff]/.test(n.data) && !n.parentElement.closest('.katex, code, .pg-sc') && getComputedStyle(n.parentElement).fontVariantCaps === 'small-caps') all.push(n);
      for (const n of all) {
        const parts = n.data.split(/([a-z\u00df-\u00ff]+)/).map((t, i) => (i % 2 ? Object.assign(make('pg-sc', 'span'), { textContent: t }) : t));
        n.replaceWith(...parts.filter(Boolean));
      }
    }
  }
  // ICLR's \And: tables one after another, a line of them ended where it is
  // full. TeX does not end one after a single table (nothing there stretches).
  function lineAuthors(el) {
    for (const line of el.querySelectorAll('.authors-last .hatex-authors')) {
      const kids = [...line.children], room = line.clientWidth;
      let at = line, sum = 0, count = 0;
      kids.forEach((k) => {
        const w = k.offsetWidth;
        if (count > 1 && sum + w > room) { const next = make('hatex-authors'); at.after(next); at = next; sum = count = 0; }
        if (at !== line) at.append(k);
        sum += w;
        count++;
      });
    }
  }
  // A title in a box of a set height: its white space gives, as TeX's glue.
  function boxTitle(el, page) {
    const box = page.titleBox, kids = box && [...el.children].filter(k => k.offsetHeight > 0 && !k.matches('.hatex-title-notes'));
    if (!kids || kids.length < 2) return;
    const glue = kids.slice(1).map((k, i) => box[k.matches('.hatex-mail') ? 'mail' : k.matches('.hatex-affiliations') ? 'affil' : k.matches('.hatex-addresses') && !kids[i].matches('.hatex-addresses') ? 'none' : kids[i].matches('.hatex-title') ? 'author' : 'and'] || [0, 0, 0]);
    const tall = kids.reduce((n, k) => n + k.offsetHeight, 0) + px(getComputedStyle(el).paddingTop), all = [box.top, ...glue, box.end], sum = (i) => all.reduce((n, g) => n + g[i], 0);
    const high = box.grows ? Math.max(box.high, tall + sum(0)) : box.high, free = high - tall - sum(0), k = free < 0 ? Math.max(-1, free / (sum(2) || 1)) : 0, by = free > 0 ? free / (sum(1) || 1) : 0;
    kids.forEach((e, i) => { e.style.marginBottom = 0; if (i) e.style.marginTop = glue[i - 1][0] + by * glue[i - 1][1] + k * glue[i - 1][2] + 'px'; else e.style.marginTop = k * box.top[2] + 'px'; });
    el.style.height = high + 'px';
  }
  function typeset(blocks, page, between) {
    // The figure beside these lines may have come since, and be of another height.
    blocks.forEach(b => { if (b.beside && b.classList.contains('pg-tex')) { hx.typeset.clear(b); delete b.dataset.wide; } });
    const all = blocks.flatMap(b => [...(b.matches(TEXT) ? [b] : []), ...b.querySelectorAll(TEXT)])
      .filter(e => !e.closest(NOT) && !e.matches('.pg-runin > h4') && !e.classList.contains('pg-tex') && [...e.childNodes].some(n => n.nodeType === 3 ? n.data.trim() : INLINE.test(n.nodeName)));
    const bib = [], text = [];
    all.forEach(e => (e.closest('.latex-bib') ? bib : text).push(e));
    hx.typeset.lines(text, page.tex, between);
    if (bib.length) hx.typeset.lines(bib, { ...page.tex, tolerance: 9999, emergency: 3 * page.tex.size, french: true });
    hx.typeset.fills(blocks);
  }

  // The number of columns that start here (\onecolumn, \twocolumn), or 0.
  const turnOf = (el) => (el.nodeType === 1 && +el.dataset.columns) || 0;

  // ── Undoing a layout ──
  // Takes the pages from number `from` on apart again: what was cut since is
  // whole, and what was stretched is as it was.
  function undo(st, from) {
    const save = st.saves[from] || { tails: 0, glued: 0 };
    st.watch.disconnect();
    for (const { head, tail } of st.tails.splice(save.tails).reverse()) {
      glue(head, tail);
      tail.remove();
      head.normalize();
    }
    for (const { el, side, old, how } of st.glued.splice(save.glued).reverse()) el.style.setProperty('margin-' + side, old, how);
    for (const s of st.sheets.splice(from)) {
      s.querySelectorAll('.a4-top, .a4-col').forEach(el => st.heights.delete(el));
      s.remove();
    }
    st.saves.length = from;
    // What was first looked at on these pages may now come on others.
    for (const [b, at] of st.fed) if (at >= from) st.fed.delete(b);
  }
  // A block as it was before it was put on a page. The second part of one
  // that was cut keeps what it has from the first.
  function clean(block) {
    if (block.nodeType !== 1) return;
    const all = (sel, fn) => { if (block.matches(sel)) fn(block); block.querySelectorAll(sel).forEach(fn); };
    all('.pg-top, .pg-bottom', e => { e.classList.remove('pg-top', 'pg-top-last', 'pg-bottom'); e.style.marginTop = ''; });
    all('.hatex-split-before', e => e.classList.remove('hatex-split-before', 'pg-cut'));
    if (block.matches('.hatex-split-after')) return;
    all('[data-a4-w]', e => { e.style.width = ''; e.removeAttribute('data-a4-w'); });
    all('[data-a4-zoom]', e => { e.style.zoom = e.getAttribute('data-a4-zoom'); if (e.nodeName !== 'TABLE') e.style.width = e.style.marginInline = ''; e.removeAttribute('data-a4-zoom'); });
  }
  // The whole flow as it was first rendered.
  function join(st) {
    undo(st, 0);
    st.heights.clear();
    st.fed.clear();
    st.notes.forEach(n => n.home.append(n.el));
    if (st.low) st.low.remove();
    st.flow.append(...st.blocks);
    st.blocks.forEach(clean);
  }
  function glue(a, b) {
    while (b.firstChild) {
      const n = b.firstChild, last = a.lastChild;
      if (n.nodeType === 1 && n.hasAttribute('data-a4-cont') && last && last.nodeName === n.nodeName) { glue(last, n); n.remove(); }
      else a.appendChild(n);
    }
  }
  function zoom(el, z) {
    if (!el.hasAttribute('data-a4-zoom')) el.setAttribute('data-a4-zoom', el.style.zoom);
    el.style.zoom = z.toFixed(3);
  }
  // A block made smaller as a whole: its width is held, or pictures as wide
  // as the column would stay as they are.
  function shrink(el, room) {
    const own = px(el.style.zoom), z = Math.max(0.5, Math.min(1, room) * 0.98); // a wide formula may be scaled already
    if (!own) {
      const w = el.offsetWidth;
      el.style.width = w + 'px';
      el.style.marginInline = 'auto';
    }
    zoom(el, (own || 1) * z);
  }

  // Fonts may come after the pages were set: a slow connection, or a face used
  // only here and there. The widths measured without them are wrong.
  let measured = 0;
  const loaded = () => [...(document.fonts || [])].filter(f => f.status === 'loaded' && /HaTeX|KaTeX/.test(f.family)).length;
  const late = (box) => { const st = states.get(box); return !!st && st.faces !== undefined && st.faces !== loaded(); };

  // ── Dealing the blocks out ──
  const isFloat = (n) => n.matches(FLOAT) ||
    (n.matches('.hatex-span') && n.children.length > 0 && [...n.children].every(c => c.matches(FLOAT) || !rect(c).height));
  const isSpan = (n) => n.matches('.hatex-span');
  const heightOn = (n) => rect(n).height;

  // A figure in this block changed its size: pages before the one where the
  // block was first looked at stay as they are.
  // false: it is not on a page yet.
  function touched(box, el) {
    const st = states.get(box);
    if (!st) return false;
    if ((st.unfinished && st.flow.contains(el) || st.run && (st.flow.contains(el) || st.store.contains(el))) && ![...st.fed.keys()].some(b => b.contains(el))) return false;
    const at = (n) => { for (let e = n; e && e !== st.stack; e = e.parentNode) if (st.fed.has(e)) return st.fed.get(e); return 0; };
    const from = el.matches('.a4-col, .a4-top') ? Math.min(...[...el.children].filter(c => st.fed.has(c)).map(at), st.sheets.indexOf(el.closest('.a4-sheet'))) : at(el);
    st.from = Math.min(st.from === undefined ? Infinity : st.from, Math.max(0, from));
    return true;
  }

  // Pages are made by a generator (`making`), which may rest between two
  // lots of blocks: a page full of formulas has tens of thousands of elements,
  // and laying them out at once would hold up the reader. What has been laid
  // out stays in the flow, out of sight, until it goes on.
  function paginate(box, ms, pause) {
    const st = states.get(box);
    if (!st || !st.host.isConnected || !box.clientWidth) return false;
    const { stack } = st, until = ms ? performance.now() + ms : Infinity;
    st.host.style.height = rect(st.host).height + 'px'; // the scroll position stays valid meanwhile
    stack.style.transform = 'none';
    st.bench.classList.add('ready');
    // New ones have come. With others still on their way, all are used at once.
    const faces = loaded(), anew = st.faces !== undefined && st.faces !== faces && document.fonts.status !== 'loading';
    if (anew || st.from !== undefined) halt(st);
    if (anew || st.faces === undefined) st.faces = faces;
    if (faces !== measured) hx.typeset.forget();
    measured = faces;
    const run = st.run || { make: making(st, anew) };
    st.run = null;
    run.until = until;
    st.clock = run;
    let step;
    do step = run.make.next(); while (!step.done && !(pause && performance.now() > until));
    if (!step.done) { st.run = run; run.rest(); }
    box.setAttribute('data-hatex-pages', ''); // HaTeX.layout leaves them alone
    fit(box);
    if (step.done) st.heights.forEach((h, el) => st.watch.observe(el));
    return true;
  }
  // Something else happens before a page is done: it is taken apart again,
  // and set from its start later.
  function halt(st) {
    if (!st.run) return;
    const at = st.sheets.length - 1, saved = st.saves[at];
    st.run = null;
    undo(st, at);
    st.saves[at] = saved;
    [...saved.rest, ...saved.waiting, ...saved.waitingWide].forEach(clean);
    st.flow.replaceChildren(...saved.waiting, ...saved.waitingWide, ...saved.rest);
    st.flow.hidden = true;
    st.store.replaceChildren();
    st.unfinished = true;
    st.from = Math.min(st.from === undefined ? Infinity : st.from, at);
  }
  function* making(st, anew) {
    const { stack, flow, page } = st;

    // Only from the page on that something changed on, if that is known.
    const first = anew || !st.from || !st.saves[st.from] ? 0 : st.from, saved = first ? st.saves[first] : null;
    const on = st.unfinished && first === st.sheets.length; // just going on
    st.from = undefined;
    st.unfinished = false;
    if (saved) { undo(st, first); if (!on) [...saved.rest, ...saved.waiting, ...saved.waitingWide].forEach(clean); } else join(st);
    if (anew) resetLines(st);
    stack.append(st.bench, st.store);
    flow.hidden = false;

    // ── What the page builder knows between two pages ──
    let two = saved ? saved.two : st.two;
    // Only the next page or two is laid out at a time: each cut moves what
    // follows it, and measuring a long paper anew for every column is slow.
    const rest = saved ? [...saved.rest] : [...flow.children];
    const waiting = saved ? [...saved.waiting] : [], waitingWide = saved ? [...saved.waitingWide] : []; // floats on their way to a column, to a page top
    st.store.replaceChildren(...rest); // in the document, for the figures that come
    flow.replaceChildren();
    const noteOf = saved ? new Map(saved.noteOf) : new Map(); // the notes still to come, by the id of their reference
    let carried = saved ? [...saved.carried] : [];            // those that found no room in their column
    let number = saved ? saved.number : 0, digits = saved ? saved.digits : 'arabic';
    let turn = saved ? saved.turn : 0;
    const turns = saved ? new Map(saved.turns) : new Map();   // the order in which floats began to wait
    let clear = saved ? saved.clear : false;                  // after \clearpage the waiting floats come first, on pages of their own
    const save = () => {
      st.saves[st.sheets.length] = {
        rest: [...flow.children, ...rest], waiting: [...waiting], waitingWide: [...waitingWide], noteOf: new Map(noteOf), carried: [...carried],
        number, digits, turn, turns: new Map(turns), clear, two, tails: st.tails.length, glued: st.glued.length,
      };
    };
    const textLeft = () => !!flow.firstElementChild || rest.length > 0;
    flow.classList.toggle('two', two);
    if (saved && waiting.length + waitingWide.length) { // these are not laid out again
      flow.append(...waiting, ...waitingWide);
      fitTables([...flow.children]);
      flow.replaceChildren();
    }

    let sheet, room, full;
    const newSheet = () => {
      sheet = make(`a4-sheet${two ? ' two' : ''}`, 'section');
      sheet.innerHTML = '<div class="a4-head"></div><div class="a4-body"><div class="a4-top"></div><div class="a4-cols"></div></div><div class="a4-num"></div>';
      sheet.number = ++number;
      sheet.digits = digits;
      stack.insertBefore(sheet, st.bench);
      st.sheets.push(sheet);
      full = room = sheet.querySelector('.a4-body').clientHeight;
    };
    // \pagenumbering and \setcounter{page}: of this page and the next ones.
    const renumber = (node) => { sheet.number = number = +node.dataset.page; if (node.dataset.style) digits = node.dataset.style; sheet.digits = digits; node.remove(); };

    // Lays out the next blocks, up to where the number of columns changes.
    // A few at a time, by the number of their elements.
    const LOT = 1500, weigh = (b) => b.getElementsByTagName('*').length;
    function* feed() {
      const goal = rect(flow).top + 1.3 * (full || page.height);
      let took = false;
      while (rest.length && (!took || rect(flow.lastElementChild).bottom < goal)) {
        took = true;
        let n = rest.slice(0, 6).findIndex(turnOf);
        if (n === 0) { if (!flow.firstElementChild) flow.append(rest.shift()); break; }
        if (n < 0) n = 6;
        // A very long block comes in parts, as if it were cut there already.
        for (let k = 0, sum = 0; k < Math.min(n, rest.length); k++) {
          const tail = hx.cuts.chop(rest[k], 8, LOT);
          if (tail) { st.tails.push({ head: rest[k], tail }); rest.splice(k + 1, 0, tail); n = k + 1; }
          if ((sum += weigh(rest[k])) > LOT) n = k + 1;
        }
        const more = rest.splice(0, n);
        flow.append(...more);
        const at = Math.max(0, st.sheets.length - 1);
        more.forEach(b => { if (!st.fed.has(b)) st.fed.set(b, at); });
        yield* setLot(more);
        yield;
      }
    }
    // Everything in new blocks that depends on the width: tables, formulas, lines.
    function* setLot(more) {
      hangHeadings(more);
      smallCaps(more);
      fitTables(more);
      const maths = more.flatMap(b => [...(b.matches('.katex-display') ? [b] : []), ...b.querySelectorAll('.katex-display')]).filter(d => !d.matches('.pg-still'));
      const fresh = maths.filter(d => !st.fitted.has(d));
      if (!st.whole && fresh.length) hx.fitDisplays(fresh, true);
      if (fresh.some(d => d.style.zoom && weigh(d) > 2 * LOT)) yield; // it is laid out once more now
      // Measured once, before the lines are set: what comes after must not make
      // the browser look into the formulas again.
      let rows = [];
      typeset(more, page, () => { if (page.tex.rows !== undefined) rows = fresh.map(d => [d, hx.cuts.rowsIn(d)]).filter(([, how]) => how); freeze(maths); });
      more.forEach(b => { const was = b.previousElementSibling, title = b.matches('.hatex-titleblock') ? b : was && was.matches('.with-abstract') ? was : null; if (b.matches('.hatex-titleblock')) { lineAuthors(b); boxTitle(b, page); } if (title) underTitle(title, page); });
      const parts = rows.flatMap(([d, how]) => hx.cuts.divide(d, how));
      [...fresh, ...parts].forEach(d => st.fitted.add(d));
    }

    // The notes, measured in a column of their own.
    const NOTES = measureNotes(st);
    if (!saved) {
      st.notes.forEach(n => n.el.remove()); // out of the title they came with
      st.notes.forEach(n => { if (n.ref) noteOf.set(n.ref, n); });
      // Those of the title, and any that nothing on the pages refers to.
      const held = new Set(rest.flatMap(b => [...b.querySelectorAll('[id*="-fnref"]')]).map(e => e.id));
      carried = st.notes.filter(n => !n.ref || !held.has(n.ref));
    }
    const refsIn = (el) => (noteOf.size ? [...(el.matches('[id*="-fnref"]') ? [el] : []), ...el.querySelectorAll('[id*="-fnref"]')].filter(e => noteOf.has(e.id)) : []);
    const notesIn = (el) => refsIn(el).map(e => noteOf.get(e.id));

    // ── LaTeX's rules for floats ──
    // Figures and tables that wait keep their order among their own kind;
    // rules: [\topfraction, \bottomfraction, \textfraction, \floatpagefraction,
    // \dbltopfraction, topnumber, totalnumber, dbltopnumber, bottomnumber].
    const rules = page.floats || [0.7, 0.3, 0.2, 0.5, 0.7, 2, 3, 2, 1], FPSEP = 8 * 96 / 72.27;
    const inner = (el) => (el.matches(FLOAT) ? el : el.querySelector(FLOAT) || el);
    const placeOf = (el) => { const p = inner(el).dataset.place || 'tbp'; return /[tbpH]/.test(p) ? p : p + 't'; };
    const kindOf = (el) => (/latex-float-(\w+)/.exec(inner(el).className) || [0, 'other'])[1];
    const wait = (list, el) => { turns.set(el, turn++); list.push(el); el.remove(); };
    const overtakes = (el, others) => others.some(o => kindOf(o) === kindOf(el) && !(turns.get(o) > (turns.has(el) ? turns.get(el) : Infinity)));
    const out = (list, got) => got.forEach(el => list.splice(list.indexOf(el), 1));
    // \@tryfcolumn: which of them make a page or a column of floats alone.
    // flush: at a \clearpage and at the end, whatever is left does.
    const alone = (list, others, tall, flush) => {
      const can = (el) => (flush || /p/.test(placeOf(el))) && !overtakes(el, others), h = (el) => Math.min(tall, heightOn(el));
      for (let i = 0; i < list.length; i++) {
        if (!can(list[i]) || list.slice(0, i).some(o => kindOf(o) === kindOf(list[i]))) continue;
        const got = [list[i]], failed = new Set();
        let sum = h(list[i]);
        for (const el of list.slice(i + 1)) {
          if (!failed.has(kindOf(el)) && can(el) && sum + FPSEP + h(el) <= tall + 0.5) { got.push(el); sum += FPSEP + h(el); } else failed.add(kindOf(el));
        }
        if (flush || sum > rules[3] * tall) return got;
      }
      return [];
    };
    // \@addtonextcol, \@addtodblcol: which go to the top, with text below.
    const onTop = (list, others, tall, fraction, most) => {
      const got = [], failed = new Set();
      let left = fraction * tall;
      for (const el of list) {
        const h = heightOn(el), has = left + (/!/.test(placeOf(el)) ? tall * (1 - fraction) : 0);
        if (failed.has(kindOf(el)) || overtakes(el, others) || !/[th]/.test(placeOf(el)) || got.length >= most || h > has) { failed.add(kindOf(el)); continue; }
        got.push(el);
        left -= h + page.floatGap;
      }
      return got;
    };

    // ── The top of a page ──
    // The wide floats that waited.
    const placeWide = (flush) => {
      if (!waitingWide.length) return;
      const top = sheet.querySelector('.a4-top'), some = waitingWide.slice(0, 16);
      top.append(...some);
      let got = alone(some, waiting, full, flush);
      const only = got.length > 0;
      if (!only) got = onTop(some, waiting, full, rules[4], rules[7]);
      some.forEach(el => { if (!got.includes(el)) el.remove(); });
      out(waitingWide, got);
      if (only) {
        if (got.length === 1 && heightOn(got[0]) > most()) shrink(got[0], most() / heightOn(got[0]));
        top.classList.add('pg-fp');
        top.style.height = full + 'px';
      }
      room = full - top.offsetHeight;
    };
    // LaTeX lets a float that is too tall stick out; only what would leave the
    // sheet is made smaller.
    const most = () => Math.max(full, Math.min(full * 1.12, page.height - page.top - 12));
    // Into the top of this sheet, across it. false: no room left there.
    const across = (el) => {
      const top = sheet.querySelector('.a4-top');
      top.append(el);
      if (top.offsetHeight > full && top.children.length > 1) { flow.prepend(el); return false; }
      if (top.offsetHeight > most()) shrink(el, most() / top.offsetHeight);
      room = Math.max(0, full - top.offsetHeight);
      return true;
    };
    // The title of the paper, and one that starts a page further on. A figure*
    // after it goes to the next page, as LaTeX's \@addtocurcol has it; one that
    // \@maketitle prints itself ([!H!], tex.js) stays.
    const placeTitles = function* () {
      const head = (el) => (turnOf(el) ? false : el.matches('.latex-break') ? el.dataset.break === 'number' || (!clear && !waiting.length) : st.sheets.length === 1 ? (isSpan(el) && !(isFloat(el) && placeOf(el) !== '!H!' && sheet.querySelector('.a4-top .hatex-titleblock'))) || !heightOn(el) : isSpan(el) && !isFloat(el) && !clear);
      while (flow.firstElementChild && head(flow.firstElementChild) && !waitingWide.length) {
        const el = flow.firstElementChild;
        if (el.matches('.latex-break')) { if (el.dataset.break === 'number') renumber(el); else el.remove(); if (rest.length) yield* feed(); continue; }
        if (!across(el)) break;
        if (!flow.firstElementChild && rest.length) yield* feed();
      }
    };

    // ── One column ──
    // c: { col, all: its height, room: that without what stands at its foot,
    //   notes, noteRoom, tops, bottoms, mids: floats in it, here: how many,
    //   used: what its top floats take, taken: the blocks chosen from the flow,
    //   noted: the notes these brought, limit: how far down they may reach,
    //   more: the text goes on after this column, open: so does this page }
    const addNote = (c, n) => { c.noteRoom += n.h + (c.notes.length ? 0 : NOTES); c.notes.push(n); };
    const openColumn = (col) => {
      const c = { col, all: room, low: null, notes: [], noteRoom: 0, tops: [], bottoms: [], mids: [], here: 0, only: false, used: 0, taken: [], noted: 0, limit: 0, open: true, ended: false };
      if (st.low && st.sheets.length === 1 && !col.previousElementSibling) { // the notice of the conference
        const low = c.low = make('a4-notes latex-footnotes a4-low'), { extra } = page.running.low;
        low.append(st.low);
        col.append(low);
        typeset([st.low], page);
        const h = low.offsetHeight;
        low.style.top = c.all + extra - h + 'px';
        c.all -= Math.max(0, h + page.floatLow - extra);
        low.remove();
      }
      const left = carried;
      carried = [];
      left.forEach(n => { if (!c.notes.length || c.noteRoom + n.h < full * 0.5) addNote(c, n); else carried.push(n); });
      c.room = c.all - c.noteRoom;
      return c;
    };
    const topped = (c) => c.tops.forEach((t, i) => { t.classList.add('pg-top'); t.classList.toggle('pg-top-last', i === c.tops.length - 1); });
    // The floats that waited for a column.
    const placeWaiting = (c, flush) => {
      const { col } = c, some = waiting.slice(0, 12);
      some.forEach(el => el.classList.add('pg-top'));
      col.append(...some);
      const head = some[0], h = heightOn(head);
      let got = [];
      if (h > c.room && c.room > full * 0.7 && !overtakes(head, waitingWide)) {
        // Longer than the column: a long table goes on in the next one.
        some.slice(1).forEach(el => el.remove());
        const tail = h > c.room / 0.7 && split(head, rect(col).top + c.room, 'open');
        got = [head];
        out(waiting, got);
        if (tail) { cutInTwo(head, tail); turns.set(tail, -1); waiting.unshift(tail); } else shrink(head, c.room / h);
        c.only = true;
      } else {
        got = alone(some, waitingWide, c.room, flush);
        c.only = got.length > 0;
        if (!c.only) got = onTop(some, waitingWide, c.room, rules[0], rules[5]);
        out(waiting, got);
        if (c.only) { col.classList.add('pg-fp'); col.style.height = c.room + 'px'; }
      }
      some.forEach(el => { if (!got.includes(el)) { el.remove(); el.classList.remove('pg-top', 'pg-top-last'); } });
      c.tops.push(...got);
      if (!c.only) topped(c);
    };
    const cutInTwo = (head, tail) => { st.tails.push({ head, tail }); st.fed.set(tail, st.fed.get(head) || 0); };
    const setLimit = (c) => {
      const el = flow.firstElementChild;
      if (el) c.limit = rect(el).top + c.room - c.noted - c.used - (c.used ? px(getComputedStyle(el).marginTop) : 0);
    };
    // What the notes of a block leave of the column: down to where it may
    // reach, and the notes that then belong to this column.
    const withNotes = (c, el) => {
      const got = [];
      let end = c.limit, extra = 0;
      for (const ref of refsIn(el)) {
        const n = noteOf.get(ref.id), at = rect(ref.parentNode && !rect(ref).height ? ref.parentNode : ref), h = n.h + (c.notes.length + got.length ? 0 : NOTES);
        if (at.bottom <= c.limit - extra - h) { extra += h; end = c.limit - extra; got.push(n); } else if (n.h < full * 0.5) {
          // Its line goes to the next column, unless the note is all there is.
          end = Math.min(end, at.top + 2);
          break;
        }
      }
      return { end, got };
    };
    const settle = (c, got) => got.forEach(n => { noteOf.delete(n.ref); addNote(c, n); const h = n.h + (c.notes.length === 1 ? NOTES : 0); c.limit -= h; c.noted += h; });

    // LaTeX's order for a float: here, the top, the foot of this column, the
    // next one.
    const placeFloat = (c, node, own, fits, next) => {
      const h = heightOn(node), place = placeOf(node), bang = /!/.test(place), before = c.taken.filter(heightOn).pop();
      const text = before ? rect(before).bottom - rect(flow.firstElementChild).top : 0, kind = kindOf(node);
      // \@addtocurcol: the column holds the text so far, or at least
      // \textfraction of text and the floats that stand in it.
      const least = (bang ? 0 : rules[2] * c.all) + c.mids.reduce((n, m) => n + heightOn(m), 0), has = c.room - c.used - Math.max(c.noted + text, least);
      const free = !overtakes(node, [...waiting, ...waitingWide]) && h < has && (bang || c.tops.length + c.bottoms.length + c.here < rules[6]);
      const low = c.bottoms.some(b => kindOf(b) === kind);
      const sum = c.tops.reduce((n, t) => n + heightOn(t) + page.floatGap, 0);
      if (free && !low && /h/i.test(place) && fits && (before || !next)) {
        c.here++;
        c.mids.push(node);
        c.taken.push(node);
        settle(c, own.got);
      } else if (free && /t/.test(place) && (bang || (c.tops.length < rules[5] && sum + h <= rules[0] * c.all)) && h + (c.tops.length ? page.floatGap : page.floatText) <= has && !low && !c.mids.some(m => kindOf(m) === kind)) {
        settle(c, own.got);
        c.tops.push(node);
        c.col.append(node);
        topped(c);
        c.used = c.col.offsetHeight;
        if (next) setLimit(c);
      } else if (free && /b/.test(place) && (bang || (c.bottoms.length < rules[8] && h <= rules[1] * c.all)) && h + (c.bottoms.length ? page.floatGap : page.floatLow) <= has) {
        settle(c, own.got);
        c.bottoms.push(node);
        node.remove();
        c.room -= h + (c.bottoms.length > 1 ? page.floatGap : page.floatLow);
        if (next) setLimit(c);
      } else {
        wait(waiting, node);
        if (next) setLimit(c);
      }
    };

    // The page builder: of the lines near the end, the one that needs the least
    // stretching or shrinking of the white space above it, or none of this
    // block. Returns { cut }: 'before' for none, null for all of it.
    const bestEnd = (c, node, own) => {
      const text = c.taken.filter(t => !c.tops.includes(t) && !c.bottoms.includes(t)), top = rect(node).top, bottom = rect(node).bottom;
      const above = glueIn([...text, node], page).filter(g => g.el !== node.nextElementSibling && rect(g.el).top <= own.end), topped_ = c.tops.length || c.used;
      const S = above.reduce((s, g) => s + g.st, 0) + (topped_ ? 2.7 : 0) + (c.notes.length ? 5.3 : 0), K = above.reduce((s, g) => s + g.sh, 0) + (topped_ ? 5.3 : 0) + (c.notes.length ? 2.7 : 0);
      const bad = (y) => (y <= own.end + 0.5 ? badness(own.end - y, S) : y - own.end > K ? Infinity : badness(y - own.end, K));
      const hi = own.end + (own.got.length === refsIn(node).length ? K : 0), found = hx.cuts.near(node, hi, page.tex.lineHeight, page.tex).filter(x => x.y > top + 4 && x.cost < 10000);
      if (bottom <= hi) found.unshift({ cut: null, y: bottom, cost: 0 });
      const last = text.filter(heightOn).pop();
      if (last && !last.matches(HEADING)) found.push({ cut: 'before', y: rect(last).bottom, cost: node.matches(HEADING) ? -300 : 0 });
      let best = null;
      for (const x of found) { x.total = bad(x.y) + x.cost; if (!best || x.total < best.total) best = x; }
      return best && best.total < Infinity ? best : { cut: 'before' };
    };
    // A block that goes past the end of the column: cut, moved on, or, if it
    // is longer than a page, made to fit.
    const endInside = (c, node, own) => {
      const { top, height } = rect(node), notesOf = () => settle(c, notesIn(node));
      const empty = !c.taken.some(t => heightOn(t) && !t.matches(HEADING)) && !c.used; // headings alone don't fill a column
      // A long table is cut between rows; a short one is moved.
      const whole = node.matches(FLOAT) || (node.matches('.latex-box.whole') && height < full) || (node.matches('.latex-table-wrap, .latex-center') && height < full * 0.6);
      let tail = null;
      if (!whole && !node.matches('.hatex-span')) {
        const best = bestEnd(c, node, own);
        if (!best.cut) { settle(c, own.got); c.taken.push(node); return; }
        if (best.cut !== 'before') tail = split(node, own.end, true, best.cut);
      }
      // Nothing fits under a wide figure: leave the rest of this sheet.
      if (!tail && empty && c.all < full * 0.7) return;
      // Longer than a page: a listing or a table goes on over the next.
      if (!tail && empty) tail = split(node, own.end > top + 15 ? own.end : c.limit, isFloat(node) ? 'open' : true);
      // One formula or picture in it is longer than the page: only that shrinks.
      if (!tail && empty && !isFloat(node)) {
        const big = (hx.cuts.findCut(node, c.limit, true) || {}).node, b = big && big !== node && big.nodeType === 1 && rect(big);
        if (b && b.bottom > c.limit && b.height > full * 0.5) {
          shrink(big, (c.limit - b.top) / b.height);
          tail = rect(node).bottom > c.limit && split(node, c.limit, true);
          if (!tail) { c.taken.push(node); notesOf(); return; }
        }
      }
      if (tail) cutInTwo(node, tail);
      else if (empty) shrink(node, (c.limit - top) / height);
      else return;
      c.taken.push(node);
      notesOf();
    };
    // \newpage ends the column, \clearpage the page, unless that is empty.
    // Returns true if the column ends here.
    const atBreak = (c, node) => {
      if (node.dataset.break === 'number') { renumber(node); return false; }
      const whole = node.dataset.break === 'page', text = c.taken.some(heightOn), turns = turnOf(node);
      if (!turns) node.remove();
      if (turns || (whole && (text || c.used || c.col.previousElementSibling || sheet.querySelector('.a4-top').offsetHeight))) { clear = true; c.open = false; return true; }
      if (!whole && text) { c.ended = true; return true; }
      return false;
    };

    // Takes blocks from the flow until the column is full. What is left over
    // stays in the flow.
    const takeText = function* (c) {
      let node = flow.firstElementChild;
      if (node) setLimit(c);
      while (node) {
        if (!node.nextElementSibling && rest.length) yield* feed();
        const next = node.nextElementSibling;
        if (node.matches('.latex-break')) {
          if (atBreak(c, node)) break;
        } else {
          const r = rect(node), float = isFloat(node) && !/H/.test(placeOf(node)) && !node.matches('.latex-wrap');
          const own = withNotes(c, node), fits = r.height === 0 || r.bottom <= own.end ||
            (r.bottom <= own.end + 6 && node.nodeName === 'P' && !hx.cuts.findCut(node, own.end, true)); // its last line fits, only the line's leading does not
          if (two && isSpan(node)) {
            if (!float) { c.open = false; break; }
            wait(waitingWide, node);
          } else if (float && r.height) placeFloat(c, node, own, fits, next);
          else if (fits) { settle(c, own.got); c.taken.push(node); } else { endInside(c, node, own); break; }
        }
        if (next && !c.taken.length) setLimit(c); // what was first is gone
        node = next;
      }
      // The text ends here, or its columns do.
      if (!node && rest.length && turnOf(rest[0])) { clear = true; c.open = false; }
      c.more = !!node || rest.length > 0;
    };

    // Puts everything in its place: the text, the floats at the foot, the notes.
    const closeColumn = (c) => {
      const { col, tops, bottoms } = c, text = c.taken.filter(t => !tops.includes(t) && !bottoms.includes(t));
      if (c.more && c.open && !c.ended) { // a heading does not end a column
        let k = text.length;
        while (k > 0 && (text[k - 1].matches(HEADING) || !heightOn(text[k - 1]))) k--;
        if (k > 0 || c.used || tops.length) text.length = k;
      }
      bottoms.forEach(b => b.classList.add('pg-bottom'));
      col.append(...text);
      let base = c.all;
      if (c.notes.length) {
        const foot = make('a4-notes latex-footnotes');
        foot.append(...c.notes.map(n => n.el));
        col.append(foot);
        foot.style.top = Math.max(0, base -= foot.offsetHeight) + 'px';
        base -= 12;
      }
      if (bottoms.length) {
        col.append(...bottoms);
        const push = base - col.offsetHeight;
        if (push > 0) bottoms[0].style.setProperty('margin-top', px(getComputedStyle(bottoms[0]).marginTop) + push + 'px', 'important');
      } else flush(c, text, base);
      if (c.low) col.append(c.low);
    };
    // \flushbottom: the white space gives until the last line stands at the
    // foot. A column that ends with the text, or at a \clearpage, stays.
    const flush = (c, text, base) => {
      const last = text[text.length - 1];
      if (!last || !heightOn(last)) return;
      const gap = base - (rect(last).bottom - rect(c.col).top), glue = glueIn(text, page), more = (c.more || flow.firstElementChild) && c.open && !c.ended;
      if (c.tops.length) glue.push({ el: c.tops[c.tops.length - 1], side: 'bottom', st: 2 * 1.33, sh: 4 * 1.33 });
      if (!(gap < -0.3 || (more && page.tex.flush && gap > 0.3))) return;
      const give = (g) => (gap > 0 ? g.st : g.sh), sum = glue.reduce((s, g) => s + give(g), 0), ratio = sum > 0 ? Math.max(gap / sum, -1) : 0;
      if (!ratio) return;
      const set = glue.filter(g => g.el && give(g)).map(g => {
        const prop = 'margin-' + g.side;
        st.glued.push({ el: g.el, side: g.side, old: g.el.style.getPropertyValue(prop), how: g.el.style.getPropertyPriority(prop) });
        return [g.el, prop, px(getComputedStyle(g.el)[g.side === 'top' ? 'marginTop' : 'marginBottom']) + ratio * give(g)];
      });
      for (const [el, prop, by] of set) el.style.setProperty(prop, by.toFixed(2) + 'px', 'important');
    };
    // Fills one column. Returns false when the rest of the page stays empty.
    const fill = function* (col, floatsOnly) {
      yield* feed();
      const c = openColumn(col);
      if (waiting.length) placeWaiting(c, floatsOnly || !textLeft());
      c.used = col.offsetHeight;
      if (floatsOnly || c.only) c.more = textLeft();
      else yield* takeText(c);
      closeColumn(c);
      return c.open;
    };

    // ── Page after page ──
    let last = -1, settled = first;
    // At rest in the middle of a page: those before it are done.
    st.clock.rest = () => {
      st.store.append(...[...waiting, ...waitingWide, ...rest].filter(b => !b.isConnected));
      sheet.classList.add('a4-part');
      if (st.sheets.length - 1 <= settled) return;
      print(st);
      settleSheets(st, settled, full, st.sheets.length - 1);
      settled = st.sheets.length - 1;
    };
    while (textLeft() || waiting.length || waitingWide.length || carried.length) {
      save();
      if (st.sheets.length > first && performance.now() > st.clock.until) { st.unfinished = true; break; }
      const left = carried.length * 1e-3 + rest.length + flow.childElementCount + waiting.length + waitingWide.length + st.tails.length * 1e4;
      newSheet();
      if (left === last || st.sheets.length > 1500) { // cannot happen; but never loop, and never lose anything
        sheet.querySelector('.a4-top').append(...waitingWide.splice(0), ...waiting.splice(0), ...flow.children, ...rest.splice(0));
        break;
      }
      last = left;
      yield* feed();
      const front = () => flow.firstElementChild, waits = waiting.length + waitingWide.length > 0;
      const floats = waits && (clear || !!(front() && turnOf(front())));
      clear = floats;
      // A break at the start of a page ends nothing; \onecolumn sets this one.
      while (!waits && front() && front().matches('.latex-break')) {
        const el = front(), turns = turnOf(el);
        if (el.dataset.break === 'number') renumber(el); else el.remove();
        if (turns) { two = turns === 2; for (const e of [sheet, flow]) e.classList.toggle('two', two); }
        if (rest.length) yield* feed();
      }
      if (!textLeft() && !waits && !carried.length && st.sheets.length > 1) { st.sheets.pop().remove(); break; }
      placeWide(floats || !textLeft());
      if (two) yield* placeTitles();
      sheet.querySelectorAll('.a4-top [id*="-fnref"]').forEach(e => { const n = noteOf.get(e.id); if (n) { carried.push(n); noteOf.delete(e.id); } });
      if (room < 60) continue;
      const cols = sheet.querySelector('.a4-cols');
      for (let k = 0, open = true; k < (two ? 2 : 1); k++) {
        const col = make('a4-col');
        cols.append(col);
        if (open) open = yield* fill(col, floats);
      }
    }
    if (!st.sheets.length) newSheet();
    flow.hidden = true;
    if (st.unfinished) { flow.append(...waiting, ...waitingWide, ...rest); st.from = st.sheets.length; }
    st.sheets.forEach(s => s.classList.remove('a4-part'));
    st.store.replaceChildren();
    // The ACM reference says how many pages there are.
    if (!st.unfinished) st.sheets[0].querySelectorAll('[data-pages]').forEach(e => { e.textContent = `${st.sheets.length}\u00a0page${st.sheets.length === 1 ? '' : 's'}`; });
    if (!st.unfinished) numberContents(st);
    print(st);
    settleSheets(st, settled, full);
  }

  // The list of contents says on which page each heading came to stand.
  function numberContents(st) {
    const entries = st.sheets.flatMap(s => [...s.querySelectorAll('[data-page-of]')]);
    if (!entries.length) return;
    const on = new Map();
    st.sheets.forEach((s, i) => s.querySelectorAll('[id]').forEach(e => { if (!on.has(e.id)) on.set(e.id, i + 1); }));
    entries.forEach(e => { e.textContent = on.get(e.dataset.pageOf) || ''; });
  }

  // Once measured, a formula keeps its size and the browser leaves out what is
  // in it: a proof with a hundred of them moves on from page to page, and
  // would be laid out again on each. `thaw` shows them.
  function freeze(maths) {
    maths.map(d => { const cs = getComputedStyle(d); return [d, `${cs.width} ${cs.height}`]; })
      .forEach(([d, size]) => { d.classList.add('pg-still'); d.style.containIntrinsicSize = size; d.style.contentVisibility = 'hidden'; });
  }
  function thaw(root) {
    root.querySelectorAll('.pg-still').forEach(d => { d.classList.remove('pg-still'); d.style.containIntrinsicSize = d.style.contentVisibility = ''; });
  }
  // Fonts have come: every line is set again.
  function resetLines(st) {
    thaw(st.flow);
    hx.cuts.unrow(st.flow);
    st.fitted = new WeakSet();
    for (const part of [st.flow, ...st.notes.map(n => n.el), ...(st.low ? [st.low] : [])]) {
      for (const e of [part, ...part.querySelectorAll('.pg-tex')]) if (e.classList.contains('pg-tex')) { hx.typeset.clear(e); delete e.dataset.wide; }
      part.querySelectorAll(HEADING).forEach(h => { if (h.firstElementChild?.matches('.latex-secnum')) h.style.paddingLeft = h.style.textIndent = ''; });
    }
  }
  // The lines of a numbered heading hang behind its number.
  function hangHeadings(blocks) {
    blocks.filter(b => b.matches(HEADING) && b.firstElementChild?.matches('.latex-secnum') && !b.style.textIndent && getComputedStyle(b).textAlign !== 'center')
      .map(b => [b, rect(b.firstElementChild).width + px(getComputedStyle(b.firstElementChild).marginRight)])
      .forEach(([b, w]) => { b.style.paddingLeft = w + 'px'; b.style.textIndent = -w + 'px'; });
    // jmlr2e sets a caption longer than its line as a list, beside its label.
    blocks.flatMap(b => [...b.querySelectorAll('figcaption')]).filter(c => !c.classList.contains('hang') && c.closest('.captions-list') && c.firstElementChild?.matches('.latex-cap-label') && c.offsetHeight > 1.6 * px(getComputedStyle(c).lineHeight))
      .map(c => [c, rect(c.firstElementChild).width + 5 * 96 / 72.27])
      .forEach(([c, w]) => { c.classList.add('hang'); c.style.paddingLeft = w.toFixed(2) + 'px'; c.style.textIndent = -w.toFixed(2) + 'px'; });
  }
  function fitTables(blocks) {
    const all = (sel) => blocks.flatMap(b => [...(b.matches(sel) ? [b] : []), ...b.querySelectorAll(sel)]);
    // Paper has no scrollbars: a table wider than its column is scaled.
    all('.latex-table-wrap').filter(t => !t.closest('.latex-fit') && t.firstElementChild)
      .map(t => [t.firstElementChild, t.clientWidth / t.scrollWidth]).filter(([, z]) => z > 0 && z < 0.995)
      .forEach(([t, z]) => zoom(t, Math.max(0.3, z - 0.004)));
    // \resizebox and \scalebox make a table larger as well as smaller.
    all('.latex-fit').filter(f => f.firstElementChild).map(f => {
      const inner = f.firstElementChild, table = inner.querySelector('table');
      inner.style.zoom = '';
      const has = f.clientWidth, need = table && !(f.scrollWidth > has + 1) ? rect(table).width / rect(f).width * has : f.scrollWidth;
      const { scale, width, most, wide, high } = f.dataset;
      const z = scale ? Math.min(+scale, has / need) : !table ? Math.min(1, has / need) : width ? width * has / need : wide ? wide / need : high ? high / (table.offsetHeight || 1) : Math.min(1, (most || 1) * has / need);
      return [inner, Math.max(0.25, Math.min(4, z)) - 0.003];
    }).filter(([, z]) => Math.abs(z - 1) > 0.005).forEach(([t, z]) => { t.style.zoom = z.toFixed(3); });
  }
  // Sets the notes and measures them, once. Returns what the line above them
  // and the white around it take.
  function measureNotes(st) {
    if (!st.notes.length) return 0;
    if (st.noteSpace && st.notes.every(n => n.faces === st.faces)) return st.noteSpace;
    for (const wide of [false, true]) {
      const some = st.notes.filter(n => n.wide === wide);
      if (!some.length) continue;
      const list = make('a4-notes latex-footnotes'), col = make('a4-col');
      list.style.position = 'static';
      if (wide) col.style.width = 'var(--a4-tw)';
      list.append(...some.map(n => n.el));
      col.append(list);
      st.stack.append(col);
      typeset(some.map(n => n.el), st.page);
      st.noteSpace = rect(some[0].el).top - rect(col).top + 12;
      some.forEach(n => { n.h = heightOn(n.el); n.faces = st.faces; });
      col.remove();
    }
    return st.noteSpace;
  }
  // Remembers how tall everything is, to notice when something changes.
  function settleSheets(st, from, full, to) {
    const size = (s) => [...s.querySelectorAll('.a4-top, .a4-col')].map(el => [el, el.offsetHeight]);
    st.sheets.slice(from, to).map(s => [s, size(s)]).forEach(([s, all]) => {
      let top = 0, most = 0;
      for (const [el, h] of all) {
        st.heights.set(el, h);
        if (el.classList.contains('a4-top')) top = h; else most = Math.max(most, h);
      }
      // Something that could neither be cut nor made small enough: rather a
      // longer sheet than lost lines. (A few pixels go into the margin.)
      if (top + most > full + 28) s.querySelector('.a4-body').style.height = top + most + 'px';
      thaw(s);
      // Out of view a page is not laid out at all, unless a drawing on it may
      // still change its size.
      s.classList.toggle('a4-far', !st.whole);
    });
  }

  // The running heads and the page numbers, as the class prints them.
  const roman = (n) => [[1000, 'm'], [900, 'cm'], [500, 'd'], [400, 'cd'], [100, 'c'], [90, 'xc'], [50, 'l'], [40, 'xl'], [10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i']].reduce((s, [v, t]) => { while (n >= v) { s += t; n -= v; } return s; }, '');
  const DIGITS = { roman, Roman: (n) => roman(n).toUpperCase(), alph: (n) => String.fromCharCode(96 + n), Alph: (n) => String.fromCharCode(64 + n), gobble: () => '' };
  function print(st) {
    const { page } = st, run = page.running;
    if (!run) { st.sheets.forEach(s => { s.querySelector('.a4-num').textContent = page.numbered ? s.number : ''; }); return; }
    const marks = ['', ''];
    st.sheets.forEach((s, i) => {
      const side = i === 0 ? run.first : s.number % 2 ? run.odd : run.even, head = s.querySelector('.a4-head'), foot = s.querySelector('.a4-num');
      // \\leftmark is the last section on a page, \\rightmark its first subsection.
      const heads = [...s.querySelectorAll('.a4-body h2, .a4-body h3')];
      const text = (h) => { const c = h.cloneNode(true); c.querySelectorAll('.latex-secnum, .katex-mathml, br').forEach(e => e.remove()); const n = h.querySelector('.latex-secnum'); return `${n ? n.textContent.trim() + '\u2002' : ''}${c.textContent.trim()}`; };
      let sub = null;
      heads.forEach(h => { if (h.nodeName === 'H2') { marks[0] = text(h); if (sub === null) marks[1] = ''; } else if (sub === null) marks[1] = sub = text(h); else sub = text(h); });
      const put = (box, cells) => {
        box.replaceChildren(...(cells.some(Boolean) ? cells.map(html => { const c = make('', 'span'); c.innerHTML = html; return c; }) : []));
        box.classList.toggle('mid', !!cells[1]);
        box.querySelectorAll('[data-page]').forEach(e => e.replaceWith((DIGITS[s.digits] || String)(s.number)));
        box.querySelectorAll('[data-mark]').forEach(e => { const t = marks[e.dataset.mark - 1]; e.replaceWith(e.dataset.case ? t.toUpperCase() : t); });
      };
      put(head, side.head);
      put(foot, side.foot);
      if (sub !== null) marks[1] = sub;
      if (side.font) head.style.fontSize = foot.style.fontSize = side.font[0] * 96 / 72.27 + 'px';
      head.classList.toggle('ruled', !!run.rule && side.head.some(Boolean));
    });
  }

  // The sheets fill the pane's width, up to their real size and a little more.
  function fit(box) {
    const st = states.get(box);
    if (!st || !box.clientWidth) return;
    const cs = getComputedStyle(box);
    const scale = Math.min(1.25, (box.clientWidth - px(cs.paddingLeft) - px(cs.paddingRight)) / st.page.width);
    st.scale = scale;
    st.stack.style.transform = `scale(${scale})`;
    st.host.style.width = st.page.width * scale + 'px';
    st.host.style.height = st.stack.offsetHeight * scale + 'px';
  }

  // Without the one that is being made.
  const sheets = (box) => { const st = states.get(box); return !st ? [] : st.run ? st.sheets.slice(0, -1) : st.sheets; };
  // The sheet that crosses the middle of what scrolls the box.
  function page(box, scroller = box) {
    const all = sheets(box), mid = (scroller === document.scrollingElement ? 0 : rect(scroller).top) + scroller.clientHeight / 2;
    let lo = 0, hi = all.length - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (rect(all[m]).bottom < mid) lo = m + 1; else hi = m; }
    return all.length ? lo + 1 : 0;
  }
  function leave(box) {
    const st = states.get(box);
    if (st) st.watch.disconnect();
    states.delete(box);
    box.classList.remove('a4');
    box.removeAttribute('data-hatex-pages');
  }

  const unfinished = (box) => { const st = states.get(box); return !!st && (st.unfinished || !!st.run); };
  const api = { fonts, faces, late, prepare, patch, paginate, unfinished, touched, fit, sheets, page, leave, onchange: null };
  return api;
})();

// ── src/lazy.js ──
// Lazy compiling: the text is set on pages first, and every figure joins when
// it comes. A figure's size is known from the first bytes of its download; it
// moves the pages from there on, and no others. Then it is drawn, away from
// the page (src/embed.js), those in view first. Fonts and drawings that come
// late do the same. The reader's place is kept throughout.
//
//   HaTeX.pages(target, source, options), paper.pages(target, source, options)
//
// give a view at once:
//   { ready, done, count, setting, figures: { done, total }, sheets(), page(),
//     reach(element), finish(), refresh(element), fit(), close() }
//
// hx.viewPages(box, content, options): `content` is a promise of
//   { html, page (src/layout.js), enhance(box, options), files: { read, base, own } }
(function () {
  'use strict';

  const STEP = 200, PAUSE = 30; // milliseconds: setting pages, and leaving the browser to the reader
  const FONTS = 4000;           // the longest the text waits for its fonts
  const FACES = 250;            // and for those used only here and there
  const DOWNLOADS = 4;
  const views = new WeakMap();  // element → its view
  const pause = (ms) => new Promise(done => setTimeout(done, ms));
  const frame = () => Promise.race([new Promise(done => requestAnimationFrame(done)), pause(100)]);
  const idle = () => new Promise(done => (window.requestIdleCallback || setTimeout)(done, { timeout: 500 }));

  // What scrolls this element.
  function scrollerOf(box) {
    for (let e = box; e && e !== document.body && e !== document.documentElement; e = e.parentElement) {
      if (/auto|scroll|overlay/.test(getComputedStyle(e).overflowY)) return e;
    }
    return document.scrollingElement || document.documentElement;
  }

  function viewPages(box, content, options) {
    const o = options || {}, engine = hx.paging, before = views.get(box);
    if (before) before.retire();
    const scroller = o.scroller || scrollerOf(box), topOf = () => (scroller === document.scrollingElement ? 0 : scroller.getBoundingClientRect().top);
    const figures = { done: 0, total: 0 };
    let closed = false, standing = false; // the first pages are there
    let next = 0, soon = 0, cost = 0, moved = 0, width = 0, dirty = false, loaded = false, holding = null, patched = false;
    let finished;
    const done = new Promise(resolve => { finished = resolve; });
    const setting = () => standing && (engine.unfinished(box) || dirty);
    const tell = (what) => {
      if (closed) return;
      // An error in there is the app's; the pages go on.
      if (o.onchange) try { o.onchange(view, what); } catch (error) { setTimeout(() => { throw error; }); }
      if (loaded && !setting()) finished(true);
    };

    // ── The reader's place ──
    // The first things in view, and how far below the top they stand. Pages
    // are made of the same elements when they are set again; only the second
    // part of one that was cut may be gone, so there are a few to choose from.
    const place = () => {
      if (!(scroller.scrollTop > 0)) return null;
      const top = topOf(), all = engine.sheets(box), at = Math.max(0, engine.page(box, scroller) - 2), got = [];
      for (const s of all.slice(at, at + 3)) {
        for (const el of s.querySelectorAll('.a4-col > *, .a4-top > *, .a4-col > :is(ul, ol, .latex-bib) li')) {
          const r = el.getBoundingClientRect();
          if (r.bottom > top + 1 && r.height) got.push({ el, off: r.top - top });
          if (got.length > 7) return got;
        }
      }
      return got.length ? got : null;
    };
    const onSheet = (el) => el.isConnected && !!el.closest('.a4-sheet');
    const back = (got) => {
      const it = got && got.find(p => onSheet(p.el));
      if (it) scroller.scrollTop += it.el.getBoundingClientRect().top - topOf() - it.off;
    };

    // ── Setting pages ──
    // For a moment only, then the browser has a turn; `until` says when what
    // is needed at once is there.
    const lay = (until, from) => {
      clearTimeout(soon);
      clearTimeout(next);
      if (closed || !standing) return;
      const began = performance.now(), here = from || place(), host = box.querySelector('.a4-host');
      const on = !until && !dirty && engine.unfinished(box); // in the background: it may rest anywhere
      const enough = until || (here ? () => here.some(p => onSheet(p.el)) : () => true);
      if (host && !holding) holding = host.getBoundingClientRect().height; // or the scroll position would be cut off
      dirty = false;
      do {
        if (!engine.paginate(box, until === whole ? 0 : o.step || (here || on ? STEP / 4 : STEP), on)) { dirty = true; return; } // it can't be seen now
      } while (engine.unfinished(box) && !enough());
      const more = engine.unfinished(box);
      if (host) host.style.minHeight = more && here ? holding + 'px' : '';
      if (!more) holding = null;
      back(here);
      cost = performance.now() - began;
      if (more) next = setTimeout(() => lay(), o.pause === undefined ? PAUSE : o.pause);
      tell('pages');
    };
    const whole = () => false;
    // Something changed its size. Several changes are put right together, and a
    // very long paper less often.
    const changed = () => {
      if (closed || !standing) return;
      dirty = true;
      clearTimeout(soon);
      const now = performance.now(), wait = moved ? Math.max(120, 3 * cost) : 80;
      soon = setTimeout(() => { moved = performance.now(); lay(); }, Math.max(0, moved && now - moved > 1000 ? 80 : wait));
    };
    const touch = (el) => { if (engine.touched(box, el)) changed(); };

    // ── The figures ──
    async function loadFigures(files, imgs) {
      const jobs = new Map();
      for (const img of imgs) { const src = hx.embed.srcOf(img); if (jobs.has(src)) jobs.get(src).push(img); else jobs.set(src, [img]); }
      if (!jobs.size) return;
      const queue = [...jobs].map(([src, imgs]) => ({ src, imgs })), drawn = [];
      const inView = ({ imgs }) => imgs.some(img => {
        if (!onSheet(img)) return false;
        const r = img.getBoundingClientRect(), top = topOf();
        return r.bottom > top - 200 && r.top < top + scroller.clientHeight + 200;
      });
      const draw = async (imgs, given, known) => {
        await idle();
        if (closed) return;
        const homes = imgs.map(img => img.parentNode);
        await hx.embed.embedInElement(box, Object.assign({}, files, { only: imgs, given })).catch(() => {});
        // Its file did not say how large it is; now it shows.
        if (!known) {
          imgs.forEach(img => { img.style.aspectRatio = ''; });
          await Promise.all(imgs.map(img => (img.isConnected ? img.decode().catch(() => {}) : null)));
          imgs.forEach(touch);
        }
        if (closed) return;
        imgs.forEach((img, i) => {
          img.classList.remove('hatex-waiting');
          if (!img.isConnected) touch(homes[i]); // it is missing, and says so
        });
        figures.done++;
        tell('figures');
      };
      const load = async () => {
        while (queue.length && !closed) {
          const job = queue.splice(Math.max(0, queue.findIndex(inView)), 1)[0];
          let known = false, file;
          const sized = (size) => {
            if (known || closed || !size) return;
            known = true;
            hx.embed.sizesFor(files).set(job.src, size);
            job.imgs.filter(img => hx.embed.setSize(img, size)).forEach(touch);
          };
          try {
            file = await hx.embed.readFile(job.src, files, sized);
            if (!known) sized(await hx.embed.imageSize(file.bytes));
          } catch (_) { /* embedInElement says what is wrong */ }
          drawn.push(draw(job.imgs, file, known));
        }
      };
      await Promise.all(Array.from({ length: DOWNLOADS }, load));
      await Promise.all(drawn);
    }

    // ── From the start ──
    const start = async () => {
      const { html, page, enhance, files } = await content;
      if (closed) return false;
      // The stylesheet declares the fonts, so it comes before them, and both
      // before the figures, whose megabytes would hold them up.
      await Promise.race([engine.fonts(page, html.includes('class="katex')), pause(o.fontWait === undefined ? FONTS : o.fontWait)]);
      if (closed || !box.isConnected) return false;
      // The same paper again: the same place in it, and only what is different
      // is set anew.
      const again = !!before && box.classList.contains('a4'), at = scroller.scrollTop, here = again ? place() : null, tall = again ? box.firstElementChild.getBoundingClientRect().height : 0;
      if (again) box.firstElementChild.style.minHeight = (holding = tall) + 'px';
      patched = again && o.patch !== false && engine.patch(box, html, page, (img, asked) => hx.embed.isSame(img, asked, files));
      if (!patched) {
        engine.leave(box);
        box.classList.add('hatex');
        box.innerHTML = html;
      }
      if (o.onrender) o.onrender(view);
      if (!patched) engine.prepare(box, page);
      // Every figure has its place before the first page is set: those read
      // before are there at once, for the others an empty one stands in.
      const waiting = o.embedImages === false ? [] : hx.embed.holdImages(box, files);
      figures.total = new Set(waiting.map(hx.embed.srcOf)).size;
      enhance(box, Object.assign({}, o, { embedImages: false }));
      if (patched) {
        engine.faces(box); // they are the same, but for a word or two
        standing = true;
        if (patched === 'same') { box.querySelector('.a4-host').style.minHeight = ''; holding = null; tell('pages'); } else lay(here && here.some(p => box.contains(p.el)) ? () => here.some(p => onSheet(p.el)) : () => true, here);
        loadFigures(files, waiting).then(() => { loaded = true; tell('figures'); });
        return true;
      }
      await Promise.race([engine.faces(box), pause(FACES)]);
      if (closed) return false;
      // After HaTeX's own layout, in the same frame: nothing is painted before
      // the pages are set.
      await frame();
      if (closed) return false;
      // Drawings that are kept as SVG arrive in a moment; pages set without
      // them would jump.
      const drawing = () => box.querySelector('.latex-tikz[data-tikz-state="loading"]');
      if (!again && drawing()) {
        box.style.visibility = 'hidden';
        for (let i = 0; i < 40 && drawing() && !closed; i++) await pause(20);
        box.style.visibility = '';
        if (closed) return false;
      }
      standing = true;
      // The same place in a paper that is compiled again.
      if (again && at > 0) {
        const host = box.querySelector('.a4-host'), reach = at + scroller.clientHeight - (host.getBoundingClientRect().top - topOf() + scroller.scrollTop);
        host.style.minHeight = (holding = tall) + 'px';
        lay(() => box.querySelector('.a4-stack').getBoundingClientRect().height > reach);
        if (engine.unfinished(box)) host.style.minHeight = tall + 'px';
        scroller.scrollTop = at;
      } else lay(() => true);
      loadFigures(files, waiting).then(() => { loaded = true; tell('figures'); });
      return true;
    };

    // ── What else may happen ──
    const late = () => { if (engine.late(box)) changed(); };
    const sized = new ResizeObserver(() => {
      if (!standing || !box.clientWidth) return;
      if (dirty || !engine.sheets(box).length) { lay(); return; }
      if (box.clientWidth === width) return;
      // The pane has another width: the sheets are scaled, nothing is set again.
      const first = !width, at = scroller.scrollTop / Math.max(1, scroller.scrollHeight);
      width = box.clientWidth;
      if (first) return;
      engine.fit(box);
      scroller.scrollTop = at * scroller.scrollHeight;
      tell('pages');
    });
    // A link may lead to a page that isn't set yet.
    const follow = (e) => {
      const a = e.target.closest && e.target.closest('a[href^="#"]');
      if (!a || !engine.unfinished(box)) return;
      let id = a.getAttribute('href').slice(1);
      try { id = decodeURIComponent(id); } catch (_) { /* as it is */ }
      const to = id && box.querySelector('#' + CSS.escape(id));
      if (to) view.reach(to);
    };
    let paper = null;
    const print = () => {
      if (!standing || !box.clientWidth) return;
      view.finish();
      const s = engine.sheets(box)[0];
      if (s) document.head.append(paper = Object.assign(document.createElement('style'), { textContent: `@page { size: ${s.offsetWidth}px ${s.offsetHeight}px; margin: 0; }` }));
    };
    const printed = () => { if (paper) paper.remove(); paper = null; };
    const events = [[document.fonts, 'loadingdone', late], [box, 'click', follow, true], [window, 'beforeprint', print], [window, 'afterprint', printed]];
    events.forEach(([on, ...rest]) => { if (on && on.addEventListener) on.addEventListener(...rest); });
    sized.observe(box);

    const view = {
      done,
      get count() { return engine.sheets(box).length; },
      get setting() { return !closed && (!standing || setting()); },
      figures,
      sheets: () => [...engine.sheets(box)],
      page: () => engine.page(box, scroller),
      // Sets pages at once up to the one with this element, or all of them.
      reach: (el) => { if (setting() && !(!dirty && onSheet(el))) lay(() => onSheet(el)); },
      finish: () => { if (setting()) lay(whole); },
      // Something in this element has another size now; without one, all pages
      // are set anew.
      refresh: (el) => { if (el) touch(el); else if (standing) { engine.touched(box, engine.sheets(box)[0]); lay(whole); } },
      fit: () => engine.fit(box),
      close() { if (closed && views.get(box) !== view) return; view.retire(); views.delete(box); engine.leave(box); },
      retire() {
        closed = true;
        clearTimeout(next);
        clearTimeout(soon);
        sized.disconnect();
        printed();
        events.forEach(([on, ...rest]) => { if (on && on.removeEventListener) on.removeEventListener(...rest); });
        finished(false);
      },
      changed,
    };
    Object.defineProperty(view, 'retire', { enumerable: false });
    Object.defineProperty(view, 'changed', { enumerable: false });
    views.set(box, view);
    view.ready = start().catch(error => { view.retire(); throw error; });
    view.ready.catch(() => {});
    return view;
  }

  hx.paging.onchange = (box) => { const view = views.get(box); if (view) view.changed(); };
  hx.viewPages = viewPages;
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
    async function readAsset(path, onsize) {
      if (defaults.read) {
        const got = await defaults.read(path, onsize);
        if (got != null) return got;
      }
      if (isUrlOrRoot(path)) return null;
      if (found.has(path)) return store.bytes(found.get(path), onsize);
      let first = null;
      for (const name of store.names ? await store.pick(candidates(path)) : candidates(path)) {
        try {
          const bytes = await store.bytes(name, onsize);
          found.set(path, name);
          return bytes;
        } catch (error) { first = first || error; }
      }
      throw first || new Error('not in the paper');
    }
    // On a page image paths may carry the workdir.
    const readOnPage = (path, onsize) => readAsset(store.prefix && path.startsWith(store.prefix) ? path.slice(store.prefix.length) : path, onsize);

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
    // The page that the class and the styles of a source ask for (src/layout.js).
    const styleOf = (name) => {
      for (const file of [name + '.sty', name + '.cls']) {
        if (!store.text) { if (files.get(file)) return files.get(file); continue; }
        const own = store.lookup(file) || [...store.text].filter(([n]) => n.endsWith('/' + file)).map(([, t]) => t)[0];
        if (own) return own;
      }
      return undefined;
    };
    // On printed pages, the text first and the figures as they come: a view, at
    // once (src/lazy.js). options.html: to show in place of the source's own.
    function pages(target, latex, options) {
      const box = typeof target === 'string' ? document.querySelector(target) : target;
      if (!box) throw hx.fail('no-target', `HaTeX: no element matches ${target}`);
      const o = pageOptions(options);
      const content = Promise.all([gather(latex, options), needKatex(o), needStyles(o)]).then(([got]) => {
        const html = hx.embed.mapImages(o.html === undefined ? toHtml(got) : o.html, store.onPage);
        return { html, page: hx.pageSetup(got.source, { style: styleOf, columns: html.includes('hatex-twocolumn') ? 2 : 1 }), enhance: api.enhance, files: { read: o.read, own: true, onError: o.onError } };
      });
      return hx.viewPages(box, content, o);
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

    return { paper: { read: readFresh, parse, render, pages, standalone, lint }, styleOf, assemble, toHtml, pageOptions, readAsset, found, forget: () => { hx.embed.forget(readAsset); hx.embed.forget(readOnPage); } };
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
      bytes: (path, onsize) => hx.embed.readBytes(path, { base: workdir }, onsize),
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
    const { paper, styleOf, assemble, toHtml, pageOptions, readAsset, found, forget } = makePaper(defaults, store, api);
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
      pageSetup: (opts) => hx.pageSetup(now(opts).source, { style: styleOf, ...opts }),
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
// window.HaTeX = { version, toHTML, create, open, pack, use, parse, render, pages, enhance, layout, lint,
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
    if (!window.IntersectionObserver) { embedImages(root, opts); return; }
    const imgs = hx.embed.holdImages(root, opts);
    if (!imgs.length) return;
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
      hx.typeset.fills([root]);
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

  // On pages TeX's own rule (tex.web, "finishing a displayed formula"; amsmath
  // goes row by row): a number that comes near moves the formula to the left.
  // One that is still too wide is squeezed a little, else its number goes on
  // a line of its own, and what then does not fit sticks out.
  const SQUEEZE = 0.955;
  function placeDisplays(all) {
    const todo = all.map(d => {
      const html = d.querySelector('.katex-html');
      if (!html) return null;
      const bases = [...html.children].filter(c => c.classList.contains('base')), tags = [...html.querySelectorAll(':scope > .tag .text, :scope > .tag > .mord')];
      let w = 0, line = 0;
      for (const part of html.children) {
        if (part.classList.contains('newline')) line = 0;
        else if (part.classList.contains('base')) w = Math.max(w, line += part.getBoundingClientRect().width);
      }
      const z = d.getBoundingClientRect().width, boxes = tags.map(t => t.getBoundingClientRect()).filter(r => r.width), em = parseFloat(getComputedStyle(html).fontSize), e = Math.max(0, ...boxes.map(r => r.width)), q = e ? e + em : 0;
      const it = { d, html };
      if (!z || !bases.length) return null;
      if (w + q <= z) return e && (z - w) / 2 < 2 * e ? { ...it, pad: e } : null;
      const rows = boxes.length && html.querySelector(':scope > .tag > .vlist-t') && bases.length === 1 && html.querySelectorAll(':scope > .base > .mtable > [class*="col-align"]:first-child > .vlist-t > .vlist-r:first-child > .vlist > span').length > 1;
      if (rows) {
        const left = Math.min(...bases.map(b => b.getBoundingClientRect().left));
        let right = 0;
        for (const l of html.querySelectorAll('.base .mord, .base .mclose, .base .mpunct, .base .mrel, .base .mbin')) {
          const r = l.getBoundingClientRect();
          if (r.right - left > right && r.height < 4 * em && boxes.some(b => r.top < b.bottom - 1 && r.bottom > b.top + 1)) right = r.right - left;
        }
        if (right + q <= z) return w <= z ? { ...it, pad: Math.max(0, z - w - 2 * Math.min((z - w) / 2, z - q - right)) } : null;
        return { ...it, zoom: z / (w + q), pad: e };
      }
      if (z / (w + q) >= SQUEEZE) return { ...it, zoom: z / (w + q), pad: e };
      if (!e) return null;
      const down = Math.max(...bases.flatMap(b => [...b.querySelectorAll(':scope > .strut')]).map(s => -(parseFloat(s.style.verticalAlign) || 0))) * em;
      return { ...it, below: Math.max(em * 1.2, down + em * 0.85), zoom: z / w >= SQUEEZE && w > z ? z / w : 0 };
    });
    all.forEach((d, i) => {
      const t = todo[i];
      d.classList.toggle('tag-below', !!(t && t.below));
      if (!t) return;
      if (t.zoom) d.style.zoom = (Math.floor(t.zoom * 1000) / 1000).toString();
      if (t.pad) t.html.style.paddingRight = t.pad.toFixed(2) + 'px';
      if (t.below) d.style.setProperty('--below', t.below.toFixed(2) + 'px');
    });
  }

  // ── \resizebox{\linewidth}{!}{...} ──
  // Scale the content down to the available width (not below 55%, after
  // which it scrolls instead).
  // A display equation too wide for its line (a column, or the page on a
  // narrow screen) is scaled down until it fits, number included. It never
  // scrolls: a typeset page has no scrollbars.
  // `from`: an element, or the equations themselves.
  function fitDisplays(from, paper) {
    // All are measured, then all are scaled: in turns, the browser would lay
    // the whole paper out again for every equation.
    const all = from.querySelectorAll ? [...from.querySelectorAll('.katex-display')] : from;
    all.forEach(d => { if (d.style.zoom) d.style.zoom = ''; });
    if (paper) return placeDisplays(all);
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
      const first = +code.dataset.first || 0, every = +code.dataset.step || 1;
      code.innerHTML = lines.map((html, i) => {
        const lead = /^[ \t]*/.exec(html.replace(/<[^>]*>/g, ''))[0];
        const indent = [...lead].reduce((n, c) => n + (c === '\t' ? 8 - n % 8 : 1), 0);
        return `<span class="hatex-code-line" ${first && (first + i) % every === 0 ? ` data-n="${first + i}"` : ''} style="--hx-indent:${indent}">${html}</span>`;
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

  // LaTeX as printed pages, the text first and the figures as they come
  // (src/lazy.js). The page has HaTeX's and KaTeX's stylesheets already;
  // paper.pages sees to them itself.
  function pages(target, source, options) {
    const box = typeof target === 'string' ? document.querySelector(target) : target;
    if (!box) throw hx.fail('no-target', `no element matches ${target}`);
    const o = Object.assign({}, options), html = o.html || parse(source, o);
    return hx.viewPages(box, Promise.resolve({ html, page: hx.pageSetup(source || '', { columns: html.includes('hatex-twocolumn') ? 2 : 1 }), enhance, files: o }), o);
  }

  hx.fitDisplays = fitDisplays;
  const HaTeX = {
    version: '3.11.0',
    Error: hx.Error,
    toHTML, pageSetup: hx.pageSetup, create, open, pack, use, parse, render, pages, enhance, layout, lint, images, embedImages, standalone, tikzSvgs,
    Bib: hx.Bib,
  };
  window.HaTeX = HaTeX;
  if (typeof module === 'object' && module && module.exports) module.exports = HaTeX;
})();
return window.HaTeX;
}).call(undefined, typeof window !== 'undefined' ? window : globalThis, import.meta.url);
export default HaTeX;
export const { toHTML, create, open, pack, use, parse, render, pages, enhance, layout, lint, images, embedImages, standalone, tikzSvgs, Bib } = HaTeX;
