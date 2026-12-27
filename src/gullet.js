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
