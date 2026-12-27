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
