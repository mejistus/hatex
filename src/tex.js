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
    const xmath = new Set(); // \NewDocumentCommand macros KaTeX can't take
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

    // \IfNoValueTF, \IfBooleanTF and their kin, once the arguments are in.
    function decide(text) {
      const re = /\\If(NoValue|Value|Boolean)(TF|T|F)(?![a-zA-Z])/g;
      for (let x; (x = re.exec(text));) {
        const a = argAt(text, re.lastIndex), b = a && groupAt(text, a.end), c = b && x[2] === 'TF' ? groupAt(text, b.end) : null;
        if (!b) continue;
        const missing = a.text.trim() === '-NoValue-';
        const yes = x[1] === 'Boolean' ? /BooleanTrue/.test(a.text) : x[1] === 'NoValue' ? missing : !missing;
        text = text.slice(0, x.index) + (x[2] === 'F' ? (yes ? '' : b.text) : yes ? b.text : c ? c.text : '') + text.slice((c || b).end);
        re.lastIndex = x.index;
      }
      return text;
    }
    // Those macros inside a formula; KaTeX expands all others itself.
    function formula(t) {
      if (!xmath.size) return t;
      const re = new RegExp(`\\\\(${[...xmath].join('|')})(?![a-zA-Z])`, 'g');
      for (let x, n = 0; (x = re.exec(t)) && n < 5000; n++) {
        const [args, end] = argsOf(t, re.lastIndex, macros[x[1]]);
        t = t.slice(0, x.index) + even(decide(fill(macros[x[1]].body, args)), t.slice(x.index, end)) + t.slice(end);
        re.lastIndex = x.index;
      }
      return t;
    }
    // "O{x} m s d()" → what each argument looks like.
    function xparse(spec) {
      const list = [];
      for (let i = 0; i < spec.length; i++) {
        const c = spec[i];
        if (c === '>') { const g = groupAt(spec, i + 1); if (g) i = g.end - 1; continue; }
        if (/[mvb]/.test(c)) list.push({ t: 'm' });
        else if (c === 's') list.push({ t: 's', mark: '*' });
        else if (c === 't') list.push({ t: 's', mark: spec[++i] });
        else if (c === 'o') list.push({ t: 'o', open: '[', close: ']', dflt: '-NoValue-' });
        else if (c === 'O') { const g = argAt(spec, i + 1); list.push({ t: 'o', open: '[', close: ']', dflt: g ? g.text : '' }); if (g) i = g.end - 1; }
        else if (/[drDR]/.test(c)) {
          const open = spec[i + 1], close = spec[i + 2];
          i += 2;
          let dflt = '-NoValue-';
          if (c === 'D' || c === 'R') { const g = argAt(spec, i + 1); if (g) { dflt = g.text; i = g.end - 1; } }
          list.push({ t: 'o', open, close, dflt });
        }
      }
      return list;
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
          out += formula(s.slice(i, k)); i = k;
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
        // A line with nothing left on it is not the blank line that ends a paragraph.
        const bare = (end) => /\n[ \t]*$/.test(out) && /^[ \t]*\n/.test(s.slice(end, end + 200));
        const put = (text, end) => { text = even(text, s.slice(from, end)); out += text; if (!/[^\s%]/.test(text) && (!text || /\n$/.test(text)) && bare(end)) out += '%'; if (!text && /\\[a-zA-Z]+$/.test(out.slice(-40)) && /[a-zA-Z]/.test(s[end] || '')) out += ' '; i = end; };
        // A letter must not join the command before it: \selectfont\ours.
        const glue = (t) => (/^[a-zA-Z]/.test(t) && /\\[a-zA-Z]+$/.test(out) ? `{${t}}` : t);
        const again = (text, end) => put(glue(depth < 24 && steps++ < 50000 ? run(text, depth + 1) : text), end);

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
            if (close >= 0) { const stop = close + env.length + 6; if (MATH.test(env)) put(formula(s.slice(from, stop)), stop); else copy(stop); }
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
            again(own.list ? decide(fill(own.begin, args)) : fill(own.begin, args), end);
            continue;
          }
          if (own) {
            const last = openEnvs.map(e => e.env).lastIndexOf(env);
            const args = last < 0 ? [] : openEnvs.splice(last, 1)[0].args;
            again(own.list ? decide(fill(own.end, args)) : fill(own.end, args), g.end);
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
        if (/^(?:New|Renew|Provide|Declare)(?:Expandable)?DocumentCommand$/.test(name)) {
          const n = argAt(s, at), spec = n && groupAt(s, n.end), body = spec && groupAt(s, spec.end);
          if (!body) { copy(at); continue; }
          const id = n.text.trim().replace(/^\\/, ''), list = xparse(spec.text), text = flat(body.text);
          if (!/^[a-zA-Z]+$/.test(id)) { put('', body.end); continue; }
          const plain = list.every((a, k) => a.t === 'm' || (!k && a.open === '[')) && !/\\If(?:NoValue|Value|Boolean)/.test(text);
          if (plain) { // the same as a \newcommand, which KaTeX understands
            const dflt = list[0] && list[0].t === 'o' ? list[0].dflt.replace('-NoValue-', '') : null;
            define(id, list.length, dflt, text, false);
            put(`\\newcommand{\\${id}}${list.length ? `[${list.length}]` : ''}${dflt !== null ? `[${dflt}]` : ''}{${text}}`, body.end);
          } else {
            macros[id] = { list, body: text };
            xmath.add(id);
            put('', body.end);
          }
          continue;
        }
        if (/^(?:New|Renew|Provide|Declare)DocumentEnvironment$/.test(name)) {
          const n = groupAt(s, at), spec = n && groupAt(s, n.end), b = spec && groupAt(s, spec.end), e = b && groupAt(s, b.end);
          if (!e) { copy(at); continue; }
          envs[n.text.trim()] = { list: xparse(spec.text), begin: flat(b.text), end: flat(e.text) };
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
          // The original of a command that is about to be redefined.
          else if (/^(?:text(?:bf|it|sl|tt|sc|sf)|emph|underline)$/.test(to)) macros[h[1]] = { nargs: 0, dflt: null, body: `\\hxo${to}` };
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
        const flag = /^([a-zA-Z]+)(true|false)$/.exec(name);
        if (flag && flag[1] in flags) { flags[flag[1]] = flag[2] === 'true'; put('', at); continue; }
        const text = /^if(strequal|strempty|blank|notblank)$/.exec(name);
        if (text) { // \ifstrequal{a}{b}{yes}{no}, \ifblank{a}{yes}{no}
          const g = [];
          for (let e = at, k = 0; k < (text[1] === 'strequal' ? 4 : 3); k++) { const a = groupAt(s, e); if (!a) break; g.push(a); e = a.end; }
          if (g.length === (text[1] === 'strequal' ? 4 : 3)) {
            const yes = text[1] === 'strequal' ? g[0].text === g[1].text : text[1] === 'notblank' ? !!g[0].text.trim() : !g[0].text.trim();
            const [a, b] = g.slice(-2);
            again((yes ? a : b).text, b.end);
            continue;
          }
        }
        if (/^if/.test(name) && !/^(?:iff|ifthenelse|iftoggle|ifbool)$/.test(name)) {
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
            if (h) {
              const none = (c) => /^\\@?undefined$|^\\@empty$/.test(c), id = (c) => c.slice(1);
              value = none(h[1]) ? !(id(h[2]) in macros) : none(h[2]) ? !(id(h[1]) in macros) : h[1] === h[2];
              at += h[0].length;
            }
          } else if (name === 'ifnum' || name === 'ifdim' || name === 'ifodd') { // between plain numbers
            const h = name === 'ifodd' ? /^\s*(\d+)\s?/.exec(s.slice(at)) : /^\s*(-?[\d.]+)\s*([a-z]{2})?\s*([<>=])\s*(-?[\d.]+)(?:\s*\2)?\s?/.exec(s.slice(at));
            if (h) { value = name === 'ifodd' ? +h[1] % 2 === 1 : h[3] === '<' ? +h[1] < +h[4] : h[3] === '>' ? +h[1] > +h[4] : +h[1] === +h[4]; at += h[0].length; }
          } else if (name === 'ifcase') {
            const h = /^\s*(\d+)\s?/.exec(s.slice(at)), b = h && branches(s, at + h[0].length);
            if (b) {
              const cases = s.slice(b.yes[0], b.yes[1]).split(/\\or(?![a-zA-Z])\s*/), pick = +h[1] < cases.length ? cases[+h[1]] : b.no ? s.slice(b.no[0], b.no[1]) : '';
              again(pick, b.end);
              continue;
            }
          }
          const b = value === null ? null : branches(s, at);
          if (!b) { copy(at); continue; }
          const keep = value ? b.yes : b.no;
          // The lines of what is left out stay, before and after what is kept.
          const kept = keep ? run(s.slice(keep[0], keep[1]), depth + 1) : '';
          const blank = (t) => '%\n'.repeat(lines(t));
          out += keep ? blank(s.slice(from, keep[0])) + kept + blank(s.slice(keep[1], b.end)) : blank(s.slice(from, b.end));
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
        if (name === 'setlength' || name === 'addtolength' || name === 'settowidth') {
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
        // etoolbox and ifthen
        if (/^(?:newtoggle|newboolean|provideboolean|toggletrue|togglefalse|settoggle|setboolean|iftoggle|ifthenelse|ifbool)$/.test(name)) {
          const a = groupAt(s, at), b = a && groupAt(s, a.end), c2 = b && groupAt(s, b.end);
          if (a) {
            const key = a.text.replace(/^\s*\\(?:boolean|toggle)\s*\{([^{}]*)\}\s*$/, '$1').trim();
            if (name === 'ifthenelse' && c2) { again((holds(a.text) ? b : c2).text, c2.end); continue; }
            if (/^new|^provide|^toggle/.test(name)) { toggles[key] = name === 'toggletrue'; put('', a.end); continue; }
            if (/^set/.test(name) && b) { toggles[key] = b.text.trim() === 'true'; put('', b.end); continue; }
            if (c2) { again((toggles[key] ? b : c2).text, c2.end); continue; }
          }
        }

        // ── A macro of the paper ──
        const macro = macros[name];
        if (macro) {
          const [args, end] = argsOf(s, at, macro);
          again(macro.list ? decide(fill(macro.body, args)) : fill(macro.body, args), end);
          continue;
        }
        copy(at);
      }
      return out;
    }

    // The test of \ifthenelse.
    function holds(t) {
      t = t.trim();
      const parts = t.split(/\\(?:AND|and)(?![a-zA-Z])/);
      if (parts.length > 1) return parts.every(holds);
      const or = t.split(/\\(?:OR|or)(?![a-zA-Z])/);
      if (or.length > 1) return or.some(holds);
      const not = /^\\(?:NOT|not)(?![a-zA-Z])/.exec(t);
      if (not) return !holds(t.slice(not[0].length));
      const eq = /^\\equal(?![a-zA-Z])/.exec(t);
      if (eq) { const a = groupAt(t, 6), b = a && groupAt(t, a.end); return !!b && run(a.text, 1).trim() === run(b.text, 1).trim(); }
      const flag = /^\\(?:boolean|toggle)\s*\{([^{}]*)\}$/.exec(t);
      if (flag) return !!(toggles[flag[1].trim()] || flags[flag[1].trim()]);
      const odd = /^\\isodd\s*\{?\s*(\d+)/.exec(t);
      if (odd) return +odd[1] % 2 === 1;
      const n = /^(-?\d+)\s*([<>=])\s*(-?\d+)$/.exec(run(t, 1).trim());
      return n ? (n[2] === '<' ? +n[1] < +n[3] : n[2] === '>' ? +n[1] > +n[3] : +n[1] === +n[3]) : !!toggles[t];
    }

    function argsOf(s, at, def) {
      const args = [];
      if (def.list) {
        for (const a of def.list) {
          if (a.t === 's') {
            const h = /^\s*/.exec(s.slice(at))[0].length;
            const on = s[at + h] === a.mark;
            args.push(on ? '\\BooleanTrue' : '\\BooleanFalse');
            if (on) at += h + 1;
          } else if (a.t === 'o') {
            const h = /^[ \t]*\n?[ \t]*/.exec(s.slice(at))[0].length;
            let g = s[at + h] === a.open ? (a.open === a.close ? null : groupAt(s, at + h, a.open, a.close)) : null;
            if (!g && a.open === a.close && s[at + h] === a.open) { const e = s.indexOf(a.close, at + h + 1); if (e > 0) g = { text: s.slice(at + h + 1, e), end: e + 1 }; }
            args.push(g ? g.text : a.dflt);
            if (g) at = g.end;
          } else { const g = argAt(s, at); args.push(g ? g.text : ''); if (g) at = g.end; }
        }
        return [args, at];
      }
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
